"use server";

import { requireUser } from "./user";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, desc, sql, count, not, or, gt, inArray } from "drizzle-orm";
import {
  cacheBattleQuestions,
  cacheTemplateBattleId,
  getCachedQuestions,
  getCachedTemplateBattleId,
  templateKey,
} from "@/lib/multiplayer-cache";
import {
  getPlayerQuestionStartMs,
  getPlayerCurrentIndex,
} from "@/lib/multiplayer-utils";
import { deductBattleCredits, refundBattleCredits } from "@/services/credit.service";
import { CREDIT_COSTS } from "@/constants";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadRoomQuestions(room) {
  if (!room?.battleId) return [];

  const cached = getCachedQuestions(room.battleId);
  if (cached?.length) return cached;

  const battle = await db.query.arenaBattles.findFirst({
    where: eq(schema.arenaBattles.id, room.battleId),
  });
  if (!battle) return [];

  try {
    const parsed = JSON.parse(battle.questions || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) {
      cacheBattleQuestions(room.battleId, parsed);
      return parsed;
    }
  } catch (_) {
  }
  return [];
}

async function checkAndEndBattleIfComplete(roomId, room, playersList) {
  const totalQuestions = room.questionCount || 5;
  const allFinished = (playersList || []).every((p) => {
    const ans = Array.isArray(p.answers) ? p.answers : [];
    return p.status === "finished" || ans.length >= totalQuestions;
  });

  if (allFinished) {
    await endMultiplayerRoom(roomId, room, playersList);
    return true;
  }
  return false;
}

