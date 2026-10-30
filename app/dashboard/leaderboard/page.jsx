"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Trophy, Award, Medal, Search, Loader2, Crown, Mail } from "lucide-react";
import { getGlobalLeaderboardAction } from "@/actions/arena";
import { useLoading } from "@/context/LoadingContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const medalColors = ["text-amber-400", "text-gray-300", "text-orange-400"];
const medalIcons = [Crown, Award, Medal];

export default function LeaderboardPage() {
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        startLoading();
        getGlobalLeaderboardAction()
            .then(setEntries)
            .catch(() => toast.error("Failed to load leaderboard"))
            .finally(() => {
                setLoading(false);
                stopLoading();
            });
    }, []);

    const filtered = entries.filter((e) =>
        e.username.toLowerCase().includes(search.toLowerCase()) ||
        e.displayName.toLowerCase().includes(search.toLowerCase()) ||
        (e.email && e.email.toLowerCase().includes(search.toLowerCase()))
    );

    const top3 = filtered.slice(0, 3);

    return (
        <div>
            <div className="text-center mb-10">
                <h1 className="text-3xl font-black text-white flex items-center justify-center gap-3">
                    <Trophy className="w-7 h-7 text-amber-500" /> Global Leaderboard
                </h1>
                <p className="text-sm text-gray-400 mt-2">Top warriors ranked by Warrior Points earned in arena battles</p>
            </div>

            {loading ? null : (
                <>
                    {/* Podium Top 3 */}
                    {top3.length >= 3 && (
                        <div className="flex items-end justify-center gap-4 mb-12">
                            {/* 2nd Place */}
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                                className="flex flex-col items-center gap-2">
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-gray-400 to-gray-600 flex items-center justify-center font-black text-white text-xl shadow-lg overflow-hidden">
                                    {top3[1]?.avatarUrl ? <img src={top3[1].avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : top3[1]?.displayName.charAt(0)}
                                </div>
                                <div className="text-center">
                                    <div className="text-xs font-bold text-gray-300">{top3[1]?.username}</div>
                                    <div className="text-[10px] text-gray-500">{top3[1]?.warriorPoints} WP</div>
                                </div>
                                <div className="bg-gray-500/20 border border-gray-500/25 text-gray-300 w-20 h-24 rounded-t-2xl flex items-center justify-center font-black text-3xl">2</div>
                            </motion.div>

                            {/* 1st Place */}
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                                className="flex flex-col items-center gap-2">
                                <Crown className="w-6 h-6 text-amber-500" />
                                <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-amber-400 to-orange-600 flex items-center justify-center font-black text-white text-2xl shadow-xl shadow-amber-500/30 overflow-hidden">
                                    {top3[0]?.avatarUrl ? <img src={top3[0].avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : top3[0]?.displayName.charAt(0)}
                                </div>
                                <div className="text-center">
                                    <div className="text-sm font-black text-white">{top3[0]?.username}</div>
                                    <div className="text-xs text-amber-400 font-bold">{top3[0]?.warriorPoints} WP</div>
                                </div>
                                <div className="bg-amber-500/20 border border-amber-500/25 text-amber-400 w-24 h-32 rounded-t-2xl flex items-center justify-center font-black text-4xl shadow-lg shadow-amber-500/10">1</div>
                            </motion.div>

                            {/* 3rd Place */}
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                                className="flex flex-col items-center gap-2">
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-orange-500 to-red-600 flex items-center justify-center font-black text-white text-xl shadow-lg overflow-hidden">
                                    {top3[2]?.avatarUrl ? <img src={top3[2].avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : top3[2]?.displayName.charAt(0)}
                                </div>
                                <div className="text-center">
                                    <div className="text-xs font-bold text-orange-300">{top3[2]?.username}</div>
                                    <div className="text-[10px] text-gray-500">{top3[2]?.warriorPoints} WP</div>
                                </div>
                                <div className="bg-orange-500/20 border border-orange-500/25 text-orange-400 w-20 h-20 rounded-t-2xl flex items-center justify-center font-black text-3xl">3</div>
                            </motion.div>
                        </div>
                    )}

                    {/* Search bar */}
                    <div className="max-w-md mx-auto mb-6 relative">
                        <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
                        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search warriors by name, @username, or email..."
                            className="w-full pl-10 pr-4 py-2.5 bg-[#0b1220] border border-white/5 focus:border-cyan-600 rounded-2xl text-xs text-white placeholder-gray-500 outline-none transition-all" />
                    </div>

                    {/* Table */}
                    <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                        {/* Header */}
                        <div className="grid grid-cols-[56px_1fr_110px] md:grid-cols-[56px_1fr_280px_140px] gap-4 px-5 md:px-6 py-3 md:py-4 border-b border-white/5 bg-white/3 text-[10px] font-black uppercase tracking-widest text-gray-500">
                            <span className="flex items-center">#</span>
                            <span className="flex items-center">Warrior</span>
                            <span className="hidden md:flex items-center gap-1.5"><Mail className="w-3 h-3" /> Email</span>
                            <span className="flex items-center justify-end text-right"><Trophy className="w-3 h-3 mr-1 text-amber-500" /> WP</span>
                        </div>

                        {/* Rows */}
                        <div className="divide-y divide-white/5">
                            {filtered.map((e, i) => (
                                <motion.div key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                                    className={cn(
                                        "grid grid-cols-[56px_1fr_110px] md:grid-cols-[56px_1fr_280px_140px] gap-4 px-5 md:px-6 py-3.5 md:py-4 items-center hover:bg-white/3 transition-all cursor-default",
                                        i === 0 && "bg-amber-500/5 border-l-4 border-l-amber-500",
                                        i === 1 && "bg-gray-500/5 border-l-4 border-l-gray-400",
                                        i === 2 && "bg-orange-500/5 border-l-4 border-l-orange-500"
                                    )}>
                                    {/* Rank */}
                                    <div className="flex items-center">
                                        <div className={cn("text-sm font-black", i < 3 ? medalColors[i] : "text-gray-500")}>
                                            {i < 3 && e.rank <= 3 ? (
                                                <div className="flex items-center gap-1">
                                                    {(() => { const Icon = medalIcons[i]; return <Icon className="w-4 h-4" />; })()}
                                                </div>
                                            ) : (
                                                <span>#{e.rank}</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Warrior */}
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={cn(
                                            "w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center text-white text-xs md:text-sm font-black shrink-0 shadow-md overflow-hidden",
                                            i === 0 ? "bg-linear-to-br from-amber-400 to-orange-600" :
                                            i === 1 ? "bg-linear-to-br from-gray-400 to-gray-600" :
                                            i === 2 ? "bg-linear-to-br from-orange-500 to-red-600" :
                                            "bg-linear-to-br from-cyan-600 to-indigo-600"
                                        )}>
                                            {e.avatarUrl ? <img src={e.avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : e.displayName.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex flex-col">
                                            <div className="text-xs md:text-sm font-bold text-white truncate">{e.displayName}</div>
                                            <div className="text-[10px] md:text-xs text-gray-500 truncate">@{e.username}</div>
                                        </div>
                                    </div>

                                    {/* Email - md and up */}
                                    <div className="hidden md:flex items-center min-w-0">
                                        <div className="text-[11px] text-gray-400 truncate flex items-center gap-1.5">
                                            <Mail className="w-3 h-3 text-gray-600 shrink-0" />
                                            <span className="truncate">{e.email || "—"}</span>
                                        </div>
                                    </div>

                                    {/* WP */}
                                    <div className="flex items-center justify-end text-right">
                                        <div className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
                                            <Trophy className="w-3.5 h-3.5 text-amber-500" />
                                            <span className="text-sm md:text-base font-extrabold text-amber-500 tabular-nums">{e.warriorPoints}</span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="md:hidden px-5 py-3 border-t border-white/5 bg-white/2 flex justify-end items-center">
                            <span className="text-[10px] text-gray-500">{filtered.length} warriors</span>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
