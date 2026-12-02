"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FileText, BarChart3, Users, CreditCard, Trophy,
    Gamepad2, MessageSquare, BookOpen, Search, ChevronUp,
    ChevronDown, ChevronLeft, ChevronRight, CalendarDays,
    SlidersHorizontal, TrendingUp, Star,
    Target, Eye, Filter, RefreshCw, Sparkles, AlertCircle, Download
} from "lucide-react";
import { toast } from "sonner";
import AdminHeader from "@/components/admin/AdminHeader";
import { getAdminReportData, getAdminOverviewReportStats } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";
import { cn } from "@/lib/utils";
import { downloadReportPdf } from "@/lib/reportPdf";

const REPORT_CATEGORIES = [
    { id: "users", label: "Users Report", icon: Users, color: "text-blue-400" },
    { id: "payments", label: "Payments Report", icon: CreditCard, color: "text-emerald-400" },
    { id: "revenue", label: "Revenue Report", icon: TrendingUp, color: "text-green-400" },
    { id: "arena", label: "Arena Report", icon: Trophy, color: "text-amber-400" },
    { id: "solo", label: "Solo Battle Report", icon: Gamepad2, color: "text-purple-400" },
    { id: "leaderboard", label: "Leaderboard Report", icon: Star, color: "text-yellow-400" },
    { id: "feedback", label: "Feedback Report", icon: MessageSquare, color: "text-rose-400" },
    { id: "categories", label: "Category Report", icon: BookOpen, color: "text-indigo-400" },

];

const SORT_OPTIONS = [
    { id: "newest", label: "Date: Newest First" },
    { id: "oldest", label: "Date: Oldest First" },

    { id: "a_z", label: "Name: A → Z" },
    { id: "z_a", label: "Name: Z → A" },

];

const DATE_RANGES = [
    { id: "7d", label: "Last 7 Days" },
    { id: "30d", label: "Last 30 Days" },
    { id: "90d", label: "Last 90 Days" },
    { id: "year", label: "This Year" },
    { id: "all", label: "All Time" },
];

