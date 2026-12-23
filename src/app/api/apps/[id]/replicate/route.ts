import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const app = await db.application.findUnique({
      where: { id },
      select: { id: true, projectId: true, repositoryUrl: true, name: true },
    });

    if (!app) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    const siblings = await db.application.findMany({
      where: {
        projectId: app.projectId,
        repositoryUrl: app.repositoryUrl,
      },
      include: {
        domains: true,
        deployments: {
          orderBy: { id: "desc" },
          take: 1,
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      currentAppId: id,
      replicas: siblings.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        branch: s.branch,
        internalPort: s.internalPort,
        domains: s.domains,
        latestDeployment: s.deployments[0] || null,
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch replicas" },
      { status: 500 }
    );
  }
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const source = await db.application.findUnique({
      where: { id },
      include: { envVariables: true },
    });

    if (!source) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    const existingCount = await db.application.count({
      where: {
        projectId: source.projectId,
        repositoryUrl: source.repositoryUrl,
      },
    });

    const suffix = `replica-${existingCount + 1}`;
    const shortTs = Date.now().toString().slice(-4);

    const replica = await db.application.create({
      data: {
        projectId: source.projectId,
        name: `${source.name}-${suffix}`,
        slug: `${source.slug}-${suffix}-${shortTs}`,
        repositoryUrl: source.repositoryUrl,
        branch: source.branch,
        buildPack: source.buildPack,
        runtimeVersion: source.runtimeVersion,
        dockerfilePath: source.dockerfilePath,
        installCommand: source.installCommand,
        buildCommand: source.buildCommand,
        startCommand: source.startCommand,
        internalPort: source.internalPort,
        cpuLimit: source.cpuLimit,
        memoryLimitMb: source.memoryLimitMb,
        restartPolicy: source.restartPolicy,
        version: source.version,
        envVariables: {
          create: source.envVariables.map((env) => ({
            key: env.key,
            encryptedVal: env.encryptedVal,
            iv: env.iv,
            authTag: env.authTag,
            type: env.type,
          })),
        },
      },
    });

    return NextResponse.json({ success: true, replica });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to replicate application" },
      { status: 500 }
    );
  }
}
