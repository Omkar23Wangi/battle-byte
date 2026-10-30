"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useInView } from "framer-motion";
import {
  Code, Calculator, BrainCircuit, Puzzle, Globe, Gauge, Sparkles,
  Cpu, Crown, Type, BookOpen, FlaskConical, Compass, Map, Eye,
  Trophy, Zap, Lock, Unlock, ArrowRight, Check, Menu, X,
  ChevronRight, Play, ChevronDown, Star, Users, Sword, Target,
  Shield, Flame, MessageSquare, GitBranch, Clock, Award, Layers,
  TrendingUp, BarChart3
} from "lucide-react";
import { CATEGORIES, PRICING_PLANS } from "../constants";
import { GiQueenCrown, GiThunderSkull, GiFishMonster, GiWizardFace,GiDragonShield  } from "react-icons/gi";
import { FaDragon } from "react-icons/fa";
import RootLoading from "./loading";
import { useLoading } from "@/context/LoadingContext";
const iconMap = {
  Code, Calculator, BrainCircuit, Puzzle, Globe, Gauge, Sparkles,
  Cpu, Crown, Type, BookOpen, FlaskConical, Compass, Map, Eye
};

function AnimatedCounter({ target, suffix = "" }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = Math.ceil(target / 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 20);
    return () => clearInterval(timer);
  }, [inView, target]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

function FAQItem({ q, a, idx }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: idx * 0.05 }}
      className="border border-white/8 rounded-2xl overflow-hidden"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left bg-white/3 hover:bg-white/5 transition-colors"
        aria-expanded={open}
      >
        <span className="font-semibold text-sm text-white pr-4">{q}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 text-sm text-gray-400 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const faqs = [
  { q: "How does BattleByte work?", a: "Sign up, pick a learning category, and start conquering levels. Each category has 100 default levels you unlock sequentially. Complete levels to earn Solo Points and maintain your daily streak." },
  { q: "How does the Arena work?", a: "The Arena lets you compete in real-time against other players. You can join public matches or create friendly rooms. You earn Warrior Points (WP) exclusively from Arena battles, which determine your global rank." },
  { q: "How are Solo Points earned?", a: "Each completed solo level awards +5 Solo Points. Points are tracked per category. You need to answer all questions in a level to claim points." },
  { q: "What are Warrior Points?", a: "Warrior Points (WP) are a premium currency earned only through Arena multiplayer battles. Winning awards +10 WP, drawing awards +5 WP, and losing awards +2 WP. WP drives the global leaderboard." },
  { q: "How does payment work?", a: "Plans are one-time purchases processed via Razorpay with GST-compliant invoices. You get AI battle generation credits (Basic: 2, Pro: 4, Advanced: 6) that never expire." },
  { q: "How does AI battle generation work?", a: "Use your plan credits to generate custom battles on any topic. Powered by Gemini AI, the system crafts unique questions, options, and explanations tailored to your chosen category and difficulty." },
  { q: "Can I challenge my friends?", a: "Yes! Add friends by searching their email, then create a Friendly Arena room and share the room code. Only invited friends can join a friendly room." },
  { q: "Is my data secure?", a: "All authentication is handled by Clerk. Payments use Razorpay with PCI DSS compliance. We never store raw credit card data. Your battle history is private to your account." },
];

const testimonials = [
  { name: "Arjun Mehta", role: "Software Engineer", avatar: "🧑‍💻", rating: 5, text: "BattleByte replaced my daily LeetCode habit. The streak system is dangerously addictive and the arena battles are incredibly fun." },
  { name: "Priya Sharma", role: "MBA Student", avatar: "👩‍🎓", rating: 5, text: "I improved my aptitude scores significantly using the daily practice. The AI-generated battles keep the content fresh every day." },
  { name: "Rahul Verma", role: "Data Scientist", avatar: "👨‍🔬", rating: 5, text: "Chess Tactics and Logical Reasoning sections are top-tier. The competitive leaderboard keeps me motivated to improve every week." },
  { name: "Sneha Patel", role: "College Student", avatar: "👩‍💼", rating: 4, text: "Perfect platform for competitive exam prep. The question quality across categories is excellent and explanations are very clear." },
  { name: "Vikram Singh", role: "Entrepreneur", avatar: "🦁", rating: 5, text: "I got my entire team on BattleByte for training. The admin controls and analytics are impressive for a SaaS platform." },
  { name: "Ananya Roy", role: "UX Designer", avatar: "🎨", rating: 5, text: "The UI is absolutely beautiful — I was wowed before I even signed up. Premium feel throughout without any bloat." },
];

