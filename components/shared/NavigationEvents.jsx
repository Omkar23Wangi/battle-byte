"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLoading } from "@/context/LoadingContext";

/**
 * Listens to pathname / searchParam changes and drives the GlobalTopLoadingBar.
 * Mount this once inside <LoadingProvider> (e.g. root layout).
 * It auto-starts on navigation start and auto-stops when the new page is rendered.
 */
export default function NavigationEvents() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { startLoading, stopLoading } = useLoading();

    // Track the previous path so we only trigger when it actually changes
    const prevPathRef = useRef(null);
    const isFirstRender = useRef(true);

    useEffect(() => {
        const current = pathname + searchParams.toString();

        if (isFirstRender.current) {
            isFirstRender.current = false;
            prevPathRef.current = current;
            return;
        }

        if (prevPathRef.current !== current) {
            // Force stop loading overlay on page navigation
            setTimeout(() => stopLoading(true), 60);
            prevPathRef.current = current;
        }
    }, [pathname, searchParams, stopLoading]);

    return null;
}
