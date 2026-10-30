"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useClerk } from "@clerk/nextjs";
import {
    LayoutDashboard, Swords, Shield, BookOpen, Trophy,
    Users, CreditCard, MessageSquare, BarChart3, Settings,
    LogOut, ChevronLeft, ChevronRight, Menu, X, Bell
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLoading } from "@/context/LoadingContext";

const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "New Arena", href: "/admin/new-arena", icon: Swords },
    { label: "Manage Arena", href: "/admin/arena", icon: Shield },
    { label: "Categories", href: "/admin/categories", icon: BookOpen },
    { label: "Leaderboard", href: "/admin/leaderboard", icon: Trophy },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Payments", href: "/admin/payments", icon: CreditCard },
    { label: "Feedback", href: "/admin/feedback", icon: MessageSquare },
    { label: "Reports", href: "/admin/reports", icon: BarChart3 },
 
];

export default function AdminSidebar() {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const { signOut } = useClerk();
    const { startLoading } = useLoading();

    const handleLogout = async () => {
        await signOut();
        router.push("/sign-in");
    };

    const SidebarContent = ({ mobile = false }) => (
        <div className="flex flex-col h-full">
            <div className="flex justify-center mt-2 p-2">
                 <img src="/bb1.png" alt="logo" className="w-40 " />
            </div>
         

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-2 space-y-1 mt-2 scrollbar-thin">
                {navItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => {
                                if (!isActive) startLoading();
                                if (mobile) setMobileOpen(false);
                            }}
                            className={cn(
                                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all group relative",
                                isActive
                                    ? "bg-[#08485e]/40 text-[#17a6e2] border border-[#00a2a6]/40 shadow-lg shadow-[#00a2a6]/10 backdrop-blur-md"
                                    : "text-gray-400 hover:bg-[#08485e]/25 hover:text-white border border-transparent",
                                collapsed && !mobile ? "justify-center px-2" : ""
                            )}
                        >
                            {isActive && (
                                <motion.div layoutId="activeNav" className="absolute inset-0 bg-[#08485e]/30 rounded-xl border border-[#00a2a6]/30" />
                            )}
                            <item.icon className={cn("w-4 h-4 shrink-0 relative z-10", isActive ? "text-[#17a6e2]" : "text-gray-400 group-hover:text-[#00a2a6]")} />
                            {(!collapsed || mobile) && (
                                <span className="relative z-10">{item.label}</span>
                            )}
                            {isActive && !collapsed && !mobile && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#17a6e2] shadow-[0_0_8px_#17a6e2] relative z-10" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Logout */}
            <div className="p-2 border-t border-[#00a2a6]/15">
                <button
                    onClick={handleLogout}
                    className={cn(
                        "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all",
                        collapsed && !mobile ? "justify-center px-2" : ""
                    )}
                >
                    <LogOut className="w-4 h-4 shrink-0" />
                    {(!collapsed || mobile) && <span>Logout</span>}
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Sidebar */}
            <motion.aside
                animate={{ width: collapsed ? 60 : 220 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 bg-black/90 backdrop-blur-xl border-r border-[#00a2a6]/20 z-40 overflow-hidden"
            >
                <SidebarContent />
                
            </motion.aside>

            {/* Mobile Toggle Button */}
            <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden fixed top-4 left-4 z-50 glass p-2.5 rounded-xl border border-[#00a2a6]/30 text-gray-200"
            >
                <Menu className="w-5 h-5 text-[#17a6e2]" />
            </button>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setMobileOpen(false)}
                            className="lg:hidden fixed inset-0 bg-black/80 z-50 backdrop-blur-md"
                        />
                        <motion.aside
                            initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="lg:hidden fixed left-0 top-0 bottom-0 w-64 bg-black border-r border-[#00a2a6]/25 z-50"
                        >
                            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                            <SidebarContent mobile />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Spacer for desktop */}
            <motion.div
                animate={{ width: collapsed ? 60 : 220 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="hidden lg:block shrink-0"
            />
        </>
    );
}