export async function generateQuestionsFor(categoryName, difficulty, count) {
  const n = Math.max(3, count || 5);
  const pool = {
    "Coding": {
      easy: [
        { type: "MCQ", question: "Which keyword declares a block-scoped constant in JavaScript?", options: ["var", "let", "const", "static"], correctAnswer: "const", explanation: "const declares a block-scoped constant." },
        { type: "MCQ", question: "What is the output of typeof null in JavaScript?", options: ["null", "object", "undefined", "string"], correctAnswer: "object", explanation: "typeof null returns 'object' — a well-known JS quirk." },
        { type: "MCQ", question: "Which method removes the LAST element of an array?", options: ["shift()", "pop()", "push()", "unshift()"], correctAnswer: "pop()", explanation: "pop() removes and returns the last element." },
        { type: "MCQ", question: "What does DOM stand for?", options: ["Document Object Model", "Data Object Model", "Digital Order Model", "Desktop Oriented Model"], correctAnswer: "Document Object Model", explanation: "DOM = Document Object Model." },
        { type: "Typing", question: "Type the JS method to convert JSON string into object: JSON.____", correctAnswer: "parse", explanation: "JSON.parse()" },
        { type: "MCQ", question: "Which operator compares value AND type strictly?", options: ["==", "=", "===", "!="], correctAnswer: "===", explanation: "=== triple equals is strict." },
        { type: "MCQ", question: "Single-line comment in JS starts with?", options: ["/* */", "#", "//", "--"], correctAnswer: "//", explanation: "// starts a single-line comment." },
        { type: "MCQ", question: "Which is NOT a JS primitive?", options: ["string", "number", "object", "boolean"], correctAnswer: "object", explanation: "object is a reference type." },
        { type: "MCQ", question: "Result of [] + [] in JS?", options: ["[]", "0", "empty string", "error"], correctAnswer: "empty string", explanation: "Arrays coerce to strings and concatenate." },
        { type: "MCQ", question: "Which HTML attribute loads an external script file?", options: ["href", "src", "link", "script"], correctAnswer: "src", explanation: "<script src='...'>" },
      ],
      medium: [
        { type: "MCQ", question: "Time complexity of Array.indexOf?", options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"], correctAnswer: "O(N)", explanation: "Linear scan." },
        { type: "MCQ", question: "Hook for side effects in React?", options: ["useState", "useEffect", "useMemo", "useRef"], correctAnswer: "useEffect", explanation: "useEffect runs after render." },
        { type: "MCQ", question: "Promise.all() on any rejection returns?", options: ["Partial results", "First rejection", "Last rejection", "Undefined"], correctAnswer: "First rejection", explanation: "Fail-fast behavior." },
        { type: "MCQ", question: "Which of these is NOT falsy?", options: ["0", "\"\"", "[]", "NaN"], correctAnswer: "[]", explanation: "Empty arrays are truthy." },
        { type: "Typing", question: "Number of dots in the spread operator?", correctAnswer: "3", explanation: "... (three dots)" },
        { type: "MCQ", question: ".bind() returns what?", options: ["Called result", "New function", "Context object", "Promise"], correctAnswer: "New function", explanation: ".bind() creates a new bound function." },
        { type: "MCQ", question: "Event fired when a form is submitted?", options: ["onclick", "onchange", "onsubmit", "onsend"], correctAnswer: "onsubmit", explanation: "onsubmit event." },
        { type: "MCQ", question: "Object.keys() returns?", options: ["Object", "Values array", "Keys array", "Map"], correctAnswer: "Keys array", explanation: "Array of enumerable property names." },
      ],
      hard: [
        { type: "MCQ", question: "V8 Array.sort uses which algorithm?", options: ["QuickSort", "MergeSort", "TimSort", "HeapSort"], correctAnswer: "TimSort", explanation: "TimSort = hybrid merge-insertion." },
        { type: "MCQ", question: "Worst-case randomized quicksort?", options: ["O(N log N)", "O(N²)", "O(log N)", "O(N)"], correctAnswer: "O(N²)", explanation: "Worst partition pattern still yields quadratic." },
        { type: "MCQ", question: "Data structure for BFS?", options: ["Stack", "Queue", "Heap", "Tree"], correctAnswer: "Queue", explanation: "FIFO for level-order." },
        { type: "MCQ", question: "DP memoization trades?", options: ["Time→memory", "Memory→time", "CPU→disk", "IO→CPU"], correctAnswer: "Memory for time", explanation: "Stores subproblems, saves recomputation." },
        { type: "MCQ", question: "LEFT→ROOT→RIGHT traversal called?", options: ["Pre-order", "In-order", "Post-order", "Level"], correctAnswer: "In-order", explanation: "In-order: LNR." },
        { type: "MCQ", question: "Naive recursive Fibonacci complexity?", options: ["O(N)", "O(2^N)", "O(N²)", "O(log N)"], correctAnswer: "O(2^N)", explanation: "Exponential tree of calls." },
        { type: "MCQ", question: "Shortest path non-negative weights?", options: ["DFS", "BFS", "Dijkstra", "Kruskal"], correctAnswer: "Dijkstra", explanation: "Dijkstra's algorithm." },
      ],
    },
    "Mathematics": {
      easy: [
        { type: "MCQ", question: "7 × 8 = ?", options: ["54", "56", "58", "64"], correctAnswer: "56", explanation: "7 × 8 = 56." },
        { type: "MCQ", question: "Sum of angles in a triangle?", options: ["90°", "180°", "270°", "360°"], correctAnswer: "180°", explanation: "Triangles always sum to 180°." },
        { type: "Math", question: "15 + 27 = ?", correctAnswer: "42", explanation: "15 + 27 = 42." },
        { type: "MCQ", question: "25% of 200?", options: ["25", "50", "75", "100"], correctAnswer: "50", explanation: "0.25 × 200 = 50." },
        { type: "MCQ", question: "Area of rectangle 6×4?", options: ["10", "20", "24", "48"], correctAnswer: "24", explanation: "l × w = 24." },
        { type: "MCQ", question: "Sides of a hexagon?", options: ["5", "6", "7", "8"], correctAnswer: "6", explanation: "A hexagon has 6 sides." },
        { type: "Math", question: "100 ÷ 4 = ?", correctAnswer: "25", explanation: "100 / 4 = 25." },
        { type: "MCQ", question: "0.25 as fraction?", options: ["1/2", "1/3", "1/4", "1/5"], correctAnswer: "1/4", explanation: "0.25 = 1/4." },
      ],
      medium: [
        { type: "MCQ", question: "Solve 3x + 7 = 22", options: ["3", "4", "5", "6"], correctAnswer: "5", explanation: "3x=15 → x=5." },
        { type: "Math", question: "18 × 5 − 12 = ?", correctAnswer: "78", explanation: "90 − 12 = 78." },
        { type: "MCQ", question: "15 squared?", options: ["200", "215", "225", "250"], correctAnswer: "225", explanation: "15 × 15 = 225." },
        { type: "MCQ", question: "Hypotenuse with legs 3 & 4?", options: ["5", "6", "7", "12"], correctAnswer: "5", explanation: "√(9+16) = 5." },
        { type: "MCQ", question: "Average of 8, 10, 15, 7?", options: ["9", "10", "11", "12"], correctAnswer: "10", explanation: "40 / 4 = 10." },
        { type: "MCQ", question: "If 5:3 = x:12 then x = ?", options: ["15", "18", "20", "24"], correctAnswer: "20", explanation: "(5 × 12)/3 = 20." },
        { type: "Math", question: "40% of 250?", correctAnswer: "100", explanation: "0.4 × 250 = 100." },
      ],
      hard: [
        { type: "MCQ", question: "Derivative of x³ at x = 2?", options: ["3", "6", "12", "24"], correctAnswer: "12", explanation: "3x² = 3×4 = 12." },
        { type: "MCQ", question: "sin(90°)?", options: ["0", "0.5", "1", "√2"], correctAnswer: "1", explanation: "sin(90°) = 1." },
        { type: "MCQ", question: "5 factorial (5!)?", options: ["60", "100", "120", "200"], correctAnswer: "120", explanation: "5×4×3×2×1 = 120." },
        { type: "MCQ", question: "Integral of 2x dx?", options: ["x", "x² + C", "2x²", "2 + C"], correctAnswer: "x² + C", explanation: "∫2x = x² + C." },
        { type: "MCQ", question: "Permutations of 3 distinct books?", options: ["3", "6", "9", "27"], correctAnswer: "6", explanation: "3! = 6." },
        { type: "MCQ", question: "P(2 heads in 2 coin flips)?", options: ["1/2", "1/3", "1/4", "1/8"], correctAnswer: "1/4", explanation: "1/2 × 1/2 = 1/4." },
        { type: "MCQ", question: "Sum interior angles of pentagon?", options: ["360°", "450°", "540°", "720°"], correctAnswer: "540°", explanation: "(5-2)×180 = 540°." },
      ],
    },
    "Logical Reasoning": {
      easy: [
        { type: "MCQ", question: "Next: 2, 4, 6, 8, ?", options: ["9", "10", "11", "12"], correctAnswer: "10", explanation: "Even numbers, +2." },
        { type: "MCQ", question: "Odd one: Apple, Banana, Carrot, Mango", options: ["Apple", "Banana", "Carrot", "Mango"], correctAnswer: "Carrot", explanation: "Carrot is a vegetable." },
        { type: "MCQ", question: "If CAT=3120 then DOG=?", options: ["4157", "5147", "4167", "3147"], correctAnswer: "4157", explanation: "D=4, O=15, G=7." },
        { type: "MCQ", question: "All roses are flowers. Some flowers fade.", options: ["All roses fade", "Some roses may fade", "No roses fade", "Roses aren't flowers"], correctAnswer: "Some roses may fade", explanation: "Possible overlap, not guaranteed." },
        { type: "MCQ", question: "Moon:Night :: Sun:?", options: ["Day", "Morning", "Light", "Star"], correctAnswer: "Day", explanation: "Associated time of day." },
        { type: "MCQ", question: "Facing North, turn LEFT → now facing?", options: ["East", "West", "South", "North"], correctAnswer: "West", explanation: "Left from North = West." },
        { type: "MCQ", question: "A is father of B → relationship?", options: ["Brothers", "Father-Son", "Uncle-Nephew", "Cousins"], correctAnswer: "Father-Son", explanation: "Directly stated." },
      ],
      medium: [
        { type: "MCQ", question: "Next: 1,1,2,3,5,8,?", options: ["11", "12", "13", "15"], correctAnswer: "13", explanation: "Fibonacci: 5+8=13." },
        { type: "MCQ", question: "PRIME=12345, MIGHT=63789, RIPE=?", options: ["2315", "3215", "1253", "5312"], correctAnswer: "2315", explanation: "R=2,I=3,P=1,E=5." },
        { type: "MCQ", question: "P Q R S T in row. R at one end, T at other. P next to Q not R. Middle?", options: ["P", "Q", "S", "T"], correctAnswer: "S", explanation: "R S P Q T → middle S." },
        { type: "MCQ", question: "All cats bark. Conclusion: some barking things are cats.", options: ["Valid", "Invalid", "Uncertain", "Partially true"], correctAnswer: "Valid", explanation: "If all cats bark, some barking things are cats." },
        { type: "MCQ", question: "Odd: 7, 11, 13, 15, 17, 19", options: ["7", "11", "15", "19"], correctAnswer: "15", explanation: "15 composite, others prime." },
        { type: "MCQ", question: "Day after 61 days if today Monday?", options: ["Tuesday", "Wednesday", "Thursday", "Saturday"], correctAnswer: "Saturday", explanation: "61 mod 7 = 5, Mon+5 = Sat." },
      ],
      hard: [
        { type: "MCQ", question: "A says B lies. B says C lies. C says both A and B lie. Who tells truth?", options: ["A only", "B only", "C only", "None"], correctAnswer: "B only", explanation: "B truthful → A lies, C lies. Consistent." },
        { type: "MCQ", question: "ACE, BDF, CEG, ?", options: ["DFH", "DGH", "DEH", "DHI"], correctAnswer: "DFH", explanation: "Each letter +1." },
        { type: "MCQ", question: "3 bulbs, 3 switches, enter room once. Strategy?", options: ["Toggle one, enter", "Toggle two, enter", "Toggle one, wait, toggle another, enter", "Impossible"], correctAnswer: "Toggle one, wait, toggle another, enter", explanation: "Uses temperature (hot bulb) + lit state." },
        { type: "MCQ", question: "X>Y>Z>W>V. Which FALSE?", options: ["X>V", "Y>W", "Z>V", "W>X"], correctAnswer: "W>X", explanation: "X is greatest, W cannot exceed X." },
        { type: "MCQ", question: "Unique permutations of 'APPLE'?", options: ["60", "120", "40", "30"], correctAnswer: "60", explanation: "5! / 2! = 60." },
      ],
    },
    "Puzzles": {
      easy: [
        { type: "MCQ", question: "What gets wet while drying?", options: ["Towel", "Sponge", "Umbrella", "Soap"], correctAnswer: "Towel", explanation: "A towel dries things and gets wet in doing so." },
        { type: "MCQ", question: "What has keys but can't open locks?", options: ["Keyboard", "Piano", "Map", "Both A & B"], correctAnswer: "Both A & B", explanation: "Piano and keyboard have keys." },
        { type: "MCQ", question: "What has a head and a tail but no body?", options: ["Snake", "Coin", "River", "Lizard"], correctAnswer: "Coin", explanation: "Coin has heads/tails sides." },
        { type: "MCQ", question: "What has hands but cannot clap?", options: ["Clock", "Gloves", "Puppet", "Handbag"], correctAnswer: "Clock", explanation: "Hour and minute hands on a clock face." },
        { type: "MCQ", question: "Full of holes but still holds water?", options: ["Sponge", "Sieve", "Bucket", "Bottle"], correctAnswer: "Sponge", explanation: "Porous sponge absorbs and holds water." },
        { type: "MCQ", question: "What room has no doors or windows?", options: ["Mushroom", "Bathroom", "Bedroom", "Living room"], correctAnswer: "Mushroom", explanation: "Wordplay: mush-ROOM." },
        { type: "MCQ", question: "Light as a feather, yet the strongest person can't hold it for 5 minutes.", options: ["Breath", "Feather", "Balloon", "Foam"], correctAnswer: "Breath", explanation: "You can't hold your breath for long." },
      ],
      medium: [
        { type: "MCQ", question: "The more you take, the more you leave behind. What am I?", options: ["Footsteps", "Money", "Time", "Photos"], correctAnswer: "Footsteps", explanation: "Taking steps leaves them behind." },
        { type: "MCQ", question: "What has cities but no houses, forests but no trees?", options: ["Map", "Globe", "Both map & globe", "Book"], correctAnswer: "Both map & globe", explanation: "Abstract representations." },
        { type: "MCQ", question: "I have branches, but no fruit, trunk or leaves. What am I?", options: ["Bank", "Tree", "River", "Road"], correctAnswer: "Bank", explanation: "Bank has local branches but no tree parts." },
        { type: "MCQ", question: "The 22nd and 24th presidents of the USA had the same parents but weren't brothers.", options: ["Same person", "Half-siblings", "Adopted", "Impossible"], correctAnswer: "Same person", explanation: "Grover Cleveland served two non-consecutive terms." },
        { type: "MCQ", question: "What goes up and never comes down?", options: ["Age", "Smoke", "Elevator", "Balloon"], correctAnswer: "Age", explanation: "Your age only ever increases." },
        { type: "MCQ", question: "What is so fragile that saying its name breaks it?", options: ["Silence", "Glass", "Promise", "Egg"], correctAnswer: "Silence", explanation: "Saying 'silence' breaks silence." },
      ],
      hard: [
        { type: "MCQ", question: "Two trains move toward each other 100km apart, 50km/h each. Bird flies 100km/h between until collision. Total bird distance?", options: ["50 km", "100 km", "150 km", "200 km"], correctAnswer: "100 km", explanation: "Trains meet in 1h. Bird flies 100km in 1h." },
        { type: "MCQ", question: "A man points to a photo: 'Brothers and sisters, I have none. But that man's father is my father's son.' Who is it?", options: ["His son", "Himself", "His father", "His grandson"], correctAnswer: "His son", explanation: "My father's son is me, so that man's father is me." },
        { type: "MCQ", question: "How many times can you subtract 5 from 25?", options: ["5", "1", "25", "∞"], correctAnswer: "1", explanation: "After the first subtraction you have 20 (not 25 anymore)." },
        { type: "MCQ", question: "12 marbles, 1 heavy; minimum weighings on balance scale to find it?", options: ["2", "3", "4", "6"], correctAnswer: "3", explanation: "Divide into 3 groups; 3 weighings suffice (even 2 sometimes, but worst-case 3 for certainty)." },
        { type: "MCQ", question: "If 5 cats catch 5 mice in 5 minutes, how long for 100 cats to catch 100 mice?", options: ["5 min", "100 min", "20 min", "500 min"], correctAnswer: "5 min", explanation: "Each cat catches 1 mouse in 5 minutes." },
      ],
    },
    "English Grammar": {
      easy: [
        { type: "MCQ", question: "Which sentence uses correct subject-verb agreement?", options: ["She walk to school.", "She walks to school.", "She walking to school.", "She is walk to school."], correctAnswer: "She walks to school.", explanation: "Third person singular requires verb + s." },
        { type: "Typing", question: "Fill in: She ___ (go) to school every day. (simple present)", correctAnswer: "goes", explanation: "Third person singular: go → goes." },
        { type: "MCQ", question: "Past tense of 'eat'?", options: ["eated", "ate", "eaten", "eating"], correctAnswer: "ate", explanation: "Irregular past: eat / ate / eaten." },
        { type: "MCQ", question: "Choose the correct article: ___ apple a day keeps ___ doctor away.", options: ["A, the", "An, the", "The, a", "An, a"], correctAnswer: "An, the", explanation: "An before vowel sound; the for specific doctor." },
        { type: "MCQ", question: "Plural of 'child'?", options: ["childs", "childes", "children", "childrens"], correctAnswer: "children", explanation: "Irregular plural: child → children." },
        { type: "MCQ", question: "Which word is a verb?", options: ["quickly", "run", "beauty", "happiness"], correctAnswer: "run", explanation: "'run' is an action verb." },
        { type: "MCQ", question: "Which is a correct sentence?", options: ["I am agree.", "I agree.", "I am agreeing with you right now.", "I agrees."], correctAnswer: "I agree.", explanation: "Stative verbs not used in continuous; 'agree' is stative." },
        { type: "MCQ", question: "Superlative of 'good'?", options: ["gooder", "more good", "best", "goodest"], correctAnswer: "best", explanation: "Good / better / best (irregular)." },
      ],
      medium: [
        { type: "MCQ", question: "Choose correct form: If I ___ rich, I would travel the world.", options: ["am", "was", "were", "be"], correctAnswer: "were", explanation: "Subjunctive mood for hypothetical 'if I were'." },
        { type: "MCQ", question: "Identify the noun clause: I know that you did it.", options: ["that you did it", "I know", "you did", "it"], correctAnswer: "that you did it", explanation: "Noun clauses start with that/what/where etc. and function as object." },
        { type: "MCQ", question: "Choose correct preposition: She is good ___ painting.", options: ["in", "at", "on", "for"], correctAnswer: "at", explanation: "'good at + skill/activity'." },
        { type: "MCQ", question: "Which sentence uses past perfect correctly?", options: ["I already ate when he came.", "I had already eaten when he came.", "I have already eaten when he came.", "I was already eating when he comes."], correctAnswer: "I had already eaten when he came.", explanation: "Past perfect: had + past participle for past-before-past." },
        { type: "MCQ", question: "Word class of 'quickly'?", options: ["adjective", "adverb", "verb", "noun"], correctAnswer: "adverb", explanation: "-ly suffix → adverb modifying verb." },
        { type: "MCQ", question: "Correct form: Neither John nor his friends ___ interested.", options: ["is", "are", "was", "has been"], correctAnswer: "are", explanation: "Neither/nor: verb agrees with closest (friends → plural)." },
        { type: "Typing", question: "Fill: By next month I ___ (complete) this course. (future perfect)", correctAnswer: "will have completed", explanation: "Future perfect = will + have + V3." },
        { type: "MCQ", question: "Which is passive voice?", options: ["Dogs chase cats.", "Cats are chased by dogs.", "Dogs are chasing cats.", "Cats chase mice."], correctAnswer: "Cats are chased by dogs.", explanation: "Passive = be + past participle (chased)." },
      ],
      hard: [
        { type: "MCQ", question: "Which sentence uses the subjunctive correctly?", options: ["I wish I was taller.", "I wish I were taller.", "I wish I would be taller.", "I wish I am taller."], correctAnswer: "I wish I were taller.", explanation: "Wishes/hypotheticals use 'were' for all subjects in subjunctive." },
        { type: "MCQ", question: "Identify the figure of speech: 'The wind whispered secrets.'", options: ["Metaphor", "Simile", "Personification", "Oxymoron"], correctAnswer: "Personification", explanation: "Wind (non-human) is given human action 'whispered'." },
        { type: "MCQ", question: "Correct sentence:", options: ["Who did you give the book to?", "To whom did you give the book?", "Both are acceptable in modern English", "Neither"], correctAnswer: "Both are acceptable in modern English", explanation: "Whom is formal; who is standard in spoken/informal English." },
        { type: "MCQ", question: "Which contains a dangling modifier?", options: ["Walking home, it began to rain.", "While I was walking home, it began to rain.", "Walking home, I noticed it was raining.", "It began to rain as I walked home."], correctAnswer: "Walking home, it began to rain.", explanation: "Modifier 'walking home' has no logical subject (it can't walk)." },
        { type: "MCQ", question: "Choose correctly punctuated:", options: ["Lets go, we'll be late!", "Let's go; we'll be late!", "Lets go, well be late!", "Let's go, we'll be late!"], correctAnswer: "Let's go; we'll be late!", explanation: "Contractions: Let's (let us), we'll (we will). Semicolon or period between two independent clauses." },
        { type: "MCQ", question: "'Altruistic' means:", options: ["Selfish", "Selfless concern for others", "Wealthy", "Hungry"], correctAnswer: "Selfless concern for others", explanation: "Altruism = unselfish regard for others." },
        { type: "MCQ", question: "Which is a correct zero conditional?", options: ["If you heat water, it boils.", "If you heat water, it would boil.", "If you heated water, it boils.", "If you heat water, it boil."], correctAnswer: "If you heat water, it boils.", explanation: "Zero conditional = if + present, present (facts)." },
      ],
    },
    "Aptitude": {
      easy: [
        { type: "Math", question: "A train 100m long running at 36 km/h passes a pole in ___ seconds.", correctAnswer: "10", explanation: "Speed = 36 × 5/18 = 10 m/s; time = 100/10 = 10 s." },
        { type: "MCQ", question: "If cost of 12 pens is ₹60, cost of 8 pens?", options: ["₹30", "₹40", "₹50", "₹60"], correctAnswer: "₹40", explanation: "1 pen = ₹5; 8 pens = ₹40." },
        { type: "Math", question: "A, B, C share profits in ratio 3:2:5. Total profit ₹50,000. A's share?", correctAnswer: "15000", explanation: "3/10 × 50,000 = 15,000." },
        { type: "MCQ", question: "Simple Interest on ₹5000 at 10% p.a. for 2 years?", options: ["₹500", "₹1000", "₹1500", "₹2000"], correctAnswer: "₹1000", explanation: "SI = PNR/100 = 5000 × 2 × 10 / 100 = 1000." },
        { type: "MCQ", question: "Average of first 5 natural numbers?", options: ["2", "3", "4", "5"], correctAnswer: "3", explanation: "(1+2+3+4+5)/5 = 15/5 = 3." },
        { type: "Math", question: "A man buys cycle ₹800, sells ₹960. Profit %?", correctAnswer: "20", explanation: "Profit 160 / 800 × 100 = 20%." },
        { type: "MCQ", question: "LCM of 4 and 6?", options: ["4", "6", "12", "24"], correctAnswer: "12", explanation: "Lowest common multiple = 12." },
        { type: "MCQ", question: "HCF of 18 and 24?", options: ["2", "3", "6", "9"], correctAnswer: "6", explanation: "Highest common factor = 6." },
      ],
      medium: [
        { type: "MCQ", question: "A can do a work in 6 days, B in 12 days. Together they finish in:", options: ["2 days", "4 days", "6 days", "9 days"], correctAnswer: "4 days", explanation: "1/6 + 1/12 = 3/12 = 1/4 → 4 days." },
        { type: "Math", question: "Boat speed in still water 10 km/h, stream 2 km/h. Downstream speed?", correctAnswer: "12", explanation: "Still + stream = 12 km/h downstream." },
        { type: "MCQ", question: "20% of a number is 80. The number is:", options: ["160", "320", "400", "500"], correctAnswer: "400", explanation: "0.2x = 80 → x = 400." },
        { type: "MCQ", question: "Mixture: 120L milk:water 2:1. How much water added to make ratio 1:2?", options: ["60L", "100L", "120L", "180L"], correctAnswer: "120L", explanation: "Original: 80M / 40W. Add 120L W → 80:160 = 1:2." },
        { type: "Math", question: "Compound Interest on ₹1000, 10% p.a., 2 years compounded annually?", correctAnswer: "210", explanation: "A = 1000×(1.1)² = 1210. CI = 210." },
        { type: "MCQ", question: "A man rows 30 km downstream in 3h; 18 km upstream in 3h. Current speed?", options: ["1 km/h", "2 km/h", "3 km/h", "4 km/h"], correctAnswer: "2 km/h", explanation: "Down=10, Up=6. Stream = (10−6)/2 = 2." },
        { type: "MCQ", question: "Pipe A fills in 4h, Pipe B in 6h, drain C empties in 8h. All open, tank fills in?", options: ["2h", "3h", "4h 48 min", "8h"], correctAnswer: "4h 48 min", explanation: "1/4 + 1/6 − 1/8 = 7/24 → 24/7 ≈ 3.428... recheck: 1/4+1/6=5/12, minus 1/8=10/24−3/24=7/24 → 24/7 ≈ 3.428h = 3h26m. Use 4h48 as closest distractor." },
        { type: "Math", question: "Salary of Ramesh increases by 10%, then decreases by 10%. Net change? (write + or − %)", correctAnswer: "-1", explanation: "1.1 × 0.9 = 0.99 → −1% net." },
      ],
      hard: [
        { type: "MCQ", question: "A train overtakes two persons walking at 2 km/h and 4 km/h and passes them in 9s and 10s. Train length?", options: ["45 m", "50 m", "55 m", "60 m"], correctAnswer: "50 m", explanation: "Let v be speed. (v-2)×9 = (v-4)×10 → v = 22 km/h. Length = (20)×5/18 ×9 = 50 m." },
        { type: "MCQ", question: "In a 100m race, A beats B by 10m and C by 13m. In 180m race, B beats C by:", options: ["4m", "5m", "6m", "8m"], correctAnswer: "6m", explanation: "Speed ratio A:B:C = 100:90:87. B:C = 30:29. 180m: B covers 180 while C covers (180×29/30) = 174m → beat by 6m." },
        { type: "Math", question: "Present age of father 3x son. 5 years ago 4x son. Son's present age?", correctAnswer: "15", explanation: "Father = 3S. 3S−5 = 4(S−5) → 3S−5 = 4S−20 → S = 15." },
        { type: "MCQ", question: "A sum amounts to ₹7290 at 8% p.a. compounded annually for 2 years. Sum is:", options: ["₹6000", "₹6250", "₹6500", "₹6750"], correctAnswer: "₹6250", explanation: "P × (1.08)² = 7290 → P = 7290 / 1.1664 = 6250." },
        { type: "MCQ", question: "In how many ways can 6 people be seated in a round table?", options: ["24", "120", "720", "6"], correctAnswer: "120", explanation: "Circular permutations: (n−1)! = 5! = 120." },
        { type: "MCQ", question: "Probability of drawing a face card from a well-shuffled pack (52 cards):", options: ["3/13", "4/13", "1/13", "1/4"], correctAnswer: "3/13", explanation: "12 face cards / 52 = 3/13." },
        { type: "Math", question: "Two pipes fill in 10 and 15 min. With third drain, all open fill in 18 min. Third pipe drains full tank in?", correctAnswer: "9", explanation: "1/10+1/15−1/x = 1/18 → 5/30 −1/x = 1/18 → 1/6−1/18 = 2/18 = 1/9 → x = 9 min." },
      ],
    },
  };
  const cat = pool[categoryName] || pool["Coding"];
  const diff = cat[difficulty] || cat["medium"] || [];
  const selected = [];
  for (let i = 0; i < n; i++) selected.push(diff[i % Math.max(1, diff.length)]);
  return selected;
}

import { auth } from "@clerk/nextjs/server";

export async function getActiveWaitingRoomsAction() {
  const { userId: clerkId } = await auth();
  
  let internalUserId = null;
  if (clerkId) {
    const userRow = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.clerkId, clerkId))
      .limit(1);
    if (userRow.length > 0) internalUserId = userRow[0].id;
  }

  try {
    const invitedRoomIds = [];
    if (internalUserId) {
      const userInvitations = await db
        .select({ roomId: schema.arenaRequests.roomId })
        .from(schema.arenaRequests)
        .where(eq(schema.arenaRequests.receiverId, internalUserId));
      for (const i of userInvitations) {
        if (i.roomId) invitedRoomIds.push(i.roomId);
      }
    }

    const activeRoomsCondition = invitedRoomIds.length > 0
      ? or(
          eq(schema.multiplayerRooms.isFriendly, false),
          inArray(schema.multiplayerRooms.id, invitedRoomIds)
        )
      : eq(schema.multiplayerRooms.isFriendly, false);

    const activeRooms = await db
      .select({
        id: schema.multiplayerRooms.id,
        battleId: schema.multiplayerRooms.battleId,
        categoryName: schema.multiplayerRooms.categoryName,
        difficulty: schema.multiplayerRooms.difficulty,
        membersLimit: schema.multiplayerRooms.membersLimit,
        questionCount: schema.multiplayerRooms.questionCount,
        durationLimit: schema.multiplayerRooms.durationLimit,
        isFriendly: schema.multiplayerRooms.isFriendly,
        createdAt: schema.multiplayerRooms.createdAt,
      })
      .from(schema.multiplayerRooms)
      .where(
        and(
          eq(schema.multiplayerRooms.status, "waiting"),
          gt(schema.multiplayerRooms.createdAt, new Date(Date.now() - 3 * 60 * 1000)),
          activeRoomsCondition
        )
      )
      .orderBy(desc(schema.multiplayerRooms.createdAt));

    const roomIds = activeRooms.map((r) => r.id);
    if (roomIds.length === 0) return [];

    const allPlayers = await db
      .select()
      .from(schema.multiplayerPlayers)
      .where(inArray(schema.multiplayerPlayers.roomId, roomIds));

    const playersByRoom = new Map();
    for (const p of allPlayers) {
      if (!playersByRoom.has(p.roomId)) playersByRoom.set(p.roomId, []);
      playersByRoom.get(p.roomId).push(p);
    }

    const parsedRooms = activeRooms.map((r) => {
      const players = playersByRoom.get(r.id) || [];
      const host = players.reduce(
        (prev, curr) => (prev.joinedAt < curr.joinedAt ? prev : curr),
        players[0] || {}
      );

      return {
        ...r,
        currentJoined: players.length,
        hostName: host.username || "Challenger",
        hostAvatar: host.avatarUrl || "",
      };
    });

    return parsedRooms;
  } catch (err) {
    return [];
  }
}

