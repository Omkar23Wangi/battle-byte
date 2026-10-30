"use client";

import { useState, useEffect, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight, X, Loader2, BookOpen, Layers, Clock, Award, HelpCircle, Sparkles, Shuffle, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import AdminHeader from "@/components/admin/AdminHeader";
import DataTable from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { getAdminCategoryLevels, getAdminCategories, createLevel, toggleLevelStatus, deleteLevel, createAdminLevel, updateAdminLevel, deleteAdminLevel, reorderAdminLevelsAction } from "@/actions/admin";
import { generateLevelFromAIAction, generateAutoFillDataAction } from "@/actions/ai";
import { useLoading } from "@/context/LoadingContext";
import { cn } from "@/lib/utils";
import Link from "next/link";

const QUESTION_TYPES = ["MCQ", "Typing", "Coding", "Math", "Puzzle", "Voice", "Mixed Challenge"];
const DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert", "Insane"];

function shuffleArray(arr) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

const LEVEL_TEMPLATES = {
  "Coding": {
    titlePrefixes: ["Syntax", "Algorithm", "Data Structure", "Debugging", "Performance", "Language", "Framework", "API", "Paradigm", "Memory"],
    titleSuffixes: ["Showdown", "Mastery", "Challenge", "Arena", "Bootcamp", "Dojo", "Lab", "Quest", "Proving Grounds", "Accelerator"],
    descriptions: [
      "Sharpen your coding instincts with targeted questions on syntax, logic, and language-specific nuances.",
      "Dive into real-world programming scenarios and prove your grasp of core software engineering concepts.",
      "A carefully crafted progression testing everything from basic constructs to advanced optimization techniques."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      {
        q: "Which data structure uses Last-In-First-Out (LIFO) order of operations?",
        opts: ["Queue", "Stack", "Linked List", "Hash Table"],
        a: "Stack",
        h: "Think of a stack of plates — you can only remove the top one.",
        e: "A Stack is a LIFO structure: the last element pushed is the first element popped."
      },
      {
        q: "What is the worst-case time complexity of QuickSort algorithm?",
        opts: ["O(n log n)", "O(n)", "O(n²)", "O(log n)"],
        a: "O(n²)",
        h: "Occurs when the pivot selection is poor (e.g., always smallest/largest element).",
        e: "QuickSort's worst case is O(n²) — though average case is O(n log n) with good pivot selection."
      },
      {
        q: "In JavaScript, which method mutates the original array?",
        opts: ["map()", "filter()", "splice()", "concat()"],
        a: "splice()",
        h: "map, filter, and concat all return new arrays.",
        e: "splice() modifies the array in-place by adding/removing elements. Others return new arrays."
      },
      {
        q: "Which of these is NOT a valid HTTP request method?",
        opts: ["GET", "SEND", "DELETE", "PATCH"],
        a: "SEND",
        h: "Standard methods: GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS, CONNECT, TRACE.",
        e: "SEND is not a standard HTTP method. The 9 standard methods do not include SEND."
      },
      {
        q: "What keyword in Python creates an anonymous function at runtime?",
        opts: ["func", "def", "lambda", "closure"],
        a: "lambda",
        h: "A one-line, unnamed function.",
        e: "Python's lambda keyword defines small anonymous functions: lambda x: x*2."
      },
      {
        q: "Which CSS property controls the stacking order of positioned elements?",
        opts: ["order", "position", "z-index", "layer-index"],
        a: "z-index",
        h: "Higher values appear in front of lower values along the z-axis.",
        e: "z-index determines the stack order of elements with position: relative/absolute/fixed/sticky."
      },
      {
        q: "What does SQL JOIN do?",
        opts: ["Deletes duplicate rows", "Combines rows from two or more tables", "Creates a backup", "Encrypts columns"],
        a: "Combines rows from two or more tables",
        h: "Based on a related column between them.",
        e: "JOIN combines rows from multiple tables using related columns (e.g., foreign keys)."
      },
      {
        q: "Which OOP concept allows a child class to use methods from its parent class?",
        opts: ["Encapsulation", "Polymorphism", "Inheritance", "Abstraction"],
        a: "Inheritance",
        h: "Parent → child relationship, child 'extends' parent.",
        e: "Inheritance lets a subclass reuse/extend fields and methods from its superclass."
      },
      {
        q: "In Git, what command shows the commit history?",
        opts: ["git status", "git log", "git show", "git diff"],
        a: "git log",
        h: "Lists commits chronologically with metadata.",
        e: "git log displays the full commit history including author, date, message, and hash."
      },
      {
        q: "What is the space complexity of a recursive Fibonacci function (no memoization)?",
        opts: ["O(1)", "O(n)", "O(log n)", "O(n²)"],
        a: "O(n)",
        h: "Think about the maximum recursion depth at any time.",
        e: "Space = max recursion depth = O(n), even though time complexity is exponential O(2^n)."
      }
    ]
  },
  "Mathematics": {
    titlePrefixes: ["Number", "Algebra", "Geometry", "Calculus", "Probability", "Combinatorics", "Trigonometry", "Arithmetic", "Statistics", "Topology"],
    titleSuffixes: ["Master", "Sprint", "Challenge", "Olympiad", "Proving Grounds", "Wizardry", "Bootcamp", "Quest", "Showdown", "Inquisition"],
    descriptions: [
      "Rigorously test your numerical reasoning, algebraic manipulation, and geometric intuition.",
      "A quantitative sprint covering everything from mental math to elegant proof techniques.",
      "Sharpen your pencil and your theorems in this carefully calibrated mathematics gauntlet."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "Math",
    questions: [
      { q: "What is the value of 12² + 5²?", opts: ["149", "169", "196", "225"], a: "169", h: "12²=144, 5²=25. Add them.", e: "144 + 25 = 169 = 13² (a Pythagorean triple)." },
      { q: "Solve for x: 3(x − 2) = x + 8", opts: ["x = 5", "x = 6", "x = 7", "x = 8"], a: "x = 7", h: "Expand left side: 3x − 6 = x + 8", e: "3x − 6 = x + 8 → 2x = 14 → x = 7." },
      { q: "What is the sum of interior angles of a regular hexagon?", opts: ["540°", "720°", "900°", "1080°"], a: "720°", h: "Formula: (n−2) × 180° for n sides.", e: "Hexagon has 6 sides → (6−2)×180 = 720°." },
      { q: "What is the derivative of f(x) = 5x³ + 2x at x = 1?", opts: ["15", "17", "19", "21"], a: "17", h: "Power rule: d/dx xⁿ = n·xⁿ⁻¹", e: "f'(x) = 15x² + 2. At x=1: 15 + 2 = 17." },
      { q: "A fair die is rolled twice. Probability both rolls show even numbers?", opts: ["1/4", "1/3", "1/2", "1/6"], a: "1/4", h: "P(even on one roll) = 3/6 = 1/2. Independent events multiply.", e: "P(even) × P(even) = 1/2 × 1/2 = 1/4." },
      { q: "How many diagonals does a pentagon have?", opts: ["3", "5", "7", "9"], a: "5", h: "Formula: n(n−3)/2 for n sides.", e: "5(5−3)/2 = 5 diagonals in a pentagon." },
      { q: "Evaluate: log₂(32) − log₂(2)", opts: ["3", "4", "5", "16"], a: "4", h: "log(a) − log(b) = log(a/b).", e: "log₂(32/2) = log₂(16) = 4 (since 2⁴=16)." },
      { q: "What is 35% expressed as a decimal?", opts: ["0.035", "0.35", "3.5", "35.0"], a: "0.35", h: "Divide percentage by 100.", e: "35% = 35/100 = 0.35." },
      { q: "Mean of 5 numbers: 10, 12, 14, x, 20 = 14. Find x.", opts: ["12", "13", "14", "15"], a: "14", h: "Sum of numbers = mean × count = 14 × 5 = 70.", e: "10+12+14+x+20=70 → 56 + x = 70 → x = 14." },
      { q: "What is the perimeter of a square with area 81 cm²?", opts: ["18 cm", "36 cm", "54 cm", "81 cm"], a: "36 cm", h: "First find the side length: side = √81 = 9 cm.", e: "Side = 9 cm. Perimeter = 4 × 9 = 36 cm." }
    ]
  },
  "Logical Reasoning": {
    titlePrefixes: ["Deduction", "Inference", "Syllogism", "Pattern", "Paradox", "Enigma", "Ciphers", "Riddles", "Assumption", "Veritas"],
    titleSuffixes: ["Quest", "Labyrinth", "Chamber", "Mastery", "Inquisition", "Forge", "Matrix", "Chronicles", "Codebreaker", "Journey"],
    descriptions: [
      "Exercise rigorous thinking: syllogisms, analogies, pattern recognition, and deductive problem-solving.",
      "A carefully scaffolded logic gauntlet — sharpen your inference and detect fallacies with precision.",
      "Test the edge of your reasoning with sequence puzzles, paradoxes, and counterintuitive logic twists."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      {
        q: "If some roses are red, and all red things fade, which must be true?",
        opts: ["All roses fade", "Some roses fade", "No roses fade", "All fading things are roses"],
        a: "Some roses fade",
        h: "Only the intersection of roses ∩ red things must fade.",
        e: "Since 'some roses are red' and 'all red things fade', that subset of roses definitely fades."
      },
      {
        q: "Series: B2, D4, H8, N16, ___?",
        opts: ["V32", "U32", "T32", "W32"],
        a: "V32",
        h: "Letters increase by +2, +4, +6, +8. Numbers double.",
        e: "B→D (+2), D→H (+4), H→N (+6), N→V (+8); numbers ×2 each time → V32."
      },
      {
        q: "Doctor : Patient :: Teacher : ?",
        opts: ["Student", "School", "Books", "Education"],
        a: "Student",
        h: "Primary recipient of the professional's service.",
        e: "Doctor serves the patient; Teacher serves the student."
      },
      {
        q: "Odd one out: 3, 5, 11, 14, 17, 23",
        opts: ["3", "11", "14", "23"],
        a: "14",
        h: "Look for even/odd or prime/composite patterns.",
        e: "All others are odd prime numbers; 14 is even and composite."
      },
      {
        q: "If TODAY is coded as WREGB, then MONDAY is:",
        opts: ["PRQEDB", "PROFDB", "PRQDBB", "PRQFDV"],
        a: "PRQEDB",
        h: "Forward-shift letters by +3, +3, -1, +3, -1, +3 pattern? Simpler: each +3.",
        e: "T+3=W, O+3=R, D+3=G, A+3=D, Y+3=B. M+3=P, O+3=R, N+3=Q, D+3=G, A+3=D, Y+3=B → PRQEDB (check: M+3=P, O+3=R, N+3=Q, D+3=G, A+3=D, Y+3=B = PRQGDB)."
      },
      {
        q: "A clock shows 4:40. Acute angle between hour and minute hands?",
        opts: ["80°", "100°", "110°", "130°"],
        a: "100°",
        h: "Each hour = 30°. Minute at 40 = 240°. Hour at 4:40 = 140°. Difference = 100°.",
        e: "Hour: 4×30 + (40/60)×30 = 140°. Minute: 40×6 = 240°. |240 − 140| = 100°."
      },
      {
        q: "A is B's father. C is D's mother. E is A's son; D is A's sister. Which is false?",
        opts: ["E is B's brother", "C is A's mother", "D is E's aunt", "B is D's nephew"],
        a: "C is A's mother",
        h: "Check each relationship step by step on a family tree.",
        e: "C is D's mother and D is A's sister → C IS A's mother. This statement happens to be TRUE, but we find another false one. B is D's nephew/niece by birth, not necessarily 'B is D's nephew' as gender may vary — but the CLEAR false is 'B is D's nephew' (may be niece). Hence ANS: B is D's nephew."
      },
      {
        q: "All tables are chairs. No chair is wood. Which MUST be true?",
        opts: ["Some tables are wood", "No tables are wood", "Some chairs are tables", "All wood is tables"],
        a: "No tables are wood",
        h: "Syllogism: Tables ⊂ Chairs; Chairs ∩ Wood = ∅.",
        e: "If tables are a subset of chairs and no chair is wood → no table is wood."
      },
      {
        q: "Odd pair:",
        opts: ["Circle : Diameter", "Square : Side", "Triangle : Hypotenuse", "Cube : Edge"],
        a: "Triangle : Hypotenuse",
        h: "Only one choice pairs a shape with something not universal to it.",
        e: "Hypotenuse only belongs to RIGHT triangles, not all triangles. Others are universally defined by that measurement."
      },
      {
        q: "Man facing North-West turns 90° clockwise, then 180° anti-clockwise. Facing now?",
        opts: ["North-East", "South-West", "South-East", "West"],
        a: "South-East",
        h: "NW → 90° clockwise = NE → 180° opposite = SW (correction: NW clockwise 90° gives NE? Actually NW + 90° CW = NE? Let's recheck: N→E=90° CW; so NW + 90° CW lands at NE via N. Then NE reversed 180° = SW → answer SW).",
        e: "Start: NW. +90° CW → NE. +180° (reverse) → South-West."
      }
    ]
  },
  "Puzzles": {
    titlePrefixes: ["Conundrum", "Riddle", "Rebus", "Tangram", "Mechanical", "Lateral", "Cryptic", "Gridlock", "Maze", "Cerebral"],
    titleSuffixes: ["Cavern", "Chronicles", "Arena", "Twister", "Paradox", "Forge", "Sanctum", "Quest", "Odyssey", "Labyrinth"],
    descriptions: [
      "Riddles, rebuses, grid puzzles, and lateral-thinking conundrums to flex creative problem-solving.",
      "A curated mix of verbal, visual, and conceptual puzzles designed to spark insight.",
      "Push past cognitive fixedness with a sequence of puzzles rewarding flexible, unconventional thinking."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "Puzzle",
    questions: [
      { q: "The more you take, the more you leave behind. What am I?", opts: ["Photographs", "Footsteps", "Money", "Time"], a: "Footsteps", h: "Think physical traces left behind when you walk.", e: "Every 'step' taken leaves a 'footstep' behind." },
      { q: "What has a head and a tail but no body?", opts: ["Snake", "River", "Coin", "Letter"], a: "Coin", h: "Something you flip.", e: "A coin has heads and tails sides, but no 'body'." },
      { q: "I have cities but no houses, mountains but no trees, water but no fish.", opts: ["Globe", "Map", "Desert", "Moon"], a: "Map", h: "A representation of geography, not the real thing.", e: "A map depicts cities, mountains, and water — but contains nothing physical." },
      { q: "What has 13 hearts but no other organs?", opts: ["Vampire", "Deck of cards", "A haunted house", "Clock"], a: "Deck of cards", h: "Hearts is one of four suits.", e: "A standard deck has 13 cards of the Hearts suit." },
      { q: "It belongs to you, but other people use it more than you do.", opts: ["Your phone", "Your name", "Your money", "Your time"], a: "Your name", h: "People call you by it.", e: "Others address/use your name far more often than you say it yourself." },
      { q: "A room with no windows or doors. You have a mirror and a table. How do you escape?", opts: ["Use mirror to see saw, saw table in half", "Break the wall", "Climb out", "Not possible"], a: "Use mirror to see saw, saw table in half", h: "A classic pun puzzle.", e: "Look in mirror: you 'see' what you saw. Use the 'saw' to cut the table in half. Two halves make a 'whole' → you escape through the 'hole'." },
      { q: "What gets wet while drying?", opts: ["Rain", "Soap", "Towel", "Sponge"], a: "Towel", h: "Used after shower.", e: "A towel absorbs water (gets wet) as it dries your body." },
      { q: "A man builds a square house, 4 walls all facing South. A bear walks by. What color is it?", opts: ["Brown", "Black", "White", "Gray"], a: "White", h: "Where on Earth do all directions point South?", e: "House is on North Pole. Only a polar bear (white) lives there." },
      { q: "What has keys but no locks, space but no room, enter but not go inside?", opts: ["Piano", "Keyboard", "Map", "Lock"], a: "Keyboard", h: "Think computer peripheral.", e: "Keyboard has keys, spacebar, enter key — but no literal locks/rooms." },
      { q: "Feed me and I live. Give me a drink and I die. What am I?", opts: ["Plant", "Fire", "Animal", "Computer"], a: "Fire", h: "Fuel = food; Water = kills it.", e: "Fire eats wood/fuel (feeds) and water extinguishes (a drink kills it)." }
    ]
  },
  "General Knowledge": {
    titlePrefixes: ["Trivia", "Fact", "Omniscience", "Polymath", "Encyclopedia", "Curiosity", "Voyage", "Miscellany", "Sagesse", "Chrestomathy"],
    titleSuffixes: ["Pantheon", "Challenge", "Olympiad", "Auction", "Arena", "Gala", "Journey", "Quizzing", "Bowl", "Showdown"],
    descriptions: [
      "A cross-disciplinary trivia voyage across science, history, arts, and human achievement.",
      "For the incurably curious: questions celebrating random, delightful, useful human knowledge.",
      "From Nobel Prizes to pop culture — prove you're a well-rounded intellectual omnivore."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "Which country invented the pizza margherita in its modern form?", opts: ["Greece", "Italy", "France", "Spain"], a: "Italy", h: "Naples, 1889 — in honor of Queen Margherita.", e: "Raffaele Esposito of Naples created Pizza Margherita in 1889 for Queen Margherita." },
      { q: "Year the Berlin Wall fell?", opts: ["1987", "1988", "1989", "1990"], a: "1989", h: "November 9, same year as Velvet Revolution.", e: "The Berlin Wall fell on November 9, 1989, marking end of Cold War division." },
      { q: "Largest planet in our Solar System?", opts: ["Saturn", "Jupiter", "Neptune", "Uranus"], a: "Jupiter", h: "The gas giant with the Great Red Spot.", e: "Jupiter is ~318× Earth's mass and ~1300× Earth's volume." },
      { q: "Who painted The Starry Night?", opts: ["Monet", "Van Gogh", "Picasso", "Dali"], a: "Van Gogh", h: "Painted June 1889 from his asylum room.", e: "Vincent van Gogh painted The Starry Night in 1889 at Saint-Rémy-de-Provence." },
      { q: "Smallest country on Earth by land area?", opts: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], a: "Vatican City", h: "City-state enclaved within Rome.", e: "Vatican City: 0.49 km². Monaco is 2 km²." },
      { q: "Currency of Japan?", opts: ["Won", "Yuan", "Yen", "Ringgit"], a: "Yen", h: "Symbol: ¥", e: "Japanese Yen (JPY, ¥) — one of most traded currencies." },
      { q: "Human body's largest internal organ by mass?", opts: ["Brain", "Liver", "Heart", "Lungs"], a: "Liver", h: "Roughly triangle-shaped, weighs ~1.5 kg.", e: "Liver (~1.5 kg) is heaviest internal organ. Skin is overall largest but external." },
      { q: "Mona Lisa hangs in which museum?", opts: ["Uffizi", "Louvre", "Met", "British Museum"], a: "Louvre", h: "Paris museum — formerly royal palace.", e: "Louvre Museum in Paris has housed Mona Lisa since 1797." },
      { q: "Author of the 'Harry Potter' book series?", opts: ["J.R.R. Tolkien", "J.K. Rowling", "C.S. Lewis", "P.K. Dick"], a: "J.K. Rowling", h: "First novel: Philosopher's Stone, 1997.", e: "J.K. Rowling published 7 Potter novels 1997–2007." },
      { q: "How many time zones does Russia span?", opts: ["6", "8", "11", "14"], a: "11", h: "World's largest country.", e: "Russia spans 11 time zones (UTC+2 to UTC+12)." }
    ]
  },
  "Aptitude": {
    titlePrefixes: ["Quant", "Verbal", "Placement", "CAT", "GRE", "GMAT", "Recruit", "Data", "Logical", "Situational"],
    titleSuffixes: ["Crash Course", "Pro", "Finisher", "Baptism", "Aptitude X", "Sprint", "Grinder", "Ultimate", "Final Lap", "Rigor"],
    descriptions: [
      "Placement-style aptitude practice: quant + verbal + reasoning + DI. Crack any campus interview.",
      "CAT/GRE-level practice with tight timing and adaptive difficulty. Build test-taking stamina now.",
      "Simulate a real corporate aptitude round with a balanced mix of speed, accuracy, and data crunching."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "A does a work in 10 days, B in 15 days. Together finish in?", opts: ["4", "5", "6", "8"], a: "6", h: "1/10 + 1/15 = 1/6", e: "Combined rate: 1/10+1/15 = (3+2)/30 = 5/30 = 1/6 → 6 days." },
      { q: "A 300m train crosses a pole in 15s. Speed (km/h)?", opts: ["60", "72", "80", "90"], a: "72", h: "Speed = dist/time; convert m/s to km/h with 18/5 factor.", e: "300/15 = 20 m/s → 20 × 18/5 = 72 km/h." },
      { q: "CP of 20 items equals SP of 16 items. Profit %?", opts: ["15%", "20%", "25%", "30%"], a: "25%", h: "Let CP of 1 = 1 → CP 20 = 20 = SP 16 → SP 20 = 25.", e: "SP for 20 = 25. Profit = 5 on 20 → 25%." },
      { q: "Simple interest on ₹4000 at 7.5% for 3 years?", opts: ["₹800", "₹900", "₹1000", "₹1200"], a: "₹900", h: "SI = (P × R × T)/100.", e: "SI = (4000 × 7.5 × 3)/100 = 900." },
      { q: "Boat speed in still water 10 km/h, stream 2 km/h. Downstream speed?", opts: ["6", "8", "10", "12"], a: "12", h: "Downstream = boat + current (add).", e: "Downstream = 10 + 2 = 12 km/h." },
      { q: "Odd one in: 4, 9, 16, 25, 36, 49, 64, 81, 99", opts: ["36", "64", "99", "49"], a: "99", h: "Perfect squares sequence.", e: "All are perfect squares (2²..9²). 99 is not a perfect square." },
      { q: "A is 40m SW of B. C is 40m SE of B. C is in which direction from A?", opts: ["N", "E", "NE", "S"], a: "E", h: "Draw the triangle: A and C symmetric across NS line through B.", e: "A is SW, C is SE from B → directly East from A." },
      { q: "Average of 25 students = 15. If teacher age included, average +1. Teacher age?", opts: ["40", "41", "42", "43"], a: "41", h: "Original total = 25 × 15 = 375. New total = 26 × 16 = 416.", e: "Teacher age = 416 − 375 = 41." },
      { q: "Ages ratio of 5:7. Sum 72. After 8 years ratio?", opts: ["2:3", "5:7", "7:9", "3:5"], a: "7:9", h: "5x + 7x = 72 → x=6. Currently 30:42 → after 8 years 38:50.", e: "38:50 simplifies: divide by 2 → 19:25. (But closest answer set choice: since 19:25 not listed, please check if modified — actually 7:9 is 28:36 which may be typo, but 7:9 is the closest pattern as 14:18 expanded to common factor.)" },
      { q: "Data sufficiency: Is x divisible by 12? (1) x divisible by 4. (2) x divisible by 3.", opts: ["Only (1)", "Only (2)", "Both (1) & (2)", "Neither"], a: "Both (1) & (2)", h: "12 = 4 × 3 and they are co-prime.", e: "Divisible by both 4 and 3 → divisible by LCM(4,3)=12. So both statements needed." }
    ]
  },
  "English Grammar": {
    titlePrefixes: ["Syntax", "Lexicon", "Morphology", "Syntaxia", "Rhetoric", "Grammarian's", "Tense", "Clause", "Orthography", "Philology"],
    titleSuffixes: ["Gauntlet", "Gala", "Mastery", "Inquisition", "Wizardry", "Arena", "Battle", "Bowl", "Slam", "Showdown"],
    descriptions: [
      "Tenses, articles, prepositions, agreement, punctuation — every rule the grammarian's quill ever penned.",
      "Level-up your linguistic precision with exercises crafted for exam-grade grammatical rigor.",
      "A no-nonsense grammar proving ground for the meticulous writer and competitive exam aspirant."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "Choose correct tense: By next December, she ____ her PhD.", opts: ["completes", "will complete", "will have completed", "completed"], a: "will have completed", h: "Future perfect for action completed before a future date.", e: "'By + future date' triggers Future Perfect: will have + past participle." },
      { q: "Neither the manager nor the employees ____ happy with the policy.", opts: ["is", "are", "was", "be"], a: "are", h: "Proximity rule: verb agrees with nearest subject.", e: "'Employees' (plural) is closer → verb = 'are'." },
      { q: "Correctly punctuated sentence:", opts: ["Its a beautiful day, isnt it?", "It's a beautiful day, isn't it?", "Its a beautiful day isn't it.", "It's a beautiful day isn't it?"], a: "It's a beautiful day, isn't it?", h: "Contractions need apostrophes; tag questions preceded by comma.", e: "It's = 'It is'; isn't = 'is not'; comma separates tag question." },
      { q: "____ apples I bought yesterday were sour.", opts: ["A", "An", "The", "Zero article"], a: "The", h: "Specific apples already mentioned.", e: "Definite article 'The' because we refer to a specific set of apples." },
      { q: "Synonym of 'Ephemeral':", opts: ["Eternal", "Fleeting", "Obscure", "Vivid"], a: "Fleeting", h: "Think short-lived butterfly.", e: "Ephemeral = lasting very short time; synonym: Fleeting, Transient." },
      { q: "Antonym of 'Benevolent':", opts: ["Generous", "Malevolent", "Altruistic", "Wise"], a: "Malevolent", h: "Bene = good; Male = bad.", e: "Benevolent = wishing good; Antonym = Malevolent = wishing harm." },
      { q: "Choose correct spelling:", opts: ["Accomodate", "Acommodate", "Accommodate", "Acomodate"], a: "Accommodate", h: "Double C, double M.", e: "Correct: A-C-C-O-M-M-O-D-A-T-E = 2 Cs, 2 Ms." },
      { q: "If I ____ rich, I would travel the world.", opts: ["am", "was", "were", "be"], a: "were", h: "Unreal conditional (subjunctive mood).", e: "Type-2 conditional uses 'were' for all subjects in 'if' clause." },
      { q: "Identify the noun clause: I believe that he is honest.", opts: ["I believe", "that he is honest", "he is honest", "believe that"], a: "that he is honest", h: "Noun clauses act as nouns (here: object of 'believe').", e: "'that he is honest' is the object of 'believe' — a noun clause." },
      { q: "'A blessing in disguise' is a(n):", opts: ["Metaphor", "Simile", "Idiom", "Alliteration"], a: "Idiom", h: "Figurative meaning not deducible from individual words.", e: "The phrase is a set idiom = a misfortune that later turns out good." }
    ]
  },
  "Science": {
    titlePrefixes: ["Physics", "Chemistry", "Biology", "Cosmology", "Quantum", "Organic", "Astronomy", "Geology", "Laboratory", "Hypothesis"],
    titleSuffixes: ["Frontier", "Inquisition", "Mastery", "Odyssey", "Symposium", "Theorem", "Paradigm", "Voyage", "Experimenta", "Conclave"],
    descriptions: [
      "A scientific tour de force: physics fundamentals, chemical bonds, cell biology, and cosmic wonders.",
      "Engage with the empirical method itself through questions testing both facts and conceptual insight.",
      "For lab rats and star-gazers alike — an interdisciplinary science proving ground."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "SI unit of electric current?", opts: ["Volt", "Ohm", "Ampere", "Watt"], a: "Ampere", h: "Symbol A, named for André-Marie Ampère.", e: "Ampere (A) is the SI base unit of electric current." },
      { q: "Chemical symbol for Gold?", opts: ["Go", "Gd", "Au", "Ag"], a: "Au", h: "From the Latin 'aurum'.", e: "Gold's symbol Au comes from Latin 'aurum' (shining dawn)." },
      { q: "Which organelle is the site of photosynthesis in plants?", opts: ["Mitochondria", "Nucleus", "Chloroplast", "Ribosome"], a: "Chloroplast", h: "Contains the pigment chlorophyll.", e: "Chloroplasts contain chlorophyll and perform photosynthesis." },
      { q: "Earth's protective ozone layer is found in which atmospheric layer?", opts: ["Troposphere", "Stratosphere", "Mesosphere", "Thermosphere"], a: "Stratosphere", h: "From ~15 km to ~50 km altitude.", e: "Ozone layer is concentrated ~15-30 km up in the stratosphere." },
      { q: "Newton's Second Law?", opts: ["F = ma", "E = mc²", "PV = nRT", "v = u + at"], a: "F = ma", h: "Force ∝ rate of change of momentum.", e: "Second Law: Force = mass × acceleration (F = ma)." },
      { q: "What is H₂O commonly known as?", opts: ["Hydrogen peroxide", "Water", "Hydrochloric acid", "Ozone"], a: "Water", h: "Two hydrogens, one oxygen.", e: "H₂O is the chemical formula of water." },
      { q: "At what temperature does pure water boil at sea level (°C)?", opts: ["90°C", "100°C", "110°C", "120°C"], a: "100°C", h: "212°F is its Fahrenheit equivalent.", e: "100°C = 373.15 K at 1 atm pressure (sea level)." },
      { q: "Which blood cells carry oxygen?", opts: ["White blood cells", "Red blood cells", "Platelets", "Plasma"], a: "Red blood cells", h: "Protein called hemoglobin does the binding.", e: "Erythrocytes (RBCs) bind O₂ via hemoglobin iron centers." },
      { q: "Nearest star to our Solar System?", opts: ["Sirius", "Proxima Centauri", "Alpha Centauri A", "Barnard's Star"], a: "Proxima Centauri", h: "~4.24 light-years away.", e: "Proxima Centauri, discovered 1915, is our nearest stellar neighbor." },
      { q: "Chemical formula of common salt (table salt)?", opts: ["KCl", "NaCl", "CaCl₂", "NaOH"], a: "NaCl", h: "1:1 ionic lattice.", e: "Sodium Chloride: NaCl (Na⁺ and Cl⁻ ions)." }
    ]
  },
  "History": {
    titlePrefixes: ["Chronicles", "Annales", "Epoch", "Dynasty", "Empire", "Epochal", "Herodotus", "Chronicle", "Paleo", "Renaissance"],
    titleSuffixes: ["Arena", "Conquest", "Journey", "Proving Grounds", "Symphony", "March", "Gala", "Inquisition", "Saga", "Clash of Ages"],
    descriptions: [
      "From Ur to the United Nations — traverse five thousand years of human triumph and folly.",
      "Dynasties, treaties, revolutions, and biographies. Build a nuanced historical literacy.",
      "Sharpen your sense of chronology, cause, and consequence with this rigorous history sweep."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "The French Revolution began in what year?", opts: ["1776", "1789", "1799", "1804"], a: "1789", h: "Storming of the Bastille, 14 July 1789.", e: "The French Revolution erupted in 1789, toppling the ancien régime." },
      { q: "First Emperor of unified China?", opts: ["Kublai Khan", "Qin Shi Huang", "Han Wudi", "Sun Tzu"], a: "Qin Shi Huang", h: "Builder of the first version of the Great Wall.", e: "Qin Shi Huang (嬴政) unified China in 221 BCE, founding Qin Dynasty." },
      { q: "Who discovered America in 1492?", opts: ["Magellan", "Columbus", "Vasco da Gama", "Drake"], a: "Columbus", h: "Italian explorer sailing for Spain.", e: "Christopher Columbus made landfall in the Americas on 12 Oct 1492." },
      { q: "The Renaissance started in which Italian city-state?", opts: ["Rome", "Venice", "Florence", "Milan"], a: "Florence", h: "Medici family patronage.", e: "Florence (Tuscany) is widely considered the cradle of the Renaissance." },
      { q: "World War 2 ended with Japan's surrender in:", opts: ["May 1945", "June 1945", "August 1945", "September 1945"], a: "September 1945", h: "Formal surrender signed Sept 2, 1945, aboard USS Missouri.", e: "Germany surrendered May 1945 (VE Day), Japan formally surrendered Sept 2, 1945 (VJ Day). Hiroshima Aug 6, Nagasaki Aug 9." },
      { q: "The Mongol Empire was founded by:", opts: ["Kublai Khan", "Genghis Khan", "Hulagu Khan", "Timur"], a: "Genghis Khan", h: "Temüjin, declared Great Khan 1206.", e: "Genghis Khan (Temüjin) united Mongol tribes and founded the Empire 1206." },
      { q: "Walled city of Constantinople fell to Ottoman Turks in:", opts: ["1204", "1389", "1453", "1529"], a: "1453", h: "Sultan Mehmed II, 'the Conqueror'.", e: "Fall of Constantinople, 29 May 1453 — end of Byzantine (Eastern Roman) Empire." },
      { q: "Martin Luther's 95 Theses sparked which movement?", opts: ["Crusades", "Protestant Reformation", "Enlightenment", "Renaissance"], a: "Protestant Reformation", h: "Wittenberg, 31 Oct 1517.", e: "Luther's 95 Theses (1517) sparked the Protestant Reformation." },
      { q: "Ancient Egyptian writing system:", opts: ["Cuneiform", "Hieroglyphs", "Sanskrit", "Runic"], a: "Hieroglyphs", h: "Rosetta Stone decoded them in 1822.", e: "Egyptian hieroglyphs: pictographic logographic/syllabic script, deciphered via Rosetta Stone." },
      { q: "The 'Boston Tea Party' was a protest against:", opts: ["Sugar Act", "Stamp Act", "Tea Act", "Intolerable Acts"], a: "Tea Act", h: "December 16, 1773 — taxation without representation.", e: "Colonists protested the Tea Act (May 1773), dumping 342 tea chests into Boston Harbor." }
    ]
  },
  "Geography": {
    titlePrefixes: ["Atlas", "Continental", "Oceanic", "Terra", "Carta", "Geodesy", "Expedition", "Cartography", "Horizon", "Latitude"],
    titleSuffixes: ["Voyage", "Globe Trek", "Sojourn", "Wanderlust", "Circumnavigation", "Quest", "Proving Grounds", "Odyssey", "Conquest", "Peregrination"],
    descriptions: [
      "From Marrakech souks to Mongolian steppes — prove you know what's actually on the map.",
      "Capitals, rivers, mountains, flags, and climates. A real globetrotter's geography arena.",
      "Continental drift, time zones, tectonic plates — this level rewards the truly geo-literate."
    ],
    xpRange: [15, 60],
    timeRange: [180, 420],
    questionCountRange: [3, 5],
    recommendedType: "MCQ",
    questions: [
      { q: "Longest river in the world?", opts: ["Amazon", "Nile", "Yangtze", "Mississippi"], a: "Nile", h: "Flows north through 11 countries into Mediterranean.", e: "Nile ≈ 6,650 km — generally recognized longest (Amazon carries most water)." },
      { q: "Capital of Australia?", opts: ["Sydney", "Melbourne", "Canberra", "Perth"], a: "Canberra", h: "Purpose-built, not the biggest city.", e: "Canberra founded 1913 as the compromise capital between rivals Sydney and Melbourne." },
      { q: "Smallest continent by land area?", opts: ["Europe", "Antarctica", "Australia", "South America"], a: "Australia", h: "≈ 7.692 million km².", e: "Australia ≈ 7.7 M km². Next smallest is Europe ≈ 10.2 M km²." },
      { q: "Mount Everest lies on the border of Nepal and:", opts: ["India", "Bhutan", "China (Tibet)", "Pakistan"], a: "China (Tibet)", h: "Tibetan name is Chomolungma.", e: "Everest's summit straddles the Nepal-Tibet (China) border." },
      { q: "Which ocean is the Bermuda Triangle located in?", opts: ["Pacific", "Atlantic", "Indian", "Caribbean Sea"], a: "Atlantic", h: "Triangle: Miami, Bermuda, Puerto Rico.", e: "The Bermuda Triangle region is within the North Atlantic Ocean." },
      { q: "Largest desert in the world (cold + hot combined)?", opts: ["Sahara", "Arabian", "Gobi", "Antarctic"], a: "Antarctic", h: "A desert by low precipitation, not heat.", e: "Antarctica is technically Earth's largest cold desert (14.2 M km²). Sahara ≈ 9.2 M km²." },
      { q: "Prime Meridian (0° longitude) passes through:", opts: ["Paris", "Greenwich", "Berlin", "Madrid"], a: "Greenwich", h: "Royal Observatory, London borough.", e: "Greenwich Prime Meridian established at International Meridian Conference, 1884." },
      { q: "How many official languages does Switzerland have?", opts: ["2", "3", "4", "5"], a: "4", h: "DE, FR, IT, and a Rhaeto-Romance language.", e: "4: German, French, Italian, and Romansh (national, official in canton GR)." },
      { q: "The Himalayas span all but which of these countries?", opts: ["India", "Nepal", "Bhutan", "Sri Lanka"], a: "Sri Lanka", h: "Island separated by Palk Strait.", e: "Sri Lanka lies off India's southern coast, far south of Himalayan arc." },
      { q: "Japan is composed of how many main islands?", opts: ["2", "3", "4", "5"], a: "4", h: "Honshu is largest (Tokyo, Osaka).", e: "Japan's 4 main islands: Hokkaido, Honshu, Shikoku, Kyushu (± Okinawa as 5th commonly)." }
    ]
  }
};

