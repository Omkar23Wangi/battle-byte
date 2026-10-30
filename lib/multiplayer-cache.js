/** In-memory cache so poll/start paths skip repeated DB question loads. */
const questionsByBattleId = new Map();
const battleIdByTemplateKey = new Map();

export function templateKey(title, categoryName, difficulty) {
  return `${(title || "").toLowerCase()}|${(categoryName || "").toLowerCase()}|${(difficulty || "").toLowerCase()}`;
}

export function cacheBattleQuestions(battleId, questions) {
  if (battleId && Array.isArray(questions) && questions.length > 0) {
    questionsByBattleId.set(battleId, questions);
  }
}

export function getCachedQuestions(battleId) {
  return battleId ? questionsByBattleId.get(battleId) : undefined;
}

export function cacheTemplateBattleId(key, battleId) {
  if (key && battleId) battleIdByTemplateKey.set(key, battleId);
}

export function getCachedTemplateBattleId(key) {
  return key ? battleIdByTemplateKey.get(key) : undefined;
}
