import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { execInContainer } from "@/lib/engine/docker";
import { requireSessionUser, assertAppAccess } from "@/lib/tenantAuth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse) return errorResponse;

    const { id } = await params;
    const access = await assertAppAccess(id, user!);
    if (access.errorResponse) return access.errorResponse;
    const body = await req.json();
    const command = typeof body.command === "string" ? body.command.trim() : "";

    if (!command) {
      return NextResponse.json(
        { success: false, error: "Command is required" },
        { status: 400 }
      );
    }

    const app = await db.application.findUnique({
      where: { id },
      include: {
        deployments: {
          where: { status: "RUNNING", containerId: { not: null } },
          orderBy: { id: "desc" },
          take: 1,
        },
      },
    });

    if (!app) {
      return NextResponse.json(
        { success: false, error: "Application not found" },
        { status: 404 }
      );
    }

    const containerId = app.deployments[0]?.containerId;
    if (!containerId) {
      return NextResponse.json(
        { success: false, error: "No running container found for this application" },
        { status: 400 }
      );
    }

    const result = await execInContainer(containerId, command);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to execute command" },
      { status: 500 }
    );
  }
}
