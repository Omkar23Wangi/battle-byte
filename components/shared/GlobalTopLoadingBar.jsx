"use client";

export default function GlobalTopLoadingBar() {
    return (
        <div
            id="global-top-loading-bar"
            className="fixed top-0 left-0 h-0.75 z-9999 transition-all ease-out pointer-events-none"
            style={{
                width: "0%",
                opacity: 0,
                background: "linear-gradient(90deg, #08485e, #00a2a6, #17a6e2)",
                boxShadow: "0 0 12px rgba(23, 166, 226, 0.85), 0 0 4px rgba(0, 162, 166, 0.6)",
                transition: "width 0.3s ease, opacity 0.3s ease",
            }}
        />
    );
}
