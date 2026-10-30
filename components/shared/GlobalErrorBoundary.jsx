"use client";

import React from "react";
import NotFound from "@/app/not-found";

export default class GlobalErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            isOffline: false,
            error: null,
        };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("[GlobalErrorBoundary caught an error]", error, errorInfo);
    }

    componentDidMount() {
        if (typeof window === "undefined") return;

        if (typeof navigator !== "undefined" && !navigator.onLine) {
            this.setState({ isOffline: true });
        }

        this.handleOffline = () => {
            this.setState({ isOffline: true });
        };

        this.handleOnline = () => {
            this.setState({ isOffline: false });
        };

        this.handleUnhandledRejection = (event) => {
            console.error("[GlobalErrorBoundary unhandledrejection]", event.reason);
            // Catch network errors, Clerk API chunk failures, or unhandled promise errors
            if (
                event.reason &&
                (event.reason?.name === "ClerkError" ||
                    event.reason?.message?.toLowerCase().includes("failed to fetch") ||
                    event.reason?.message?.toLowerCase().includes("networkerror") ||
                    event.reason?.message?.toLowerCase().includes("clerk") ||
                    event.reason?.message?.toLowerCase().includes("script error"))
            ) {
                this.setState({ hasError: true, error: event.reason });
            }
        };

        window.addEventListener("offline", this.handleOffline);
        window.addEventListener("online", this.handleOnline);
        window.addEventListener("unhandledrejection", this.handleUnhandledRejection);
    }

    componentWillUnmount() {
        if (typeof window === "undefined") return;

        window.removeEventListener("offline", this.handleOffline);
        window.removeEventListener("online", this.handleOnline);
        window.removeEventListener("unhandledrejection", this.handleUnhandledRejection);
    }

    render() {
        if (this.state.isOffline) {
            return (
                <NotFound
                    title="Network Disconnected"
                    description="You are currently offline or experiencing low network. Please check your internet connection and retry."
                    reset={() => {
                        if (navigator.onLine) {
                            this.setState({ isOffline: false });
                        }
                    }}
                />
            );
        }

        if (this.state.hasError) {
            return (
                <NotFound
                    title="Arena Glitch Detected"
                    description="An unexpected error occurred in the arena. Don't worry, your progress is safe!"
                    error={this.state.error}
                    reset={() => this.setState({ hasError: false, error: null })}
                />
            );
        }

        return this.props.children;
    }
}
