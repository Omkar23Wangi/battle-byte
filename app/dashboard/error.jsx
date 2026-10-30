"use client";

import { useEffect } from "react";
import NotFound from "@/app/not-found";

export default function DashboardError({ error, reset }) {
    useEffect(() => {
        console.error("[Dashboard Error]", error);
    }, [error]);

    return (
        <NotFound
            title="Dashboard Glitch Detected"
            description="Something went wrong loading this area of the arena. Try refreshing."
            error={error}
            reset={reset}
        />
    );
}