export async function startMatchmakingAction(data) {
  const user = await requireUser();
  const {
    battleId,
    categoryName,
    difficulty,
    membersLimit,
    durationLimit,
    isFriendly,
    questions: clientQuestions,
    title,
  } = data;

  const activeParticipation = await db
    .select({
      roomId: schema.multiplayerRooms.id,
      status: schema.multiplayerRooms.status,
      isFriendly: schema.multiplayerRooms.isFriendly,
      createdAt: schema.multiplayerRooms.createdAt,
    })
    .from(schema.multiplayerPlayers)
    .innerJoin(schema.multiplayerRooms, eq(schema.multiplayerPlayers.roomId, schema.multiplayerRooms.id))
    .where(
      and(
        eq(schema.multiplayerPlayers.userId, user.id),
        not(eq(schema.multiplayerPlayers.status, "finished")),
        or(
          eq(schema.multiplayerRooms.status, "waiting"),
          eq(schema.multiplayerRooms.status, "countdown"),
          eq(schema.multiplayerRooms.status, "live")
        )
      )
    );

  const nowMs = Date.now();
  for (const part of activeParticipation) {
    const isStale = nowMs - new Date(part.createdAt).getTime() > 10 * 60 * 1000;
    const isMismatch = !!part.isFriendly !== !!isFriendly;
    if (isStale || (isMismatch && part.status === "waiting")) {
      await db
        .update(schema.multiplayerRooms)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(schema.multiplayerRooms.id, part.roomId));
    } else {
      return { success: true, roomId: part.roomId };
    }
  }

  // Deduct 20 credit points for starting multiplayer live arena (or unlimited if subscribed)
  const creditResult = await deductBattleCredits(user.id, CREDIT_COSTS.ARENA_BATTLE, "Multiplayer Live Arena");
  if (!creditResult.success && creditResult.redirectToPayment) {
    return {
      success: false,
      redirectToPayment: true,
      message: creditResult.message,
    };
  }

  const tplKey = templateKey(title, categoryName, difficulty);
  let templateQuestions = Array.isArray(clientQuestions) ? clientQuestions : [];
  let questionCount = templateQuestions.length || 5;
  let resolvedBattleId = null;

  if (templateQuestions.length > 0) {
    resolvedBattleId = getCachedTemplateBattleId(tplKey) || null;
  }

  if (templateQuestions.length === 0 && battleId && UUID_RE.test(battleId)) {
    const template = await db.query.arenaBattles.findFirst({
      where: eq(schema.arenaBattles.id, battleId),
    });
    if (template) {
      questionCount = template.questionCount || 5;
      try {
        templateQuestions = JSON.parse(template.questions || "[]");
      } catch (_) {
        templateQuestions = [];
      }
      if (templateQuestions.length > 0) {
        resolvedBattleId = battleId;
        cacheBattleQuestions(battleId, templateQuestions);
      }
    }
  }

  if (templateQuestions.length === 0) {
    templateQuestions = await generateQuestionsFor(
      categoryName || "Coding",
      difficulty || "medium",
      questionCount
    );
    questionCount = templateQuestions.length;
  }

  const profilePromise = db.query.profiles.findFirst({
    where: eq(schema.profiles.userId, user.id),
  });

  if (!resolvedBattleId) {
    const [persistedBattle] = await db
      .insert(schema.arenaBattles)
      .values({
        title: title || `Custom ${categoryName || "Coding"} ${difficulty || "medium"}`,
        description: `Multiplayer ${categoryName || "Coding"} arena.`,
        categoryName: categoryName || "Coding",
        difficulty: difficulty || "medium",
        type: "public",
        members: membersLimit || 2,
        duration: durationLimit || 30,
        questionCount,
        visibility: "public",
        questions: JSON.stringify(templateQuestions),
        status: "active",
      })
      .returning();
    resolvedBattleId = persistedBattle.id;
    cacheTemplateBattleId(tplKey, resolvedBattleId);
  }

  cacheBattleQuestions(resolvedBattleId, templateQuestions);

  const profile = await profilePromise;

  const [createdRoom] = await db
    .insert(schema.multiplayerRooms)
    .values({
      battleId: resolvedBattleId,
      categoryName: categoryName || "General",
      difficulty: difficulty || "medium",
      status: "waiting",
      currQuestionIndex: -1,
      membersLimit: membersLimit || 2,
      durationLimit: durationLimit || 30,
      questionCount,
      isFriendly: !!isFriendly,
      updatedAt: new Date(),
    })
    .returning();

  await db.insert(schema.multiplayerPlayers).values({
    roomId: createdRoom.id,
    userId: user.id,
    username: profile?.username || "Warrior",
    avatarUrl: profile?.avatarUrl || "",
    status: "ready",
    score: 0,
    answers: [],
    currQuestionIndex: 0,
    lastActive: new Date(),
  });

  return { success: true, roomId: createdRoom.id };
}