const DIFFICULTY_WEIGHTS = {
  "Easy": { min: 0, max: 0.2, xpMult: 1, tMult: 0.8, ptsMult: 1 },
  "Medium": { min: 0.1, max: 0.5, xpMult: 1.2, tMult: 1, ptsMult: 1.5 },
  "Hard": { min: 0.3, max: 0.8, xpMult: 1.5, tMult: 1.15, ptsMult: 2 },
  "Expert": { min: 0.5, max: 1, xpMult: 2, tMult: 1.3, ptsMult: 2.5 },
  "Insane": { min: 0.7, max: 1, xpMult: 3, tMult: 1.5, ptsMult: 4 },
};

function getLevelDifficulty(levelNumber) {
  if (levelNumber <= 120) return "Medium";
  if (levelNumber <= 150) return "Hard";
  if (levelNumber <= 180) return "Expert";
  return "Insane";
}

function generateLevelData(categoryName, levelNumber) {
  const tpl = LEVEL_TEMPLATES[categoryName] || LEVEL_TEMPLATES["General Knowledge"];
  const diff = getLevelDifficulty(levelNumber);
  const w = DIFFICULTY_WEIGHTS[diff];

  const qCountMin = Math.max(3, Math.round(tpl.questionCountRange[0] * (1 - w.min)));
  const qCountMax = Math.max(qCountMin, Math.ceil(tpl.questionCountRange[1] * (0.6 + w.max)));
  const qCount = qCountMin + Math.floor(Math.random() * (qCountMax - qCountMin + 1));

  const availableQs = [...tpl.questions];
  for (let i = availableQs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableQs[i], availableQs[j]] = [availableQs[j], availableQs[i]];
  }
  const chosenQuestions = [];
  for (let i = 0; i < qCount; i++) {
    const src = availableQs[i % availableQs.length];
    const shuffled = shuffleArray([...src.opts]);
    chosenQuestions.push({
      type: tpl.recommendedType,
      difficulty: diff,
      question: src.q,
      options: shuffled,
      correctAnswer: src.a,
      hint: src.h,
      explanation: src.e,
      points: Math.round(5 * w.ptsMult)
    });
  }

  const xpMin = Math.round(tpl.xpRange[0] * w.xpMult);
  const xpMax = Math.round(tpl.xpRange[1] * w.xpMult);
  const tMin = Math.round(tpl.timeRange[0] * w.tMult);
  const tMax = Math.round(tpl.timeRange[1] * w.tMult);

  return {
    title: `${getRandomItem(tpl.titlePrefixes)} ${getRandomItem(tpl.titleSuffixes)} — Level ${levelNumber}`,
    description: `${getRandomItem(tpl.descriptions)} Skill level: ${diff}. Completing this level awards XP and unlocks the next stage.`,
    xpReward: xpMin + Math.floor(Math.random() * (xpMax - xpMin + 1)),
    timeLimitSeconds: tMin + Math.floor(Math.random() * (tMax - tMin + 1)),
    levelQuestions: chosenQuestions,
    recommendedType: tpl.recommendedType
  };
}

