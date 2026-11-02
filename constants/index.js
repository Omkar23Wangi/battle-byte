export const CATEGORIES = [
  { id: 1, name: "Coding", slug: "coding", icon: "Code", description: "Improve your programming skills and logic." },
  { id: 2, name: "Mathematics", slug: "mathematics", icon: "Calculator", description: "Solve algebraic equations, calculus and arithmetic puzzles." },
  { id: 3, name: "Logical Reasoning", slug: "logical-reasoning", icon: "BrainCircuit", description: "Enhance your rational and inferential logic skills." },
  { id: 4, name: "Puzzles", slug: "puzzles", icon: "Puzzle", description: "Solve grid-based, visual, and conceptual puzzles." },
  { id: 5, name: "English Grammar", slug: "english-grammar", icon: "BookOpen", description: "Perfect your spelling, grammar structures, and usage." },
];

export const PRICING_PLANS = [
  {
    id: "basic",
    name: "Basic",
    price: 99,
    durationDays: 15,
    description: "15 days of unlimited credit points and battles.",
    features: [
      "15 Days Unlimited Credit Points",
      "Unlimited Solo Battles",
      "Unlimited Live Arena Battles",
      "All Categories Unlocked",
      "Invoice & Receipt Included",
    ],
    buttonText: "Get Basic",
    popular: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: 199,
    durationDays: 30,
    description: "1 month of unlimited credit points and battles.",
    features: [
      "1 Month (30 Days) Unlimited Credits",
      "Unlimited Solo Battles",
      "Unlimited Live Arena Battles",
      "Priority Matchmaking",
      "Leaderboard Boost",
      "Invoice & Receipt Included",
    ],
    buttonText: "Get Pro",
    popular: true,
  },
  {
    id: "advanced",
    name: "Premium",
    price: 299,
    durationDays: 60,
    description: "2 months of unlimited credit points and battles.",
    features: [
      "2 Months (60 Days) Unlimited Credits",
      "Unlimited Solo Battles",
      "Unlimited Live Arena Battles",
      "Exclusive Champion Badge",
      "Priority Matchmaking & Support",
      "Invoice & Receipt Included",
    ],
    buttonText: "Get Premium",
    popular: false,
  },
];

export const CREDIT_COSTS = {
  SOLO_BATTLE: 5,
  ARENA_BATTLE: 20,
  DEFAULT_USER_CREDITS: 50,
};

export const SUBSCRIPTION_DURATIONS = {
  basic: 15,
  pro: 30,
  advanced: 60,
  premium: 60,
};


