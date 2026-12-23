import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { execInContainer } from "@/lib/engine/docker";
import { requireSessionUser, assertAddonAccess } from "@/lib/tenantAuth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, errorResponse } = await requireSessionUser();
    if (errorResponse) return errorResponse;

    const { id } = await params;
    const access = await assertAddonAccess(id, user!);
    if (access.errorResponse) return access.errorResponse;
    const body = await req.json();
    const command = typeof body.command === "string" ? body.command.trim() : "";

    if (!command) {
      return NextResponse.json(
        { success: false, error: "Command is required" },
        { status: 400 }
      );
    }

    const addon = await db.addon.findUnique({ where: { id } });
    if (!addon) {
      return NextResponse.json(
        { success: false, error: "Addon not found" },
        { status: 404 }
      );
    }

    if (!addon.containerId) {
      return NextResponse.json(
        { success: false, error: "No running container found for this addon" },
        { status: 400 }
      );
    }

    const result = await execInContainer(addon.containerId, command);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to execute command" },
      { status: 500 }
    );
  }
}
