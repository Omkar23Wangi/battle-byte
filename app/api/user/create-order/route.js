import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { initRazorpay } from "@/lib/razorpay";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { planId, amount } = await req.json();
    if (!planId || !amount) return NextResponse.json({ error: "planId and amount are required" }, { status: 400 });

    const razorpay = initRazorpay();
    if (!razorpay) return NextResponse.json({ error: "Payment gateway not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local" }, { status: 500 });

    const order = await razorpay.orders.create({
      amount: amount * 100, // paise
      currency: "INR",
      receipt: `bb_${planId}_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { userId: user.id, planId },
    });

    // Create pending payment record
    await db.insert(schema.payments).values({
      userId: user.id,
      orderId: order.id,
      amount: amount * 100,
      currency: "INR",
      status: "pending",
      planId,
    });

    return NextResponse.json({
      orderId: order.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: err.message || "Failed to create order" }, { status: 500 });
  }
}
