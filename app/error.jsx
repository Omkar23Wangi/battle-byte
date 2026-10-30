"use client";
import NotFound from "@/app/not-found";
export default function Error({ error, reset }) {
    return (
        <NotFound
            title="Arena Glitch Detected"
            error={error}
            reset={reset}
        />
    );
}
