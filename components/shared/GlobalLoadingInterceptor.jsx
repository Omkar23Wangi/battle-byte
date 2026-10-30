"use client";

import { useEffect } from "react";
import { useLoading } from "@/context/LoadingContext";

export default function GlobalLoadingInterceptor() {
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        if (typeof window === "undefined") return;

        const originalFetch = window.fetch;
        let lastClickedButton = null;
        let buttonClearTimeout = null;

        const handleGlobalClick = (e) => {
            const anchor = e.target.closest("a");
            if (anchor && anchor.href && !anchor.getAttribute("target") && !anchor.href.startsWith("javascript:")) {
                try {
                    const targetUrl = new URL(anchor.href, window.location.href);
                    if (
                        targetUrl.origin === window.location.origin &&
                        (targetUrl.pathname !== window.location.pathname || targetUrl.search !== window.location.search)
                    ) {
                        startLoading();
                    }
                } catch (err) {
                }
            }

            const btn = e.target.closest("button");
            if (btn) {
                lastClickedButton = btn;
                clearTimeout(buttonClearTimeout);
                buttonClearTimeout = setTimeout(() => {
                    lastClickedButton = null;
                }, 100);
            }
        };

        document.addEventListener("click", handleGlobalClick, true);

        window.fetch = async function (...args) {
            const shouldShowLoading = !!lastClickedButton;

            if (shouldShowLoading) {
                startLoading();
            }

            try {
                return await originalFetch.apply(this, args);
            } finally {
                if (shouldShowLoading) {
                    stopLoading();
                }
            }
        };

        return () => {
            window.fetch = originalFetch;
            document.removeEventListener("click", handleGlobalClick, true);
            clearTimeout(buttonClearTimeout);
        };
    }, [startLoading, stopLoading]);

    return null;
}
