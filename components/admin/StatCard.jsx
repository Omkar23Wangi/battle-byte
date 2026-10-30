"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StatCard({ title, value, icon: Icon, trend, trendLabel, color = "purple", loading = false, delay = 0 }) {
    const colorMap = {
        purple: { bg: "bg-purple-500/10", text: "text-purple-400", border: "border-purple-500/20" },
        emerald: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
        amber: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
        blue: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20" },
        red: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" },
        pink: { bg: "bg-pink-500/10", text: "text-pink-400", border: "border-pink-500/20" },
    };
    const c = colorMap[color] || colorMap.purple;

    if (loading) {
        return (
            <div className="glass p-5 rounded-2xl border border-white/5 animate-pulse">
                <div className="h-3 bg-white/5 rounded w-24 mb-4" />
                <div className="h-7 bg-white/5 rounded w-16 mb-2" />
                <div className="h-3 bg-white/5 rounded w-20" />
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.4 }}
            whileHover={{ y: -3, transition: { duration: 0.2 } }}
            className="glass p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors group cursor-default"
        >
            <div className="flex items-start justify-between mb-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</p>
                <div className={cn("p-2 rounded-lg", c.bg, "border", c.border)}>
                    <Icon className={cn("w-4 h-4", c.text)} />
                </div>
            </div>
            <div className="text-2xl font-extrabold text-white mb-2">{value ?? "—"}</div>
            {(trend !== undefined || trendLabel) && (
                <div className="flex items-center gap-1.5">
                    {trend !== undefined && (
                        <>
                            {trend >= 0 ? (
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                                <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                            )}
                            <span className={cn("text-xs font-semibold", trend >= 0 ? "text-emerald-400" : "text-red-400")}>
                                {trend >= 0 ? "+" : ""}{trend}%
                            </span>
                        </>
                    )}
                    {trendLabel && <span className="text-xs text-gray-500">{trendLabel}</span>}
                </div>
            )}
        </motion.div>
    );
}
