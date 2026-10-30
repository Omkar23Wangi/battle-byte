"use client";

import { useEffect } from "react";
import NotFound from "@/app/not-found";

export default function GlobalError({ error, reset }) {
    useEffect(() => {
    }, [error]);

    return (
        <html lang="en">
            <body className="bg-black text-white min-h-screen">
                <NotFound
                    title="Critical Arena Glitch"
                    description="A system-level glitch occurred. Please refresh the page to re-enter the arena."
                    error={error}
                    reset={reset}
                />
            </body>
        </html>
    );
}