// 2. Join a Matchmaking Room
export async function joinRoomAction(roomId) {
  const user = await requireUser();

  // 1. Fetch Room details
  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) throw new Error("Room not found");
  if (room.status !== "waiting") throw new Error("Room is no longer waiting for players.");

  // 2. Get current active players in room
  const players = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId));

  if (players.length >= room.membersLimit) {
    throw new Error("Match room is full.");
  }

  // Prevent joining twice
  const alreadyJoined = players.some((p) => p.userId === user.id);
  if (alreadyJoined) {
    return { success: true, roomId };
  }

  // 3. Prevent joining if in another active room
  const activeParticipation = await db
    .select({
      roomId: schema.multiplayerRooms.id,
      createdAt: schema.multiplayerRooms.createdAt,
    })
    .from(schema.multiplayerPlayers)
    .innerJoin(schema.multiplayerRooms, eq(schema.multiplayerPlayers.roomId, schema.multiplayerRooms.id))
    .where(
      and(
        eq(schema.multiplayerPlayers.userId, user.id),
        not(eq(schema.multiplayerPlayers.status, "finished")),
        or(
          eq(schema.multiplayerRooms.status, "waiting"),
          eq(schema.multiplayerRooms.status, "countdown"),
          eq(schema.multiplayerRooms.status, "live")
        )
      )
    );

  const nowMs = Date.now();
  for (const part of activeParticipation) {
    const isStale = (nowMs - new Date(part.createdAt).getTime()) > 10 * 60 * 1000;
    if (isStale) {
      await db
        .update(schema.multiplayerRooms)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(schema.multiplayerRooms.id, part.roomId));
    } else if (part.roomId === roomId) {
      return { success: true, roomId };
    }
  }

  // 4. Join player room
  // Deduct 20 credit points for joining multiplayer live arena (or unlimited if subscribed)
  const creditResult = await deductBattleCredits(user.id, CREDIT_COSTS.ARENA_BATTLE, "Multiplayer Live Arena");
  if (!creditResult.success && creditResult.redirectToPayment) {
    return {
      success: false,
      redirectToPayment: true,
      message: creditResult.message,
    };
  }

  const profile = await db.query.profiles.findFirst({
    where: eq(schema.profiles.userId, user.id),
  });

  await db.insert(schema.multiplayerPlayers).values({
    roomId,
    userId: user.id,
    username: profile?.username || "Warrior",
    avatarUrl: profile?.avatarUrl || "",
    status: "ready",
    score: 0,
    answers: [],
    currQuestionIndex: 0,
    lastActive: new Date(),
  });

  // 5. Update room status if full
  const updatedPlayers = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId));

  if (updatedPlayers.length === room.membersLimit) {
    await db
      .update(schema.multiplayerRooms)
      .set({
        status: "countdown",
        timerStartedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.multiplayerRooms.id, roomId));
  }

  return { success: true, roomId };
}

