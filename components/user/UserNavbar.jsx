"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { Flame, Bell, Menu, Zap, Trophy, Coins, BatteryCharging } from "lucide-react";
import { useUserDashboard } from "@/context/UserDashboardContext";
import { cn } from "@/lib/utils";

export default function UserNavbar({ onMenuClick }) {
    const pathname = usePathname();
    const state = useUserDashboard();
    const [notifications, setNotifications] = useState([
        { id: 1, text: "Welcome to BattleByte! Complete Level 1 to start." },
    ]);
    const [showNotifications, setShowNotifications] = useState(false);
    const {user}=useUser()

    return (
        <nav className="sticky top-0 z-45 bg-black/70 backdrop-blur-xl border-b border-[#00a2a6]/20 h-16 w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 sm:gap-4">
                <button onClick={onMenuClick} className="lg:hidden p-2 hover:bg-[#08485e]/30 rounded-xl text-gray-400 hover:text-white transition-colors">
                    <Menu className="w-5 h-5" />
                </button>
                <Link href="/dashboard" className="flex items-center gap-2 group">
                  <img src="/bb2.png" alt="logo" className="w-10" />
                  </Link>

             
                <div className="relative group md:ml-5">
                    <Link
                        href="/dashboard/payments"
                        title={state.isSubscribed ? "Fully Charged • Infinitely Powerful" : "Powering Up Until Midnight"}
                        className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold transition-all hover:scale-105 shadow-lg",
                            state.isSubscribed
                                ? "bg-amber-500/15  border border-amber-500/35 text-amber-300 shadow-amber-500/10 hover:bg-amber-500/25"
                                : "bg-[#08485e]/40 border border-[#00a2a6]/35 text-[#17a6e2] shadow-[#00a2a6]/10 hover:bg-[#08485e]/60"
                        )}
                    >
                        <Coins className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                        <span>
                            {state.isSubscribed ? (
                                "Unlimited"
                            ) : (
                                <>
                                    {state.creditPoints ?? 50} <span className="hidden sm:inline font-semibold text-xs opacity-90">Credits</span>
                                </>
                            )}
                        </span>
                    </Link>

                    {/* Interactive Floating Hover Message */}
                    <div className="absolute top-full left-0 sm:left-1/2 sm:-translate-x-1/2 pt-2.5 z-50 pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 ease-out whitespace-nowrap">
                        <div className={cn(
                            "relative flex items-center gap-2.5 px-3.5 py-2 rounded-xl backdrop-blur-xl border shadow-xl",
                            state.isSubscribed
                                ? "bg-[#0d1622]/95 border-amber-500/40 shadow-amber-500/20"
                                : "bg-[#051824]/95 border-[#00a2a6]/40 shadow-[#00a2a6]/20"
                        )}>
                            {/* Upward Pointer Arrow */}
                            <div className={cn(
                                "absolute -top-1 left-6 sm:left-1/2 sm:-translate-x-1/2 w-2 h-2 rotate-45 border-t border-l",
                                state.isSubscribed
                                    ? "bg-[#0d1622] border-amber-500/40"
                                    : "bg-[#051824] border-[#00a2a6]/40"
                            )} />

                            {state.isSubscribed ? (
                                <>
                                    <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                                        <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-xs font-black text-amber-300 tracking-wide flex items-center gap-1.5">
                                            <span>Fully Charged • Infinitely Powerful</span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                                        </div>
                                        <div className="text-[10px] text-gray-400 font-medium">
                                            Unlimited Battle Credits Active • PRO Plan
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="w-6 h-6 rounded-lg bg-[#00a2a6]/20 border border-[#00a2a6]/40 flex items-center justify-center shrink-0">
                                        <BatteryCharging className="w-3.5 h-3.5 text-[#17a6e2]" />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-xs font-black text-[#17a6e2] tracking-wide flex items-center gap-1.5">
                                            <span>Powering Up Until Midnight</span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#17a6e2] animate-pulse" />
                                        </div>
                                        <div className="text-[10px] text-gray-400 font-medium">
                                            50 Daily Credits refill every midnight • Click to Upgrade
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00a2a6]/15 border border-[#00a2a6]/30 text-[#17a6e2] rounded-xl text-sm font-bold shadow-lg shadow-[#00a2a6]/10 cursor-default" title="Daily Streak">
                    <Flame className="w-4 h-4 text-red-500 fill-yellow-500 animate-pulse" />
                    <span>{state.dailyStreak}</span>
                </div>
            </div>

            <div className="flex items-center gap-5">
                <div className="hidden sm:flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-[#17a6e2] font-bold bg-[#08485e]/30 border border-[#00a2a6]/30 px-3 py-1.5 rounded-xl">
                        <Zap className="w-3.5 h-3.5 fill-[#17a6e2]" />
                        <span>{state.points} P</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#00a2a6] font-bold bg-[#00a2a6]/15 border border-[#00a2a6]/30 px-3 py-1.5 rounded-xl">
                        <Trophy className="w-3.5 h-3.5 fill-[#00a2a6]" />
                        <span>{state.warriorPoints} WP</span>
                    </div>
                </div>
                        <h1 className="hidden md:block text-sm font-bold text-gray-200">
                            Hello, <span className="text-white">{state?.username || user?.username || user?.firstName || 'Warrior'}</span>
                        </h1>
                   <UserButton forceRedirectUrl="/dashboard" afterSignOutUrl="/" />

            </div>
        </nav>
    );
}
