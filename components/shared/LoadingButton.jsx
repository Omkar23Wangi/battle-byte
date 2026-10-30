"use client";

import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LoadingButton({
    children,
    loading = false,
    success = false,
    disabled = false,
    onClick,
    type = "button",
    variant = "primary",
    size = "default",
    className = "",
    icon: Icon,
}) {
    const variants = {
        primary: "bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg hover:shadow-cyan-500/25",
        secondary: "bg-white/5 border border-white/10 hover:bg-white/10 text-white",
        danger: "bg-red-600 hover:bg-red-500 text-white",
        emerald: "bg-emerald-600 hover:bg-emerald-500 text-white",
    };
    const sizes = {
        sm: "px-3 py-2 text-xs",
        default: "px-5 py-2.5 text-sm",
        lg: "px-7 py-3.5 text-base",
    };

    const isDisabled = disabled || loading;

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={isDisabled}
            className={cn(
                "rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-200",
                variants[variant] || variants.primary,
                sizes[size] || sizes.default,
                isDisabled && "opacity-60 cursor-not-allowed",
                !isDisabled && "hover:-translate-y-0.5",
                className
            )}
        >
            {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
            {success && !loading && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {!loading && !success && Icon && <Icon className="w-4 h-4 shrink-0" />}
            {children}
        </button>
    );
}
