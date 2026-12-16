import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getWildcardBaseDomain,
  generateAutoDomain,
  sanitizeDomain,
} from "@/lib/engine/domains";
import { validatePort, findNextAvailablePort } from "@/lib/engine/ports";
import { ensureGitHubWebhook } from "@/lib/engine/githubWebhook";
import { encryptSecret } from "@/lib/engine/crypto";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    const apps = await db.application.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        domains: true,
        deployments: {
          take: 5,
          orderBy: { startedAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, apps });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      projectId,
      name,
      repositoryUrl,
      branch = "main",
      internalPort = 3000,
      buildPack = "NIXPACKS",
      runtimeVersion = "AUTO",
      dockerfilePath = "Dockerfile",
      cpuLimit = 1.0,
      memoryLimitMb = 512,
      domain,
      envVariables,
    } = body;

    if (!projectId || !name || !repositoryUrl) {
      return NextResponse.json(
        { success: false, error: "projectId, name, and repositoryUrl are required" },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const baseDomain = await getWildcardBaseDomain();
    const cleanCustomDomain = domain ? sanitizeDomain(domain) : null;
    const finalHost = cleanCustomDomain || generateAutoDomain(slug, baseDomain);

    const parsedPort = Number(internalPort) || 3001;
    const portCheck = await validatePort(parsedPort);
    if (!portCheck.available) {
      return NextResponse.json(
        {
          success: false,
          error: portCheck.reason || `Port ${parsedPort} is currently in use. Please choose a unique, free port.`,
          suggestedPort: portCheck.suggestedPort,
        },
        { status: 400 }
      );
    }
    const verifiedPort = parsedPort;

    const app = await db.application.create({
      data: {
        projectId,
        name,
        slug,
        repositoryUrl,
        branch,
        internalPort: verifiedPort,
        buildPack,
        runtimeVersion: runtimeVersion?.trim() || "AUTO",
        dockerfilePath,
        cpuLimit: Number(cpuLimit),
        memoryLimitMb: Number(memoryLimitMb),
        domains: {
          create: {
            host: finalHost,
            isPrimary: true,
            sslEnabled: true,
            certificateStatus: "ISSUED",
          },
        },
      },
      include: {
        domains: true,
      },
    });

    // Save initial environment variables if provided during creation
    if (Array.isArray(envVariables) && envVariables.length > 0) {
      const validEnvs = envVariables.filter((e: any) => e?.key && typeof e.key === "string" && e.key.trim().length > 0);
      if (validEnvs.length > 0) {
        await db.environmentVariable.createMany({
          data: validEnvs.map((e: any) => {
            const { ciphertext, iv, authTag } = encryptSecret(String(e.value ?? ""));
            return {
              applicationId: app.id,
              key: e.key.trim(),
              encryptedVal: ciphertext,
              iv,
              authTag,
            };
          }),
        });
      }
    }

    const reqOrigin = req.headers.get("origin") || undefined;
    const webhookResult = await ensureGitHubWebhook(repositoryUrl, reqOrigin);

    return NextResponse.json({ success: true, app, webhook: webhookResult }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
