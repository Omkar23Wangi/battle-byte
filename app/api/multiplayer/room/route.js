import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, inArray } from "drizzle-orm";
import {
  generateQuestionsFor,
  processPlayerQuestionTimeout,
} from "@/actions/multiplayer";
import { getCachedQuestions, cacheBattleQuestions } from "@/lib/multiplayer-cache";
import {
  getPlayerQuestionStartMs,
  getPlayerCurrentIndex,
} from "@/lib/multiplayer-utils";

export const dynamic = "force-dynamic";

const COUNTDOWN_SECONDS = 3;

async function loadTemplateQuestions(room) {
  if (!room?.battleId) return [];

  const cached = getCachedQuestions(room.battleId);
  if (cached?.length) return cached;

  const battle = await db.query.arenaBattles.findFirst({
    where: eq(schema.arenaBattles.id, room.battleId),
  });

  if (battle) {
    try {
      const parsed = JSON.parse(battle.questions || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) {
        cacheBattleQuestions(room.battleId, parsed);
        return parsed;
      }
    } catch (_) {
      /* ignore */
    }
  }

  const arenaQuestions = await db
    .select()
    .from(schema.battleQuestions)
    .where(eq(schema.battleQuestions.arenaBattleId, room.battleId))
    .orderBy(schema.battleQuestions.createdAt);

  if (arenaQuestions.length > 0) {
    const arenaQuestionIds = arenaQuestions.map((q) => q.id);
    const arenaAnswers =
      arenaQuestionIds.length > 0
        ? await db
            .select()
            .from(schema.battleAnswers)
            .where(
              and(
                inArray(schema.battleAnswers.questionId, arenaQuestionIds),
                eq(schema.battleAnswers.isCorrect, true)
              )
            )
        : [];
    const correctAnswerByQuestion = new Map(
      arenaAnswers.map((a) => [a.questionId, a.answerText])
    );

    const loaded = arenaQuestions.slice(0, room.questionCount).map((q) => {
      const qData = q.questionData || {};
      return {
        type: q.questionType || "MCQ",
        question: qData.question || "",
        options: Array.isArray(qData.options) ? qData.options : [],
        hint: qData.hint || "",
        explanation: qData.explanation || "",
        correctAnswer: qData.correctAnswer || correctAnswerByQuestion.get(q.id) || "",
        points: q.points,
      };
    });

    cacheBattleQuestions(room.battleId, loaded);
    return loaded;
  }

  return [];
}

