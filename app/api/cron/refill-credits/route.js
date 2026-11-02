import { NextResponse } from "next/server";
import { refillAllUsersDailyCredits } from "@/services/credit.service";

export const dynamic = "force-dynamic";

/**
 * Midnight Cron Endpoint to refill daily 50 credit quota for all free users.
 * Triggered at 12:00 AM midnight (e.g., via Vercel Cron or external ping).
 */
export async function GET(req) {
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    
    // If CRON_SECRET is configured, enforce authorization
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await refillAllUsersDailyCredits();
    return NextResponse.json({
      success: true,
      message: "Daily credits refilled to 50 for free users",
      timestamp: result.timestamp,
    });
  } catch (error) {
    console.error("Cron refill failed:", error);
    return NextResponse.json({ error: error.message || "Failed to refill credits" }, { status: 500 });
  }
}

export async function POST(req) {
  return GET(req);
}
