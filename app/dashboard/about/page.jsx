"use client";

import { motion } from "framer-motion";
import { Mail, Sword, Target, Rocket, BookOpen, Users, Trophy, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { useState, useEffect } from "react";
import { useLoading } from "@/context/LoadingContext";

const FAQS = [
    { q: "What is BattleByte?", a: "BattleByte is a gamified learning platform where you master skills by completing Solo Battles and competing in Live Multiplayer Arenas." },
    { q: "How does the level system work?", a: "Each category has 100+ levels. You must complete a level to unlock the next. Each completion earns +5 Points." },
    { q: "What are Warrior Points?", a: "Warrior Points (WP) are earned by winning Multiplayer Arena battles. Win = +5 to +15 WP. Loss = -5 WP." },
    { q: "Can I create my own battles?", a: "Yes! Purchase a My Arena plan (Basic/Pro/Advanced) to generate custom AI-powered battles using Gemini AI." },
    { q: "Are generated battles shareable?", a: "Yes! You can invite friends to play your custom generated battles directly from My Arena." },
    { q: "What happens if I miss a daily streak?", a: "Your streak resets to 0 if you don't complete at least one level within 24 hours." },
];

const FEATURES = [
    { icon: Sword, title: "Solo Battles", desc: "100 levels per category with real-time questions, countdown timers, and points rewards." },
    { icon: Trophy, title: "Live Arena", desc: "Compete against real players in real-time multiplayer battles with Warrior Points at stake." },
    { icon: Zap, title: "AI Generation", desc: "Use Gemini AI to generate custom battle content tailored to your settings." },
    { icon: Users, title: "Social Hub", desc: "Connect with friends, send challenges, track online status, and compete on the leaderboard." },
    { icon: BookOpen, title: "15 Categories", desc: "Master Coding, Math, Logic, Chess, GK, Memory, Science, and more." },
    { icon: Rocket, title: "Premium Plans", desc: "Unlock AI battle generation with Basic, Pro, and Advanced subscription credits." },
];

const ROADMAP = [
    { phase: "Phase 1", title: "Core Platform", done: true, desc: "Solo Battles, Level System, Streak Management, Admin Panel" },
    { phase: "Phase 2", title: "Multiplayer Arena", done: true, desc: "Live matchmaking, Warrior Points, Global Leaderboard" },
    { phase: "Phase 3", title: "AI Generation", done: true, desc: "Gemini AI powered custom battle creator for premium users" },
    { phase: "Phase 4", title: "Voice & Coding", done: false, desc: "Voice challenges, live coding editor, judge system integration" },
    { phase: "Phase 5", title: "Mobile App", done: false, desc: "Native iOS and Android experience with push notifications" },
];

export default function AboutPage() {
    const [openFaq, setOpenFaq] = useState(null);
    const { stopLoading } = useLoading();

    useEffect(() => {
        stopLoading();
    }, [stopLoading]);

    return (
        <div className="max-w-4xl mx-auto space-y-20">

            {/* Hero */}
            <div className="text-center space-y-4 py-8">
                <div className="flex justify-center">
                    <img src="/bb1.png" alt="" className="w-50"/>
                </div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
                        Battle. Learn. <span className="text-gradient bg-linear-to-r from-cyan-400 to-indigo-300 bg-clip-text text-transparent">Conquer.</span>
                    </h1>
                    <p className="text-gray-400 text-base mt-4 max-w-2xl mx-auto">BattleByte transforms skill-building into an addictive multiplayer experience — where every correct answer is a victory, and every battle makes you stronger.</p>
                </motion.div>
            </div>

            {/* Mission & Vision */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass rounded-3xl border border-white/5 p-7">
                    <Target className="w-8 h-8 text-cyan-400 mb-4" />
                    <h2 className="font-black text-white text-lg mb-2">Our Mission</h2>
                    <p className="text-sm text-gray-400 leading-relaxed">To make learning so competitive and engaging that warriors forget they're studying. We combine gamification, AI, and real-time competition to create the ultimate intelligence arena.</p>
                </div>
                <div className="glass rounded-3xl border border-white/5 p-7">
                    <Rocket className="w-8 h-8 text-indigo-400 mb-4" />
                    <h2 className="font-black text-white text-lg mb-2">Our Vision</h2>
                    <p className="text-sm text-gray-400 leading-relaxed">A world where competitive knowledge battles are as mainstream as esports — where warriors earn global rankings, achievements, and prestige for intellectual excellence.</p>
                </div>
            </div>

            {/* Features */}
            <div>
                <h2 className="text-2xl font-black text-white text-center mb-8">Platform Features</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {FEATURES.map((f, i) => {
                        const Icon = f.icon;
                        return (
                            <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                                className="glass rounded-2xl border border-white/5 p-5 hover:border-cyan-500/20 transition-all">
                                <Icon className="w-7 h-7 text-cyan-400 mb-3" />
                                <h3 className="font-extrabold text-white text-sm mb-1">{f.title}</h3>
                                <p className="text-xs text-gray-400">{f.desc}</p>
                            </motion.div>
                        );
                    })}
                </div>
            </div>

            {/* Roadmap */}
            <div>
                   <img src="/bb2.png" alt="" className="hidden md:block absolute z-[-5%] opacity-20 w-130 right-0 mt-8 "/>
             
                <h2 className="text-2xl font-black text-white text-center mb-8">Roadmap</h2>
                <div className="space-y-4">
                    {ROADMAP.map((item, i) => (
                        <div key={i} className={`flex gap-4 p-5 rounded-2xl border glass transition-all ${item.done ? "border-emerald-500/20 bg-emerald-500/3" : "border-white/5"}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${item.done ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/25" : "bg-white/5 text-gray-400 border border-white/5"}`}>{item.phase.slice(-1)}</div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-black text-white">{item.phase}: {item.title}</span>
                                    {item.done && <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">Complete</span>}
                                    {!item.done && <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">Upcoming</span>}
                                </div>
                                <p className="text-xs text-gray-400">{item.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* FAQ */}
            <div>
                <h2 className="relative text-2xl font-black text-white text-center mb-8 z-50">FAQ</h2>
                <div className="space-y-3">
                    {FAQS.map((faq, i) => (
                        <div key={i} className="glass rounded-2xl border border-white/5 overflow-hidden">
                            <button onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                className="w-full text-left px-5 py-4 flex items-center justify-between text-sm font-semibold text-white hover:bg-white/3 transition-all">
                                {faq.q}
                                {openFaq === i ? <ChevronUp className="w-4 h-4 text-cyan-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />}
                            </button>
                            {openFaq === i && (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="px-5 pb-4 text-xs text-gray-400 border-t border-white/5 pt-3 leading-relaxed">
                                    {faq.a}
                                </motion.div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

        </div>
    );
}
