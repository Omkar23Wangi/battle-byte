"use client"
import React from 'react'
import Link from "next/link";
import { motion } from "framer-motion";
import { Home, Sword } from "lucide-react";
import { IoIosRefresh } from "react-icons/io";

function page() {
  return (
    <div className="min-h-screen bg-[url(/lost.gif)] bg-cover bg-center text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808006_1px,transparent_1px),linear-gradient(to_bottom,#80808006_1px,transparent_1px)] bg-size-[24px_34px]" />
            <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-cyan-600/8 rounded-full blur-3xl" />
            
            <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-blue-600/6 rounded-full blur-3xl" />
                <div className='flex justify-center'>
                    <img src="/bb1.png" alt="" className='w-60 '/>
                </div>

            <div className=" text-center space-y-8 max-w-lg ">
               

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="hidden md:block space-y-3  mt-70"
                >
                    <h1 className="text-2xl sm:text-3xl font-black text-white">Page Not Found</h1>
                    <p className="text-gray-400 text-base leading-relaxed">
                        This arena doesn't exist. The warrior you're looking for may have retreated or the battle was never scheduled.
                    </p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35, duration: 0.5 }}
                    className="flex flex-col sm:flex-row gap-3 justify-center mt-50 md:mt-0"
                >
                    <button
                        onClick={() => window.location.reload()}
                        className="flex items-center justify-center active:scale-90  gap-2 px-8 py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-sm font-bold transition-all hover:-translate-y-0.5 shadow-lg cursor-pointer"
                    >
                        <IoIosRefresh className="w-4 h-4 hover:animate-spin" /> Refresh Page
                    </button>
                    <Link
                        href="/"
                        className="flex items-center justify-center cursor-pointer active:scale-90 gap-2 px-8 py-3.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-sm font-bold transition-all"
                    >

                        <Home className="w-4 h-4" /> Go to Home
                    </Link>
                </motion.div>
            </div>
        </div>
  )
}

export default page