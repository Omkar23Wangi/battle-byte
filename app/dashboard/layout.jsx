"use client";

import React, { useState, Suspense } from "react";
import UserNavbar from "@/components/user/UserNavbar";
import UserSidebar from "@/components/user/UserSidebar";
import { UserDashboardProvider } from "@/context/UserDashboardContext";

// Page skeleton loading
function PageSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="h-8 bg-[#08485e]/20 rounded-xl w-1/3 skeleton border border-[#00a2a6]/20" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-28 bg-[#08485e]/20 rounded-2xl skeleton border border-[#00a2a6]/20" />
                ))}
            </div>
            <div className="h-64 bg-[#08485e]/20 rounded-2xl skeleton border border-[#00a2a6]/20" />
        </div>
    );
}

export default function UserDashboardLayout({ children }) {
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    return (
        <UserDashboardProvider>
            <div className="min-h-screen bg-black text-white flex bg-cyber-grid bg-cyber-radial">
                {/* Sidebar Navigation */}
                <UserSidebar isMobileOpen={mobileSidebarOpen} setMobileOpen={setMobileSidebarOpen} />

                {/* Main Panel Content */}
                <div className="flex-1 flex flex-col min-h-screen min-w-0 overflow-hidden">
                    <UserNavbar onMenuClick={() => setMobileSidebarOpen(true)} />
                    <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
                        <div className="max-w-350 mx-auto w-full">
                            <Suspense fallback={<PageSkeleton />}>
                                {children}
                            </Suspense>
                        </div>
                    </main>
                </div>
            </div>
        </UserDashboardProvider>
    );
}
