"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, Award, Zap, Trophy, Flame, Star, Target, Brain, CheckCircle2, Loader2, BookOpen } from "lucide-react";
import { getUserDashboardState } from "@/actions/user";
import { useLoading } from "@/context/LoadingContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ACHIEVEMENTS = [
    { id: "first_victory", label: "First Victory", icon: Trophy, desc: "Complete your first level", color: "amber", check: (s) => s?.points >= 5 },
    { id: "ten_levels", label: "10 Levels Done", icon: Star, desc: "Complete 10 total levels", color: "cyan", check: (s) => s?.points >= 50 },
    { id: "fifty_levels", label: "50 Levels Done", icon: Award, desc: "Complete 50 total levels", color: "blue", check: (s) => s?.points >= 250 },
    { id: "streak_7", label: "Week Warrior", icon: Flame, desc: "Achieve a 7-day streak", color: "orange", check: (s) => s?.dailyStreak >= 7 },
    { id: "streak_30", label: "30 Day Streak", icon: Flame, desc: "Achieve a 30-day streak", color: "red", check: (s) => s?.dailyStreak >= 30 },
    { id: "points_500", label: "500 Points", icon: Zap, desc: "Earn 500 total Points", color: "cyan", check: (s) => s?.points >= 500 },
    { id: "points_1000", label: "1000 Points", icon: Zap, desc: "Earn 1000 total Points", color: "indigo", check: (s) => s?.points >= 1000 },
    { id: "warrior_100", label: "Arena Veteran", icon: Shield, desc: "Earn 100 Warrior Points", color: "amber", check: (s) => s?.warriorPoints >= 100 },
    { id: "coder", label: "Coding Master", icon: Brain, desc: "Complete 20 coding levels", color: "emerald", check: (s) => s?.points >= 100 },
];

const colorMap = {
    amber: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    cyan: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    blue: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    orange: "text-orange-400 bg-orange-500/10 border-orange-500/20",
    red: "text-red-400 bg-red-500/10 border-red-500/20",
    indigo: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
};

export default function ProfilePage() {
    const [state, setState] = useState(null);
    const [loading, setLoading] = useState(true);
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        startLoading();
        getUserDashboardState()
            .then(setState)
            .catch(() => toast.error("Failed to load profile"))
            .finally(() => {
                setLoading(false);
                stopLoading();
            });
    }, []);

    const unlockedCount = ACHIEVEMENTS.filter((a) => a.check(state)).length;

    if (loading) return null;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Hero Card */}
            <div className="glass rounded-3xl border border-cyan-500/20 p-8 flex flex-col sm:flex-row items-center gap-6 shadow-xl shadow-cyan-500/5 relative overflow-hidden">
                <div className="absolute inset-0 bg-linear-to-br from-cyan-500/5 to-transparent pointer-events-none" />
                <div className="w-20 h-20 rounded-3xl bg-linear-to-br from-cyan-600 to-indigo-600 flex items-center justify-center font-black text-3xl text-white shadow-2xl shadow-cyan-500/30 shrink-0 overflow-hidden">
                    {state?.avatarUrl ? <img src={state.avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : state?.displayName?.charAt(0)?.toUpperCase() || "W"}
                </div>
                <div className="text-center sm:text-left">
                    <h1 className="text-2xl font-black text-white">{state?.displayName || "Warrior"}</h1>
                    <div className="text-sm text-gray-400 mt-0.5">@{state?.username || "warrior"}</div>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-3">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-lg">
                            <Zap className="w-3.5 h-3.5 fill-cyan-400" />{state?.points || 0} Points
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg">
                            <Trophy className="w-3.5 h-3.5 fill-amber-500" />{state?.warriorPoints || 0} WP
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-lg">
                            <Flame className="w-3.5 h-3.5 fill-orange-500" />{state?.dailyStreak || 0} Streak
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg">
                            <Shield className="w-3.5 h-3.5" />{state?.activePlan || "Free"}
                        </span>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                    { label: "Points", value: state?.points || 0, icon: Zap, color: "cyan" },
                    { label: "Warrior Points", value: state?.warriorPoints || 0, icon: Trophy, color: "amber" },
                    { label: "Daily Streak", value: state?.dailyStreak || 0, icon: Flame, color: "orange" },
                    { label: "Max Streak", value: state?.maxStreak || 0, icon: Star, color: "blue" },
                ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.label} className="glass rounded-2xl border border-white/5 p-4 text-center">
                            <Icon className="w-5 h-5 mx-auto mb-2 text-gray-400" />
                            <div className="text-xl font-black text-white">{stat.value}</div>
                            <div className="text-[10px] text-gray-500 uppercase tracking-wider">{stat.label}</div>
                        </div>
                    );
                })}
            </div>

            {/* Achievements */}
            <div>
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-black text-white flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-400" />Achievements
                    </h2>
                    <span className="text-xs text-gray-400">{unlockedCount} / {ACHIEVEMENTS.length} unlocked</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {ACHIEVEMENTS.map((a, i) => {
                        const Icon = a.icon;
                        const unlocked = a.check(state);
                        return (
                            <motion.div key={a.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}
                                className={cn("glass rounded-2xl border p-4 text-center transition-all", unlocked ? colorMap[a.color] : "border-white/5 opacity-40 grayscale")}
                            >
                                <Icon className="w-8 h-8 mx-auto mb-2" />
                                <div className="text-xs font-extrabold leading-tight">{a.label}</div>
                                <div className="text-[10px] mt-1 opacity-70">{a.desc}</div>
                                {unlocked && <CheckCircle2 className="w-4 h-4 mx-auto mt-2 text-emerald-400" />}
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
