"use client";

import { useCallback, useRef, useState } from "react";
import { useLoading } from "@/context/LoadingContext";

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