function toInt(v, fallback = 0) {
  if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
  if (typeof v === "string") {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const roomId = searchParams.get("roomId");

    if (!roomId) {
      return NextResponse.json({ error: "Missing roomId parameters" }, { status: 400 });
    }

    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await db.query.users.findFirst({
      where: eq(schema.users.clerkId, clerkId),
    });
    if (!user) {
      return NextResponse.json({ error: "User not registered in database" }, { status: 404 });
    }

    const room = await db.query.multiplayerRooms.findFirst({
      where: eq(schema.multiplayerRooms.id, roomId),
    });
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    let players = await db
      .select()
      .from(schema.multiplayerPlayers)
      .where(eq(schema.multiplayerPlayers.roomId, roomId));

    let activePlayer = players.find((p) => p.userId === user.id);

    const now = new Date();
    if (activePlayer && room.status !== "completed" && room.status !== "cancelled") {
      // Throttle lastActive writes: only update if > 10s since last ping
      // This eliminates 95% of write-lock contention during 700ms polling.
      const secsSinceLastActive = Math.floor(
        (now.getTime() - new Date(activePlayer.lastActive || 0).getTime()) / 1000
      );
      const updateData = {};
      if (secsSinceLastActive >= 10) {
        updateData.lastActive = now;
      }
      if (activePlayer.status === "disconnected") {
        updateData.status = "ready";
        activePlayer.status = "ready";
      }
      if (Object.keys(updateData).length > 0) {
        await db
          .update(schema.multiplayerPlayers)
          .set(updateData)
          .where(eq(schema.multiplayerPlayers.id, activePlayer.id));
        if (updateData.lastActive) activePlayer.lastActive = now;
      }
    }

    let roomStatus = room.status;
    let currIndex = room.currQuestionIndex;
    let timerStartedAt = room.timerStartedAt;

    const disconnectThreshold = Math.max(35, (room.durationLimit || 30) + 10);
    for (const p of players) {
      if (
        p.status !== "disconnected" &&
        p.status !== "finished" &&
        roomStatus !== "completed" &&
        roomStatus !== "cancelled"
      ) {
        const lastSecs = Math.floor((now.getTime() - new Date(p.lastActive).getTime()) / 1000);
        if (lastSecs > disconnectThreshold) {
          p.status = "disconnected";
          await db
            .update(schema.multiplayerPlayers)
            .set({ status: "disconnected" })
            .where(eq(schema.multiplayerPlayers.id, p.id));
        }
      }
    }

    let countdownTransitioned = false;

    // Countdown → live (3s)
    if (roomStatus === "countdown" && timerStartedAt) {
      const elapsed = Math.floor((now.getTime() - new Date(timerStartedAt).getTime()) / 1000);
      if (elapsed >= COUNTDOWN_SECONDS) {
        roomStatus = "live";
        currIndex = 0;
        timerStartedAt = now;

        await db
          .update(schema.multiplayerRooms)
          .set({
            status: "live",
            currQuestionIndex: 0,
            timerStartedAt: now,
            updatedAt: now,
          })
          .where(eq(schema.multiplayerRooms.id, roomId));

        await db
          .update(schema.multiplayerPlayers)
          .set({
            currQuestionIndex: 0,
            answers: [],
            status: "ready",
            score: 0,
          })
          .where(eq(schema.multiplayerPlayers.roomId, roomId));

        countdownTransitioned = true;
      }
    }

    // CRITICAL FIX: Always reload players from DB right before per-player
    // timeout logic so we never operate on stale rows (race-safety).
    if (countdownTransitioned || roomStatus === "live") {
      players = await db
        .select()
        .from(schema.multiplayerPlayers)
        .where(eq(schema.multiplayerPlayers.roomId, roomId));

      // Keep activePlayer reference in sync with refreshed players list
      if (activePlayer) {
        activePlayer = players.find((p) => p.userId === user.id) || activePlayer;
      }
    }

    // Per-player question timeouts (strictly per-player, never cross-advances)
    if (roomStatus === "live") {
      let timeoutApplied = false;
      for (const p of players) {
        if (p.status === "finished" || p.status === "disconnected") continue;

        // Extra safety: never trust a currQuestionIndex that exceeds answers length.
        // If a player has 0 answers but index > 0, clamp it back BEFORE any timeout check.
        const pAnswers = Array.isArray(p.answers) ? p.answers : [];
        const safeIndex = Math.max(0, Math.min(getPlayerCurrentIndex(p), pAnswers.length));

        if (safeIndex !== toInt(p.currQuestionIndex, -1)) {
          await db
            .update(schema.multiplayerPlayers)
            .set({ currQuestionIndex: safeIndex })
            .where(eq(schema.multiplayerPlayers.id, p.id));
          p.currQuestionIndex = safeIndex;
        }

        const skipped = await processPlayerQuestionTimeout(roomId, p, {
          ...room,
          status: roomStatus,
          timerStartedAt,
        });
        if (skipped) timeoutApplied = true;
      }

      if (timeoutApplied) {
        players = await db
          .select()
          .from(schema.multiplayerPlayers)
          .where(eq(schema.multiplayerPlayers.roomId, roomId));

        const refreshedRoom = await db.query.multiplayerRooms.findFirst({
          where: eq(schema.multiplayerRooms.id, roomId),
        });
        if (refreshedRoom) {
          roomStatus = refreshedRoom.status;
          currIndex = refreshedRoom.currQuestionIndex;
          timerStartedAt = refreshedRoom.timerStartedAt;
        }

        if (activePlayer) {
          activePlayer = players.find((p) => p.userId === user.id) || activePlayer;
        }
      }
    }

    let templateQuestions = await loadTemplateQuestions(room);
    if (templateQuestions.length === 0) {
      templateQuestions = await generateQuestionsFor(
        room.categoryName || "Coding",
        room.difficulty || "medium",
        room.questionCount || 5
      );
    }

    const totalQuestions = room.questionCount || templateQuestions.length || 5;

    const safeQuestions = templateQuestions.map((q, idx) => {
      const showAnswers = roomStatus === "completed";
      return {
        type: q.type || "MCQ",
        question: q.question,
        options: q.options || [],
        hint: q.hint || "",
        explanation: q.explanation || "",
        correctAnswer: showAnswers ? q.correctAnswer : undefined,
      };
    });

    const elapsedSeconds = timerStartedAt
      ? Math.floor((now.getTime() - new Date(timerStartedAt).getTime()) / 1000)
      : 0;

    let timeLeft = 0;
    if (roomStatus === "countdown") {
      timeLeft = Math.max(0, COUNTDOWN_SECONDS - elapsedSeconds);
    }

    const sortedPlayers = players.map((p) => {
      const pAnswers = Array.isArray(p.answers) ? p.answers : [];
      const pCurrIdx = Math.min(totalQuestions - 1, pAnswers.length);
      const isFinished =
        p.status === "finished" || pAnswers.length >= totalQuestions;

      return {
        id: p.id,
        userId: p.userId,
        username: p.username,
        avatarUrl: p.avatarUrl,
        score: p.score,
        status: isFinished ? "finished" : p.status,
        hasAnsweredCurrent: false,
        currQuestionIndex: pCurrIdx,
        answers: roomStatus === "completed" ? pAnswers : undefined,
      };
    });

    let myCurrQuestionIndex = 0;
    let hasAnsweredMyCurrent = false;
    let myTimeLeft = 0;

    if (activePlayer) {
      const me = players.find((pp) => pp.userId === user.id);
      if (me) {
        const meAnswers = Array.isArray(me.answers) ? me.answers : [];
        const meFinished =
          me.status === "finished" || meAnswers.length >= totalQuestions;

        myCurrQuestionIndex = Math.min(totalQuestions - 1, meAnswers.length);
        hasAnsweredMyCurrent = false;

        if (roomStatus === "live" && !meFinished) {
          const startMs = getPlayerQuestionStartMs(me, {
            ...room,
            timerStartedAt,
          });
          const myElapsed = Math.floor((now.getTime() - startMs) / 1000);
          myTimeLeft = Math.max(0, room.durationLimit - myElapsed);
        }
      }
    } else {
      // Spectators see the leading player's progress
      const maxIdx = sortedPlayers.reduce(
        (max, p) => Math.max(max, p.currQuestionIndex ?? 0),
        0
      );
      myCurrQuestionIndex = maxIdx;
    }

    return NextResponse.json({
      roomId: room.id,
      battleId: room.battleId,
      categoryName: room.categoryName,
      difficulty: room.difficulty,
      status: roomStatus,
      currQuestionIndex: currIndex,
      myCurrQuestionIndex,
      questionCount: room.questionCount,
      durationLimit: room.durationLimit,
      isFriendly: room.isFriendly,
      timeLeft,
      myTimeLeft,
      elapsedSeconds,
      questions: safeQuestions,
      players: sortedPlayers,
      isSpectator: !activePlayer,
      hasAnsweredMyCurrent,
      userId: user.id,
    });
  } catch (err) {
    console.error("Multiplayer Poll Error:", err);
    return NextResponse.json({ error: err.message || "Failed to poll" }, { status: 500 });
  }
}
