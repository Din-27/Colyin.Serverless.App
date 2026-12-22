import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/engine/crypto";
import { docker, getDockerDaemonStatus } from "@/lib/engine/docker";

export const dynamic = "force-dynamic";

export interface TopologyEdge {
  appId: string;
  addonId: string;
  status: "ACTIVE" | "CONFIGURED";
  reason: string;
}

async function getActiveTcpPortsForContainer(containerId: string): Promise<Set<number>> {
  const ports = new Set<number>();
  try {
    const container = docker.getContainer(containerId);
    const exec = await container.exec({
      Cmd: ["sh", "-c", "cat /proc/net/tcp 2>/dev/null || true"],
      AttachStdout: true,
      AttachStderr: false,
    });
    const stream = await exec.start({ hijack: true, stdin: false });
    const output = await new Promise<string>((resolve) => {
      let buf = "";
      stream.on("data", (chunk: Buffer) => {
        buf += chunk.toString("utf8");
      });
      stream.on("end", () => resolve(buf));
      setTimeout(() => resolve(buf), 1500);
    });

    for (const line of output.split("\n")) {
      const cols = line.trim().split(/\s+/);
      // cols[3] === '01' means TCP_ESTABLISHED; cols[2] is rem_address (IP:PORT_HEX)
      if (cols.length >= 4 && cols[3] === "01" && cols[2]?.includes(":")) {
        const hexPort = cols[2].split(":")[1];
        const port = parseInt(hexPort, 16);
        if (!isNaN(port) && port > 0) ports.add(port);
      }
    }
  } catch {}
  return ports;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        applications: {
          include: {
            envVariables: true,
            deployments: {
              take: 1,
              orderBy: { startedAt: "desc" },
              select: { containerId: true, status: true },
            },
          },
        },
        addons: true,
      },
    });

    if (!project) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }

    const dockerStatus = await getDockerDaemonStatus();
    const edges: TopologyEdge[] = [];

    // Pre-fetch active outbound TCP ports for running app containers
    const appActivePorts = new Map<string, Set<number>>();
    if (dockerStatus.online) {
      await Promise.all(
        project.applications.map(async (app) => {
          const cid = app.deployments[0]?.containerId;
          if (cid && app.deployments[0]?.status === "ACTIVE") {
            appActivePorts.set(app.id, await getActiveTcpPortsForContainer(cid));
          }
        })
      );
    }

    for (const app of project.applications) {
      // Decrypt env variables once per app
      const envValues: string[] = [];
      for (const ev of app.envVariables) {
        try {
          envValues.push(decryptSecret(ev.encryptedVal, ev.iv, ev.authTag));
        } catch {}
      }

      const activePorts = appActivePorts.get(app.id);

      for (const addon of project.addons) {
        const isConfiguredInEnv = envValues.some(
          (val) =>
            (addon.internalHost && val.includes(addon.internalHost)) ||
            (addon.publicPort && val.includes(`:${addon.publicPort}`))
        );

        const hasActiveTcp =
          activePorts?.has(addon.internalPort) ||
          (addon.publicPort ? activePorts?.has(addon.publicPort) : false);

        if (isConfiguredInEnv && hasActiveTcp) {
          edges.push({
            appId: app.id,
            addonId: addon.id,
            status: "ACTIVE",
            reason: `TCP :${addon.internalPort} + Env`,
          });
        } else if (isConfiguredInEnv) {
          edges.push({
            appId: app.id,
            addonId: addon.id,
            status: "CONFIGURED",
            reason: "Env configured",
          });
        } else if (hasActiveTcp) {
          edges.push({
            appId: app.id,
            addonId: addon.id,
            status: "ACTIVE",
            reason: `TCP :${addon.internalPort}`,
          });
        }
      }
    }

    // Development mock fallback when no real Docker/TCP connections exist locally
    if (process.env.NODE_ENV === "development" && edges.length === 0 && project.applications.length > 0 && project.addons.length > 0) {
      project.applications.forEach((app, appIdx) => {
        project.addons.forEach((addon, addonIdx) => {
          const isActive = appIdx === 0 && addonIdx === 0;
          edges.push({
            appId: app.id,
            addonId: addon.id,
            status: isActive ? "ACTIVE" : "CONFIGURED",
            reason: isActive ? "Mock TCP :5432 + Env (Dev)" : "Mock Env configured (Dev)",
          });
        });
      });
    }

    return NextResponse.json({ success: true, edges });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
