"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Edit2, Pause, Play, Trash2, Globe, X, Save,
    Swords, Tag, Users, Clock, BarChart3, Search, SlidersHorizontal,
    RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, LayoutTemplate, Activity
} from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { getAdminArenas, getAdminMultiplayerRooms, createAdminArena, updateAdminArena, deleteAdminArena, pauseArena, resumeArena } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";
import AdminHeader from "@/components/admin/AdminHeader";
import { cn } from "@/lib/utils";

/* ─── Constants ─────────────────────────────────────────────── */
const CATEGORIES = [
    "Coding", "Mathematics", "Logical Reasoning",
    "Puzzles", "English Grammar", "Aptitude", "General Knowledge",
];
const DIFFICULTIES = ["easy", "medium", "hard"];

const STATUS_STYLES = {
    active:    "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    live:      "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    waiting:   "bg-blue-500/15 text-blue-400 border-blue-500/30",
    pending:   "bg-amber-500/15  text-amber-400  border-amber-500/30",
    cancelled: "bg-red-500/15    text-red-400    border-red-500/30",
    completed: "bg-cyan-500/15   text-cyan-400   border-cyan-500/30",
    countdown: "bg-orange-500/15   text-orange-400   border-orange-500/30",
};

const DIFF_STYLES = {
    easy:   "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    medium: "bg-amber-500/10   text-amber-300   border-amber-500/20",
    hard:   "bg-red-500/10     text-red-300     border-red-500/20",
};

