"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Search, UserPlus, Check, X, Mail, Swords, Flag, Loader2, UserMinus } from "lucide-react";
import { getFriendsList, searchFriendsAction, sendFriendRequestAction, handleFriendRequest, reportUserAction } from "@/actions/user";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useLoading } from "@/context/LoadingContext";

const REPORT_REASONS = ["Spam", "Abuse", "Cheating", "Fake Account", "Other"];

export default function FriendsPage() {
    const { stopLoading } = useLoading();
    const [friends, setFriends] = useState([]);
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchEmail, setSearchEmail] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [sending, setSending] = useState(null);
    const [reportModal, setReportModal] = useState(null);
    const [reportReason, setReportReason] = useState("");
    const [reporting, setReporting] = useState(false);

    const load = () => {
        setLoading(true);
        getFriendsList()
            .then(({ friends: f, requests: r }) => {
                setFriends(f);
                setRequests(r);
            })
            .catch(() => toast.error("Failed to load friends list"))
            .finally(() => {
                setLoading(false);
                stopLoading();
            });
    };

    useEffect(() => { load(); }, []);

    const handleSearch = async () => {
        if (!searchEmail.trim()) return;
        setSearching(true);
        try {
            const results = await searchFriendsAction(searchEmail.trim());
            setSearchResults(results);
            if (results.length === 0) toast.info("No users found with that email.");
        } catch (err) {
            toast.error(err.message || "Search failed");
        } finally {
            setSearching(false);
        }
    };

    const handleSendRequest = async (userId) => {
        setSending(userId);
        try {
            await sendFriendRequestAction(userId);
            toast.success("Friend request sent!");
            setSearchResults([]);
            setSearchEmail("");
        } catch (err) {
            toast.error(err.message || "Could not send request");
        } finally {
            setSending(null);
        }
    };

    const handleRequest = async (reqId, action) => {
        try {
            await handleFriendRequest(reqId, action);
            toast.success(action === "accept" ? "Friend added!" : "Request declined.");
            load();
        } catch (err) {
            toast.error(err.message || "Action failed");
        }
    };

    const handleReport = async () => {
        if (!reportReason) { toast.error("Select a reason."); return; }
        setReporting(true);
        try {
            await reportUserAction(reportModal, reportReason);
            toast.success("Report submitted to admin.");
            setReportModal(null);
            setReportReason("");
        } catch (err) {
            toast.error(err.message || "Report failed");
        } finally {
            setReporting(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Report Modal */}
            {reportModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="max-w-sm w-full glass rounded-3xl border border-white/10 p-6 space-y-4 shadow-2xl">
                        <h3 className="font-black text-white text-base flex items-center gap-2"><Flag className="w-4 h-4 text-red-400" />Report User</h3>
                        <div className="space-y-2">
                            {REPORT_REASONS.map((reason) => (
                                <button key={reason} onClick={() => setReportReason(reason)}
                                    className={cn("w-full text-left px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all",
                                        reportReason === reason ? "bg-red-500/20 border-red-500/50 text-red-300" : "bg-white/5 border-white/5 text-gray-300 hover:border-red-500/20"
                                    )}>{reason}</button>
                            ))}
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => { setReportModal(null); setReportReason(""); }} className="flex-1 py-2 bg-white/5 border border-white/5 rounded-xl text-xs font-bold text-gray-400 hover:text-white">Cancel</button>
                            <button onClick={handleReport} disabled={reporting} className="flex-1 py-2 bg-red-600 hover:bg-red-500 rounded-xl text-xs font-extrabold text-white">
                                {reporting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Report"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Left: Search + Incoming Requests */}
            <div className="space-y-6">
                {/* Search */}
                <div className="glass rounded-2xl border border-white/5 p-5">
                    <h2 className="font-black text-white text-sm mb-4 flex items-center gap-2"><Search className="w-4 h-4 text-cyan-400" />Find Warriors</h2>
                    <div className="flex gap-2">
                        <input type="email" placeholder="Search by email..." value={searchEmail} onChange={(e) => setSearchEmail(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                            className="flex-1 bg-[#0b1220] border border-white/5 focus:border-cyan-600 rounded-xl px-3 py-2 text-xs text-white outline-none transition-all placeholder-gray-500" />
                        <button onClick={handleSearch} disabled={searching}
                            className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all">
                            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        </button>
                    </div>
                    {searchResults.length > 0 && (
                        <div className="mt-3 space-y-2">
                            {searchResults.map((user) => (
                                <div key={user.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl">
                                    <div>
                                        <div className="text-xs font-bold text-white">{user.email}</div>
                                    </div>
                                    <button onClick={() => handleSendRequest(user.id)} disabled={sending === user.id}
                                        className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold rounded-lg flex items-center gap-1 transition-all">
                                        <UserPlus className="w-3 h-3" />Add
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Incoming Requests */}
                <div className="glass rounded-2xl border border-white/5 p-5">
                    <h2 className="font-black text-white text-sm mb-4 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-amber-400" />Incoming Requests <span className="ml-auto text-xs text-amber-400 font-bold">{requests.length}</span>
                    </h2>
                    {requests.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-4">No pending requests</p>
                    ) : (
                        <div className="space-y-3">
                            {requests.map((req) => (
                                <div key={req.id} className="p-3 bg-white/5 border border-white/5 rounded-xl">
                                    <div className="text-xs font-bold text-white mb-2">{req.email}</div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleRequest(req.id, "accept")} className="flex-1 py-1.5 bg-emerald-600/20 border border-emerald-500/25 hover:bg-emerald-600/30 text-emerald-400 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all">
                                            <Check className="w-3 h-3" />Accept
                                        </button>
                                        <button onClick={() => handleRequest(req.id, "reject")} className="flex-1 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all">
                                            <X className="w-3 h-3" />Decline
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Friends List */}
            <div className="lg:col-span-2">
                <h2 className="font-black text-white text-lg mb-5 flex items-center gap-2">
                    <Users className="w-5 h-5 text-cyan-400" />My Friends <span className="text-gray-500 text-sm font-normal">({friends.length})</span>
                </h2>
                {loading ? (
                    <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-cyan-500" /></div>
                ) : friends.length === 0 ? (
                    <div className="glass rounded-3xl border border-white/5 p-12 text-center">
                        <Users className="w-12 h-12 text-cyan-600/30 mx-auto mb-3" />
                        <h3 className="font-bold text-white">No friends yet</h3>
                        <p className="text-xs text-gray-500 mt-1">Search by email to connect with other warriors</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {friends.map((friend, i) => (
                            <motion.div key={friend.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                                className="glass p-5 rounded-2xl border border-white/5 hover:border-cyan-500/20 transition-all group">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-cyan-600 to-indigo-600 flex items-center justify-center font-black text-white text-sm shrink-0 overflow-hidden">
                                        {friend.avatarUrl ? <img src={friend.avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : friend.displayName.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-extrabold text-white text-sm truncate">{friend.displayName}</div>
                                        <div className="text-[10px] text-gray-400 truncate">{friend.email}</div>
                                    </div>
                                  
                                </div>
                                <div className="flex gap-2">
                                    <Link href={'/dashboard/arena'}>
                                    <button className="flex-1 py-3 px-4 bg-cyan-600/10 border border-cyan-500/20 hover:bg-cyan-600/20 text-cyan-400 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer">
                                        <Swords className="w-3 h-3" />Challenge
                                    </button></Link>
                                    <button onClick={() => setReportModal(friend.id)} className="p-2 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-xl transition-all cursor-pointer">
                                        <Flag className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
