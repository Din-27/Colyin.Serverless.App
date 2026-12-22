import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { docker, getDockerDaemonStatus } from "@/lib/engine/docker";
import { getActiveNativeProcesses, stopNativeService } from "@/lib/engine/nativeRunner";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export interface ServerTaskItem {
  id: string;
  name: string;
  type: "CONTAINER" | "NATIVE_PROCESS" | "DEPLOYMENT";
  status: string;
  detail: string;
  ports?: string;
  pid?: number;
  startedAt?: string;
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const tasks: ServerTaskItem[] = [];

    // 1. Docker Containers
    const dockerStatus = await getDockerDaemonStatus();
    if (dockerStatus.online) {
      try {
        const containers = await docker.listContainers({ all: true });
        for (const c of containers) {
          const name = (c.Names?.[0] || c.Id.slice(0, 12)).replace(/^\//, "");
          const ports = (c.Ports || [])
            .filter((p) => p.PublicPort)
            .map((p) => `${p.PublicPort}->${p.PrivatePort}/${p.Type}`)
            .join(", ");

          tasks.push({
            id: c.Id,
            name,
            type: "CONTAINER",
            status: (c.State || "unknown").toUpperCase(),
            detail: `${c.Image} • ${c.Status}`,
            ports: ports || undefined,
            startedAt: c.Created ? new Date(c.Created * 1000).toISOString() : undefined,
          });
        }
      } catch (err) {
        console.warn("[Tasks API] Failed to list Docker containers:", err);
      }
    }

    // 2. Native Bare-Metal Processes
    const nativeProcs = getActiveNativeProcesses();
    for (const p of nativeProcs) {
      tasks.push({
        id: p.appId,
        name: p.appSlug,
        type: "NATIVE_PROCESS",
        status: "RUNNING",
        detail: `Native Runner • Uptime ${p.uptimeSeconds}s`,
        ports: `:${p.port}`,
        pid: p.pid,
      });
    }

    // 3. Active Building Deployments
    const activeBuilds = await db.deployment.findMany({
      where: { status: "BUILDING" },
      include: { application: { select: { name: true, slug: true } } },
      orderBy: { startedAt: "desc" },
      take: 20,
    });

    for (const b of activeBuilds) {
      tasks.push({
        id: b.id,
        name: b.application?.name || b.applicationId,
        type: "DEPLOYMENT",
        status: "BUILDING",
        detail: `Branch: ${b.branch} • ${b.commitHash || "manual"}`,
        startedAt: b.startedAt.toISOString(),
      });
    }

    // Development mock fallback when Docker/native tasks are empty locally
    if (process.env.NODE_ENV === "development" && tasks.length === 0) {
      tasks.push(
        {
          id: "mock-container-api-01",
          name: "mock-backend-api",
          type: "CONTAINER",
          status: "RUNNING",
          detail: "node:20-alpine • Up 2 hours (Dev Mock)",
          ports: "8080->8080/tcp",
        },
        {
          id: "mock-native-web-02",
          name: "mock-static-web",
          type: "NATIVE_PROCESS",
          status: "RUNNING",
          detail: "Native Runner • Uptime 1420s (Dev Mock)",
          ports: ":3001",
          pid: 12480,
        },
        {
          id: "mock-build-worker-03",
          name: "mock-worker-service",
          type: "DEPLOYMENT",
          status: "BUILDING",
          detail: "Branch: main • a1b2c3d (Dev Mock)",
        }
      );
    }

    return NextResponse.json({
      success: true,
      dockerOnline: dockerStatus.online,
      tasks,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { id, type, action } = body as {
      id: string;
      type: "CONTAINER" | "NATIVE_PROCESS" | "DEPLOYMENT";
      action: "kill" | "stop" | "restart";
    };

    if (!id || !type || !action) {
      return NextResponse.json(
        { success: false, error: "id, type, and action are required" },
        { status: 400 }
      );
    }

    if (type === "CONTAINER") {
      const container = docker.getContainer(id);
      if (action === "kill") {
        await container.kill().catch(() => container.stop());
      } else if (action === "stop") {
        await container.stop();
      } else if (action === "restart") {
        await container.restart();
      }
      return NextResponse.json({ success: true, message: `Container ${action} executed` });
    }

    if (type === "NATIVE_PROCESS") {
      await stopNativeService(id);
      return NextResponse.json({ success: true, message: "Native process terminated" });
    }

    if (type === "DEPLOYMENT") {
      await db.deployment.update({
        where: { id },
        data: { status: "FAILED", finishedAt: new Date() },
      });
      return NextResponse.json({ success: true, message: "Deployment marked as cancelled" });
    }

    return NextResponse.json({ success: false, error: "Unsupported task type" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
