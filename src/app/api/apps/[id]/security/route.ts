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
      select: {
        noNewPrivileges: true,
        dropAllCaps: true,
        readOnlyRootfs: true,
        pidsLimit: true,
      },
    });
    if (!app) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, security: app });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const updated = await db.application.update({
      where: { id },
      data: {
        ...(typeof body.noNewPrivileges === "boolean" ? { noNewPrivileges: body.noNewPrivileges } : {}),
        ...(typeof body.dropAllCaps === "boolean" ? { dropAllCaps: body.dropAllCaps } : {}),
        ...(typeof body.readOnlyRootfs === "boolean" ? { readOnlyRootfs: body.readOnlyRootfs } : {}),
        ...(typeof body.pidsLimit === "number" && body.pidsLimit >= 32 && body.pidsLimit <= 8192
          ? { pidsLimit: Math.floor(body.pidsLimit) }
          : {}),
      },
      select: {
        noNewPrivileges: true,
        dropAllCaps: true,
        readOnlyRootfs: true,
        pidsLimit: true,
      },
    });
    return NextResponse.json({ success: true, security: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
