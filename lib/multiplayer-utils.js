/** Shared multiplayer helpers (not server actions). */

function toInt(v, fallback = 0) {
  if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
  if (typeof v === "string") {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

export function getPlayerQuestionStartMs(player, room) {
  const answers = Array.isArray(player.answers) ? player.answers : [];
  const qIdx = answers.length;

  if (qIdx <= 0) {
    return room.timerStartedAt
      ? new Date(room.timerStartedAt).getTime()
      : Date.now();
  }

  const prevAnswer = answers[qIdx - 1];
  if (prevAnswer?.answeredAt) {
    const ts = typeof prevAnswer.answeredAt === "number"
      ? prevAnswer.answeredAt
      : new Date(prevAnswer.answeredAt).getTime();
    if (Number.isFinite(ts)) return ts;
  }

  return room.timerStartedAt
    ? new Date(room.timerStartedAt).getTime()
    : Date.now();
}

export function getPlayerCurrentIndex(player) {
  const answers = Array.isArray(player.answers) ? player.answers : [];
  return answers.length;
}

