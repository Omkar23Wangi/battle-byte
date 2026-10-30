"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
    Users, Zap, CreditCard, Gamepad2, Trophy, BookOpen, BarChart3,
    MessageSquare, Shield, Layers, TrendingUp, DollarSign, Clock, AlertTriangle
} from "lucide-react";
import AdminHeader from "@/components/admin/AdminHeader";
import StatCard from "@/components/admin/StatCard";
import { RevenueChart, UsersGrowthChart, CategoryUsageChart, BattleCompletionChart } from "@/components/admin/Charts";
import { getAdminDashboardStats } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";

// Mock chart data (will be replaced with real DB queries in later phase)
const revenueData = [
    { label: "Jan", revenue: 4200 }, { label: "Feb", revenue: 5800 },
    { label: "Mar", revenue: 3900 }, { label: "Apr", revenue: 7200 },
    { label: "May", revenue: 8100 }, { label: "Jun", revenue: 9400 },
];
const usersData = [
    { label: "Jan", users: 40 }, { label: "Feb", users: 89 },
    { label: "Mar", users: 140 }, { label: "Apr", users: 210 },
    { label: "May", users: 340 }, { label: "Jun", users: 480 },
];
const categoryData = [
    { name: "Coding", battles: 340 }, { name: "Mathematics", battles: 280 },
    { name: "Logical", battles: 210 }, { name: "Puzzles", battles: 190 },
    { name: "GK", battles: 160 }, { name: "Word Games", battles: 130 },
];
const battleData = [
    { label: "Mon", solo: 85, arena: 30 }, { label: "Tue", solo: 120, arena: 45 },
    { label: "Wed", solo: 95, arena: 38 }, { label: "Thu", solo: 140, arena: 60 },
    { label: "Fri", solo: 160, arena: 72 }, { label: "Sat", solo: 200, arena: 95 },
    { label: "Sun", solo: 175, arena: 80 },
];

export default function AdminDashboardPage() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        startLoading();
        getAdminDashboardStats()
            .then(setStats)
            .catch(() => setStats(null))
            .finally(() => {
                setLoading(false);
                stopLoading();
            });
    }, []);

    if (loading) return null;

    const topCards = [
        { title: "Total Users", value: stats?.totalUsers, icon: Users, color: "blue", trend: 12, trendLabel: "vs last month" },
        { title: "Premium Users", value: stats?.premiumUsers, icon: Zap, color: "cyan", trend: 8, trendLabel: "vs last month" },
        { title: "Today Revenue", value: `₹${Number(stats?.todayRevenue ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: DollarSign, color: "emerald", trend: 5, trendLabel: "vs yesterday" },
        { title: "Monthly Revenue", value: `₹${Number(stats?.monthlyRevenue ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: CreditCard, color: "amber", trend: 18, trendLabel: "vs last month" },
        { title: "Total Revenue", value: `₹${Number(stats?.totalRevenue ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: TrendingUp, color: "pink", trend: 22, trendLabel: "all time" },
        { title: "Solo Battles", value: stats?.totalSoloBattles, icon: Gamepad2, color: "blue", trend: 15, trendLabel: "vs last month" },
        { title: "Arena Battles", value: stats?.totalArenaBattles, icon: Trophy, color: "amber", trend: 30, trendLabel: "vs last month" },
        { title: "Categories", value: stats?.totalCategories, icon: BookOpen, color: "emerald" },
        { title: "Total Levels", value: stats?.totalLevels, icon: Layers, color: "cyan" },
        { title: "Total Payments", value: stats?.totalPayments, icon: CreditCard, color: "blue" },
        { title: "Pending Payments", value: stats?.pendingPayments, icon: Clock, color: "amber" },
        { title: "User Feedback", value: stats?.totalFeedback, icon: MessageSquare, color: "pink" },
        { title: "Reports Filed", value: stats?.totalReports, icon: AlertTriangle, color: "red" },
    ];

    return (
        <div>
            <AdminHeader title="Admin Dashboard" subtitle="Platform analytics and management overview" />

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                {topCards.map((card, i) => (
                    <StatCard key={card.title} {...card} loading={loading} delay={i * 0.04} />
                ))}
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <RevenueChart data={revenueData} />
                <UsersGrowthChart data={usersData} />
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <CategoryUsageChart data={categoryData} />
                <BattleCompletionChart data={battleData} />
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Users */}
                <div className="glass rounded-2xl border border-white/5 p-5">
                    <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-400" /> Recent Users
                    </h3>
                    <div className="space-y-3">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 animate-pulse">
                                    <div className="w-8 h-8 rounded-full bg-white/5" />
                                    <div className="flex-1"><div className="h-3 bg-white/5 rounded w-3/4 mb-1" /><div className="h-2 bg-white/5 rounded w-1/2" /></div>
                                </div>
                            ))
                        ) : stats?.recentUsers && stats.recentUsers.length > 0 ? (
                            stats.recentUsers.map((user, i) => {
                                const displayName = user.displayName || user.username || user.email?.split('@')[0];
                                const avatarUrl = user.avatarUrl || null;
                                const initial = displayName.charAt(0).toUpperCase() || 'U';
                                return (
                                    <div key={user.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/3 hover:bg-white/5">
                                        {avatarUrl ? (
                                            <img src={avatarUrl} alt={displayName} className="w-8 h-8 rounded-full object-cover" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-xs">
                                                {initial}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-medium text-white truncate">{displayName}</div>
                                            <div className="text-xs text-gray-500">{user.email}</div>
                                            <div className="text-[9px] text-gray-600">
                                                {new Date(user.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center text-gray-500 text-xs py-6">
                                <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                No users yet
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Payments */}
                <div className="glass rounded-2xl border border-white/5 p-5">
                    <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-emerald-400" /> Recent Payments
                    </h3>
                    <div className="space-y-3">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 animate-pulse">
                                    <div className="w-8 h-8 rounded-full bg-white/5" />
                                    <div className="flex-1"><div className="h-3 bg-white/5 rounded w-3/4 mb-1" /><div className="h-2 bg-white/5 rounded w-1/2" /></div>
                                </div>
                            ))
                        ) : stats?.recentPayments && stats.recentPayments.length > 0 ? (
                            stats.recentPayments.map((payment, i) => (
                                <div key={payment.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/3 hover:bg-white/5">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                        payment.status === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                                    }`}>
                                        ₹
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-medium text-white truncate">{payment.planName || "Premium Plan"}</div>
                                        <div className="text-xs text-gray-500">
                                            ₹{Number(payment.amount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • {new Date(payment.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center text-gray-500 text-xs py-6">
                                <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                No payments yet
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Reports */}
                <div className="glass rounded-2xl border border-white/5 p-5">
                    <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-400" /> Recent Reports
                    </h3>
                    <div className="space-y-3">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 animate-pulse">
                                    <div className="w-8 h-8 rounded-full bg-white/5" />
                                    <div className="flex-1"><div className="h-3 bg-white/5 rounded w-3/4 mb-1" /><div className="h-2 bg-white/5 rounded w-1/2" /></div>
                                </div>
                            ))
                        ) : stats?.recentReports && stats.recentReports.length > 0 ? (
                            stats.recentReports.map((report, i) => (
                                <div key={report.id} className="flex items-center gap-3 p-2 rounded-lg bg-white/3 hover:bg-white/5">
                                    <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                                        <AlertTriangle className="w-4 h-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-medium text-white truncate">{report.reason || "Report"}</div>
                                        <div className="text-xs text-gray-500">
                                            {new Date(report.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center text-gray-500 text-xs py-6">
                                <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                No reports yet
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
