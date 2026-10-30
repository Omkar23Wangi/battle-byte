"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Mail, Send, User, MessageSquare, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLoading } from "@/context/LoadingContext";

export default function ContactPage() {
    const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const { stopLoading } = useLoading();

    useEffect(() => {
        stopLoading();
    }, [stopLoading]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name || !form.email || !form.message) {
            toast.error("Please fill in all required fields.");
            return;
        }
        setSending(true);
        try {
            const res = await fetch("/api/user/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (data.success) {
                setSent(true);
                toast.success("Message sent successfully!");
            } else {
                throw new Error(data.error);
            }
        } catch (err) {
            toast.error(err.message || "Failed to send message. Please try again.");
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-4">
            <div className="text-center mb-10">
                <h1 className="text-3xl sm:text-4xl font-black text-white flex items-center justify-center gap-3">
                    <Mail className="w-8 h-8 text-[#17a6e2]" />
                    <span className="text-gradient-cyan">Contact Us</span>
                </h1>
                <p className="text-sm text-gray-300 mt-2">Have feedback, questions, or issues? We'd love to hear from you.</p>
            </div>

            {sent ? (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    className="glass-form rounded-3xl border border-[#00a2a6]/40 p-12 text-center space-y-4 shadow-[0_0_30px_rgba(0,162,166,0.2)]">
                    <CheckCircle2 className="w-14 h-14 text-[#00a2a6] mx-auto" />
                    <h2 className="text-xl font-black text-white">Message Received!</h2>
                    <p className="text-sm text-gray-300">Our team will respond to your inquiry within 24 hours.</p>
                    <button onClick={() => { setSent(false); setForm({ name: "", email: "", subject: "", message: "" }); }}
                        className="px-6 py-2.5 bg-[#08485e]/40 border border-[#00a2a6]/40 hover:bg-[#00a2a6]/20 text-white rounded-xl text-sm font-bold transition-all shadow-lg">
                        Send Another
                    </button>
                </motion.div>
            ) : (
                <div className="glass-form rounded-3xl border border-[#00a2a6]/30 p-8 sm:p-10 shadow-[0_16px_40px_rgba(0,0,0,0.8)]">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] mb-2 flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-[#00a2a6]" />Full Name *
                                </label>
                                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    className="w-full bg-[#08485e]/20 border border-[#00a2a6]/30 rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#17a6e2]/60 focus:bg-[#08485e]/30 transition-all"
                                    placeholder="Your name" required />
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] mb-2 flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-[#00a2a6]" />Email Address *
                                </label>
                                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    className="w-full bg-[#08485e]/20 border border-[#00a2a6]/30 rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#17a6e2]/60 focus:bg-[#08485e]/30 transition-all"
                                    placeholder="you@email.com" required />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] block mb-2">Subject</label>
                            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                                className="w-full bg-[#08485e]/20 border border-[#00a2a6]/30 rounded-xl px-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#17a6e2]/60 focus:bg-[#08485e]/30 transition-all"
                                placeholder="What's this about?" />
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] mb-2 flex items-center gap-1.5">
                                <MessageSquare className="w-3.5 h-3.5 text-[#00a2a6]" />Message *
                            </label>
                            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={5}
                                className="w-full bg-[#08485e]/20 border border-[#00a2a6]/30 rounded-xl px-4 py-3.5 text-sm text-white resize-none placeholder-gray-500 focus:outline-none focus:border-[#17a6e2]/60 focus:bg-[#08485e]/30 transition-all"
                                placeholder="Describe your query, issue, or feedback in detail..." required />
                        </div>

                        <button type="submit" disabled={sending}
                            className={cn("w-full py-4 bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_4px_25px_rgba(23,166,226,0.4)] transition-all hover:scale-[1.01]",
                                sending ? "opacity-60 cursor-not-allowed" : "hover:shadow-[0_6px_35px_rgba(23,166,226,0.6)]"
                            )}>
                            {sending ? <><Loader2 className="w-4 h-4 animate-spin" />Sending...</> : <><Send className="w-4 h-4" />Send Message</>}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
