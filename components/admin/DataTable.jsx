"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DataTable({
    columns,
    data = [],
    loading = false,
    searchPlaceholder = "Search...",
    onSearch,
    searchValue = "",
    currentPage = 1,
    totalPages = 1,
    onPageChange,
    emptyMessage = "No data found.",
    filters,
}) {
    const [sortCol, setSortCol] = useState(null);
    const [sortDir, setSortDir] = useState("asc");

    const handleSort = (col) => {
        if (!col.sortable) return;
        if (sortCol === col.key) {
            setSortDir(sortDir === "asc" ? "desc" : "asc");
        } else {
            setSortCol(col.key);
            setSortDir("asc");
        }
    };

    return (
        <div className="glass rounded-2xl border border-white/5 overflow-hidden">
            {/* Table Controls */}
            {(onSearch !== undefined || filters) && (
                <div className="p-4 border-b border-white/5 flex flex-col sm:flex-row gap-3">
                    {onSearch !== undefined && (
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                placeholder={searchPlaceholder}
                                value={searchValue}
                                onChange={(e) => onSearch(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
                            />
                        </div>
                    )}
                    {filters && <div className="flex gap-2">{filters}</div>}
                </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-white/5">
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    onClick={() => handleSort(col)}
                                    className={cn(
                                        "text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap",
                                        col.sortable && "cursor-pointer hover:text-white transition-colors select-none"
                                    )}
                                >
                                    <div className="flex items-center gap-1.5">
                                        {col.label}
                                        {col.sortable && (
                                            <div className="flex flex-col">
                                                <ChevronUp className={cn("w-2.5 h-2.5", sortCol === col.key && sortDir === "asc" ? "text-purple-400" : "text-gray-600")} />
                                                <ChevronDown className={cn("w-2.5 h-2.5 -mt-0.5", sortCol === col.key && sortDir === "desc" ? "text-purple-400" : "text-gray-600")} />
                                            </div>
                                        )}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="border-b border-white/5 animate-pulse">
                                    {columns.map((col) => (
                                        <td key={col.key} className="px-4 py-3">
                                            <div className="h-4 bg-white/5 rounded w-3/4" />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="text-center py-16 text-gray-500">
                                    <div className="flex flex-col items-center gap-2">
                                        <span className="text-4xl">🔍</span>
                                        <p className="font-medium">{emptyMessage}</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            data.map((row, rowIdx) => (
                                <motion.tr
                                    key={row.id || rowIdx}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: rowIdx * 0.03 }}
                                    className="border-b border-white/5 hover:bg-white/2 transition-colors"
                                >
                                    {columns.map((col) => (
                                        <td key={col.key} className="px-4 py-3 text-gray-300 whitespace-nowrap">
                                            {col.render ? col.render(row[col.key], row) : row[col.key]}
                                        </td>
                                    ))}
                                </motion.tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
                    <p className="text-xs text-gray-500">Page {currentPage} of {totalPages}</p>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => onPageChange?.(currentPage - 1)}
                            disabled={currentPage <= 1}
                            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                            const page = i + 1;
                            return (
                                <button
                                    key={page}
                                    onClick={() => onPageChange?.(page)}
                                    className={cn(
                                        "w-8 h-8 rounded-lg text-xs font-semibold transition-colors",
                                        currentPage === page ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:text-white"
                                    )}
                                >
                                    {page}
                                </button>
                            );
                        })}
                        <button
                            onClick={() => onPageChange?.(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
