"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Sparkles, RefreshCw, Check, Trash2, Edit2, Save, Globe, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { generateAutoFillDataAction } from "@/actions/ai";
import AdminHeader from "@/components/admin/AdminHeader";

const CATEGORIES = [
    "Coding", "Mathematics", "Puzzles","Aptitude", "English Grammar"]

const DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert", "Insane"];
const BATTLE_TYPES = ["MCQ", "Typing", "Coding", "Math", "Puzzle", "Voice", "Mixed Challenge"];
const DURATIONS = [
    { label: "1 Minute", value: 60 },
    { label: "1.5 Minutes", value: 90 },
    { label: "2 Minutes", value: 120 },
    { label: "3 Minutes", value: 180 },
    { label: "5 Minutes", value: 300 },
];

const CATEGORY_AUTOFILL_TEMPLATES = {
    "Coding": {
        titles: ["Code Clash Royale", "Syntax Showdown", "Algorithm Arena", "Debug Duel", "Byte Battle"],
        descriptions: [
            "A high-stakes coding challenge testing algorithms, data structures, and language syntax mastery.",
            "Prove your programming prowess with questions on logic, optimization, and clean code practices.",
            "An intense coding battle covering languages, frameworks, and computational thinking."
        ],
        battleType: "Coding",
        members: 4,
        duration: 300,
        questionCount: 10
    },
    "Mathematics": {
        titles: ["Math Olympiad Clash", "Number Ninja Showdown", "Algebra Arena", "Geometry Gauntlet", "Calculus Clash"],
        descriptions: [
            "Crunch numbers, solve equations, and prove your mathematical superiority in this arena.",
            "A thrilling math battle testing arithmetic, algebra, geometry, and problem-solving skills.",
            "Sharpen your pencils and your minds as you tackle numerical challenges head-to-head."
        ],
        battleType: "Math",
        members: 4,
        duration: 180,
        questionCount: 12
    },
    "Logical Reasoning": {
        titles: ["Logic Labyrinth", "Reasoning Rumble", "Deduction Duel", "Inference Inferno", "Syllogism Showdown"],
        descriptions: [
            "Navigate through puzzles, patterns, and deductive reasoning in this mind-bending arena.",
            "Test your critical thinking with logical sequences, analogies, and brain teasers.",
            "A battle of wits where only the sharpest minds can outreason their opponents."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 10
    },
    "Puzzles": {
        titles: ["Puzzle Pandemonium", "Enigma Elite", "Riddle Rampage", "Conundrum Clash", "Brainteaser Battle"],
        descriptions: [
            "Solve riddles, unravel patterns, and crack codes in this ultimate puzzle challenge arena.",
            "A chaotic collection of visual, logical, and lateral thinking puzzles to conquer.",
            "Put your problem-solving creativity to the test with mind-bending puzzles."
        ],
        battleType: "Puzzle",
        members: 4,
        duration: 300,
        questionCount: 8
    },
    "General Knowledge": {
        titles: ["Trivia Titan Clash", "Knowledge Kaos", "Quiz Quest", "Info Inferno", "Fact Frenzy"],
        descriptions: [
            "From pop culture to world facts — prove you're the ultimate trivia champion.",
            "A general knowledge bonanza spanning science, history, arts, and everything in between.",
            "Showcase your encyclopedic knowledge in this all-encompassing trivia battle."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 15
    },
    "Aptitude": {
        titles: ["Aptitude Assault", "Quant Quake", "Verbal Velocity", "Reasoning Riot", "Placement Prep"],
        descriptions: [
            "Quantitative, verbal, and logical aptitude — the complete competitive exam bootcamp.",
            "Hone your placement and competitive exam skills with this rigorous aptitude arena.",
            "Race against time solving quantitative, reasoning, and data interpretation questions."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 12
    },
    "IQ Challenge": {
        titles: ["IQ Inferno", "Brain Battle", "Intelligence Ironman", "Cerebral Clash", "Mental Marathon"],
        descriptions: [
            "Spatial reasoning, pattern recognition, and mental agility — the ultimate IQ test.",
            "A grueling IQ gauntlet featuring sequences, matrices, and logic puzzles.",
            "Push the limits of your cognitive abilities in this intelligence arena."
        ],
        battleType: "MCQ",
        members: 2,
        duration: 180,
        questionCount: 15
    },
    "Memory Training": {
        titles: ["Memory Mayhem", "Recall Rumble", "Mnemonic Madness", "Forget-Me-Not Frenzy", "Brain Bank Battle"],
        descriptions: [
            "Memorize, retain, recall! Train your brain with memory-intensive challenges.",
            "Flex your hippocampus with sequences, visual memory, and rapid recall tasks.",
            "How much can you remember? Prove your memorization skills in this arena."
        ],
        battleType: "MCQ",
        members: 2,
        duration: 180,
        questionCount: 10
    },
    "Chess Tactics": {
        titles: ["Checkmate Clash", "Tactic Titan", "Gambit Gauntlet", "Opening Offensive", "Endgame Elite"],
        descriptions: [
            "Forks, pins, skewers — master tactical patterns and outsmart your chess opponents.",
            "A tactics-only chess arena featuring puzzles, openings, and endgame techniques.",
            "Sharpen your chess IQ with combinations, sacrifices, and mating patterns."
        ],
        battleType: "Puzzle",
        members: 2,
        duration: 300,
        questionCount: 8
    },
    "Word Games": {
        titles: ["Word Wizard War", "Vocab Vortex", "Scrabble Showdown", "Lexicon Lightning", "Punisher's Arena"],
        descriptions: [
            "Unscramble, define, and dominate with your vocabulary and wordplay skills.",
            "A lexical battle of anagrams, synonyms, antonyms, and word puzzles.",
            "Prove your mastery of language in this thrilling word-based arena."
        ],
        battleType: "Typing",
        members: 4,
        duration: 180,
        questionCount: 10
    },
    "English Grammar": {
        titles: ["Grammar Gladiator", "Syntax Skirmish", "Punctuation Pandemonium", "Tense Tussle", "Vocab Vanguard"],
        descriptions: [
            "Tenses, articles, prepositions — prove you're a grammar master.",
            "Battle through parts of speech, sentence structure, and punctuation rules.",
            "A linguistic arena testing every rule in the English grammar book."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 120,
        questionCount: 12
    },
    "Science": {
        titles: ["Science Storm", "Lab Legends", "Physics Phight", "Chemistry Clash", "Biology Battleground"],
        descriptions: [
            "Physics, chemistry, biology — which scientist reigns supreme in this arena?",
            "An explosive battle across all branches of science, from atoms to ecosystems.",
            "Prove your scientific knowledge with questions ranging from basic to advanced."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 12
    },
    "History": {
        titles: ["History Havoc", "Chronicle Clash", "Time Traveler's Trivia", "Dynasty Duel", "Epoch Epic"],
        descriptions: [
            "From ancient civilizations to modern times — who knows history best?",
            "A journey through the ages with kings, wars, revolutions, and turning points.",
            "Test your knowledge of world events, dates, and historical figures."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 12
    },
    "Geography": {
        titles: ["Geo Gladiator", "Continent Clash", "Capital Chaos", "Atlas Assault", "Terrain Tussle"],
        descriptions: [
            "Capitals, countries, rivers, mountains — are you a true globe-trotter?",
            "A geographical gauntlet spanning maps, landmarks, cultures, and terrains.",
            "Navigate through the world's geography in this location-based battle arena."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 12
    },
    "Visual Reasoning": {
        titles: ["Vision Vanguard", "Pattern Pandemonium", "Spatial Skirmish", "Matrix Mayhem", "Figure Frenzy"],
        descriptions: [
            "Spot patterns, rotate shapes, and decode visual puzzles in this eye-opening arena.",
            "Spatial awareness meets pattern recognition — a visual battle for the sharp-eyed.",
            "Decode matrices, odd-man-out sequences, and visual analogies like a pro."
        ],
        battleType: "MCQ",
        members: 4,
        duration: 180,
        questionCount: 10
    }
};

function buildGeminiPrompt({ category, difficulty, members, questionCount, battleType, duration }) {
    return `You are a competitive learning platform question generator for BattleByte.

Generate exactly ${questionCount} ${difficulty.toLowerCase()} level questions for the "${category}" category.
Battle type: ${battleType}. Duration: ${Math.floor(duration / 60)} minutes. Players: ${members}.

Return a valid JSON array with exactly this structure:
[
  {
    "id": 1,
    "question": "A specific question text here",
    "type": "${battleType}",
    "options": ["First option", "Second option", "Third option", "Fourth option"],
    "correctAnswer": "Exact text of the correct option",
    "hint": "A helpful hint",
    "explanation": "Why this answer is correct",
    "difficulty": "${difficulty}",
    "points": 10
  }
]

IMPORTANT RULES:
1. For MCQ type, ALWAYS provide exactly 4 distinct options.
2. The "correctAnswer" MUST randomly be the first, second, third, or fourth option. Do NOT always make the first option the correct one! Randomize the position of the correct answer.
3. The "correctAnswer" MUST perfectly match one of the strings in the "options" array.
4. For Coding type, use code snippets. For Math, include formulas.
5. Return ONLY the JSON array, no markdown formatting.`;
}

export default function NewArenaPage() {
    const [form, setForm] = useState({
        title: "", description: "", category: "", difficulty: "Medium",
        battleType: "MCQ", members: 2, duration: 120, questionCount: 10, visibility: "Public",
    });
    const [generating, setGenerating] = useState(false);
    const [generatedQuestions, setGeneratedQuestions] = useState([]);
    const [editingIdx, setEditingIdx] = useState(null);
    const [editText, setEditText] = useState("");
    const [saving, setSaving] = useState(false);
    const [autoFilling, setAutoFilling] = useState(false);

    const isCategorySelected = form.category && form.category.trim() !== "";

    const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const getLocalAutofill = (category, difficulty) => {
        const template = CATEGORY_AUTOFILL_TEMPLATES[category] || CATEGORY_AUTOFILL_TEMPLATES["General Knowledge"];
        const titleBase = getRandomItem(template.titles);
        const descBase = getRandomItem(template.descriptions);
        const difficultyLabel = difficulty.toLowerCase();

        const difficultyAdjustments = {
            easy: { members: 4, duration: 120, questionCount: 5, suffix: " (Beginner)" },
            medium: { members: 4, duration: 180, questionCount: 10, suffix: "" },
            hard: { members: 2, duration: 180, questionCount: 12, suffix: " (Advanced)" },
            expert: { members: 2, duration: 300, questionCount: 15, suffix: " (Expert Mode)" },
            insane: { members: 2, duration: 480, questionCount: 20, suffix: " (INSANE Challenge)" }
        };
        const adj = difficultyAdjustments[difficultyLabel] || difficultyAdjustments.medium;

        return {
            title: titleBase + adj.suffix,
            description: `${descBase} ${difficultyLabel.charAt(0).toUpperCase() + difficultyLabel.slice(1)} difficulty — ${adj.questionCount} questions, ${Math.floor(adj.duration / 60)} minutes.`,
            categoryName: category,
            difficulty: difficulty,
            members: adj.members,
            duration: adj.duration,
            questionCount: adj.questionCount,
            battleType: template.battleType
        };
    };

    const handleAutoFill = async () => {
        if (!isCategorySelected) {
            toast.error("Please select a category first.");
            return;
        }
        setAutoFilling(true);
        try {
            let autofillData = null;
            try {
                const res = await generateAutoFillDataAction({
                    formType: "arena",
                    category: form.category,
                    difficulty: form.difficulty
                });
                if (res.success && res.data) {
                    autofillData = res.data;
                }
            } catch (aiErr) {
                console.warn("AI autofill failed, using local templates:", aiErr);
            }
            if (!autofillData) {
                autofillData = getLocalAutofill(form.category, form.difficulty);
            }
            setForm(prev => ({
                ...prev,
                title: autofillData.title || prev.title,
                description: autofillData.description || prev.description,
                category: autofillData.categoryName || prev.category,
                difficulty: autofillData.difficulty || prev.difficulty,
                members: autofillData.members || prev.members,
                duration: autofillData.duration || prev.duration,
                questionCount: autofillData.questionCount || prev.questionCount,
                battleType: autofillData.battleType || prev.battleType
            }));
            toast.success("Form magically filled! ✨");
        } catch (e) {
            const fallback = getLocalAutofill(form.category, form.difficulty);
            setForm(prev => ({
                ...prev,
                title: fallback.title,
                description: fallback.description,
                category: fallback.categoryName,
                difficulty: fallback.difficulty,
                members: fallback.members,
                duration: fallback.duration,
                questionCount: fallback.questionCount,
                battleType: fallback.battleType
            }));
            toast.success("Form filled with category defaults! ✨");
        } finally {
            setAutoFilling(false);
        }
    };

    const handleGenerate = async () => {
        if (!form.title.trim()) { toast.error("Please enter a battle title first."); return; }
        if (!isCategorySelected) { toast.error("Please select a category first."); return; }
        setGenerating(true);
        setGeneratedQuestions([]);
        try {
            const res = await fetch("/api/admin/generate-battle", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: buildGeminiPrompt(form), formData: form }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Generation failed");
            const validatedQuestions = (data.questions || []).map((q, idx) => {
                let options = q.options || [];
                if (options.length === 0) {
                    options = ["Option A", "Option B", "Option C", "Option D"];
                }
                while (options.length < 4) {
                    options.push(`Option ${String.fromCharCode(65 + options.length)}`);
                }
                options = options.slice(0, 4);
                let correctAnswer = q.correctAnswer || options[0];
                if (!options.includes(correctAnswer)) {
                    const randomIdx = Math.floor(Math.random() * 4);
                    options[randomIdx] = correctAnswer;
                }
                const shuffled = [...options].sort(() => Math.random() - 0.5);
                const finalCorrect = options.find(o => options.includes(correctAnswer)) || shuffled[0];
                return {
                    id: (q.id || idx + 1),
                    question: q.question || `Question ${idx + 1} for ${form.category}`,
                    type: q.type || form.battleType || "MCQ",
                    options: shuffled,
                    correctAnswer: correctAnswer,
                    hint: q.hint || `Think about core ${form.category} concepts.`,
                    explanation: q.explanation || `The correct answer demonstrates key ${form.category} principles.`,
                    difficulty: q.difficulty || form.difficulty,
                    points: q.points || (form.difficulty === "Hard" || form.difficulty === "Expert" ? 20 : 10)
                };
            });
            setGeneratedQuestions(validatedQuestions);
            toast.success(`Generated ${validatedQuestions.length} questions!`);
        } catch (err) {
            toast.error(err.message || "Failed to generate battle questions. Check Gemini API key.");
        } finally {
            setGenerating(false);
        }
    };

    const handleDeleteQuestion = (idx) => {
        setGeneratedQuestions((prev) => prev.filter((_, i) => i !== idx));
        toast.success("Question removed");
    };

    const handleRegenerateQuestion = async (idx) => {
        toast.info("Regenerating single question...");
        // Placeholder — regenerates full prompt and replaces one question
    };

    const handleEditQuestion = (idx) => {
        setEditingIdx(idx);
        setEditText(generatedQuestions[idx].question);
    };

    const handleSaveEdit = (idx) => {
        setGeneratedQuestions((prev) => prev.map((q, i) => i === idx ? { ...q, question: editText } : q));
        setEditingIdx(null);
        setEditText("");
        toast.success("Question updated");
    };

    const handlePublish = async (draft = false) => {
        if (generatedQuestions.length === 0) { toast.error("Generate questions first."); return; }
        setSaving(true);
        try {
            const res = await fetch("/api/admin/publish-arena", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...form, questions: generatedQuestions, draft }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed");
            toast.success(draft ? "Saved as draft!" : "Arena published successfully!");
            if (!draft) {
                setGeneratedQuestions([]);
                setForm({ title: "", description: "", category: CATEGORIES[0], difficulty: "Medium", battleType: "MCQ", members: 2, duration: 120, questionCount: 10, visibility: "Public" });
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const selectClass = "w-full bg-[#0c1220] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500/50";
    const inputClass = "w-full bg-[#0c1220] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50";
    const labelClass = "block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5";

    return (
        <div>
            <AdminHeader title="New Arena" subtitle="Generate AI-powered public battle arenas" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Config Form */}
                <div className="lg:col-span-1 space-y-5">
                    <div className="glass rounded-2xl border border-white/5 p-6 space-y-4 relative">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <Swords className="w-4 h-4 text-cyan-400" /> Battle Configuration
                            </h3>
                            {/* Auto-Fill Button — enabled only when a category is selected */}
                            <button
                                onClick={handleAutoFill}
                                disabled={!isCategorySelected || autoFilling}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                                    !isCategorySelected
                                        ? "bg-white/5 text-gray-600 border border-white/10 cursor-not-allowed opacity-60"
                                        : "bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30"
                                }`}
                                title={!isCategorySelected ? "Select a category to enable auto-fill" : "Auto-fill form with suggested values"}
                            >
                                {autoFilling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                {autoFilling ? "Filling..." : "Auto-Fill"}
                            </button>
                        </div>

                        <div>
                            <label className={labelClass}>Battle Title *</label>
                            <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Coding Showdown v1" />
                        </div>

                        <div>
                            <label className={labelClass}>Description</label>
                            <textarea className={inputClass + " resize-none h-20"} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description..." />
                        </div>

                        <div>
                            <label className={labelClass}>Category {isCategorySelected ? "" : <span className="text-red-400">*</span>}</label>
                            <select
                                className={`${selectClass} ${!isCategorySelected ? "text-gray-500" : "text-white"}`}
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                            >
                                <option value="" disabled>— Select a Category —</option>
                                {CATEGORIES.map((c) => <option key={c} value={c} className="text-white">{c}</option>)}
                            </select>
                            {isCategorySelected && (
                                <p className="mt-1 text-[10px] text-cyan-400/70">✓ Category selected — Auto-Fill is now enabled</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className={labelClass}>Difficulty</label>
                                <select className={selectClass} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                                    {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Battle Type</label>
                                <select className={selectClass} value={form.battleType} onChange={(e) => setForm({ ...form, battleType: e.target.value })}>
                                    {BATTLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className={labelClass}>Members</label>
                                <select className={selectClass} value={form.members} onChange={(e) => setForm({ ...form, members: Number(e.target.value) })}>
                                    {[2, 3, 4].map((m) => <option key={m} value={m}>{m} Players</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Duration</label>
                                <select className={selectClass} value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}>
                                    {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className={labelClass}>Question Count</label>
                                <select className={selectClass} value={form.questionCount} onChange={(e) => setForm({ ...form, questionCount: Number(e.target.value) })}>
                                    {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} Questions</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Visibility</label>
                                <select className={selectClass} value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
                                    {["Public", "Featured"].map((v) => <option key={v} value={v}>{v}</option>)}
                                </select>
                            </div>
                        </div>

                        <motion.button
                            onClick={handleGenerate}
                            disabled={generating || !form.title.trim() || !isCategorySelected}
                            whileHover={(!generating && form.title.trim() && isCategorySelected) ? { scale: 1.02 } : {}}
                            whileTap={(!generating && form.title.trim() && isCategorySelected) ? { scale: 0.98 } : {}}
                            className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                                generating || !form.title.trim() || !isCategorySelected
                                    ? "bg-gray-700/50 text-gray-500 cursor-not-allowed opacity-60"
                                    : "bg-linear-to-r cursor-pointer from-cyan-600 to-indigo-600 shadow-cyan-500/20 text-white"
                            }`}
                            title={!isCategorySelected ? "Select a category first" : !form.title.trim() ? "Enter a battle title first" : "Generate AI-powered questions"}
                        >
                            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            {generating ? "Generating..." : "Generate Battle"}
                        </motion.button>
                        {(!isCategorySelected || !form.title.trim()) && (
                            <p className="text-[10px] text-gray-500 text-center -mt-2">
                                {!isCategorySelected && !form.title.trim()
                                    ? "Select a category and enter a title to generate battle"
                                    : !isCategorySelected
                                        ? "Select a category to enable battle generation"
                                        : "Enter a battle title to enable generation"}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right: Preview Panel */}
                <div className="lg:col-span-2">
                    <AnimatePresence mode="wait">
                        {generatedQuestions.length === 0 ? (
                            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="glass rounded-2xl border border-white/5 h-full flex flex-col items-center justify-center p-12 text-center min-h-100"
                            >
                                <div className="text-6xl mb-4">⚡</div>
                                <h3 className="text-xl font-bold text-white mb-2">Ready to Generate</h3>
                                <p className="text-gray-400 text-sm max-w-xs">Configure your battle settings on the left, then click Generate to create AI-powered questions.</p>
                            </motion.div>
                        ) : (
                            <motion.div key="questions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                                {/* Action Bar */}
                                <div className="flex items-center justify-between glass p-4 rounded-2xl border border-white/5">
                                    <div className="text-sm text-gray-300 font-medium">
                                        <span className="text-cyan-400 font-bold">{generatedQuestions.length}</span> questions generated
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handleGenerate}
                                            disabled={generating}
                                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white transition-colors"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5" /> Regenerate All
                                        </button>
                                        <button
                                            onClick={() => handlePublish(true)}
                                            disabled={saving}
                                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white transition-colors"
                                        >
                                            <Save className="w-3.5 h-3.5" /> Save Draft
                                        </button>
                                        <button
                                            onClick={() => handlePublish(false)}
                                            disabled={saving}
                                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs text-white font-semibold transition-colors"
                                        >
                                            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                                            Publish Arena
                                        </button>
                                    </div>
                                </div>

                                {/* Questions List */}
                                <div className="space-y-3 max-h-150 overflow-y-auto pr-1">
                                    {generatedQuestions.map((q, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}
                                            className="glass p-4 rounded-xl border border-white/5 space-y-3"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-3 flex-1">
                                                    <div className="w-6 h-6 bg-cyan-600/30 rounded-lg text-cyan-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                                        {idx + 1}
                                                    </div>
                                                    {editingIdx === idx ? (
                                                        <textarea
                                                            className="flex-1 bg-white/5 border border-cyan-500/40 rounded-lg px-3 py-2 text-sm text-white resize-none"
                                                            value={editText}
                                                            onChange={(e) => setEditText(e.target.value)}
                                                            rows={3}
                                                        />
                                                    ) : (
                                                        <p className="text-sm text-gray-200 leading-relaxed">{q.question}</p>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    {editingIdx === idx ? (
                                                        <button onClick={() => handleSaveEdit(idx)} className="p-1.5 hover:bg-emerald-500/10 rounded-lg text-emerald-400 transition-colors">
                                                            <Check className="w-3.5 h-3.5" />
                                                        </button>
                                                    ) : (
                                                        <button onClick={() => handleEditQuestion(idx)} className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors">
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                    <button onClick={() => handleRegenerateQuestion(idx)} className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-blue-400 transition-colors">
                                                        <RefreshCw className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => handleDeleteQuestion(idx)} className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-500 hover:text-red-400 transition-colors">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>

                                            {q.options && (
                                                <div className="grid grid-cols-2 gap-2 ml-9">
                                                    {q.options.map((opt, oi) => (
                                                        <div key={oi} className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 ${opt === q.correctAnswer ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-white/5 text-gray-400"}`}>
                                                            {opt === q.correctAnswer && <Check className="w-3 h-3 shrink-0" />}
                                                            {opt}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="ml-9 flex items-center gap-3 flex-wrap">
                                                <span className="text-[10px] text-gray-500">💡 {q.hint}</span>
                                                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${q.difficulty === "Easy" ? "bg-emerald-500/10 text-emerald-400" :
                                                        q.difficulty === "Medium" ? "bg-amber-500/10 text-amber-400" :
                                                            "bg-red-500/10 text-red-400"
                                                    }`}>{q.difficulty}</span>
                                                <span className="text-[10px] text-cyan-400">+{q.points} pts</span>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
