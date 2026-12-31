import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/tenantAuth";
import { db } from "@/lib/db";

const PLANS: Record<string, { name: string; priceIdr: number; maxProjects: number }> = {
  FREE: { name: "Starter", priceIdr: 0, maxProjects: 1 },
  DEVELOPER: { name: "Developer", priceIdr: 49000, maxProjects: 3 },
  PRO: { name: "Pro", priceIdr: 129000, maxProjects: 10 },
};

export async function POST(req: Request) {
  const { user, errorResponse } = await requireSessionUser();
  if (errorResponse) return errorResponse;

  const body = await req.json().catch(() => ({}));
  const planKey = typeof body.plan === "string" ? body.plan.toUpperCase() : "";
  const plan = PLANS[planKey];

  if (!plan) {
    return NextResponse.json({ success: false, error: "Invalid plan" }, { status: 400 });
  }

  if (plan.priceIdr === 0) {
    await db.user.update({
      where: { id: user!.userId },
      data: { plan: "FREE", maxProjects: plan.maxProjects },
    });
    return NextResponse.json({ success: true, mode: "instant", plan: "FREE" });
  }

  const orderId = `COLYIN-${user!.userId.slice(-6)}-${Date.now()}`;
  const midtransKey = process.env.MIDTRANS_SERVER_KEY?.trim();

  if (midtransKey) {
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
    const snapUrl = isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const auth = Buffer.from(`${midtransKey}:`).toString("base64");
    const snapRes = await fetch(snapUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: plan.priceIdr },
        item_details: [{ id: planKey, price: plan.priceIdr, quantity: 1, name: `Colyin ${plan.name} Plan` }],
        custom_field1: user!.userId,
        custom_field2: planKey,
      }),
    });

    const snapData = await snapRes.json();
    if (!snapRes.ok) {
      return NextResponse.json(
        { success: false, error: snapData.error_messages?.[0] || "Midtrans checkout failed" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      mode: "midtrans",
      orderId,
      token: snapData.token,
      redirectUrl: snapData.redirect_url,
    });
  }

  // Sandbox / Demo fallback when MIDTRANS_SERVER_KEY is not configured
  return NextResponse.json({
    success: true,
    mode: "sandbox_demo",
    orderId,
    amount: plan.priceIdr,
    plan: planKey,
    message: "MIDTRANS_SERVER_KEY belum diset di .env. Gunakan mode demo untuk simulasi upgrade.",
  });
}
