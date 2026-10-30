export function calculateSoloPoints({ questionsCorrect, totalQuestions, timeTakenSeconds, difficulty }) {
  const DIFFICULTY_MULTIPLIER = { easy: 1, medium: 1.5, hard: 2, insane: 3 };
  const BASE_POINTS_PER_QUESTION = 10;
  const multiplier = DIFFICULTY_MULTIPLIER[difficulty] || 1;
  const rawScore = questionsCorrect * BASE_POINTS_PER_QUESTION * multiplier;
  
  const expectedTime = totalQuestions * 30; 
  const speedRatio = Math.max(0, 1 - timeTakenSeconds / expectedTime);
  const speedBonus = Math.floor(rawScore * speedRatio * 0.2);
  
  return Math.floor(rawScore + speedBonus);
}

export function calculateArenaWarriorPoints(placement, totalPlayers) {
  if (totalPlayers === 2) {
    return placement === 1 ? 15 : -5;
  }
  if (totalPlayers === 3) {
    if (placement === 1) return 10;
    if (placement === 2) return -5;
    return -5;
  }
  if (totalPlayers === 4) {
    if (placement === 1) return 15;
    if (placement === 2) return 5;
    if (placement === 3) return -5;
    return -10;
  }
  return placement === 1 ? 10 : -5;
}

export function calculateStreakBonus(streakDays) {
  if (streakDays >= 30) return 50;
  if (streakDays >= 14) return 30;
  if (streakDays >= 7) return 15;
  if (streakDays >= 3) return 5;
  return 0;
}

export function calculateAccuracy(correct, total) {
  if (!total || total === 0) return 0;
  return Math.round((correct / total) * 100);
}
