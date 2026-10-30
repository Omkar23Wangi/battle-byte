"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GiCircleClaws } from "react-icons/gi";
import GlobalLoadingInterceptor from "@/components/shared/GlobalLoadingInterceptor";

const LoadingContext = createContext(null);

export function GlobalLoadingScreen() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-99999 bg-[#05080e]/40 backdrop-blur-sm flex flex-col items-center justify-center gap-8 px-4 pointer-events-auto select-none"
        >
            <div className="flex items-center justify-center relative">
                <GiCircleClaws className="text-[150px] font-light animate-spin text-white" />
                <img
                    src="/bb2.png"
                    alt="BattleByte Logo"
                    className="absolute w-20 h-20 object-contain drop-shadow-[0_0_15px_rgba(0,162,166,0.6)]"
                />
            </div>
        </motion.div>
    );
}

export function LoadingProvider({ children }) {
    const [isLoading, setIsLoading] = useState(false);
    const activeCountRef = useRef(0);
    const safetyTimerRef = useRef(null);

    const startLoading = useCallback(() => {
        activeCountRef.current += 1;
        setIsLoading(true);

        // Safety fallback: auto-clear after 8 seconds if navigation/fetch gets canceled or hangs
        if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = setTimeout(() => {
            activeCountRef.current = 0;
            setIsLoading(false);
        }, 8000);
    }, []);

    const stopLoading = useCallback((force = false) => {
        if (force) {
            activeCountRef.current = 0;
        } else {
            activeCountRef.current = Math.max(0, activeCountRef.current - 1);
        }
        if (activeCountRef.current === 0) {
            if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
            setIsLoading(false);
        }
    }, []);

    return (
        <LoadingContext.Provider value={{ isLoading, startLoading, stopLoading }}>
            <GlobalLoadingInterceptor />
            <AnimatePresence>
                {isLoading && <GlobalLoadingScreen />}
            </AnimatePresence>
            {children}
        </LoadingContext.Provider>
    );
}

export function useLoading() {
    const ctx = useContext(LoadingContext);
    if (!ctx) throw new Error("useLoading must be used inside <LoadingProvider>");
    return ctx;
}
