"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Loader2, X } from "lucide-react";

export default function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title = "Are you sure?",
    description = "This action cannot be undone.",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    danger = false,
    loading = false,
}) {
    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ duration: 0.2 }}
                        className="relative glass-form rounded-2xl border border-[#00a2a6]/40 p-7 max-w-md w-full shadow-[0_16px_50px_rgba(0,0,0,0.9)]"
                    >
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-[#08485e]/30 transition-colors"
                            aria-label="Close"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${danger ? "bg-red-500/15 border border-red-500/30" : "bg-[#08485e]/40 border border-[#00a2a6]/40"}`}>
                            <AlertTriangle className={`w-6 h-6 ${danger ? "text-red-400" : "text-[#17a6e2]"}`} />
                        </div>

                        <h2 className="text-lg font-black text-white mb-2">{title}</h2>
                        <p className="text-sm text-gray-300 leading-relaxed mb-7">{description}</p>

                        <div className="flex gap-3">
                            <button
                                onClick={onClose}
                                disabled={loading}
                                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-[#08485e]/30 hover:bg-[#00a2a6]/20 text-white border border-[#00a2a6]/30 transition-all disabled:opacity-50"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                onClick={onConfirm}
                                disabled={loading}
                                className={`flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${danger ? "bg-red-600 hover:bg-red-500 text-white shadow-lg" : "bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white shadow-[0_4px_20px_rgba(23,166,226,0.4)]"}`}
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : confirmLabel}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
