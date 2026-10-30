"use client";

import { motion } from "framer-motion";
import { Bell, LogOut } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export default function AdminHeader({ title, subtitle }) {
    const router = useRouter();

    const handleLogout = () => {
        localStorage.removeItem('bb_admin_logged_in');
        router.push('/');
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
        >
            <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white">{title}</h1>
                {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-3">
               
                <button 
                    onClick={handleLogout} 
                    className="glass p-2.5 rounded-xl border border-white/5 text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all flex items-center gap-2"
                >
                    <LogOut className="w-4 h-4" />
                    <span className="text-xs font-semibold hidden sm:inline">Logout</span>
                </button>
              <img src="/bb2.png" alt="logo" className="w-10" />
            </div>
        </motion.div>
    );
}