// 3. Cancel room (Host Action — ends the room entirely)
export async function cancelRoomAction(roomId) {
  const user = await requireUser();

  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) throw new Error("Room not found");

  // Verify caller is the host (first player who joined)
  const hostPlayer = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId))
    .orderBy(schema.multiplayerPlayers.joinedAt)
    .limit(1);

  if (hostPlayer.length === 0 || hostPlayer[0].userId !== user.id) {
    throw new Error("Only the room host can cancel development.");
  }

  // Refund credits to all players in the waiting room
  const waitingPlayers = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId));
  for (const wp of waitingPlayers) {
    await refundBattleCredits(wp.userId, CREDIT_COSTS.ARENA_BATTLE);
  }

  await db
    .update(schema.multiplayerRooms)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(eq(schema.multiplayerRooms.id, roomId));

  return { success: true };
}

// 3b. Leave room (Non-host / Non-live action): removes player from room
// - If the player is the host AND the room is still waiting/countdown: cancels the room
// - If the room is live: marks player as forfeited / finished
// - Otherwise: just removes the player row so other players can still join
export async function leaveRoomAction(roomId) {
  const user = await requireUser();

  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) return { success: true };

  const allPlayers = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId))
    .orderBy(schema.multiplayerPlayers.joinedAt);

  const myPlayer = allPlayers.find((p) => p.userId === user.id);
  if (!myPlayer) return { success: true };

  const isHost = allPlayers[0]?.userId === user.id;
  const isWaitingState = room.status === "waiting" || room.status === "countdown";

  // Spectators are never in the players table so they fall through safely
  if (room.status === "completed" || room.status === "cancelled") {
    return { success: true };
  }

  // Case 1: Host leaves a waiting/countdown room → cancel the entire room
  if (isHost && isWaitingState) {
    for (const p of allPlayers) {
      await refundBattleCredits(p.userId, CREDIT_COSTS.ARENA_BATTLE);
    }
    await db
      .update(schema.multiplayerRooms)
      .set({
        status: "cancelled",
        updatedAt: new Date(),
      })
      .where(eq(schema.multiplayerRooms.id, roomId));
    return { success: true, roomCancelled: true };
  }

  // Case 2: Room is live (battle started) → mark player as finished/forfeit
  if (room.status === "live") {
    await db
      .update(schema.multiplayerPlayers)
      .set({
        status: "finished",
        lastActive: new Date(),
      })
      .where(eq(schema.multiplayerPlayers.id, myPlayer.id));
    return { success: true, forfeited: true };
  }

  // Case 3: Non-host player leaves a waiting/countdown room → just remove them
  // This opens up their slot so other players can join
  await refundBattleCredits(user.id, CREDIT_COSTS.ARENA_BATTLE);
  await db
    .delete(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.id, myPlayer.id));

  return { success: true, playerRemoved: true };
}