export const ACHIEVEMENTS = [
  { slug: "first-battle", title: "First Blood", description: "Complete your first solo battle", icon: "Sword", category: "battle", threshold: 1, xpReward: 50 },
  { slug: "battle-veteran", title: "Battle Veteran", description: "Complete 10 solo battles", icon: "Shield", category: "battle", threshold: 10, xpReward: 200 },
  { slug: "battle-master", title: "Battle Master", description: "Complete 50 solo battles", icon: "Trophy", category: "battle", threshold: 50, xpReward: 500 },
  { slug: "arena-warrior", title: "Arena Warrior", description: "Win your first multiplayer arena", icon: "Swords", category: "battle", threshold: 1, xpReward: 100 },
  { slug: "arena-champion", title: "Arena Champion", description: "Win 10 multiplayer arenas", icon: "Crown", category: "battle", threshold: 10, xpReward: 400 },
  { slug: "streak-starter", title: "Streak Starter", description: "Maintain a 3-day streak", icon: "Flame", category: "streak", threshold: 3, xpReward: 75 },
  { slug: "streak-warrior", title: "Streak Warrior", description: "Maintain a 7-day streak", icon: "Zap", category: "streak", threshold: 7, xpReward: 200 },
  { slug: "streak-legend", title: "Streak Legend", description: "Maintain a 30-day streak", icon: "Star", category: "streak", threshold: 30, xpReward: 1000 },
  { slug: "social-butterfly", title: "Social Butterfly", description: "Add your first friend", icon: "Users", category: "social", threshold: 1, xpReward: 50 },
  { slug: "social-network", title: "Social Network", description: "Add 10 friends", icon: "Network", category: "social", threshold: 10, xpReward: 150 },
  { slug: "premium-member", title: "Premium Member", description: "Unlock a premium plan", icon: "Gem", category: "premium", threshold: 1, xpReward: 300 },
  { slug: "ai-pioneer", title: "AI Pioneer", description: "Generate your first AI battle", icon: "BrainCircuit", category: "premium", threshold: 1, xpReward: 200 },
  { slug: "perfect-score", title: "Perfect Score", description: "Get 100% on any battle", icon: "CheckCircle", category: "battle", threshold: 1, xpReward: 150 },
  { slug: "speed-demon", title: "Speed Demon", description: "Finish a battle in under 30 seconds", icon: "Timer", category: "battle", threshold: 1, xpReward: 100 },
  { slug: "category-master", title: "Category Master", description: "Complete all levels in any category", icon: "BookOpen", category: "battle", threshold: 1, xpReward: 500 },
  { slug: "point-collector", title: "Point Collector", description: "Earn 1000 total points", icon: "Coins", category: "battle", threshold: 1000, xpReward: 200 },
  { slug: "warrior-elite", title: "Warrior Elite", description: "Earn 500 Warrior Points", icon: "Award", category: "battle", threshold: 500, xpReward: 300 },
  { slug: "feedback-hero", title: "Feedback Hero", description: "Submit your first feedback", icon: "MessageSquare", category: "social", threshold: 1, xpReward: 25 },
  { slug: "early-adopter", title: "Early Adopter", description: "Join BattleByte in the first month", icon: "Rocket", category: "social", threshold: 1, xpReward: 100 },
  { slug: "night-owl", title: "Night Owl", description: "Complete a battle after midnight", icon: "Moon", category: "battle", threshold: 1, xpReward: 50 },
];

export const QUESTION_TYPES = ["MCQ", "Typing", "Math", "Coding", "Puzzle", "Voice", "Arrange", "Match"];

export const DIFFICULTIES = ["easy", "medium", "hard", "insane"];

export const BATTLE_TYPES = ["public", "private", "friendly", "solo"];

export const PAGINATION_SIZES = [10, 25, 50, 100];

export const DEFAULT_PAGE_SIZE = 10;

export const SORT_OPTIONS = {
  NEWEST: "newest",
  OLDEST: "oldest",
  HIGHEST_POINTS: "highest_points",
  MOST_PLAYED: "most_played",
  ALPHABETICAL: "alphabetical",
};

export const FILTER_OPTIONS = {
  STATUS: ["active", "completed", "pending", "cancelled"],
  DIFFICULTY: ["easy", "medium", "hard", "insane"],
  PLAN: ["free", "basic", "pro", "advanced"],
  ROLE: ["user", "admin"],
  PAYMENT_STATUS: ["pending", "success", "failed", "refunded"],
};

export const RATE_LIMITS = {
  AI_GENERATE: { max: 10, windowHours: 1 },
  FRIEND_REQUEST: { max: 20, windowHours: 24 },
  BATTLE_REQUEST: { max: 50, windowHours: 24 },
  CONTACT_MESSAGE: { max: 5, windowHours: 24 },
  FEEDBACK: { max: 3, windowHours: 24 },
};

export const PLAN_QUOTAS = {
  free: 0,
  basic: 2,
  pro: 4,
  advanced: 6,
};

export const ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  QUOTA_EXCEEDED: "QUOTA_EXCEEDED",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  AI_FAILED: "AI_FAILED",
  DATABASE_ERROR: "DATABASE_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

export const NOTIFICATION_TYPES = {
  FRIEND_REQUEST: "friend_request",
  FRIEND_ACCEPTED: "friend_accepted",
  BATTLE_INVITE: "battle_invite",
  BATTLE_RESULT: "battle_result",
  ACHIEVEMENT: "achievement",
  PAYMENT: "payment",
  SYSTEM: "system",
};
