import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { targetAppId } = body as { targetAppId?: string };

    if (!targetAppId || targetAppId === id) {
      return NextResponse.json(
        { success: false, error: "Valid targetAppId is required" },
        { status: 400 }
      );
    }

    const [sourceApp, targetApp] = await Promise.all([
      db.application.findUnique({ where: { id }, include: { domains: true } }),
      db.application.findUnique({ where: { id: targetAppId } }),
    ]);

    if (!sourceApp || !targetApp) {
      return NextResponse.json(
        { success: false, error: "Source or target application not found" },
        { status: 404 }
      );
    }

    const moved = await db.domain.updateMany({
      where: { applicationId: id },
      data: { applicationId: targetAppId },
    });

    return NextResponse.json({
      success: true,
      movedDomains: moved.count,
      fromAppId: id,
      targetAppId,
      targetAppName: targetApp.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to switch server" },
      { status: 500 }
    );
  }
}
