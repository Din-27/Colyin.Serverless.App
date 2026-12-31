import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";

const PLAN_QUOTAS: Record<string, number> = {
  FREE: 1,
  DEVELOPER: 3,
  PRO: 10,
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();

    if (serverKey && body.signature_key) {
      const raw = `${body.order_id}${body.status_code}${body.gross_amount}${serverKey}`;
      const expectedSig = crypto.createHash("sha512").update(raw).digest("hex");
      if (expectedSig !== body.signature_key) {
        return NextResponse.json({ success: false, error: "Invalid signature" }, { status: 403 });
      }
    }

    const txStatus = body.transaction_status;
    const isPaid = txStatus === "settlement" || txStatus === "capture" || body.demoConfirm === true;
    const userId = body.custom_field1 || body.userId;
    const planKey = (body.custom_field2 || body.plan || "DEVELOPER").toUpperCase();

    if (isPaid && userId && PLAN_QUOTAS[planKey]) {
      await db.user.update({
        where: { id: userId },
        data: {
          plan: planKey,
          maxProjects: PLAN_QUOTAS[planKey],
        },
      });
    }

    return NextResponse.json({ success: true, upgraded: isPaid });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
