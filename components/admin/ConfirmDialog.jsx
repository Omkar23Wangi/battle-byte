"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";

export default function ConfirmDialog({ open, onConfirm, onCancel, title = "Confirm Action", message = "Are you sure?", confirmLabel = "Confirm", variant = "danger" }) {
    if (!open) return null;
    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-100 flex items-center justify-center">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCancel} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="relative glass-premium rounded-2xl border border-white/10 p-6 max-w-sm w-full mx-4 z-10 shadow-2xl"
                >
                    <button onClick={onCancel} className="absolute top-4 right-4 text-gray-500 hover:text-white"><X className="w-4 h-4" /></button>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl">
                            <AlertTriangle className="w-5 h-5 text-red-400" />
                        </div>
                        <h3 className="font-bold text-white text-lg">{title}</h3>
                    </div>
                    <p className="text-gray-400 text-sm mb-6 leading-relaxed">{message}</p>
                    <div className="flex gap-3">
                        <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/5 text-sm font-medium transition-colors">
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/20"
                        >
                            {confirmLabel}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
