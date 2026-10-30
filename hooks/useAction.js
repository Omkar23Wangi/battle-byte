"use client";

import { useCallback, useRef, useState } from "react";
import { useLoading } from "@/context/LoadingContext";

/**
 * useAction — wraps an async function so it automatically:
 *   1. Shows the global top loading bar
 *   2. Keeps `isPending` true while running (disable your button with it)
 *   3. Hides the loading bar when done (success or error)
 *
 * Usage:
 *   const [run, isPending] = useAction(async () => {
 *       await someServerAction();
 *   });
 *   <button onClick={run} disabled={isPending}>Save</button>
 */
export function useAction(fn) {
    const { startLoading, stopLoading } = useLoading();
    const [isPending, setIsPending] = useState(false);
    const fnRef = useRef(fn);
    fnRef.current = fn;

    const run = useCallback(async (...args) => {
        if (isPending) return;
        setIsPending(true);
        startLoading();
        try {
            return await fnRef.current(...args);
        } finally {
            stopLoading();
            setIsPending(false);
        }
    }, [isPending, startLoading, stopLoading]);

    return [run, isPending];
}
