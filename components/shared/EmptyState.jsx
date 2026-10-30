"use client";

import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw } from "lucide-react";

export default function EmptyState({
    icon: Icon,
    emoji,
    title,
    description,
    action,
    actionLabel,
    actionIcon: ActionIcon,
    size = "default",
}) {
    const sizes = {
        small: { wrapper: "py-10", icon: "w-10 h-10", title: "text-base", desc: "text-xs" },
        default: { wrapper: "py-16", icon: "w-14 h-14", title: "text-lg", desc: "text-sm" },
        large: { wrapper: "py-24", icon: "w-20 h-20", title: "text-2xl", desc: "text-base" },
    };
    const s = sizes[size] || sizes.default;

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={`flex flex-col items-center justify-center text-center ${s.wrapper} px-6`}
        >
            <div className={`${s.icon} rounded-2xl bg-white/4 border border-white/8 flex items-center justify-center mb-5 text-2xl`}>
                {emoji ? (
                    <span className="text-3xl">{emoji}</span>
                ) : Icon ? (
                    <Icon className="w-7 h-7 text-gray-500" />
                ) : (
                    <span>📭</span>
                )}
            </div>
            <h3 className={`${s.title} font-black text-white mb-2`}>{title}</h3>
            {description && (
                <p className={`${s.desc} text-gray-400 max-w-sm leading-relaxed mb-6`}>{description}</p>
            )}
            {action && (
                <button
                    onClick={action}
                    className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-sm font-bold transition-all hover:-translate-y-0.5"
                >
                    {ActionIcon && <ActionIcon className="w-4 h-4" />}
                    {actionLabel || "Get Started"}
                </button>
            )}
        </motion.div>
    );
}

// Pre-configured variants
export const EMPTY_STATES = {
    battles: {
        emoji: "⚔️",
        title: "No Battles Yet",
        description: "You haven't completed any battles. Start your journey by picking a category.",
    },
    friends: {
        emoji: "👥",
        title: "No Friends Yet",
        description: "Add friends by searching their email and sending a friend request.",
    },
    payments: {
        emoji: "💳",
        title: "No Payments Yet",
        description: "You haven't made any purchases. Upgrade to unlock AI battle generation.",
    },
    notifications: {
        emoji: "🔔",
        title: "No Notifications",
        description: "You're all caught up! New notifications will appear here.",
    },
    feedback: {
        emoji: "💬",
        title: "No Feedback Yet",
        description: "No feedback has been submitted yet.",
    },
    reports: {
        emoji: "🚨",
        title: "No Reports",
        description: "No reports have been filed. All clear!",
    },
    arena: {
        emoji: "🏟️",
        title: "No Arena Battles",
        description: "No arena battles available right now. Check back soon or create one.",
    },
};
