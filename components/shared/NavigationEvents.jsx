"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLoading } from "@/context/LoadingContext";

export default function NavigationEvents() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { startLoading, stopLoading } = useLoading();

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
            setTimeout(() => stopLoading(true), 60);
            prevPathRef.current = current;
        }
    }, [pathname, searchParams, stopLoading]);

    return null;
}
