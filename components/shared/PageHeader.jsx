"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PageHeader({
    title,
    subtitle,
    breadcrumbs = [],
    action,
    className = "",
}) {
    return (
        <div className={cn("flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8", className)}>
            <div className="space-y-1.5">
                {/* Breadcrumbs */}
                {breadcrumbs.length > 0 && (
                    <nav className="flex items-center gap-1.5 text-xs text-gray-500 font-medium mb-1">
                        <Link href="/dashboard" className="hover:text-white transition-colors flex items-center gap-1">
                            <Home className="w-3.5 h-3.5" />
                        </Link>
                        {breadcrumbs.map((crumb, idx) => {
                            const isLast = idx === breadcrumbs.length - 1;
                            return (
                                <div key={crumb.label} className="flex items-center gap-1.5">
                                    <ChevronRight className="w-3 h-3 text-gray-600" />
                                    {crumb.href && !isLast ? (
                                        <Link href={crumb.href} className="hover:text-white transition-colors">
                                            {crumb.label}
                                        </Link>
                                    ) : (
                                        <span className={cn(isLast && "text-cyan-400 font-semibold")}>{crumb.label}</span>
                                    )}
                                </div>
                            );
                        })}
                    </nav>
                )}

                <h1 className="text-2xl font-black text-white tracking-tight">{title}</h1>
                {subtitle && <p className="text-sm text-gray-400 max-w-2xl">{subtitle}</p>}
            </div>

            {action && <div className="shrink-0 w-full sm:w-auto">{action}</div>}
        </div>
    );
}
