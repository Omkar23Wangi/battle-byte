"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { Flame, Bell, Menu, Zap, Trophy } from "lucide-react";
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
            {/* Left Side: Clerk, Streak, Notifications */}
            <div className="flex items-center gap-4">
                <button onClick={onMenuClick} className="lg:hidden p-2 hover:bg-[#08485e]/30 rounded-xl text-gray-400 hover:text-white transition-colors">
                    <Menu className="w-5 h-5" />
                </button>
                {/* BattleByte Logo */}
                <Link href="/dashboard" className="flex items-center gap-2 group">
                  <img src="/bb2.png" alt="logo" className="w-10" />
                  </Link>

             
                {/* Streak Button */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00a2a6]/15 border border-[#00a2a6]/30 text-[#17a6e2] rounded-xl text-sm font-bold shadow-lg shadow-[#00a2a6]/10 cursor-default">
                    <Flame className="w-4 h-4 text-red-500 fill-yellow-500 animate-pulse" />
                    <span>{state.dailyStreak}</span>
                </div>

               
            </div>

            {/* Right Side: Logo, Points, WP */}
            <div className="flex items-center gap-5">
                {/* Points Display */}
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
