"use client";

import AdminSidebar from "@/components/admin/AdminSidebar";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GlobalLoadingScreen } from "@/context/LoadingContext";

export default function AdminLayout({ children }) {
    const router = useRouter();
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        const isLoggedIn = localStorage.getItem('bb_admin_logged_in');
        if (!isLoggedIn) {
            router.push('/');
        } else {
            setIsChecking(false);
        }
    }, [router]);

    if (isChecking) {
        return <GlobalLoadingScreen />;
    }

    return (
        <div className="min-h-screen bg-[#05080e] text-white flex">
            <AdminSidebar />
            <main className="flex-1 min-h-screen overflow-x-hidden">
                <div className="max-w-350 mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-16 lg:pt-8">
                    {children}
                </div>
            </main>
        </div>
    );
}