const howItWorks = [
  { step: "01", icon: Users, title: "Create Your Account", desc: "Sign up in seconds with Google or email. Your profile and streak tracker are set up automatically.", color: "cyan" },
  { step: "02", icon: Target, title: "Choose a Category", desc: "Pick from 5 learning domains. Each has 100+ sequential levels waiting for you to conquer.", color: "blue" },
  { step: "03", icon: Sword, title: "Battle Daily", desc: "Complete levels to earn Solo Points. Maintain your daily streak and climb leaderboards.", color: "emerald" },
  { step: "04", icon: Crown, title: "Enter the Arena", desc: "Go head-to-head with real players in real-time. Win Warrior Points and prove your dominance.", color: "amber" },
];

const whyChoose = [
  { icon: GitBranch, title: "Sequential Progression", desc: "Duolingo-style locked path ensures mastery before advancement. No skipping ahead.", color: "cyan" },
  { icon: Zap, title: "Real-time Competition", desc: "Live Arena matchmaking connects you with players at your skill level globally.", color: "blue" },
  { icon: BrainCircuit, title: "AI-Powered Content", desc: "Gemini AI generates unique, personalized battles based on your chosen topics.", color: "emerald" },
  { icon: Shield, title: "5 Learning Realms", desc: "Massive variety from Coding to Chess to Visual Reasoning — all in one platform.", color: "amber" },
  { icon: Flame, title: "Daily Streak System", desc: "Miss a day and your streak resets to zero. This elegant pressure keeps learning consistent.", color: "red" },
  { icon: TrendingUp, title: "Global Leaderboards", desc: "Warrior Points from Arena battles determine your world ranking. Rise through the ranks.", color: "pink" },
];

const arenaPlayersMock = [
  { name: "AlphaCodex", score: 45, hp: 80, status: "answering" },
  { name: "MatrixRex", score: 38, hp: 65, status: "correct" },
];