const REPORT_COLUMNS = {
    users: [
        { key: "id", label: "User ID", sortable: false,
            formatText: (v) => String(v || "").slice(0, 8).toUpperCase() || "-",
            render: (v) => <span className="font-mono text-[10px] text-gray-500">{String(v || "").slice(0, 8).toUpperCase()}</span>
        },
        { key: "name", label: "Full Name", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-semibold text-white">{v || "—"}</span>
        },
        { key: "email", label: "Email", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-gray-300">{v || "—"}</span>
        },
        { key: "role", label: "Role", sortable: true,
            formatText: (v) => String(v || "user").toUpperCase(),
            render: (v) => (
                <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border",
                    String(v).toLowerCase() === "admin" ? "bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-400"
                        : "bg-cyan-500/10 border-cyan-500/20 text-cyan-400")}>{v || "user"}</span>
            )
        },
        { key: "currentPlan", label: "Plan", sortable: true,
            formatText: (v) => String(v || "Free").toUpperCase(),
            render: (v) => (
                <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border",
                    String(v).toLowerCase() === "free" ? "bg-white/5 border-white/10 text-gray-400"
                        : "bg-indigo-500/10 border-indigo-500/20 text-indigo-400")}>{v || "Free"}</span>
            )
        },
        { key: "status", label: "Status", sortable: true,
            formatText: (v) => String(v || "Unknown").toUpperCase(),
            render: (v) => (
                <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border",
                    String(v).toLowerCase() === "active" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        : "bg-amber-500/10 border-amber-500/20 text-amber-400")}>{v || "Unknown"}</span>
            )
        },
        { key: "joinedDate", label: "Joined", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="flex items-center gap-1 text-xs text-gray-300"><CalendarDays className="w-3 h-3 text-gray-500" />{v || "—"}</span>
        },

      
    ],
    payments: [
        { key: "id", label: "Txn ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-[10px] text-cyan-500">{v || "—"}</span>
        },
        { key: "userName", label: "User", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-semibold text-white">{v || "—"}</span>
        },
        { key: "email", label: "Email", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-gray-300 max-w-40 truncate block">{v || "—"}</span>
        },
        { key: "plan", label: "Plan", sortable: true,
            formatText: (v) => String(v || "-").toUpperCase(),
            render: (v) => (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 whitespace-nowrap">{v || "—"}</span>
            )
        },
        { key: "amount", label: "Amount", sortable: true,
            formatText: (v) => `Rs. ${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            render: (v) => <span className="font-bold text-emerald-400 whitespace-nowrap">₹{Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        },
        { key: "status", label: "Status", sortable: true,
            formatText: (v) => String(v || "Pending").toUpperCase(),
            render: (v) => (
                <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border whitespace-nowrap",
                    String(v).toLowerCase() === "success" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        : String(v).toLowerCase() === "refunded" || String(v).toLowerCase() === "failed" ? "bg-red-500/10 border-red-500/20 text-red-400"
                            : "bg-amber-500/10 border-amber-500/20 text-amber-400")}>{v || "Pending"}</span>
            )
        },
        { key: "paymentDate", label: "Date", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300">{v || "—"}</span>
        },
        { key: "method", label: "Method", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-400">{v || "—"}</span>
        },
    ],
    revenue: [
        { key: "id", label: "ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-[10px] text-gray-500">{v || "—"}</span>
        },
        { key: "period", label: "Period", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-bold text-white whitespace-nowrap">{v || "—"}</span>
        },
        { key: "startDate", label: "Start", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300">{v || "—"}</span>
        },
        { key: "endDate", label: "End", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300">{v || "—"}</span>
        },
        { key: "totalRevenue", label: "Total Revenue", sortable: true,
            formatText: (v) => `Rs. ${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            render: (v) => <span className="font-bold text-emerald-400 whitespace-nowrap">₹{Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        },

        { key: "totalTransactions", label: "Transactions", sortable: true,
            formatText: (v) => Number(v || 0).toLocaleString(),
            render: (v) => <span className="font-bold text-white">{Number(v || 0).toLocaleString()}</span>
        },

        { key: "netRevenue", label: "Net Revenue", sortable: true,
            formatText: (v) => `Rs. ${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            render: (v) => <span className="font-black text-green-400 whitespace-nowrap">₹{Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        },
    ],
    arena: [
        { key: "id", label: "Arena ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-[10px] text-amber-500">{v || "—"}</span>
        },
        { key: "title", label: "Battle Title", sortable: true,
            formatText: (v) => v || "Untitled",
            render: (v) => <span className="font-semibold text-white max-w-50 truncate block">{v || "Untitled"}</span>
        },
        { key: "categoryName", label: "Category", sortable: true,
            formatText: (v) => String(v || "General").toUpperCase(),
            render: (v) => (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 whitespace-nowrap">{v || "General"}</span>
            )
        },
        { key: "hostName", label: "Host", sortable: true,
            formatText: (v) => v || "System",
            render: (v) => <span className="text-gray-300">{v || "System"}</span>
        },
        { key: "difficulty", label: "Difficulty", sortable: true,
            formatText: (v) => String(v || "Medium").toUpperCase(),
            render: (v) => (
                <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border whitespace-nowrap",
                    String(v).toLowerCase() === "insane" ? "bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-400"
                        : String(v).toLowerCase() === "expert" ? "bg-purple-500/10 border-purple-500/20 text-purple-400"
                            : String(v).toLowerCase() === "hard" ? "bg-red-500/10 border-red-500/20 text-red-400"
                                : String(v).toLowerCase() === "medium" ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400")}>{v || "Medium"}</span>
            )
        },
        { key: "participants", label: "Players", sortable: true,
            formatText: (v) => v != null ? String(v) : "-",
            render: (v) => <span className="font-bold text-white">{v || "—"}</span>
        },
        { key: "winnerName", label: "Winner", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-semibold text-amber-400">{v || "—"}</span>
        },
        { key: "startTime", label: "Date", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300 whitespace-nowrap">{v || "—"}</span>
        },
        { key: "duration", label: "Duration", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-400 whitespace-nowrap">{v || "—"}</span>
        },
    ],
    solo: [
        { key: "id", label: "Battle ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-purple-400 font-bold">{v || "—"}</span>
        },
        { key: "categoryName", label: "Category", sortable: true,
            formatText: (v) => String(v || "Coding").toUpperCase(),
            render: (v) => (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 whitespace-nowrap">{v || "Coding"}</span>
            )
        },
        { key: "levelNumber", label: "Levels", sortable: true,
            formatText: (v) => v != null ? String(v) : "-",
            render: (v) => <span className="font-bold text-white">{v != null ? v : "—"}</span>
        },
        { key: "totalScores", label: "Total Scores", sortable: true,
            formatText: (v) => v || "0xp",
            render: (v) => <span className="font-bold text-cyan-400 whitespace-nowrap">{v || "0xp"}</span>
        },
        { key: "createdAt", label: "Created At", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300 whitespace-nowrap">{v || "—"}</span>
        },
    ],
    leaderboard: [
        { key: "rank", label: "Rank", sortable: true,
            formatText: (v) => v != null ? String(v) : "-",
            render: (v) => (
                <span className={cn("text-xs font-black w-8 h-8 rounded-full flex items-center justify-center",
                    v === 1 ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                        : v === 2 ? "bg-gray-400/20 text-gray-300 border border-gray-400/30"
                            : v === 3 ? "bg-amber-700/20 text-amber-600 border border-amber-700/30"
                                : "bg-white/5 text-gray-400 border border-white/5")}>
                    {v || "—"}
                </span>
            )
        },
        { key: "userName", label: "Player", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-semibold text-white">{v || "—"}</span>
        },
        { key: "warriorPoints", label: "Warrior Pts", sortable: true,
            formatText: (v) => Number(v || 0).toLocaleString(),
            render: (v) => <span className="font-black text-yellow-400 whitespace-nowrap">{Number(v || 0).toLocaleString()}</span>
        },

        { key: "totalPoints", label: "Total Pts", sortable: true,
            formatText: (v) => Number(v || 0).toLocaleString(),
            render: (v) => <span className="font-black text-white whitespace-nowrap">{Number(v || 0).toLocaleString()}</span>
        },

        { key: "streak", label: "Streak", sortable: true,
            formatText: (v) => String(v || 0),
            render: (v) => <span className="font-bold text-orange-400 flex items-center gap-1 whitespace-nowrap"><Sparkles className="w-3 h-3" />{v || 0}</span>
        },
    ],
    feedback: [
        { key: "id", label: "ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-[10px] text-rose-500">{v || "—"}</span>
        },
        { key: "userName", label: "User", sortable: true,
            formatText: (v) => v || "Anonymous",
            render: (v) => <span className="font-semibold text-white">{v || "Anonymous"}</span>
        },
        { key: "email", label: "Email", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-gray-300 max-w-40 truncate block">{v || "—"}</span>
        },
        { key: "category", label: "Category", sortable: true,
            formatText: (v) => String(v || "-").toUpperCase(),
            render: (v) => (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 whitespace-nowrap">{v || "—"}</span>
            )
        },

        { key: "subject", label: "Subject", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="max-w-55 truncate block text-gray-300">{v || "—"}</span>
        },

        { key: "submittedAt", label: "Submitted", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-300 whitespace-nowrap">{v || "—"}</span>
        },
    ],
    categories: [
        { key: "id", label: "Cat ID", sortable: false,
            formatText: (v) => v || "-",
            render: (v) => <span className="font-mono text-[10px] text-indigo-500">{v || "—"}</span>
        },
        { key: "name", label: "Category", sortable: true,
            formatText: (v) => String(v || "-").toUpperCase(),
            render: (v) => (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 whitespace-nowrap">{v || "—"}</span>
            )
        },
        { key: "totalLevels", label: "Levels", sortable: true,
            formatText: (v) => Number(v || 0).toLocaleString(),
            render: (v) => <span className="font-bold text-white">{Number(v || 0).toLocaleString()}</span>
        },

        { key: "avgScore", label: "Avg Score", sortable: true,
            formatText: (v) => v != null ? String(v) : "-",
            render: (v) => <span className="font-semibold text-white">{v || "—"}</span>
        },
        { key: "avgCompletionTime", label: "Avg Time", sortable: true,
            formatText: (v) => v || "-",
            render: (v) => <span className="text-xs text-gray-400 whitespace-nowrap">{v || "—"}</span>
        },
        { key: "popularityRank", label: "Rank", sortable: true,
            formatText: (v) => `#${v || "-"}`,
            render: (v) => <span className="font-black text-amber-400">#{v || "—"}</span>
        },
    ],

};

function SkeletonRows({ cols = 8, rows = 8 }) {
    return Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-white/5 animate-pulse">
            {Array.from({ length: cols }).map((__, j) => (
                <td key={j} className="px-4 py-4">
                    <div className="h-4 bg-white/5 rounded w-3/4" />
                </td>
            ))}
        </tr>
    ));
}

