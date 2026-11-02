"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    Home, Trophy, Gift, Users, Award, CreditCard, Info, Mail,
    ChevronLeft, ChevronRight, Zap, User, Settings, X, LogOut,
    Swords, Flame
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUserDashboard } from "@/context/UserDashboardContext";
import { UserButton, useClerk } from "@clerk/nextjs";
import { useLoading } from "@/context/LoadingContext";

const MENU_ITEMS = [
    { label: "Solo Battles", href: "/dashboard", icon: Home },
    { label: "Live Arena", href: "/dashboard/arena", icon: Swords },
    { label: "My Arena", href: "/dashboard/my-arena", icon: Gift },
    { label: "Friends", href: "/dashboard/friends", icon: Users },
    { label: "Leaderboard", href: "/dashboard/leaderboard", icon: Award },
    { label: "Payments", href: "/dashboard/payments", icon: CreditCard },
];

const BOTTOM_ITEMS = [
    { label: "Profile", href: "/dashboard/profile", icon: User },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
    { label: "About", href: "/dashboard/about", icon: Info },
    { label: "Contact", href: "/dashboard/contact", icon: Mail },
];

function NavItem({ item, isActive, isCollapsed, onClick }) {
    const Icon = item.icon;
    const { startLoading } = useLoading();
    return (
        <Link
            href={item.href}
            onClick={() => {
                if (!isActive) startLoading();
                if (onClick) onClick();
            }}
            className={cn(
                "flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border group relative",
                isActive
                    ? "bg-[#08485e]/40 text-[#17a6e2] border-[#00a2a6]/40 shadow-lg shadow-[#00a2a6]/10 backdrop-blur-md"
                    : "text-gray-400 border-transparent hover:bg-[#08485e]/25 hover:text-white"
            )}
        >
            <Icon className={cn("w-5 h-5 shrink-0 transition-colors", isActive ? "text-[#17a6e2]" : "text-gray-400 group-hover:text-[#00a2a6]")} />
            <span className={cn("transition-all duration-300 whitespace-nowrap", isCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100")}>
                {item.label}
            </span>
            {isActive && !isCollapsed && (
                <span className="absolute left-0 inset-y-3 w-0.5 bg-[#17a6e2] rounded-r-full shadow-[0_0_8px_#17a6e2]" />
            )}
        </Link>
    );
}

export default function UserSidebar({ isMobileOpen, setMobileOpen }) {
    const pathname = usePathname();
    const { signOut } = useClerk();
    const [isCollapsed, setCollapsed] = useState(false);
    const state = useUserDashboard();

    const NavContent = ({ onLinkClick }) => (
        <div className="flex flex-col h-full">
            <div className="mb-1">
                {!isCollapsed && (
                    <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-[#00a2a6]/80">Battle Hub</div>
                )}
                <ul className="space-y-1">
                    {MENU_ITEMS.map((item) => (
                        <li key={item.label}>
                            <NavItem item={item} isActive={pathname === item.href} isCollapsed={isCollapsed} onClick={onLinkClick} />
                        </li>
                    ))}
                </ul>
            </div>

            <div className="mx-2 my-3 border-t border-[#00a2a6]/15" />

            <div className="mb-1">
                {!isCollapsed && (
                    <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-[#00a2a6]/80">Account</div>
                )}
                <ul className="space-y-1">
                    {BOTTOM_ITEMS.map((item) => (
                        <li key={item.label}>
                            <NavItem item={item} isActive={pathname === item.href} isCollapsed={isCollapsed} onClick={onLinkClick} />
                        </li>
                    ))}
                </ul>
            </div>

            <div className="mt-auto border-t border-[#00a2a6]/15 pt-4 space-y-3">
                {!isCollapsed ? (
                    <div className="glass p-3 rounded-xl border border-[#00a2a6]/25 space-y-2.5">
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-gray-400 flex items-center gap-1"><Zap className="w-3 h-3 text-[#17a6e2]" />Points</span>
                            <span className="font-bold text-[#17a6e2]">{state.points}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-gray-400 flex items-center gap-1"><Trophy className="w-3 h-3 text-[#00a2a6]" />WP</span>
                            <span className="font-bold text-[#00a2a6]">{state.warriorPoints}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-gray-400 flex items-center gap-1"><Flame className="w-3 h-3 text-cyan-400" />Streak</span>
                            <span className="font-bold text-cyan-300">{state.dailyStreak}d</span>
                        </div>
                        <div className="flex justify-between items-center text-xs border-t border-[#00a2a6]/15 pt-2">
                            <span className="text-[#17a6e2] font-semibold text-[10px]">{state.activePlan} Plan</span>
                            <span className={cn(
                                "text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md",
                                state.isSubscribed
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                                    : "bg-cyan-500/15 text-cyan-300 border border-cyan-500/20"
                            )}>
                                {state.isSubscribed ? "⚡ Unlimited" : `🪙 ${state.creditPoints ?? 50} Credits`}
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 py-2">
                        <span className="text-xs font-bold text-[#17a6e2]">{state.points}P</span>
                        <span className="text-xs font-bold text-[#00a2a6]">{state.warriorPoints}W</span>
                        <span className="text-xs font-black text-amber-400" title={state.isSubscribed ? "Unlimited Credits" : `${state.creditPoints ?? 50} Credits`}>
                            {state.isSubscribed ? "∞" : `${state.creditPoints ?? 50}C`}
                        </span>
                        <span className="text-xs font-bold text-cyan-400">{state.dailyStreak}🔥</span>
                    </div>
                )}

                <button
                    onClick={() => signOut({ redirectUrl: "/" })}
                    className={cn(
                        "flex items-center gap-3 text-xs font-semibold text-gray-500 hover:text-red-400 hover:bg-red-500/10 px-3 py-2.5 rounded-xl transition-all w-full border border-transparent hover:border-red-500/20",
                        isCollapsed ? "justify-center" : ""
                    )}
                >
                    <LogOut className="w-4 h-4 shrink-0" />
                    {!isCollapsed && <span>Sign Out</span>}
                </button>
            </div>
        </div>
    );

    return (
        <>
            <aside className={cn(
                "hidden lg:flex flex-col min-h-screen border-r border-[#00a2a6]/20 bg-black/90 backdrop-blur-xl p-4 transition-all duration-300 shrink-0 sticky top-0 h-screen overflow-y-auto scrollbar-thin scrollbar-thumb-[#08485e]",
                isCollapsed ? "w-18" : "w-64"
            )}>
                <div className="flex items-center justify-center mb-6">
                    <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden group">
                          <img src="/bb.png" alt="logo" className="w-40" />
               </Link>
                  
                </div>

                <NavContent onLinkClick={undefined} />
            </aside>

            <AnimatePresence>
                {isMobileOpen && (
                    <div className="fixed inset-0 z-60 lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setMobileOpen(false)}
                            className="absolute inset-0 bg-black/85 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
                            transition={{ type: "spring", damping: 28, stiffness: 200 }}
                            className="relative w-72 bg-black border-r border-[#00a2a6]/25 h-screen flex flex-col p-4 overflow-y-auto"
                        >
                            <div className="flex items-center justify-center mb-6">
                               <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden group">
                          <img src="/bb1.png" alt="logo" className="w-40" />
               </Link>
                                <button onClick={() => setMobileOpen(false)} className="p-2 hover:bg-[#08485e]/30 rounded-xl text-gray-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <NavContent onLinkClick={() => setMobileOpen(false)} />
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
