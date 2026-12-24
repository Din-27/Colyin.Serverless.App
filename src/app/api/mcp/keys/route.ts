import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { requireSessionUser } from "@/lib/tenantAuth";

export async function GET() {
  const { errorResponse } = await requireSessionUser();
  if (errorResponse) return errorResponse;

  const keys = await db.mcpApiKey.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ success: true, keys });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireSessionUser();
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : "MCP Key";

  const rawKey = `colyin_mcp_${crypto.randomBytes(24).toString("hex")}`;
  const hashedKey = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = `${rawKey.slice(0, 16)}...`;

  const record = await db.mcpApiKey.create({
    data: {
      name,
      keyPrefix,
      hashedKey,
    },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ success: true, key: rawKey, record });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireSessionUser();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "Key id is required" }, { status: 400 });
  }

  await db.mcpApiKey.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