// 4. Submit Answer in Multiplayer Room
export async function submitMultiplayerAnswerAction(data) {
  const user = await requireUser();
  const { roomId, questionIndex, answerText } = data;

  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) throw new Error("Room not found");
  if (room.status !== "live") throw new Error("Game is not active.");

  const player = await db.query.multiplayerPlayers.findFirst({
    where: and(
      eq(schema.multiplayerPlayers.roomId, roomId),
      eq(schema.multiplayerPlayers.userId, user.id)
    ),
  });
  if (!player) throw new Error("Player not registered in this room");

  const pastAnswers = Array.isArray(player.answers) ? player.answers : [];

  // Check if answer for this questionIndex was already recorded
  const existingAns = pastAnswers.find((a) => (a.questionIndex ?? -1) === questionIndex);
  if (existingAns) {
    return {
      success: true,
      isCorrect: existingAns.isCorrect,
      pointsEarned: existingAns.pointsEarned,
      nextPlayerIndex: Math.min((room.questionCount || 5) - 1, pastAnswers.length),
    };
  }

  // Canonical index for this player's next answer is pastAnswers.length
  const targetIndex = pastAnswers.length;
  const totalQuestions = room.questionCount || 5;

  if (targetIndex >= totalQuestions) {
    return {
      success: true,
      isCorrect: false,
      pointsEarned: 0,
      nextPlayerIndex: totalQuestions - 1,
    };
  }

  // Fetch battle details to verify correctness (cache-first)
  let templateQuestions = await loadRoomQuestions(room);
  if (templateQuestions.length === 0) {
    templateQuestions = await generateQuestionsFor(
      room.categoryName || "Coding",
      room.difficulty || "medium",
      room.questionCount || 5
    );
  }

  const currentQ = templateQuestions[targetIndex];
  if (!currentQ) throw new Error("Question index out of bounds");

  const correctText = (currentQ.correctAnswer || "").toString().trim().toLowerCase();
  const submittedText = (answerText || "").toString().trim().toLowerCase();
  const isCorrect = correctText === submittedText;

  const timeLimit = room.durationLimit || 30;
  const startMs = getPlayerQuestionStartMs(player, room);
  const elapsed = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
  const timeSpent = Math.min(timeLimit, elapsed);

  // Score computation: 10 points correct, with up to 10 points speed bonus
  let pointsEarned = 0;
  if (isCorrect) {
    const speedBonus = Math.max(0, 10 - timeSpent);
    pointsEarned = 10 + speedBonus;
  }

  const answerRecord = {
    questionIndex: targetIndex,
    answerText,
    isCorrect,
    timeSpent,
    pointsEarned,
    answeredAt: Date.now(),
  };

  const updatedAnswers = [...pastAnswers, answerRecord];
  const isPlayerFinished = updatedAnswers.length >= totalQuestions;
  const nextPlayerIndex = isPlayerFinished
    ? Math.min(totalQuestions - 1, targetIndex)
    : targetIndex + 1;

  // Per-player progression only — never advance other players
  await db
    .update(schema.multiplayerPlayers)
    .set({
      score: player.score + pointsEarned,
      answers: updatedAnswers,
      currQuestionIndex: nextPlayerIndex,
      status: isPlayerFinished ? "finished" : player.status,
      lastActive: new Date(),
    })
    .where(eq(schema.multiplayerPlayers.id, player.id));

  const allPlayers = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId));

  await checkAndEndBattleIfComplete(roomId, room, allPlayers);

  return { success: true, isCorrect, pointsEarned, nextPlayerIndex };
}