const leaderMock = [
  { rank: 1, name: "AlphaCodex", points: 14200, wps: 840, avatar: "👑", delta: "+2" },
  { rank: 2, name: "MatrixRex", points: 12950, wps: 790, avatar: "👾", delta: "+5" },
  { rank: 3, name: "ChessNinja", points: 11100, wps: 710, avatar: "🧙", delta: "-1" },
  { rank: 4, name: "ByteStorm", points: 9800, wps: 630, avatar: "⚡", delta: "+3" },
  { rank: 5, name: "DataViper", points: 8500, wps: 580, avatar: "🐍", delta: "=" },
];

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [isAdminLoading, setIsAdminLoading] = useState(false);
  const { startLoading } = useLoading() || {};

  return (
    <div className="h-screen bg-[url('/bborg.jpg')] bg-cover bg-center text-white  ">
      <div className="fixed top-20 left-10 w-96 h-96 bg-[#08485e]/20 rounded-full blur-3xl animate-float pointer-events-none" />
      <div className="fixed top-1/2 right-10 w-80 h-80 bg-[#00a2a6]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 left-1/3 w-64 h-64 bg-[#17a6e2]/15 rounded-full blur-3xl pointer-events-none" />

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 glass border-b border-[#00a2a6]/20 backdrop-blur-xl bg-black/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-2xl font-black tracking-wider text-white group">
           <img src="/bb.png" alt="logo" className="w-40"/>
           </Link>

         

          <div className="hidden md:flex items-center gap-3">
            <Link href="/sign-in" className="text-sm font-semibold text-gray-300 hover:text-white transition-colors px-4 py-2">Sign In</Link>
            <button onClick={() => setAdminModalOpen(true)} className="px-5 py-2.5 bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white rounded-xl text-sm font-extrabold transition-all hover:scale-105 shadow-[0_4px_20px_rgba(23,166,226,0.4)] flex items-center gap-1.5">
              Admin <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-gray-300 hover:text-white p-2" aria-label="Toggle menu">
            {mobileMenuOpen ? <X className="w-6 h-6 text-[#17a6e2]" /> : <Menu className="w-6 h-6 text-[#17a6e2]" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="md:hidden border-t border-[#00a2a6]/20 bg-black/95">
              <div className="px-4 pt-3 pb-6 space-y-2">
                {[["#features", "Features"], ["#categories", "Categories"], ["#how-it-works", "How It Works"], ["#pricing", "Pricing"]].map(([href, label]) => (
                  <a key={href} href={href} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:bg-[#08485e]/30 hover:text-[#17a6e2]">{label}</a>
                ))}
                <div className="pt-3 border-t border-[#00a2a6]/20 flex flex-col gap-2">
                  <Link href="/sign-in" onClick={() => setMobileMenuOpen(false)} className="block text-center py-2.5 rounded-xl border border-[#00a2a6]/30 text-sm font-medium text-gray-200">Sign In</Link>
                  <Link href="/sign-up" onClick={() => setMobileMenuOpen(false)} className="block text-center py-2.5 rounded-xl bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-sm font-semibold text-white">Join Arena</Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* HERO */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-28 flex  flex-col lg:grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-black uppercase tracking-wider rounded-full bg-[#08485e]/40 border border-[#00a2a6]/40 text-[#17a6e2] shadow-[0_0_15px_rgba(23,166,226,0.2)]">
            <Sparkles className="w-3.5 h-3.5 text-[#17a6e2] animate-pulse" /> Ranked Competitive Learning Platform
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl font-black tracking-tight leading-none">
            Sharpen Your Mind in the{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-white via-[#17a6e2] to-[#00a2a6]">Battle Arena.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="text-gray-300 text-lg max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
            Combine mental training with competitive gameplay. Complete levels, maintain daily streaks, face off in live multiplayer arenas, and climb the global leaderboard.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
            <Link href="/dashboard" className="px-8 py-4 bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white rounded-xl text-base font-extrabold shadow-[0_4px_25px_rgba(23,166,226,0.4)] transition-all hover:scale-105 flex items-center justify-center gap-2">
              <Play className="w-5 h-5 fill-white" /> Start for Free
            </Link>
            <a href="#how-it-works" className="px-8 py-4 bg-[#08485e]/30 hover:bg-[#00a2a6]/20 border border-[#00a2a6]/40 text-white rounded-xl text-base font-bold transition-all flex items-center justify-center gap-2 backdrop-blur-md">
              See How It Works
            </a>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="flex items-center gap-6 justify-center lg:justify-start">
            <div className="flex -space-x-2">{[<GiQueenCrown/>,<GiFishMonster />,<GiThunderSkull  />,<GiWizardFace/>,<GiDragonShield />, <FaDragon />].map((e, i) => <div key={i} className="w-8 h-8 rounded-full bg-[#08485e]/40 border-2 border-[#00a2a6]/40 flex items-center justify-center text-sm shadow-md">{e}</div>)}</div>
            <p className="text-sm text-gray-300"><span className="text-white font-bold">2,400+</span> warriors already competing</p>
          </motion.div>
        </div>

        
      </section>

      {/* STATISTICS */}
      <section className="border-t border-white/5 bg-[#060b13] py-12 md:mt-11">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { label: "Warriors Registered", value: 2400, suffix: "+" },
            { label: "Battles Completed", value: 48000, suffix: "+" },
            { label: "Categories", value: 5, suffix: "" },
            { label: "AI Battles Generated", value: 1200, suffix: "+" },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
              <div className="text-3xl sm:text-4xl font-black text-white"><AnimatedCounter target={s.value} suffix={s.suffix} /></div>
              <div className="text-xs text-gray-500 mt-1 uppercase tracking-wider">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20 border-t border-white/5 bg-[#05080e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <p className="text-xs font-bold text-cyan-500 uppercase tracking-widest">Core Ecosystem</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Engineered Like a Game</h2>
            <p className="text-gray-400 text-lg">Learning shouldn't be boring. Every action inside BattleByte accumulates points and rewards to showcase your cognitive dominance.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Trophy, title: "500+ Solo Levels", desc: "Unlock sequentially across 5 categories. Earn +5 solo points upon completion.", color: "cyan" },
              { icon: Zap, title: "Daily Streak System", desc: "Complete at least one level every 24 hours. Miss a day and your streak resets to zero.", color: "emerald" },
              { icon: Crown, title: "Live Arena Matchmaking", desc: "Challenge random opponents in real-time. Earn Warrior Points to push global leaderboards.", color: "amber" },
              { icon: BrainCircuit, title: "AI Battle Generation", desc: "Use premium credits to generate custom battles on any topic via Gemini AI.", color: "blue" },
              { icon: BarChart3, title: "Global Leaderboards", desc: "Two separate boards: Solo Points and Warrior Points. Compete in both dimensions.", color: "pink" },
              { icon: Shield, title: "Achievement System", desc: "20+ achievements across battles, streaks, social, and premium categories.", color: "red" },
            ].map((f, i) => {
              const Icon = f.icon;
              const colors = { cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:border-cyan-500/40", emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:border-emerald-500/40", amber: "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:border-amber-500/40", blue: "bg-blue-500/10 text-blue-400 border-blue-500/20 hover:border-blue-500/40", pink: "bg-pink-500/10 text-pink-400 border-pink-500/20 hover:border-pink-500/40", red: "bg-red-500/10 text-red-400 border-red-500/20 hover:border-red-500/40" };
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} whileHover={{ y: -6 }}
                  className={`glass p-7 rounded-2xl border ${colors[f.color]} transition-all`}>
                  <div className={`p-3 rounded-xl w-fit border mb-4 ${colors[f.color]}`}><Icon className="w-6 h-6" /></div>
                  <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

     

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 border-t border-white/5 bg-[#05080e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-3">Simple Process</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">How BattleByte Works</h2>
            <p className="text-gray-400 mt-4 text-lg max-w-2xl mx-auto">From zero to leaderboard dominance in four steps.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorks.map((h, i) => {
              const Icon = h.icon;
              const cols = { cyan: "from-cyan-600/20 to-cyan-600/5 border-cyan-500/20 text-cyan-400", blue: "from-blue-600/20 to-blue-600/5 border-blue-500/20 text-blue-400", emerald: "from-emerald-600/20 to-emerald-600/5 border-emerald-500/20 text-emerald-400", amber: "from-amber-600/20 to-amber-600/5 border-amber-500/20 text-amber-400" };
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                  className={`bg-linear-to-br ${cols[h.color]} border rounded-2xl p-7 relative`}>
                  <div className="text-5xl font-black text-white/5 absolute top-4 right-4 font-mono">{h.step}</div>
                  <div className={`p-3 rounded-xl w-fit border mb-5 ${cols[h.color]}`}><Icon className="w-6 h-6" /></div>
                  <h3 className="text-base font-bold text-white mb-2">{h.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{h.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section className="py-20 border-t border-white/5 bg-[#060b13]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-3">Competitive Advantage</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Why Choose BattleByte</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {whyChoose.map((w, i) => {
              const Icon = w.icon;
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }} whileHover={{ scale: 1.02 }}
                  className="glass border border-white/5 hover:border-white/10 p-6 rounded-2xl flex gap-4 transition-all">
                  <div className="p-2.5 bg-white/5 rounded-xl h-fit"><Icon className="w-5 h-5 text-cyan-400" /></div>
                  <div>
                    <h3 className="font-bold text-white text-sm mb-1">{w.title}</h3>
                    <p className="text-gray-400 text-xs leading-relaxed">{w.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

     
      {/* TESTIMONIALS */}
      <section className="py-20 border-t border-white/5 bg-[#05080e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-3">Community Voice</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Warriors Love It</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {testimonials.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="glass border border-white/5 rounded-2xl p-6 flex flex-col gap-4 hover:border-white/10 transition-all">
                <div className="flex gap-1">{Array.from({ length: t.rating }).map((_, j) => <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />)}</div>
                <p className="text-gray-300 text-sm leading-relaxed flex-1">"{t.text}"</p>
                <div className="flex items-center gap-3 pt-2 border-t border-white/5">
                  <div className="w-9 h-9 rounded-full bg-cyan-900/50 border border-cyan-500/20 flex items-center justify-center text-lg">{t.avatar}</div>
                  <div>
                    <div className="text-sm font-bold text-white">{t.name}</div>
                    <div className="text-xs text-gray-500">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 border-t border-white/5 bg-[#060b13]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-3">Got Questions?</p>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Frequently Asked</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => <FAQItem key={i} q={faq.q} a={faq.a} idx={i} />)}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="py-24 border-t border-white/5 bg-[#05080e] relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-cyan-900/20 via-transparent to-emerald-900/10 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 text-center relative space-y-8">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
            <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
              Ready to Enter the{" "}
              <span className="text-transparent bg-clip-text bg-linear-to-r from-cyan-500 to-emerald-400">Arena?</span>
            </h2>
            <p className="text-gray-400 text-lg mt-5 max-w-2xl mx-auto">Join thousands of warriors sharpening their minds every day. Free to start, impossible to stop.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
              <Link href="/sign-up" className="px-10 py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-lg font-bold shadow-xl hover:shadow-cyan-500/30 transition-all hover:-translate-y-1 flex items-center justify-center gap-2">
                <Sword className="w-5 h-5" /> Start Battling Free
              </Link>
              <Link href="/sign-in" className="px-10 py-4 border border-white/12 text-white rounded-xl text-lg font-semibold hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                Sign In <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#03060c] border-t border-white/5 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-10">
            <div className="col-span-2 md:col-span-1 space-y-4">
              <Link href="/" className="flex items-center justify-center mr-8">
            <img src="/bb1.png" alt="logo" className="w-40"/>
         
              </Link>
              <p className="text-xs text-gray-500 leading-relaxed">The gamified competitive learning platform. Duolingo meets Chess.com meets Codeforces.</p>
              <div className="flex gap-3">
                {["Twitter", "Discord", "GitHub"].map((s) => (
                  <a key={s} href="#" className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-colors border border-white/5">{s}</a>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Platform</h4>
              <ul className="space-y-2.5">
                {[["#features", "Features"], ["#categories", "Categories"], ["#pricing", "Pricing"], ["#faq", "FAQ"]].map(([href, label]) => (
                  <li key={href}><a href={href} className="text-xs text-gray-500 hover:text-white transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Categories</h4>
              <ul className="space-y-2.5">
                {CATEGORIES.slice(0, 7).map((c) => (
                  <li key={c.id}><a href="#categories" className="text-xs text-gray-500 hover:text-white transition-colors">{c.name}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Legal</h4>
              <ul className="space-y-2.5">
                {[["#", "Privacy Policy"], ["#", "Terms of Service"], ["#", "Rules of Engagement"], ["#", "Cookie Policy"]].map(([href, label]) => (
                  <li key={label}><a href={href} className="text-xs text-gray-500 hover:text-white transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-xs text-gray-600">© 2026 BattleByte Platform. All rights reserved.</p>
           </div>
        </div>
      </footer>

      {/* ADMIN LOGIN MODAL */}
      <AnimatePresence>
        {adminModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAdminModalOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="glass-form rounded-2xl border border-[#00a2a6]/40 p-8 max-w-md w-full shadow-[0_16px_50px_rgba(0,0,0,0.9)]">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-black text-white">Admin Login</h2>
                    <p className="text-sm text-gray-300 mt-1">Enter your credentials to access the admin panel</p>
                  </div>
                  <button onClick={() => setAdminModalOpen(false)} className="p-2 rounded-lg hover:bg-[#08485e]/30 text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {adminError && (
                  <div className="mb-4 p-3 bg-red-500/15 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    {adminError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (adminEmail === 'bb@admin.in' && adminPassword === 'bb@admin.in') {
                      setIsAdminLoading(true);
                      if (startLoading) startLoading();
                      localStorage.setItem('bb_admin_logged_in', 'true');
                      window.location.href = '/admin';
                    } else {
                      setAdminError('Invalid email or password!');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-black text-[#17a6e2] uppercase tracking-wider mb-1.5">Email</label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-white placeholder-gray-400"
                      placeholder="Enter admin email"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-[#17a6e2] uppercase tracking-wider mb-1.5">Password</label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-white placeholder-gray-400"
                      placeholder="Enter admin password"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white font-extrabold text-sm shadow-[0_4px_20px_rgba(23,166,226,0.4)] transition-all hover:scale-[1.02]"
                  >
                    Login to Admin Panel
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {isAdminLoading && <RootLoading />}

    </div>
  );
}
