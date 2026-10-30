import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await db.query.users.findFirst({ where: eq(schema.users.clerkId, clerkId) });
    if (!user) return NextResponse.json({ payments: [] });

    const payments = await db.select().from(schema.payments)
      .where(eq(schema.payments.userId, user.id))
      .orderBy(desc(schema.payments.createdAt));

    return NextResponse.json({ payments });
  } catch (err) {
    console.error("Payment history error:", err);
    return NextResponse.json({ error: err.message || "Failed to fetch history" }, { status: 500 });
  }
}