function EmptyState({ message = "No records found", hint = "Try adjusting your filters or the selected report category." }) {
    return (
        <tr>
            <td colSpan={100} className="text-center">
                <div className="flex flex-col items-center justify-center gap-5 py-20 px-6 min-h-80">
                    <div className="relative">
                        <div className="w-20 h-20 rounded-3xl bg-white/3 border border-white/8 flex items-center justify-center shadow-[0_0_40px_rgba(0,162,166,0.08)]">
                            <AlertCircle className="w-9 h-9 text-gray-600" />
                        </div>
                        <div className="absolute inset-0 rounded-3xl border border-[#00a2a6]/10 scale-110 opacity-50" />
                    </div>
                    <div className="space-y-2 max-w-sm">
                        <p className="font-black text-gray-300 text-base tracking-tight">{message}</p>
                        <p className="text-xs text-gray-500 leading-relaxed">{hint}</p>
                    </div>
                </div>
            </td>
        </tr>
    );
}

const PER_PAGE = 10;

function sortRowsByColumn(rows, sortCol, sortDir) {
    if (!sortCol) return rows;
    const arr = [...rows];
    arr.sort((a, b) => {
        let av = a[sortCol];
        let bv = b[sortCol];
        if (typeof av === "undefined" || av === null) av = "";
        if (typeof bv === "undefined" || bv === null) bv = "";
        if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av;
        return sortDir === "asc"
            ? String(av).localeCompare(String(bv))
            : String(bv).localeCompare(String(av));
    });
    return arr;
}

