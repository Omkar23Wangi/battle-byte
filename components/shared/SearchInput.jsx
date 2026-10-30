"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SearchInput({
    placeholder = "Search...",
    onSearch,
    debounceMs = 350,
    loading = false,
    className = "",
    defaultValue = "",
}) {
    const [value, setValue] = useState(defaultValue);
    const timerRef = useRef(null);

    useEffect(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            onSearch?.(value.trim());
        }, debounceMs);
        return () => clearTimeout(timerRef.current);
    }, [value, debounceMs]);

    return (
        <div className={cn("relative", className)}>
            <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none z-10">
                {loading ? (
                    <Loader2 className="w-4 h-4 text-[#17a6e2] animate-spin" />
                ) : (
                    <Search className="w-4 h-4 text-[#00a2a6]" />
                )}
            </div>
            <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-gray-400"
            />
            {value && (
                <button
                    onClick={() => { setValue(""); onSearch?.(""); }}
                    className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-white transition-colors"
                    aria-label="Clear search"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            )}
        </div>
    );
}