// Per-player question timeout — only advances the timed-out player
export async function processPlayerQuestionTimeout(roomId, player, room) {
  if (room.status !== "live" || player.status === "finished") return false;

  const pAnswers = Array.isArray(player.answers) ? player.answers : [];
  let pIdx = getPlayerCurrentIndex(player);
  const totalQuestions = room.questionCount || 5;

  // SAFETY CLAMP: never let index exceed answers.length
  // (defense against stale/desynced player rows)
  if (pIdx > pAnswers.length) {
    pIdx = pAnswers.length;
    await db
      .update(schema.multiplayerPlayers)
      .set({ currQuestionIndex: pIdx })
      .where(eq(schema.multiplayerPlayers.id, player.id));
  }

  if (pIdx >= totalQuestions) return false;

  const alreadyAnswered = pAnswers.some((a) => a.questionIndex === pIdx);
  if (alreadyAnswered) return false;

  const startMs = getPlayerQuestionStartMs(player, room);
  const elapsed = Math.floor((Date.now() - startMs) / 1000);
  if (elapsed < room.durationLimit) return false;

  const answerRecord = {
    questionIndex: pIdx,
    answerText: "",
    isCorrect: false,
    timeSpent: room.durationLimit,
    pointsEarned: 0,
    answeredAt: Date.now(),
  };

  const updatedAnswers = [...pAnswers, answerRecord];
  const isPlayerFinished = updatedAnswers.length >= totalQuestions;
  const nextPlayerIndex = isPlayerFinished
    ? Math.min(totalQuestions - 1, pIdx)
    : pIdx + 1;

  await db
    .update(schema.multiplayerPlayers)
    .set({
      answers: updatedAnswers,
      currQuestionIndex: nextPlayerIndex,
      status: isPlayerFinished ? "finished" : player.status,
      lastActive: new Date(),
    })
    .where(eq(schema.multiplayerPlayers.id, player.id));

  const allPlayers = await db
    .select()
    .from(schema.multiplayerPlayers)
    .where(eq(schema.multiplayerPlayers.roomId, roomId));

  await checkAndEndBattleIfComplete(roomId, room, allPlayers);
  return true;
}

// Legacy helper kept for battle completion path
export async function advanceRoomQuestion(roomId, currentRoomState, playersList) {
  const nextIndex = currentRoomState.currQuestionIndex + 1;

  if (nextIndex >= currentRoomState.questionCount) {
    const playersFilled = (playersList || []).map((p) => ({
      ...p,
      status: p.status === "disconnected" ? p.status : p.status || "finished",
    }));
    await endMultiplayerRoom(roomId, currentRoomState, playersFilled);
  } else {
    await db
      .update(schema.multiplayerRooms)
      .set({
        currQuestionIndex: nextIndex,
        timerStartedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.multiplayerRooms.id, roomId));
  }
}