/* ─── Edit Modal ─────────────────────────────────────────────── */
function EditArenaModal({ arena, onClose, onSaved }) {
    const [form, setForm] = useState({
        title:         arena.title         || "",
        categoryName:  arena.categoryName  || "Coding",
        difficulty:    arena.difficulty    || "medium",
        members:       arena.members       ?? 2,
        duration:      arena.duration      ?? 120,
        questionCount: arena.questionCount ?? 5,
        status:        arena.status        || "active",
        description:   arena.description   || "",
    });
    const [saving, setSaving] = useState(false);

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateArena(arena.id, form);
            toast.success("Arena updated successfully!");
            onSaved();
        } catch {
            toast.error("Failed to update arena.");
        } finally {
            setSaving(false);
        }
    };

    const labelCls = "block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider";
    const inputCls =
        "w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/30 transition-colors";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            {/* Modal */}
            <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.93, y: 20 }}
                className="relative w-full max-w-lg bg-[#0c1220] border border-white/10 rounded-2xl shadow-2xl z-10 overflow-hidden"
            >
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl">
                            <Edit2 className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div>
                            <h2 className="font-bold text-white text-base">Edit Arena Template</h2>
                            <p className="text-xs text-gray-500 mt-0.5 font-mono">{arena.id?.slice(0, 8)}…</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl text-gray-500 hover:text-white hover:bg-white/5 transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                    {/* Title */}
                    <div>
                        <label className={labelCls}>Battle Name</label>
                        <input value={form.title} onChange={set("title")} placeholder="Enter battle title…" className={inputCls} />
                    </div>

                    {/* Category + Difficulty */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={labelCls}>Category</label>
                            <select value={form.categoryName} onChange={set("categoryName")} className={inputCls}>
                                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={labelCls}>Difficulty</label>
                            <select value={form.difficulty} onChange={set("difficulty")} className={inputCls}>
                                {DIFFICULTIES.map((d) => (
                                    <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Players + Duration + Questions */}
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className={labelCls}>Max Players</label>
                            <input
                                type="number" min={2} max={10}
                                value={form.members}
                                onChange={set("members")}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Duration (s)</label>
                            <input
                                type="number" min={30} max={3600}
                                value={form.duration}
                                onChange={set("duration")}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Questions</label>
                            <input
                                type="number" min={1} max={50}
                                value={form.questionCount}
                                onChange={set("questionCount")}
                                className={inputCls}
                            />
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        <label className={labelCls}>Status</label>
                        <select value={form.status} onChange={set("status")} className={inputCls}>
                            <option value="active">Active</option>
                            <option value="pending">Pending</option>
                            <option value="cancelled">Cancelled</option>
                            <option value="completed">Completed</option>
                        </select>
                    </div>

                    {/* Description */}
                    <div>
                        <label className={labelCls}>Description</label>
                        <textarea
                            value={form.description}
                            onChange={set("description")}
                            rows={3}
                            placeholder="Arena description…"
                            className={inputCls + " resize-none"}
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 p-5 border-t border-white/5">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 text-sm font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-bold transition-colors shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2"
                    >
                        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? "Saving…" : "Save Changes"}
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

/* ─── Delete Confirm Dialog ──────────────────────────────────── */
function DeleteDialog({ arena, isRoom, onConfirm, onCancel }) {
    const [busy, setBusy] = useState(false);
    const doDelete = async () => {
        setBusy(true);
        await onConfirm(arena, isRoom);
        setBusy(false);
    };
    const titleText = isRoom ? "Delete Room" : "Delete Arena Template";
    const itemName = isRoom ? (arena?.battleTitle || arena?.id?.slice(0, 8)) : (arena?.title || arena?.id?.slice(0, 8));
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onCancel}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.93 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.93 }}
                className="relative w-full max-w-sm bg-[#0c1220] border border-white/10 rounded-2xl p-6 z-10 shadow-2xl"
            >
                <button onClick={onCancel} className="absolute top-4 right-4 text-gray-500 hover:text-white">
                    <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                    </div>
                    <h3 className="font-bold text-white text-lg">{titleText}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-2 leading-relaxed">
                    Permanently delete <span className="text-white font-semibold">"{itemName}"</span>?
                </p>
                <p className="text-red-400/80 text-xs mb-6">
                    {isRoom ? "This removes the room and all its player records. Cannot be undone." : "This removes all questions and associated data. This cannot be undone."}
                </p>
                <div className="flex gap-3">
                    <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 text-sm font-medium transition-colors">
                        Cancel
                    </button>
                    <button
                        onClick={doDelete}
                        disabled={busy}
                        className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                    >
                        {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        {busy ? "Deleting…" : "Delete Forever"}
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function ManageArenaPage() {
    const [activeTab, setActiveTab]     = useState("templates"); // "templates" or "rooms"
    const [data, setData]               = useState([]);
    const [loading, setLoading]         = useState(true);
    const [search, setSearch]           = useState("");
    const [page, setPage]               = useState(1);
    const [totalPages, setTotalPages]   = useState(1);
    const [statusFilter, setStatusFilter] = useState("");
    const [actionLoading, setActionLoading] = useState(null);

    // Modals
    const [editArena, setEditArena]     = useState(null);
    const [deleteItem, setDeleteItem]   = useState(null);

    const { startLoading, stopLoading } = useLoading();

    const fetchData = useCallback(async () => {
        setLoading(true);
        startLoading();
        try {
            const PER_PAGE = 20;
            if (activeTab === "templates") {
                const res = await getAdminArenas({ page, search, status: statusFilter, limit: PER_PAGE });
                setData(res.arenas || []);
                setTotalPages(res.totalPages || 1);
            } else {
                const res = await getAdminMultiplayerRooms({ page, search, status: statusFilter, limit: PER_PAGE });
                setData(res.rooms || []);
                setTotalPages(res.totalPages || 1);
            }
        } catch {
            toast.error("Failed to load data");
        } finally {
            setLoading(false);
            stopLoading();
        }
    }, [page, search, statusFilter, activeTab, startLoading, stopLoading]);

    useEffect(() => { fetchData(); }, [fetchData]);

    /* Pause / Resume */
    const handlePause = async (row) => {
        setActionLoading(row.id + "_pause");
        try {
            const isRoom = activeTab === "rooms";
            const res = await pauseArena(row.id, isRoom);
            const resumedStatuses = isRoom 
                ? ["waiting", "countdown", "live"] 
                : ["active", "pending"];
            const isResumed = resumedStatuses.includes(res.newStatus);
            toast.success(
                isResumed
                    ? (isRoom ? "Room resumed!" : "Arena resumed!")
                    : (isRoom ? "Room paused!" : "Arena paused!"),
                { icon: isResumed ? "▶️" : "⏸️" }
            );
            fetchData();
        } catch { toast.error("Failed to update status"); }
        finally { setActionLoading(null); }
    };

    /* Delete */
    const handleDelete = async (item, isRoom) => {
        if (!item) return;
        try {
            await deleteArena(item.id, isRoom);
            toast.success(isRoom ? "Room deleted" : "Arena deleted");
            setDeleteItem(null);
            fetchData();
        } catch { toast.error("Failed to delete item"); }
    };

    /* Format duration nicely */
    const fmtDuration = (secs) => {
        if (!secs && secs !== 0) return "–";
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        if (m === 0) return `${s}s`;
        if (s === 0) return `${m}m`;
        return `${m}m ${s}s`;
    };

    return (
        <div className="min-h-screen">
            <AdminHeader title="Manage Arena" />

            {/* ── Tabs ── */}
            <div className="flex items-center gap-2 mb-6 bg-white/5 p-1.5 rounded-2xl w-max border border-white/5">
                <button
                    onClick={() => { setActiveTab("templates"); setPage(1); setSearch(""); setStatusFilter(""); }}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                        activeTab === "templates" ? "bg-cyan-600 text-white shadow-lg shadow-cyan-500/20" : "text-gray-400 hover:text-white hover:bg-white/5"
                    )}
                >
                    <LayoutTemplate className="w-4 h-4" />
                    Templates
                </button>
                <button
                    onClick={() => { setActiveTab("rooms"); setPage(1); setSearch(""); setStatusFilter(""); }}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                        activeTab === "rooms" ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" : "text-gray-400 hover:text-white hover:bg-white/5"
                    )}
                >
                    <Activity className="w-4 h-4" />
                    Live Rooms
                </button>
            </div>

            {/* ── Table Card ── */}
            <div className="glass rounded-2xl border border-white/5 overflow-hidden">

                {/* Controls */}
                <div className="p-4 border-b border-white/5 flex flex-col sm:flex-row gap-3">
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            type="text"
                            placeholder={activeTab === "templates" ? "Search by name or category…" : "Search by battle name or category…"}
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30"
                        />
                    </div>

                    {/* Status filter */}
                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        className="bg-[#0c1220] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white min-w-32.5"
                    >
                        <option value="">All Status</option>
                        {activeTab === "templates" ? (
                            <>
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </>
                        ) : (
                            <>
                                <option value="waiting">Waiting</option>
                                <option value="countdown">Countdown</option>
                                <option value="live">Live</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </>
                        )}
                    </select>

                    {/* Refresh */}
                    <button
                        onClick={fetchData}
                        className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    </button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-white/5">
                                {[
                                    { label: "Battle Info", icon: <Swords className="w-3 h-3" /> },
                                    { label: "Category",    icon: <Tag className="w-3 h-3" /> },
                                    { label: "Difficulty",  icon: <BarChart3 className="w-3 h-3" /> },
                                    { label: "Players",     icon: <Users className="w-3 h-3" /> },
                                    { label: "Duration",    icon: <Clock className="w-3 h-3" /> },
                                    { label: "Status",      icon: null },
                                    { label: "Actions",     icon: null },
                                ].map(({ label, icon }) => (
                                    <th key={label} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                                        <div className="flex items-center gap-1.5">
                                            {icon}
                                            {label}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 6 }).map((_, i) => (
                                    <tr key={i} className="border-b border-white/5 animate-pulse">
                                        {Array.from({ length: 7 }).map((_, j) => (
                                            <td key={j} className="px-4 py-3.5">
                                                <div className="h-4 bg-white/5 rounded w-3/4" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-20 text-gray-500">
                                        <div className="flex flex-col items-center gap-3">
                                            <Swords className="w-12 h-12 text-gray-700" />
                                            <p className="font-medium text-gray-400">
                                                No {activeTab === "templates" ? "arena templates" : "live rooms"} found
                                            </p>
                                            <p className="text-xs text-gray-600">Try adjusting your search or filters</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.map((row, idx) => {
                                    const currentStatus = row.status || "pending";
                                    const isRoom = activeTab === "rooms";
                                    const activeStatuses = isRoom 
                                        ? ["waiting", "countdown", "live"] 
                                        : ["active", "pending"];
                                    const isPaused = !activeStatuses.includes(currentStatus) && currentStatus !== "completed";
                                    const isCompleted = currentStatus === "completed";
                                    const pauseLoading = actionLoading === row.id + "_pause";
                                    
                                    const title = isRoom ? (row.battleTitle || row.customTitle || `Custom Room`) : row.title;
                                    const members = isRoom ? row.membersLimit : row.members;
                                    const duration = isRoom ? row.durationLimit : row.duration;

                                    return (
                                        <motion.tr
                                            key={row.id}
                                            initial={{ opacity: 0, y: 4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.03 }}
                                            className="border-b border-white/5 hover:bg-white/2 transition-colors group"
                                        >
                                            {/* Battle Info */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="max-w-50">
                                                    <div className="font-semibold text-white text-sm truncate">
                                                        {title || <span className="text-gray-500 font-mono text-xs">{row.id?.slice(0, 8)}…</span>}
                                                    </div>
                                                    <div className="text-[10px] text-gray-600 mt-0.5">
                                                        {row.createdAt ? new Date(row.createdAt).toLocaleDateString("en-IN", {
                                                            day: "numeric", month: "short", year: "numeric",
                                                            hour: isRoom ? "2-digit" : undefined,
                                                            minute: isRoom ? "2-digit" : undefined,
                                                        }) : "—"}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Category */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                                    {row.categoryName || "—"}
                                                </span>
                                            </td>

                                            {/* Difficulty */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                {row.difficulty ? (
                                                    <span className={cn(
                                                        "px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border",
                                                        DIFF_STYLES[row.difficulty] || DIFF_STYLES.medium
                                                    )}>
                                                        {row.difficulty}
                                                    </span>
                                                ) : <span className="text-gray-600">—</span>}
                                            </td>

                                            {/* Players */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <Users className="w-3.5 h-3.5 text-gray-500" />
                                                    <span className="text-gray-300 text-sm font-semibold">
                                                        {isRoom ? (
                                                            `${row.currentJoined || 0} / ${members || "—"}`
                                                        ) : (
                                                            members ?? "—"
                                                        )}
                                                    </span>
                                                    {activeTab === "templates" && row.roomCount > 0 && (
                                                        <span className="text-[10px] text-gray-600">
                                                            ({row.roomCount} room{row.roomCount !== 1 ? "s" : ""})
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Duration */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                                                    <span className="text-gray-300 text-sm font-medium">
                                                        {fmtDuration(duration)}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Status */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span className={cn(
                                                    "px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border",
                                                    STATUS_STYLES[currentStatus] || STATUS_STYLES.pending
                                                )}>
                                                    {currentStatus}
                                                </span>
                                            </td>

                                            {/* Actions */}
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                                    {/* Edit (Templates only) */}
                                                    {activeTab === "templates" && (
                                                        <button
                                                            onClick={() => setEditArena(row)}
                                                            title="Edit Template"
                                                            className="p-1.5 hover:bg-cyan-500/15 rounded-lg text-gray-500 hover:text-cyan-400 transition-colors"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}

                                                    {/* Pause / Resume toggle - disabled for completed */}
                                                    <button
                                                        onClick={() => !isCompleted && handlePause(row)}
                                                        disabled={pauseLoading || isCompleted}
                                                        title={isCompleted ? "Completed - cannot pause/resume" : isPaused ? "Resume" : "Pause"}
                                                        className={cn(
                                                            "p-1.5 rounded-lg transition-colors",
                                                            isCompleted
                                                                ? "text-gray-700 cursor-not-allowed"
                                                                : isPaused
                                                                    ? "hover:bg-emerald-500/15 text-gray-500 hover:text-emerald-400"
                                                                    : "hover:bg-amber-500/15 text-gray-500 hover:text-amber-400",
                                                            pauseLoading && "opacity-40 cursor-wait"
                                                        )}
                                                    >
                                                        {pauseLoading
                                                            ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                            : isCompleted
                                                                ? <span className="w-3.5 h-3.5 flex items-center justify-center text-[10px]">✓</span>
                                                                : isPaused
                                                                    ? <Play className="w-3.5 h-3.5" />
                                                                    : <Pause className="w-3.5 h-3.5" />
                                                        }
                                                    </button>

                                                    {/* Delete */}
                                                    <button
                                                        onClick={() => setDeleteItem(row)}
                                                        title="Delete"
                                                        className="p-1.5 hover:bg-red-500/15 rounded-lg text-gray-500 hover:text-red-400 transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
                        <p className="text-xs text-gray-500">Page {page} of {totalPages}</p>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page <= 1}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            {(() => {
                                const windowSize = 5;
                                const halfWindow = Math.floor(windowSize / 2);
                                let startPage = Math.max(1, page - halfWindow);
                                let endPage = Math.min(totalPages, startPage + windowSize - 1);
                                if (endPage - startPage + 1 < windowSize) {
                                    startPage = Math.max(1, endPage - windowSize + 1);
                                }
                                const pages = [];
                                for (let p = startPage; p <= endPage; p++) {
                                    pages.push(
                                        <button
                                            key={p}
                                            onClick={() => setPage(p)}
                                            className={cn(
                                                "w-8 h-8 rounded-lg text-xs font-semibold transition-colors",
                                                page === p ? "bg-cyan-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
                                            )}
                                        >
                                            {p}
                                        </button>
                                    );
                                }
                                return pages;
                            })()}
                            <button
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Modals ── */}
            <AnimatePresence>
                {editArena && (
                    <EditArenaModal
                        arena={editArena}
                        onClose={() => setEditArena(null)}
                        onSaved={() => { setEditArena(null); fetchData(); }}
                    />
                )}
                {deleteItem && (
                    <DeleteDialog
                        arena={deleteItem}
                        isRoom={activeTab === "rooms"}
                        onConfirm={handleDelete}
                        onCancel={() => setDeleteItem(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
