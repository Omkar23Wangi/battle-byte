import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get the DB user (any authenticated user can access admin panel via localStorage guard)
    // No role check here — the admin layout already gates access
    let dbUser = await db.query.users.findFirst({
      where: eq(schema.users.clerkId, clerkId),
    });

    const body = await req.json();
    const { title, description, category, difficulty, battleType, members, duration, questionCount, visibility, questions, draft } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    // Insert new arena battle
    const [inserted] = await db.insert(schema.arenaBattles).values({
      title,
      description: description || "",
      categoryName: category,
      difficulty: (difficulty || "medium").toLowerCase(),
      type: (battleType || "mcq").toLowerCase(),
      members: members || 2,
      duration: duration || 120,
      questionCount: questionCount || 10,
      visibility: (visibility || "public").toLowerCase(),
      status: draft ? "pending" : "active",
      questions: JSON.stringify(questions),
      createdById: dbUser?.id || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return NextResponse.json({ success: true, arena: inserted });
  } catch (err) {
    console.error("Arena Publish Error:", err);
    return NextResponse.json({ error: err.message || "Failed to publish arena" }, { status: 500 });
  }
}