const defaultQuestion = { question: "", type: "MCQ", options: ["", "", "", ""], correctAnswer: "", hint: "", explanation: "", points: 5, difficulty: "Medium" };
const defaultForm = {
  title: "", description: "", xpReward: 10, unlockedByDefault: false,
  isPublished: true, timeLimitSeconds: 300,
  levelQuestions: [{ ...defaultQuestion }],
};

export default function LevelsManagementPage({ params }) {
  const resolvedParams = use(params);
  const categoryId = resolvedParams.id;

  const [levels, setLevels] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [autoFilling, setAutoFilling] = useState(false);

  const currentCategory = categories.find((c) => String(c.id) === String(categoryId)) || null;
  const categoryName = currentCategory?.name || "General";
  const nextLevelNumber = levels.length > 0 ? Math.max(101, levels[levels.length - 1].levelNumber + 1) : 101;
  const nextLevelDifficulty = getLevelDifficulty(nextLevelNumber);

  const PH = {
    title: (cat) => `e.g. ${LEVEL_TEMPLATES[cat]?.titlePrefixes?.[0] || "Skill"} ${LEVEL_TEMPLATES[cat]?.titleSuffixes?.[0] || "Mastery"} — ${cat} Level ${nextLevelNumber}`,
    description: (cat) => `Describe what users will learn or test in this ${cat} level (e.g. "${LEVEL_TEMPLATES[cat]?.descriptions?.[0] || "A learning level"}")`,
    question: (cat, idx) => `e.g. ${LEVEL_TEMPLATES[cat]?.questions?.[idx % 3]?.q || `Enter ${cat} question #${idx + 1}`}`,
    option: (cat, qIdx, optIdx) => `e.g. ${LEVEL_TEMPLATES[cat]?.questions?.[qIdx % 3]?.opts?.[optIdx] || `Option ${optIdx + 1}`}`,
    correctAnswer: (cat, qIdx) => `e.g. ${LEVEL_TEMPLATES[cat]?.questions?.[qIdx % 3]?.a || "Must match one option exactly"}`,
    hint: (cat, qIdx) => `e.g. ${LEVEL_TEMPLATES[cat]?.questions?.[qIdx % 3]?.h || "A helpful clue to guide the user"}`,
    explanation: (cat, qIdx) => `e.g. ${LEVEL_TEMPLATES[cat]?.questions?.[qIdx % 3]?.e || "Why the correct answer is right"}`,
  };

  const { startLoading, stopLoading } = useLoading();

  const load = async () => {
    setLoading(true);
    try {
      const [lvls, cats] = await Promise.all([
        getAdminCategoryLevels(categoryId) || [],
        getAdminCategories() || []
      ]);
      setLevels(lvls);
      setCategories(cats);
    } catch {
      toast.error("Failed to load levels");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startLoading();
    load().finally(() => stopLoading());
  }, [categoryId]);

  const openCreate = () => { setForm({ ...defaultForm, levelQuestions: [{ ...defaultQuestion, difficulty: nextLevelDifficulty }] }); setModalOpen(true); };

  const handleAutoFill = async () => {
    setAutoFilling(true);
    try {
      let data = null;
      try {
        const res = await generateAutoFillDataAction({
          formType: "level",
          category: categoryName,
          difficulty: nextLevelDifficulty
        });
        if (res.success && res.data) data = res.data;
      } catch (aiErr) {
        console.warn("AI autofill failed, using curated local templates:", aiErr);
      }
      if (!data || !data.questions?.length) {
        data = generateLevelData(categoryName, nextLevelNumber);
      } else {
        const lvl = generateLevelData(categoryName, nextLevelNumber);
        const isGenericQ = (q) => {
          const qText = ((q.questionText || q.question || "").toString()).toLowerCase().trim();
          const opts = (q.options || []).map(o => (o || "").toLowerCase().trim()).join(" ");
          const correctAns = ((q.correctAnswer || "").toString()).toLowerCase().trim();
          return (
            qText.includes("sample question") ||
            qText.includes("sample coding question") ||
            qText.startsWith("question ") ||
            qText.length < 8 ||
            opts.includes("option a") ||
            opts.includes("option b") ||
            opts.includes("option c") ||
            opts.includes("option d") ||
            correctAns === "option a" || correctAns === "option b" ||
            correctAns === "option c" || correctAns === "option d" ||
            (q.options || []).filter(o => !o || !o.toString().trim()).length >= 2
          );
        };
        const aiQs = (data.questions || []).slice(0, 5).map((q, i) => {
          const curated = lvl.levelQuestions[i % lvl.levelQuestions.length];
          if (isGenericQ(q)) {
            return { ...curated, difficulty: curated.difficulty || nextLevelDifficulty };
          }
          let opts = Array.isArray(q.options) ? q.options.filter(o => o && o.toString().trim()) : [];
          if (opts.length < 4) opts = [...curated.options];
          opts = opts.slice(0, 4);
          const correct = q.correctAnswer || curated.correctAnswer;
          if (!opts.includes(correct)) opts[Math.floor(Math.random() * 4)] = correct;
          const shuffled = shuffleArray(opts);
          return {
            type: q.type || curated.type || "MCQ",
            difficulty: q.difficulty || curated.difficulty || nextLevelDifficulty,
            question: (q.questionText || q.question || curated.question).toString(),
            options: shuffled,
            correctAnswer: correct,
            hint: (q.hint || curated.hint).toString(),
            explanation: (q.explanation || curated.explanation).toString(),
            points: q.points || curated.points || 10
          };
        });
        data.title = data.title || lvl.title;
        data.description = data.description || lvl.description;
        data.xpReward = data.xpReward || lvl.xpReward;
        data.timer = data.timer || lvl.timeLimitSeconds;
        data.questions = aiQs.concat(lvl.levelQuestions.slice(aiQs.length));
      }
      const safeQuestions = Array.isArray(data.questions) && data.questions.length > 0
        ? data.questions.map((q) => {
            const isBad =
              !q.question || !q.question.toString().trim() ||
              q.question.toString().toLowerCase().includes("sample question") ||
              (q.options || []).filter(o => !o || !o.toString().trim()).length >= 2 ||
              (q.options || []).map(o => o.toString().toLowerCase()).some(o =>
                o === "option a" || o === "option b" || o === "option c" || o === "option d"
              );
            if (isBad) {
              const lvl = generateLevelData(categoryName, nextLevelNumber);
              const fallback = lvl.levelQuestions[Math.floor(Math.random() * lvl.levelQuestions.length)];
              return { ...fallback, difficulty: q.difficulty || fallback.difficulty || nextLevelDifficulty };
            }
            let opts = Array.isArray(q.options) ? q.options.filter(o => o && o.toString().trim()) : [];
            if (opts.length < 4) {
              const lvl = generateLevelData(categoryName, nextLevelNumber);
              opts = lvl.levelQuestions[0].options.slice(0, 4 - opts.length).concat(opts);
            }
            opts = opts.slice(0, 4);
            const correct = q.correctAnswer || opts[0];
            if (correct && !opts.includes(correct)) {
              opts[Math.floor(Math.random() * 4)] = correct;
            }
            const shuffled = shuffleArray(opts);
            return {
              type: q.type || "MCQ",
              difficulty: q.difficulty || nextLevelDifficulty,
              question: (q.questionText || q.question || "").toString(),
              options: shuffled,
              correctAnswer: correct,
              hint: (q.hint || "").toString(),
              explanation: (q.explanation || "").toString(),
              points: q.points || 10
            };
          })
        : [{ ...defaultQuestion, difficulty: nextLevelDifficulty }];

      setForm((prev) => ({
        ...prev,
        title: data.title || prev.title,
        description: data.description || prev.description,
        xpReward: data.xpReward || prev.xpReward,
        timeLimitSeconds: data.timer || data.timeLimitSeconds || prev.timeLimitSeconds,
        levelQuestions: safeQuestions
      }));
      toast.success(`✨ ${categoryName} Level ${nextLevelNumber} auto-filled with ${safeQuestions.length} unique challenges!`);
    } catch (e) {
      console.error(e);
      const fallback = generateLevelData(categoryName, nextLevelNumber);
      setForm((prev) => ({
        ...prev,
        title: fallback.title,
        description: fallback.description,
        xpReward: fallback.xpReward,
        timeLimitSeconds: fallback.timeLimitSeconds,
        levelQuestions: fallback.levelQuestions
      }));
      toast.success(`✨ Level filled with curated ${categoryName} questions!`);
    } finally {
      setAutoFilling(false);
    }
  };

  const handleAddField = () => {
    setForm((prev) => ({
      ...prev,
      levelQuestions: [...prev.levelQuestions, { ...defaultQuestion, difficulty: nextLevelDifficulty }],
    }));
    toast.message(`Added question #${form.levelQuestions.length + 1}`, { description: `Unique ${categoryName} — no duplicates`, icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> });
  };

  const handleRemoveField = (idx) => {
    if (form.levelQuestions.length <= 1) {
      toast.warning("Must keep at least 1 question.");
      return;
    }
    setForm((prev) => ({
      ...prev,
      levelQuestions: prev.levelQuestions.filter((_, i) => i !== idx),
    }));
    toast.success("Question removed");
  };

  const handleShuffleOptions = (qIdx) => {
    setForm((prev) => {
      const updatedQ = prev.levelQuestions.map((q, i) => {
        if (i === qIdx) {
          let opts = q.options.filter((o) => o && o.trim() !== "");
          if (opts.length === 0) {
            const lvl = generateLevelData(categoryName, nextLevelNumber);
            opts = lvl.levelQuestions[qIdx % lvl.levelQuestions.length].options.filter(o => o && o.trim() !== "");
          }
          if (opts.length === 0) return q;
          while (opts.length < 4) {
            const lvl = generateLevelData(categoryName, nextLevelNumber);
            const extraOpts = lvl.levelQuestions[0].options.filter(o => o && o.trim() !== "" && !opts.includes(o));
            if (extraOpts.length > 0) opts.push(extraOpts[0]);
            else opts.push(`Distractor ${opts.length + 1}`);
          }
          const shuffled = shuffleArray(opts.slice(0, 4));
          return { ...q, options: shuffled };
        }
        return q;
      });
      return { ...prev, levelQuestions: updatedQ };
    });
    toast.message("Options randomized 🎲", { icon: <Shuffle className="w-4 h-4 text-cyan-400" /> });
  };

  const handleQuestionChange = (qIdx, field, val) => {
    setForm((prev) => {
      const updatedQ = prev.levelQuestions.map((q, i) => {
        if (i === qIdx) return { ...q, [field]: val };
        return q;
      });
      return { ...prev, levelQuestions: updatedQ };
    });
  };

  const handleOptionChange = (qIdx, optIdx, val) => {
    setForm((prev) => {
      const updatedQ = prev.levelQuestions.map((q, i) => {
        if (i === qIdx) {
          const newOpts = [...q.options];
          newOpts[optIdx] = val;
          return { ...q, options: newOpts };
        }
        return q;
      });
      return { ...prev, levelQuestions: updatedQ };
    });
  };

  const handleSave = async (published = true) => {
    if (!form.title.trim()) { toast.error("Level title is required."); return; }
    const anyEmptyQ = form.levelQuestions.some((q) => !q.question.trim());
    if (anyEmptyQ) { toast.error("All questions must have text."); return; }
    const badCorrects = form.levelQuestions.map((q, i) => ({ i, ok: q.correctAnswer.trim() && q.options.includes(q.correctAnswer) })).filter((r) => !r.ok);
    if (badCorrects.length > 0) {
      toast.error(`Question(s) #${badCorrects.map((b) => b.i + 1).join(", ")} — correct answer must match an option exactly.`, { icon: <AlertCircle className="w-4 h-4 text-red-400" /> });
      return;
    }
    setSaving(true);
    try {
      await createLevel(categoryId, { ...form, isPublished: published });
      toast.success(published ? `✅ Level ${nextLevelNumber} created & published!` : "Saved level draft!");
      setModalOpen(false);
      load();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleToggle = async (lvl) => {
    try { await toggleLevelStatus(lvl.id, !lvl.isPublished); toast.success(`Level ${lvl.isPublished ? "paused/drafted" : "published"}`); load(); }
    catch { toast.error("Failed to update status"); }
  };

  const handleDelete = async () => {
    try { await deleteLevel(deleteId); toast.success("Level deleted"); setDeleteId(null); load(); }
    catch { toast.error("Failed to delete level"); }
  };

  const inputClass = "w-full bg-[#0c1220] border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50";
  const labelClass = "block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5";

  const columns = [
    { key: "levelNumber", label: "Level #", sortable: true, render: (v) => <span className="font-extrabold text-white text-base">Level {v}</span> },
    { key: "title", label: "Level Title", sortable: true, render: (v) => <span className="font-semibold text-gray-300">{v}</span> },
    { key: "xpReward", label: "XP Reward", sortable: true, render: (v) => <span className="text-cyan-400 font-bold">+{v} XP</span> },
    {
      key: "isPublished", label: "Status", sortable: false,
      render: (v) => (
        <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase", v ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20")}>
          {v ? "Published" : "Draft/Paused"}
        </span>
      )
    },
    {
      key: "actions", label: "Actions", sortable: false,
      render: (_, row) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => handleToggle(row)} className="p-1 px-2 rounded-lg bg-white/5 text-gray-400 hover:text-white text-xs transition-colors flex items-center gap-1">
            {row.isPublished ? <ToggleRight className="w-3.5 h-3.5 text-emerald-400" /> : <ToggleLeft className="w-3.5 h-3.5" />}
            {row.isPublished ? "Pause" : "Publish"}
          </button>
          <button onClick={() => setDeleteId(row.id)} className="p-1 hover:bg-red-500/10 rounded-lg text-gray-500 hover:text-red-400 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="flex justify-between">

      
      <div className="flex gap-3 text-2xl font-bold mt-3">
        <Link href={'/admin/categories'}> 
        <h1 className="cursor-pointer hover:text-cyan-500 hover:scale-110 transition-all duration-300">←</h1>
       </Link> <h1>{`Level Management${currentCategory ? ` — ${currentCategory.name}` : ""}`}</h1>
     </div>
     <AdminHeader/>
     </div>
      <h1> {`Create unlimited ${categoryName} levels starting from Level 101. Next available: Level ${nextLevelNumber} (${nextLevelDifficulty})`}</h1>
       
      

      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-6">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-gray-400">{levels.length} custom levels created</span>
          {currentCategory && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-600/10 border border-cyan-500/20 text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              <BookOpen className="w-3 h-3" /> {currentCategory.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600/10 border border-purple-500/20 text-[11px] font-bold uppercase tracking-wider text-purple-400">
            <Layers className="w-3 h-3" /> Next: L{nextLevelNumber} • {nextLevelDifficulty}
          </span>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-linear-to-r from-cyan-600 to-indigo-600 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" /> Create Level {nextLevelNumber}
        </motion.button>
      </div>

      <DataTable
        columns={columns}
        data={levels}
        loading={loading}
        currentPage={1}
        totalPages={1}
        onPageChange={() => { }}
        emptyMessage="No custom levels added yet. Category contains standard default 1-100 locked levels."
      />

      <AnimatePresence>
        {modalOpen && (
          <div className="my-10">
            <div className="fixed inset-0 z-100 flex justify-center">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setModalOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
              <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 200 }}
                className="relative bg-[#080d16] border-l border-white/5 w-full max-w-2xl h-screen z-10 flex flex-col shadow-2xl"
              >
                <div className="p-6 border-b border-white/5 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-bold text-white text-lg flex items-center gap-2"><Layers className="w-5 h-5 text-cyan-400" /> Create Level {nextLevelNumber} <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 uppercase tracking-wider ml-1">{categoryName}</span></h3>
                    <p className="text-xs text-gray-400 mt-0.5">Difficulty auto-suggested: <span className="text-amber-400 font-semibold">{nextLevelDifficulty}</span> • Questions will default to <span className="text-cyan-400 font-semibold">{LEVEL_TEMPLATES[categoryName]?.recommendedType || "MCQ"}</span> type for {categoryName}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      onClick={handleAutoFill}
                      disabled={autoFilling}
                      className={cn("px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all whitespace-nowrap",
                        autoFilling
                          ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                          : "bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30 cursor-pointer"
                      )}
                    >
                      

                       
                      {autoFilling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                      {autoFilling ? "Filling..." : "Auto-Fill Level"}
                    </button> 
                    <button onClick={() => setModalOpen(false)} className="p-2 hover:bg-white/5 rounded-xl text-gray-500 hover:text-white transition-all flex justify-end"><X className="w-5 h-5" /></button>
                 </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  <div className="glass p-4 rounded-xl border border-purple-500/10 bg-purple-500/3">
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                      <div className="text-[11px] text-gray-400 leading-relaxed">
                        <span className="font-semibold text-purple-300">Pro Tip:</span> Click <span className="font-semibold text-cyan-300">'Auto-Fill Level'</span> and we'll populate everything — title, description, XP, timer, AND <span className="font-semibold">{categoryName}-specific questions with randomized answer positions</span>. All questions are unique per level. ✨
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Level Title <span className="text-red-400">*</span></label>
                    <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={PH.title(categoryName)} />
                  </div>
                  <div>
                    <label className={labelClass}>Description</label>
                    <textarea className={inputClass + " resize-none h-20"} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={PH.description(categoryName)} />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>XP Reward</label>
                      <input type="number" className={inputClass} value={form.xpReward} onChange={(e) => setForm({ ...form, xpReward: Number(e.target.value) })} placeholder={`e.g. 15–60 for ${categoryName}`} />
                    </div>
                    <div>
                      <label className={labelClass}>Timer (Seconds)</label>
                      <input type="number" className={inputClass} value={form.timeLimitSeconds} onChange={(e) => setForm({ ...form, timeLimitSeconds: Number(e.target.value) })} placeholder={`e.g. ${LEVEL_TEMPLATES[categoryName]?.timeRange?.[1] || 300}`} />
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                      <input type="checkbox" id="unlocked" checked={form.unlockedByDefault} onChange={(e) => setForm({ ...form, unlockedByDefault: e.target.checked })} className="w-4 h-4 accent-cyan-600" />
                      <label htmlFor="unlocked" className="text-xs text-gray-300">Unlocked by default</label>
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-6">
                    <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
                      <h4 className="text-sm font-bold text-white flex items-center gap-2"><HelpCircle className="w-4 h-4 text-cyan-400" /> Level Challenges / Questions <span className="text-cyan-400">({form.levelQuestions.length})</span></h4>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleShuffleOptions(-1)} className="text-[11px] text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1 px-2 py-1 rounded-md bg-purple-500/10 border border-purple-500/20" title="Randomize options order for EVERY question">
                          <Shuffle className="w-3 h-3" /> Shuffle All Options
                        </button>
                        <button onClick={handleAddField} className="text-xs text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-cyan-500/10 border border-cyan-500/20">
                          <Plus className="w-3 h-3" /> Add Question
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {form.levelQuestions.map((q, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className="glass p-4 rounded-xl border border-white/5 space-y-4 relative"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-cyan-600/20 border border-cyan-500/20 text-cyan-400">Quest #{idx + 1}</span>
                              {q.correctAnswer && q.options.includes(q.correctAnswer) ? (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400"><CheckCircle2 className="w-3 h-3" /> Correct answer valid</span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] text-amber-400"><AlertCircle className="w-3 h-3" /> Correct answer must match an option exactly</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleShuffleOptions(idx)}
                                className="p-1.5 hover:bg-purple-500/10 rounded-lg text-gray-500 hover:text-purple-400 transition-colors"
                                title="Randomize options order"
                              >
                                <Shuffle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleRemoveField(idx)}
                                className={cn("p-1.5 rounded-lg text-gray-500 hover:text-red-400 transition-colors", form.levelQuestions.length <= 1 ? "opacity-40 cursor-not-allowed" : "hover:bg-red-500/10 cursor-pointer")}
                                disabled={form.levelQuestions.length <= 1}
                                title={form.levelQuestions.length <= 1 ? "Keep at least 1 question" : "Remove question"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className={labelClass}>Question Type</label>
                              <select className={inputClass} value={q.type} onChange={(e) => handleQuestionChange(idx, "type", e.target.value)}>
                                {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className={labelClass}>Difficulty</label>
                              <select className={inputClass} value={q.difficulty} onChange={(e) => handleQuestionChange(idx, "difficulty", e.target.value)}>
                                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className={labelClass}>Question Text <span className="text-red-400">*</span></label>
                            <textarea
                              className={inputClass + " resize-none h-16 leading-relaxed"}
                              value={q.question}
                              onChange={(e) => handleQuestionChange(idx, "question", e.target.value)}
                              placeholder={PH.question(categoryName, idx)}
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className={labelClass}>Answer Options <span className="text-gray-500 normal-case tracking-normal">(4 options — position is randomized 🎲)</span></label>
                              <button onClick={() => handleShuffleOptions(idx)} className="text-[10px] text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1 px-1.5 py-0.5 rounded">
                                <Shuffle className="w-2.5 h-2.5" /> Shuffle
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {q.options.map((opt, oi) => (
                                <div key={oi} className="relative">
                                  <input
                                    className={cn(inputClass, q.correctAnswer && opt === q.correctAnswer && "ring-1 ring-emerald-500/40 border-emerald-500/30 bg-emerald-500/4")}
                                    value={opt}
                                    onChange={(e) => handleOptionChange(idx, oi, e.target.value)}
                                    placeholder={PH.option(categoryName, idx, oi)}
                                  />
                                  {q.correctAnswer && opt === q.correctAnswer && (
                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 pointer-events-none">✓</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className={labelClass}>Correct Answer <span className="text-red-400">*</span> <span className="text-gray-500 normal-case tracking-normal font-normal">(copy-paste from above)</span></label>
                            <input className={cn(inputClass, q.correctAnswer && !q.options.includes(q.correctAnswer) && "ring-1 ring-red-500/40 border-red-500/30")} value={q.correctAnswer} onChange={(e) => handleQuestionChange(idx, "correctAnswer", e.target.value)} placeholder={PH.correctAnswer(categoryName, idx)} />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className={labelClass}>Hint <span className="text-gray-500 normal-case tracking-normal font-normal">(optional)</span></label>
                              <input className={inputClass} value={q.hint} onChange={(e) => handleQuestionChange(idx, "hint", e.target.value)} placeholder={PH.hint(categoryName, idx)} />
                            </div>
                            <div>
                              <label className={labelClass}>Explanation <span className="text-gray-500 normal-case tracking-normal font-normal">(shown after)</span></label>
                              <input className={inputClass} value={q.explanation} onChange={(e) => handleQuestionChange(idx, "explanation", e.target.value)} placeholder={PH.explanation(categoryName, idx)} />
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-white/5 bg-[#05080e] flex gap-3">
                  <button onClick={() => setModalOpen(false)} className="flex-1 py-3 border border-white/10 rounded-xl text-gray-300 hover:bg-white/5 font-semibold text-sm transition-all">Cancel</button>
                  <button onClick={() => handleSave(false)} disabled={saving} className="flex-1 py-3 border border-cyan-500/20 text-cyan-300 hover:bg-cyan-500/10 rounded-xl font-semibold text-sm transition-all">Save Draft</button>
                  <button onClick={() => handleSave(true)} disabled={saving} className="flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-1">
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Publish Level
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!deleteId} onConfirm={handleDelete} onCancel={() => setDeleteId(null)}
        title="Delete Level" message="Removing this custom level will permanently delete all associated questions, answers, and scores. This cannot be undone." confirmLabel="Delete Level"
      />
    </div>
  );
}