export default function ReportsPage() {
    const [activeCategory, setActiveCategory] = useState("users");
    const [searchQuery, setSearchQuery] = useState("");
    const [searchInput, setSearchInput] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [dateRange, setDateRange] = useState("all");
    const [page, setPage] = useState(1);
    const [sortCol, setSortCol] = useState(null);
    const [sortDir, setSortDir] = useState("asc");
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [data, setData] = useState({ rows: [], total: 0, totalPages: 1 });
    const [stats, setStats] = useState({ totalRecords: 0, totalRevenue: 0, totalUsers: 0, totalBattles: 0 });
    const [searchTid, setSearchTid] = useState(null);

    useEffect(() => {
        let alive = true;
        async function fetchStats() {
            try {
                const s = await getAdminDashboardStats();
                if (alive) {
                    setStats({
                        totalRecords: (s.totalUsers || 0) + (s.totalPayments || 0) + (s.totalSoloBattles || 0) + (s.totalArenaBattles || 0),
                        totalRevenue: Number(s.totalRevenue || 0),
                        totalUsers: Number(s.totalUsers || 0),
                        totalBattles: Number(s.totalSoloBattles || 0) + Number(s.totalArenaBattles || 0),
                    });
                }
            } catch (_) {}
        }
        fetchStats();
        return () => { alive = false; };
    }, []);

    const { startLoading, stopLoading } = useLoading();

    const loadReportData = useCallback(async () => {
        setLoading(true);
        startLoading();
        try {
            const limit = activeCategory === "engagement" ? 14 : activeCategory === "revenue" ? 12 : PER_PAGE;
            const res = await getAdminReportData({
                type: activeCategory,
                search: searchQuery,
                sortBy,
                dateRange,
                page,
                limit,
            });
            if (res && Array.isArray(res.rows)) {
                setData({ rows: res.rows, total: res.total || 0, totalPages: res.totalPages || 1 });
            } else {
                setData({ rows: [], total: 0, totalPages: 1 });
            }
        } catch (err) {
            toast.error("Failed to load report data");
            setData({ rows: [], total: 0, totalPages: 1 });
        } finally {
            setLoading(false);
            stopLoading();
        }
    }, [activeCategory, searchQuery, sortBy, dateRange, page, startLoading, stopLoading]);

    useEffect(() => {
        loadReportData();
    }, [loadReportData]);

    useEffect(() => {
        if (searchTid) clearTimeout(searchTid);
        const id = setTimeout(() => {
            setSearchQuery(searchInput);
            setPage(1);
        }, 350);
        setSearchTid(id);
        return () => { if (searchTid) clearTimeout(searchTid); };
    }, [searchInput]);

    useEffect(() => { setPage(1); }, [activeCategory, sortBy, dateRange]);

    const displayColumns = useMemo(() => REPORT_COLUMNS[activeCategory] || [], [activeCategory]);
    const totalPages = Math.max(1, data.totalPages || Math.ceil((data.total || 0) / PER_PAGE));
    const categoryInfo = REPORT_CATEGORIES.find(c => c.id === activeCategory);

    const handleSort = (col) => {
        if (!col.sortable) return;
        let dir = "asc";
        if (sortCol === col.key) dir = sortDir === "asc" ? "desc" : "asc";
        setSortCol(col.key);
        setSortDir(dir);
    };

    const sortedRows = useMemo(
        () => sortRowsByColumn(data.rows, sortCol, sortDir),
        [data.rows, sortCol, sortDir]
    );

    const handleDownloadPdf = useCallback(async () => {
        if (loading || downloading) return;
        const reportTitle = categoryInfo?.label || "Admin Report";
        setDownloading(true);
        try {
            let exportRows = sortedRows;
            if (data.total > sortedRows.length || page > 1 || totalPages > 1) {
                const fullRes = await getAdminReportData({
                    type: activeCategory,
                    search: searchQuery,
                    sortBy,
                    dateRange,
                    page: 1,
                    limit: Math.max(data.total || 0, 10000),
                });
                const fetched = Array.isArray(fullRes?.rows) ? fullRes.rows : [];
                exportRows = sortRowsByColumn(fetched, sortCol, sortDir);
            }

            if (!exportRows.length) {
                toast.info(`No records to download in ${reportTitle}`);
                return;
            }

            downloadReportPdf({
                title: reportTitle,
                columns: displayColumns,
                rows: exportRows,
                filters: {
                    search: searchQuery,
                    dateRangeLabel: DATE_RANGES.find((d) => d.id === dateRange)?.label,
                    sortLabel: SORT_OPTIONS.find((s) => s.id === sortBy)?.label,
                },
            });
            toast.success(`${reportTitle} PDF downloaded`);
        } catch (err) {
            toast.error(`Failed to generate ${reportTitle} PDF`);
        } finally {
            setDownloading(false);
        }
    }, [
        loading,
        downloading,
        categoryInfo,
        sortedRows,
        data.total,
        page,
        totalPages,
        activeCategory,
        searchQuery,
        sortBy,
        dateRange,
        sortCol,
        sortDir,
        displayColumns,
    ]);

    return (
        <div className="space-y-6">
            <AdminHeader
                title="Reports Dashboard"
                subtitle={`Live reports from BattleByte.`}
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: "Total Users", value: stats.totalUsers.toLocaleString(), icon: Users, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
                    { label: "Net Revenue", value: `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
                    { label: "Total Battles", value: stats.totalBattles.toLocaleString(), icon: Gamepad2, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
                    { label: "Records Scanned", value: stats.totalRecords.toLocaleString(), icon: BarChart3, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
                ].map((s, i) => (
                    <motion.div key={i}
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                        className={`glass rounded-2xl border ${s.bg} p-4 flex items-center gap-3`}>
                        <div className={`${s.bg} p-2.5 rounded-xl`}>
                            <s.icon className={`w-4 h-4 ${s.color}`} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">{s.label}</p>
                            <p className="text-lg font-black text-white truncate">{s.value}</p>
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="glass rounded-2xl border border-white/5 p-2 overflow-x-auto no-scrollbar">
                <div className="flex gap-1 min-w-max">
                    {REPORT_CATEGORIES.map((cat, i) => {
                        const CatIcon = cat.icon;
                        const active = activeCategory === cat.id;
                        return (
                            <motion.button key={cat.id}
                                initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}
                                onClick={() => { setActiveCategory(cat.id); setSortCol(null); }}
                                className={cn("flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                                    active
                                        ? "bg-cyan-600 text-white shadow-lg shadow-cyan-500/20"
                                        : "text-gray-400 hover:text-white hover:bg-white/5"
                                )}>
                                <CatIcon className={cn("w-3.5 h-3.5", active ? "text-white" : cat.color)} />
                                {cat.label.replace(" Report", "")}
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            <div className="glass rounded-2xl border border-white/5 p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            type="text"
                            placeholder={`Search ${categoryInfo?.label.replace(" Report", "").toLowerCase() || "reports"}...`}
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30"
                        />
                        {searchInput && (
                            <button onClick={() => { setSearchInput(""); setSearchQuery(""); }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white text-sm">
                                ×
                            </button>
                        )}
                    </div>

                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <select
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 appearance-none cursor-pointer"
                        >
                            {DATE_RANGES.map(d => <option key={d.id} value={d.id} className="bg-[#0a0f1a]">{d.label}</option>)}
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <select
                                value={sortBy}
                                onChange={(e) => { setSortBy(e.target.value); setSortCol(null); }}
                                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 appearance-none cursor-pointer"
                            >
                                {SORT_OPTIONS.map(s => <option key={s.id} value={s.id} className="bg-[#0a0f1a]">{s.label}</option>)}
                            </select>
                        </div>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => { setSortCol(null); loadReportData(); }}
                            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            title="Refresh data"
                        >
                            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                        </motion.button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                    {(searchQuery || dateRange !== "all" || sortBy !== "newest") ? (
                        <>
                            <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider flex items-center gap-1">
                                <Eye className="w-3 h-3" /> Active Filters:
                            </span>
                            {searchQuery && (
                                <span className="text-[10px] font-black uppercase px-2 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center gap-1 whitespace-nowrap">
                                    Search: "{searchQuery.slice(0, 24)}{searchQuery.length > 24 ? "…" : ""}"
                                    <button onClick={() => { setSearchInput(""); setSearchQuery(""); }} className="ml-1 hover:text-white">×</button>
                                </span>
                            )}
                            {dateRange !== "all" && (
                                <span className="text-[10px] font-black uppercase px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-1 whitespace-nowrap">
                                    Date: {DATE_RANGES.find(d => d.id === dateRange)?.label}
                                    <button onClick={() => setDateRange("all")} className="ml-1 hover:text-white">×</button>
                                </span>
                            )}
                            {sortBy !== "newest" && (
                                <span className="text-[10px] font-black uppercase px-2 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center gap-1 whitespace-nowrap">
                                    Sort: {SORT_OPTIONS.find(s => s.id === sortBy)?.label}
                                    <button onClick={() => { setSortBy("newest"); setSortCol(null); }} className="ml-1 hover:text-white">×</button>
                                </span>
                            )}
                        </>
                    ) : (
                        <span className="text-[10px] uppercase text-gray-500 tracking-wider font-medium flex items-center gap-2">
                            <FileText className="w-3 h-3" />
                            Showing <span className="font-bold text-gray-300">{data.total.toLocaleString()}</span> total records in{" "}
                            <span className="font-bold text-cyan-400">{categoryInfo?.label}</span>
                            {sortCol && <span> · Client sort on "<span className="text-amber-400">{sortCol}</span>" {sortDir === "asc" ? "↑" : "↓"}</span>}
                        </span>
                    )}
                </div>
            </div>

            <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/5 bg-white/2">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className={cn("p-2 rounded-xl", categoryInfo?.color.replace("text-", "bg-").replace("400", "500/10 border border-") + "20")}>
                            {categoryInfo?.icon && <categoryInfo.icon className={cn("w-4 h-4", categoryInfo.color)} />}
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-black text-white text-sm truncate">{categoryInfo?.label}</h3>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                        {loading && (
                            <span className="flex items-center gap-1.5 text-[10px] uppercase text-cyan-400 font-bold tracking-wider">
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                Loading...
                            </span>
                        )}
                        <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleDownloadPdf}
                            disabled={loading || downloading}
                            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-white text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                            title={`Download ${categoryInfo?.label || "Report"} as PDF`}
                        >
                            {downloading ? (
                                <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    Generating PDF...
                                </>
                            ) : (
                                <>
                                    <Download className="w-3.5 h-3.5" />
                                    Download PDF
                                </>
                            )}
                        </motion.button>
                    </div>
                </div>

                <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/2">
                                {displayColumns.map((col) => (
                                    <th
                                        key={col.key}
                                        onClick={() => handleSort(col)}
                                        className={cn(
                                            "text-left px-4 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap",
                                            col.sortable && "cursor-pointer hover:text-white hover:bg-white/3 transition-colors select-none"
                                        )}
                                    >
                                        <div className="flex items-center gap-1.5">
                                            {col.label}
                                            {col.sortable && (
                                                <div className="flex flex-col">
                                                    <ChevronUp className={cn("w-2.5 h-2.5", sortCol === col.key && sortDir === "asc" ? "text-cyan-400" : "text-gray-600")} />
                                                    <ChevronDown className={cn("w-2.5 h-2.5 -mt-0.5", sortCol === col.key && sortDir === "desc" ? "text-cyan-400" : "text-gray-600")} />
                                                </div>
                                            )}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <AnimatePresence mode="wait">
                                {loading ? (
                                    <SkeletonRows cols={displayColumns.length || 8} rows={8} />
                                ) : sortedRows.length === 0 ? (
                                    <EmptyState
                                        message={`No ${categoryInfo?.label.replace(" Report", "").toLowerCase()} records yet`}
                                        hint="Try changing the date range, clearing the search filter, or adding new data to your platform."
                                    />
                                ) : (
                                    sortedRows.map((row, rowIdx) => (
                                        <motion.tr
                                            key={(row.id || "") + "_" + rowIdx}
                                            initial={{ opacity: 0, y: 4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ delay: Math.min(rowIdx * 0.012, 0.12) }}
                                            className="border-b border-white/5 hover:bg-cyan-500/4 transition-colors"
                                        >
                                            {displayColumns.map((col) => (
                                                <td key={col.key} className="px-4 py-3 text-gray-300 whitespace-nowrap">
                                                    {col.render ? col.render(row[col.key], row) : (row[col.key] != null ? String(row[col.key]) : <span className="text-gray-600">—</span>)}
                                                </td>
                                            ))}
                                        </motion.tr>
                                    ))
                                )}
                            </AnimatePresence>
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 border-t border-white/5">
                    <p className="text-xs text-gray-400">
                        Showing <span className="font-bold text-white">{sortedRows.length > 0 ? ((page - 1) * PER_PAGE) + 1 : 0}–{Math.min(page * PER_PAGE, data.total || 0)}</span> of{" "}
                        <span className="font-bold text-white">{(data.total || 0).toLocaleString()}</span> records in{" "}
                        <span className="font-bold text-cyan-400">{categoryInfo?.label}</span>
                    </p>
                    {totalPages > 1 && (
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage(Math.max(1, page - 1))}
                                disabled={page <= 1 || loading}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            {(() => {
                                const pages = [];
                                const win = 2;
                                const start = Math.max(1, page - win);
                                const end = Math.min(totalPages, page + win);
                                if (start > 1) {
                                    pages.push(1);
                                    if (start > 2) pages.push("...");
                                }
                                for (let p = start; p <= end; p++) pages.push(p);
                                if (end < totalPages) {
                                    if (end < totalPages - 1) pages.push("...");
                                    pages.push(totalPages);
                                }
                                return pages.map((p, i) =>
                                    p === "..." ? (
                                        <span key={`e-${i}`} className="w-8 h-8 flex items-center justify-center text-xs text-gray-500">···</span>
                                    ) : (
                                        <button key={p}
                                            onClick={() => setPage(p)}
                                            disabled={loading}
                                            className={cn("w-8 h-8 rounded-lg text-xs font-bold transition-colors disabled:opacity-50",
                                                page === p ? "bg-cyan-600 text-white" : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
                                            )}>
                                            {p}
                                        </button>
                                    )
                                );
                            })()}
                            <button
                                onClick={() => setPage(Math.min(totalPages, page + 1))}
                                disabled={page >= totalPages || loading}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
