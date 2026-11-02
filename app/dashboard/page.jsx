"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Play, Lock, CheckCircle2, User, Trophy, Clock, Brain, ArrowRight, RotateCcw, Volume2, Code, HelpCircle, Star, Sparkles, Lightbulb, Loader2, XCircle, ShieldAlert } from "lucide-react";
import { getDashboardCategories, getCategoryLevelsState, getLevelDetails, completeLevel } from "@/actions/user";
import { useUserDashboard } from "@/context/UserDashboardContext";
import { useAction } from "@/hooks/useAction";
import { useLoading } from "@/context/LoadingContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function SoloBattleHome() {
    const router = useRouter();
    const { refresh } = useUserDashboard();
    const { startLoading, stopLoading } = useLoading();
    const [categories, setCategories] = useState([]);
    const [selectedCat, setSelectedCat] = useState(null);
    const [levels, setLevels] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeLevel, setActiveLevel] = useState(null);
    const [gameQuestions, setGameQuestions] = useState([]);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [typingAnswer, setTypingAnswer] = useState("");
    const [score, setScore] = useState(0);
    const [correctAnswers, setCorrectAnswers] = useState(0);
    const [earnedPoints, setEarnedPoints] = useState(0);
    const [gameState, setGameState] = useState("map"); 
    const [countdown, setCountdown] = useState(3);
    const [timer, setTimer] = useState(0);
    const [xpReward, setXpReward] = useState(10);
    const timerRef = useRef(null);
    const isInitialLoad = useRef(true);

    useEffect(() => {
        startLoading();
        getDashboardCategories()
            .then(async (cats) => {
                setCategories(cats || []);
                if (cats && cats.length > 0) {
                    setSelectedCat(cats[0]);
                    const res = await getCategoryLevelsState(cats[0].id).catch(() => null);
                    setLevels(res?.levels || []);
                }
            })
            .catch(() => toast.error("Failed to load categories"))
            .finally(() => {
                setLoading(false);
                stopLoading();
                isInitialLoad.current = false;
            });
    }, []);

    useEffect(() => {
        if (isInitialLoad.current || !selectedCat) return;
        setLoading(true);
        startLoading();
        getCategoryLevelsState(selectedCat.id)
            .then((res) => {
                setLevels(res.levels || []);
            })
            .catch(() => toast.error("Failed to load levels"))
            .finally(() => {
                setLoading(false);
                stopLoading();
            });
    }, [selectedCat]);

    useEffect(() => {
        if (gameState === "countdown") {
            setCountdown(3);
            const timer = setInterval(() => {
                setCountdown((p) => {
                    if (p === 1) {
                        clearInterval(timer);
                        setGameState("playing");
                        return 3;
                    }
                    return p - 1;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [gameState]);

    useEffect(() => {
        if (gameState === "playing" && timer > 0) {
            timerRef.current = setInterval(() => {
                setTimer((t) => {
                    if (t <= 1) {
                        clearInterval(timerRef.current);
                        toast.warning("Time's up! Level timer expired.");
                        handleRetry();
                        return 0;
                    }
                    return t - 1;
                });
            }, 1000);
            return () => clearInterval(timerRef.current);
        }
    }, [gameState, timer]);

    const [handleStartLevel, isStartingLevel] = useAction(async (lvl) => {
        const details = await getLevelDetails(lvl.id);
        if (details?.redirectToPayment) {
            toast.error("Insufficient credit points! Redirecting to payment section...");
            router.push("/dashboard/payments");
            return;
        }
        refresh();
        setActiveLevel(lvl);
        setGameQuestions(details.questions || []);
        setCurrentQIndex(0);
        setScore(0);
        setCorrectAnswers(0);
        setEarnedPoints(0);
        setSelectedAnswer("");
        setTypingAnswer("");
        setTimer(details.timeLimitSeconds || 300);
        setXpReward(details.xpReward || 5);
        setGameState("countdown");
    });

    const handleAnswerSubmit = () => {
        const currentQ = gameQuestions[currentQIndex];
        if (!currentQ) return;

        const answer = currentQ.type.toLowerCase() === "typing" ? typingAnswer.trim() : selectedAnswer;
        if (!answer) {
            toast.error("Please supply an answer first.");
            return;
        }

        const isCorrect = answer.toLowerCase() === currentQ.correctAnswer.toLowerCase();
        const newCorrectCount = correctAnswers + (isCorrect ? 1 : 0);
        if (isCorrect) {
            setScore((s) => s + (currentQ.points || 5));
            setCorrectAnswers(newCorrectCount);
            toast.success("Correct answer!");
        } else {
            toast.error(`Incorrect! Correct: ${currentQ.correctAnswer}`);
        }

        setSelectedAnswer("");
        setTypingAnswer("");

        if (currentQIndex < gameQuestions.length - 1) {
            setCurrentQIndex((i) => i + 1);
        } else {
            // Completed last question
            clearInterval(timerRef.current);

            const totalQ = gameQuestions.length || 3;
            const isPerfect = newCorrectCount === totalQ;
            const maxP = activeLevel?.xpReward || xpReward || 5;
            // Only award points if ALL answers are correct
            const finalPointsEarned = isPerfect ? maxP : 0;

            setEarnedPoints(finalPointsEarned);
            setGameState("result");

            // Save progress to database — outcome is "win" ONLY when all correct
            completeLevel(activeLevel.id, selectedCat.id, {
                score: finalPointsEarned,
                correctAnswers: newCorrectCount,
                totalQuestions: totalQ,
                timeSpent: (activeLevel.timeLimitSeconds || 300) - timer,
                outcome: isPerfect ? "win" : "loss",
            })
                .then(() => {
                    if (isPerfect) {
                        toast.success("Perfect score! Next level unlocked!");
                    } else {
                        toast.info("Level not passed. Answer all questions correctly to unlock the next level.");
                    }
                    // Refresh levels so the UI reflects the new unlock state
                    getCategoryLevelsState(selectedCat.id)
                        .then((res) => setLevels(res.levels || []))
                        .catch(() => { });
                    // Refresh the sidebar's points and stats
                    refresh();
                })
                .catch(() => toast.error("Could not sync progress."));
        }
    };

    const handleRetry = () => {
        handleStartLevel(activeLevel);
    };

    const handleNextLevel = () => {
        // Find next level in sequence using the freshest levels array
        const currentIdx = levels.findIndex((l) => l.id === activeLevel.id);
        const nextLevel = levels[currentIdx + 1];
        if (nextLevel) {
            handleStartLevel(nextLevel);
        } else {
            setGameState("map");
            toast.success("You completed the final level in this category!");
        }
    };

    return (
        <div>
            {gameState === "map" && (
                <>
                    <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-cyan-900 mb-8 border-b border-white/5">
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setSelectedCat(cat)}
                                className={cn(
                                    "px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all uppercase border shrink-0",
                                    selectedCat?.id === cat.id
                                        ? "bg-cyan-600 border-cyan-500 text-white shadow-lg shadow-cyan-500/25"
                                        : "bg-[#0b1322] border-white/5 text-gray-400 hover:text-white"
                                )}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    <div className="text-center mb-8">
                        <h2 className="text-2xl font-black tracking-wide text-white">{selectedCat?.name || "Solo Challenge Arena"}</h2>
                        <p className="text-sm text-gray-400 mt-1">Conquer the levels snake to unlock new ranks & rewards</p>
                    </div>
                </>
            )}

            {gameState === "map" && (
                <div className="relative min-h-[50vh] flex flex-col items-center py-6">
                    {loading ? null : levels.length === 0 ? (
                        <div className="text-center py-20 glass rounded-3xl border border-white/5 max-w-md w-full px-6">
                            <Brain className="w-12 h-12 text-cyan-600/30 mx-auto mb-3" />
                            <h4 className="font-bold text-white text-base">Category levels coming soon</h4>
                            <p className="text-xs text-gray-500 mt-1">Admin has not published levels for this section yet.</p>
                        </div>
                    ) : (
                        <div className="relative flex flex-col items-center max-w-md w-full space-y-12">
                            {levels.map((lvl, index) => {
                                // Determine horizontal offset for snake shape format
                                const offset = index % 4 === 0 ? "translate-x-0" : index % 4 === 1 ? "translate-x-14" : index % 4 === 2 ? "translate-x-0" : "-translate-x-14";

                                return (
                                    <div key={lvl.id} className={cn("relative z-10 flex flex-col items-center transition-transform", offset)}>
                                        {lvl.isLocked ? (
                                            <div className="w-16 h-16 rounded-full bg-[#0b1322] border-2 border-white/5 flex items-center justify-center cursor-not-allowed shadow-lg">
                                                <Lock className="w-5 h-5 text-gray-600" />
                                            </div>
                                        ) : lvl.isCompleted ? (
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                onClick={() => handleStartLevel(lvl)}
                                                disabled={isStartingLevel}
                                                className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center shadow-lg shadow-emerald-500/10 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                            >
                                                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                                            </motion.button>
                                        ) : (
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                onClick={() => handleStartLevel(lvl)}
                                                disabled={isStartingLevel}
                                                className={cn(
                                                    "w-18 h-18 rounded-full flex flex-col items-center justify-center shadow-2xl relative cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                                                    lvl.isCurrent ? "bg-cyan-600 border-2 border-cyan-400 neon-glow-cyan" : "bg-indigo-600/20 border-2 border-indigo-500"
                                                )}
                                            >
                                                {lvl.isCurrent && (
                                                    <span className="absolute -inset-2 rounded-full border border-cyan-500/30 animate-ping" />
                                                )}
                                                {isStartingLevel ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Play className="w-6 h-6 text-white fill-white ml-0.5" />}
                                            </motion.button>
                                        )}

                                        <div className="mt-2 text-center pointer-events-none">
                                            <div className="text-[10px] uppercase font-bold text-gray-500">Lv. {lvl.levelNumber}</div>
                                            <div className={cn("text-xs font-bold truncate max-w-30", lvl.isLocked ? "text-gray-600" : "text-white")}>{lvl.title}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            <AnimatePresence>
                {gameState === "countdown" && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-[#05080e] flex items-center justify-center"
                    >
                        <motion.h1
                            key={countdown}
                            initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1.2, opacity: 1 }} exit={{ scale: 2, opacity: 0 }}
                            className="text-8xl font-black text-cyan-500"
                        >
                            {countdown}
                        </motion.h1>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {gameState === "playing" && (
                    <div className="fixed inset-0 z-50 bg-[#05080e] overflow-y-auto py-12 px-4">
                        <div className="max-w-2xl mx-auto flex flex-col min-h-[80vh] justify-between">

                            <div className="flex justify-between items-center bg-white/5 border border-white/5 p-4 rounded-2xl mb-6">
                                <div>
                                    <h3 className="font-extrabold text-white text-base">Level {activeLevel.levelNumber}</h3>
                                    <div className="text-xs text-gray-400 truncate max-w-xs">{activeLevel.title}</div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="text-center">
                                        <div className="flex items-center gap-1.5 text-orange-400 font-extrabold text-sm"><Clock className="w-4 h-4 animate-pulse" /> {timer}s</div>
                                        <div className="text-[9px] uppercase tracking-wider text-gray-500">Timer</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-cyan-400 font-extrabold text-sm">+{xpReward} XP</div>
                                        <div className="text-[9px] uppercase tracking-wider text-gray-500">Points</div>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full bg-white/5 h-2 rounded-full mb-8 overflow-hidden border border-white/5">
                                <div
                                    className="bg-cyan-600 h-full transition-all duration-300"
                                    style={{ width: `${((currentQIndex) / gameQuestions.length) * 100}%` }}
                                />
                            </div>

                            {gameQuestions.length > 0 && currentQIndex < gameQuestions.length && (
                                <div className="flex-1 flex flex-col justify-center my-6">
                                    <div className="text-center max-w-xl mx-auto mb-8">
                                        <div className="text-xs uppercase text-gray-500 font-bold mb-2">Question {currentQIndex + 1} of {gameQuestions.length}</div>
                                        <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">{gameQuestions[currentQIndex]?.question}</h2>
                                    </div>

                                    {gameQuestions[currentQIndex]?.type.toLowerCase() === "typing" ? (
                                        <input
                                            className="w-full max-w-md mx-auto p-4 bg-[#0c1220] border border-white/10 hover:border-cyan-500/20 text-white rounded-2xl outline-none focus:border-cyan-600 text-center text-lg font-bold"
                                            value={typingAnswer}
                                            onChange={(e) => setTypingAnswer(e.target.value)}
                                            placeholder="Type your response here..."
                                            onKeyDown={(e) => e.key === "Enter" && handleAnswerSubmit()}
                                            autoFocus
                                        />
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto w-full">
                                            {(gameQuestions[currentQIndex]?.options || []).map((opt) => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setSelectedAnswer(opt)}
                                                    className={cn(
                                                        "p-4 border rounded-2xl text-left text-sm font-semibold transition-all duration-200",
                                                        selectedAnswer === opt
                                                            ? "bg-cyan-600 border-cyan-500 text-white shadow-xl shadow-cyan-500/10"
                                                            : "bg-[#0b1322] border-white/5 text-gray-300 hover:border-cyan-500/25"
                                                    )}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {gameQuestions[currentQIndex]?.hint && (
                                        <div className="mt-8 flex justify-center">
                                            <button
                                                onClick={() => toast.info(`Hint: ${gameQuestions[currentQIndex].hint}`)}
                                                className="text-xs text-gray-500 hover:text-white flex items-center gap-1 font-semibold"
                                            >
                                                <Lightbulb className="w-3.5 h-3.5" /> Need a hint?
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="mt-8 flex gap-4 max-w-md mx-auto w-full">
                                <button
                                    onClick={() => {
                                        clearInterval(timerRef.current);
                                        setGameState("map");
                                    }}
                                    className="flex-1 py-3 px-4 border border-white/10 text-gray-400 hover:bg-white/5 rounded-2xl text-sm font-bold transition-all"
                                >
                                    Abandon
                                </button>
                                <button
                                    onClick={handleAnswerSubmit}
                                    className="flex-1 py-3 px-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-2xl text-sm font-extrabold transition-all"
                                >
                                    Submit
                                </button>
                            </div>

                        </div>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {gameState === "result" && (() => {
                    const isPerfect = correctAnswers === gameQuestions.length;
                    return (
                    <div className="fixed inset-0 z-50 bg-[#05080e] flex items-center justify-center px-4">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                            className="max-w-md w-full glass-premium rounded-3xl border border-white/10 p-8 text-center space-y-6 shadow-2xl relative overflow-hidden"
                        >
                            <div className={`absolute top-0 inset-x-0 h-1.5 bg-linear-to-r ${isPerfect ? 'from-cyan-500 to-emerald-500' : 'from-red-500 to-orange-500'}`} />

                            <div className={`w-20 h-20 ${isPerfect ? 'bg-cyan-500/10 border-cyan-500/20' : 'bg-red-500/10 border-red-500/20'} border rounded-full flex items-center justify-center mx-auto`}>
                                {isPerfect
                                    ? <Sparkles className="w-10 h-10 text-cyan-400" />
                                    : <ShieldAlert className="w-10 h-10 text-red-400" />}
                            </div>

                            <div>
                                <h2 className="text-2xl font-black text-white">
                                    {isPerfect ? "Level Passed!" : "Level Failed"}
                                </h2>
                                <p className="text-xs text-gray-400 mt-1">
                                    {isPerfect
                                        ? "Perfect score! Next level unlocked."
                                        : "You must answer ALL questions correctly to unlock the next level. Try again!"}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className={`glass p-3 rounded-2xl border ${isPerfect ? 'border-emerald-500/20' : 'border-red-500/20'}`}>
                                    <div className="text-xs text-gray-500">Correct Answers</div>
                                    <div className={`font-extrabold text-lg mt-0.5 ${isPerfect ? 'text-emerald-400' : 'text-red-400'}`}>{correctAnswers} / {gameQuestions.length}</div>
                                </div>
                                <div className="glass p-3 rounded-2xl border border-white/5">
                                    <div className="text-xs text-gray-500">Points Gained</div>
                                    <div className={`font-extrabold text-lg mt-0.5 ${isPerfect ? 'text-cyan-400' : 'text-gray-500'}`}>+{earnedPoints} P</div>
                                </div>
                            </div>

                            {!isPerfect && (
                                <div className="flex items-center gap-2 bg-red-500/5 border border-red-500/10 rounded-2xl p-3">
                                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                                    <p className="text-xs text-red-300/80 text-left">Answer all {gameQuestions.length} questions correctly to proceed. Keep practicing!</p>
                                </div>
                            )}

                            <div className="text-left space-y-3 max-h-36 overflow-y-auto border-y border-white/5 py-4 scrollbar-thin scrollbar-thumb-cyan-900/50">
                                <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Solution Logs</h4>
                                {gameQuestions.map((q, qIdx) => (
                                    <div key={q.id} className="text-xs">
                                        <p className="font-bold text-white">Q{qIdx + 1}: {q.question}</p>
                                        <p className="text-gray-400 mt-0.5">{q.explanation || "Correct match answer verification."}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={handleRetry}
                                    className={`py-3 rounded-2xl text-xs font-bold text-white border transition-all flex items-center justify-center gap-1.5 ${
                                        isPerfect
                                            ? 'flex-1 bg-white/5 hover:bg-white/10 border-white/5'
                                            : 'flex-1 bg-orange-600 hover:bg-orange-500 border-orange-500/50'
                                    }`}
                                >
                                    <RotateCcw className="w-4 h-4" /> Retry Level
                                </button>
                                {isPerfect && (
                                    <button
                                        onClick={handleNextLevel}
                                        className="flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-2xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5"
                                    >
                                        Next Level <ArrowRight className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            <button
                                onClick={() => setGameState("map")}
                                className="text-xs text-gray-500 hover:underline block mx-auto underline-offset-4"
                            >
                                Return to Category Path
                            </button>

                        </motion.div>
                    </div>
                    );
                })()}
            </AnimatePresence>

        </div>
    );
}