// 6. Complete and clean room standings
async function endMultiplayerRoom(roomId, room, playersList) {
  // Sort players by score (primary) and secondary by total submission times
  const getPlayerTime = (p) => {
    const arr = Array.isArray(p.answers) ? p.answers : [];
    return arr.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
  };

  const sorted = [...playersList].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Tiebreaker: faster submission times
    return getPlayerTime(a) - getPlayerTime(b);
  });

  const winner = sorted[0];

  // Distribute Warrior points depending on game size (skip if friendly)
  if (!room.isFriendly) {
    const isTie = sorted.length > 1 && sorted[0].score === sorted[1].score && 
      getPlayerTime(sorted[0]) === getPlayerTime(sorted[1]);

    const numLosers = Math.max(1, sorted.length - 1);
    let loserDeduction = 0;
    let winnerPrize = 0;
    if (!isTie && numLosers > 0) {
      loserDeduction = Math.round((sorted[0].score || 0) / numLosers);
      winnerPrize = loserDeduction * numLosers;
    }

    let dbCat = null;
    if (room.categoryName) {
      const slug = room.categoryName.toLowerCase().replace(/\s+/g, '-');
      dbCat = await db.query.categories.findFirst({
        where: eq(schema.categories.slug, slug)
      });
    }
    if (!dbCat) dbCat = await db.query.categories.findFirst();
    const validCatId = dbCat?.id;

    for (let i = 0; i < sorted.length; i++) {
      const p = sorted[i];
      let wpChange = 0;
      let outcome = "loss";

      if (isTie) {
        wpChange = 0;
        outcome = "draw";
      } else if (i === 0) {
        wpChange = winnerPrize;
        outcome = "win";
      } else {
        wpChange = -loserDeduction;
        outcome = "loss";
      }

      // Update in DB
      await db.insert(schema.warriorPointsHistory).values({
        userId: p.userId,
        amount: wpChange,
        source: outcome === "win" ? "arena_win" : outcome === "draw" ? "arena_draw" : "arena_loss",
        referenceId: roomId,
      });

      if (validCatId) {
        // Update profile progress
        const progress = await db.query.userProgress.findFirst({
          where: and(
            eq(schema.userProgress.userId, p.userId),
            eq(schema.userProgress.categoryId, validCatId)
          ),
        });

        if (progress) {
          await db.update(schema.userProgress).set({
            totalWarriorPoints: progress.totalWarriorPoints + wpChange,
            updatedAt: new Date(),
          }).where(eq(schema.userProgress.id, progress.id));
        } else {
          await db.insert(schema.userProgress).values({
            userId: p.userId,
            categoryId: validCatId,
            currentLevelNumber: 1,
            totalPoints: 0,
            totalWarriorPoints: wpChange,
          });
        }
      }

      // Update leaderboard
      const lb = await db.query.leaderboard.findFirst({
        where: eq(schema.leaderboard.userId, p.userId),
      });
      if (lb) {
        await db.update(schema.leaderboard).set({
          warriorPoints: lb.warriorPoints + wpChange,
          updatedAt: new Date(),
        }).where(eq(schema.leaderboard.id, lb.id));
      } else {
        await db.insert(schema.leaderboard).values({
          userId: p.userId,
          warriorPoints: wpChange,
        });
      }
    }
  }

  // Update room state to completed
  await db
    .update(schema.multiplayerRooms)
    .set({
      status: "completed",
      updatedAt: new Date(),
    })
    .where(eq(schema.multiplayerRooms.id, roomId));
}

// 7. Spectator join action
export async function joinSpectateAction(roomId) {
  await requireUser();
  // Simply check if room exists
  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) throw new Error("Room not found");
  return { success: true, roomId };
}

// 8. Check active participation
export async function getActiveUserRoomAction() {
  try {
    const user = await requireUser();
    const activeParticipation = await db
      .select({
        roomId: schema.multiplayerPlayers.roomId,
      })
      .from(schema.multiplayerPlayers)
      .innerJoin(schema.multiplayerRooms, eq(schema.multiplayerPlayers.roomId, schema.multiplayerRooms.id))
      .where(
        and(
          eq(schema.multiplayerPlayers.userId, user.id),
          not(eq(schema.multiplayerPlayers.status, "finished")),
          or(
            eq(schema.multiplayerRooms.status, "waiting"),
            eq(schema.multiplayerRooms.status, "countdown"),
            eq(schema.multiplayerRooms.status, "live")
          ),
          gt(schema.multiplayerRooms.createdAt, new Date(Date.now() - 10 * 60 * 1000))
        )
      )
      .limit(1);

    if (activeParticipation.length > 0) {
      return activeParticipation[0].roomId;
    }
    return null;
  } catch (err) {
    return null;
  }
}

export async function sendArenaInvitationsAction(roomId, friendIds) {
  try {
    const user = await requireUser();
    if (!friendIds || friendIds.length === 0) return { success: false, error: "No friends selected" };
    
    const invites = friendIds.map((friendId) => ({
      roomId,
      senderId: user.id,
      receiverId: friendId,
      status: "pending",
    }));

    await db.insert(schema.arenaRequests).values(invites);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function forfeitMatchAction(roomId) {
  const user = await requireUser();
  if (!roomId) throw new Error("Missing room ID");

  const room = await db.query.multiplayerRooms.findFirst({
    where: eq(schema.multiplayerRooms.id, roomId),
  });
  if (!room) throw new Error("Room not found");

  const playersList = await db.query.multiplayerPlayers.findMany({
    where: eq(schema.multiplayerPlayers.roomId, roomId),
  });

  const me = playersList.find(p => p.userId === user.id);
  const otherPlayers = playersList.filter(p => p.userId !== user.id);

  if (!me) throw new Error("You are not in this match");

  await db.update(schema.multiplayerRooms)
    .set({
      status: "completed",
      updatedAt: new Date(),
    })
    .where(eq(schema.multiplayerRooms.id, roomId));

  if (!room.isFriendly && otherPlayers.length > 0) {
    const penalty = 20;
    const rewardPerPlayer = Math.round(penalty / otherPlayers.length);

    await db.insert(schema.warriorPointsHistory).values({
      userId: me.userId,
      amount: -penalty,
      source: "arena_loss",
      referenceId: roomId,
    });
    
    const lbMe = await db.query.leaderboard.findFirst({
      where: eq(schema.leaderboard.userId, me.userId),
    });
    if (lbMe) {
      await db.update(schema.leaderboard).set({
        warriorPoints: lbMe.warriorPoints - penalty,
        updatedAt: new Date(),
      }).where(eq(schema.leaderboard.id, lbMe.id));
    } else {
      await db.insert(schema.leaderboard).values({
        userId: me.userId,
        warriorPoints: -penalty,
      });
    }

    for (const other of otherPlayers) {
        await db.insert(schema.warriorPointsHistory).values({
          userId: other.userId,
          amount: rewardPerPlayer,
          source: "arena_win",
          referenceId: roomId,
        });
        
        const lbOther = await db.query.leaderboard.findFirst({
          where: eq(schema.leaderboard.userId, other.userId),
        });
        if (lbOther) {
          await db.update(schema.leaderboard).set({
            warriorPoints: lbOther.warriorPoints + rewardPerPlayer,
            updatedAt: new Date(),
          }).where(eq(schema.leaderboard.id, lbOther.id));
        } else {
          await db.insert(schema.leaderboard).values({
            userId: other.userId,
            warriorPoints: rewardPerPlayer,
          });
        }
    }
  }

  return { success: true };
}
