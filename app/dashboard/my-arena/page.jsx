"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles, BrainCircuit, Lock, Clock, Users, Zap,
    Loader2, ArrowRight, Play, Swords, X, Wifi, UserPlus,
    Trash2, RefreshCw, Trophy, Shield, CheckCircle
} from "lucide-react";
import { getUserDashboardState, getUserFriendsAction } from "@/actions/user";
import { generateAIBattleAction, generateAutoFillDataAction } from "@/actions/ai";
import { getUserArenasAction } from "@/actions/arena";
import {
    startMatchmakingAction,
    joinRoomAction,
    cancelRoomAction,
    submitMultiplayerAnswerAction,
    getActiveWaitingRoomsAction,
    getActiveUserRoomAction,
    sendArenaInvitationsAction
} from "@/actions/multiplayer";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { QRCodeSVG } from "qrcode.react";
import { useUserDashboard } from "@/context/UserDashboardContext";
import { useLoading } from "@/context/LoadingContext";

const CATEGORIES = ["Coding", "Mathematics", "Logical Reasoning", "Puzzles", "General Knowledge", "Science", "Aptitude"];
const DIFFICULTIES = ["easy", "medium", "hard", "insane"];

const DIFF_COLORS = {
    easy: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    hard: "text-orange-400 bg-orange-500/10 border-orange-500/20",
    insane: "text-red-400 bg-red-500/10 border-red-500/20",
};

export default function MyArenaPremiumPage() {
    const router = useRouter();
    const dashboardState = useUserDashboard();
    const { startLoading, stopLoading } = useLoading();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [autoFilling, setAutoFilling] = useState(false);

    // User's generated arenas
    const [myArenas, setMyArenas] = useState([]);
    const [loadingArenas, setLoadingArenas] = useState(false);

    // Battle modal state (same as Live Arena)
    const [arenaPickModal, setArenaPickModal] = useState(null);
    const [friendlyChallengeStep, setFriendlyChallengeStep] = useState("pick");
    const [qrRoomId, setQrRoomId] = useState(null);
    const [startingArenaId, setStartingArenaId] = useState(null);
    const [isOpeningWorld, setIsOpeningWorld] = useState(false);
    const [isGeneratingQr, setIsGeneratingQr] = useState(false);

    const [friends, setFriends] = useState([]);
    const [selectedFriends, setSelectedFriends] = useState([]);
    const [loadingFriends, setLoadingFriends] = useState(false);
    const [isSendingInvites, setIsSendingInvites] = useState(false);

    // ── QR Scanner State ──
    const [showQrScanner, setShowQrScanner] = useState(false);
    const qrScannerRef = useRef(null);
    const qrScannerInstanceRef = useRef(null);

    const [formData, setFormData] = useState({
        battleTitle: "",
        categoryName: "Coding",
        difficulty: "medium",
        durationLimit: 120,
        questionCount: 5,
        membersLimit: 2,
    });

    useEffect(() => {
        startLoading();
        Promise.all([loadProfile(), loadMyArenas()]).finally(() => stopLoading());
    }, []);

    const loadProfile = async () => {
        try {
            const data = await getUserDashboardState();
            setProfile(data);
        } catch {
            toast.error("Failed to load profile");
        } finally {
            setLoading(false);
        }
    };

    const loadMyArenas = async () => {
        setLoadingArenas(true);
        try {
            const arenas = await getUserArenasAction();
            setMyArenas(arenas);
        } catch {
            // silent
        } finally {
            setLoadingArenas(false);
        }
    };

    const handleAutoFill = async () => {
        setAutoFilling(true);
        try {
            const res = await generateAutoFillDataAction({
                formType: "user_arena",
                category: formData.categoryName,
                difficulty: formData.difficulty
            });
            if (res.success && res.data) {
                setFormData(prev => ({
                    ...prev,
                    battleTitle: res.data.title || prev.battleTitle,
                    categoryName: res.data.categoryName || prev.categoryName,
                    difficulty: res.data.difficulty || prev.difficulty,
                    durationLimit: res.data.durationLimit || prev.durationLimit,
                    membersLimit: res.data.membersLimit || prev.membersLimit
                }));
                toast.success("Form magically filled! ✨");
            }
        } catch {
            toast.error("Failed to auto-fill form.");
        } finally {
            setAutoFilling(false);
        }
    };

    const handleGenerate = async (e) => {
        e.preventDefault();
        if (!profile || profile.remainingQuota <= 0) {
            toast.error("You don't have enough battle quota.");
            router.push("/dashboard/payments");
            return;
        }
        if (!formData.battleTitle.trim()) {
            toast.error("Please provide a battle title.");
            return;
        }

        setGenerating(true);
        try {
            const res = await generateAIBattleAction({
                ...formData,
                durationLimit: Number(formData.durationLimit),
                questionCount: Number(formData.questionCount),
                membersLimit: Number(formData.membersLimit),
            });

            if (res.success) {
                toast.success("Battle Generated! Ready to fight. ⚡");
                await loadProfile();
                if (dashboardState?.refresh) await dashboardState.refresh();
                await loadMyArenas();
                setFormData(prev => ({ ...prev, battleTitle: "" }));
            } else {
                toast.error("Generation failed. Please try again.");
            }
        } catch (e) {
            toast.error(e.message || "Failed to generate battle.");
        } finally {
            setGenerating(false);
        }
    };

    // ── Battle Modal Handlers ──
    const openArenaPick = (arena) => {
        setArenaPickModal(arena);
        setFriendlyChallengeStep("pick");
        setQrRoomId(null);
        setSelectedFriends([]);
    };
    const closeArenaPickModal = () => {
        setArenaPickModal(null);
        setFriendlyChallengeStep("pick");
        setQrRoomId(null);
        setSelectedFriends([]);
    };

    const handleOpenWorld = async (arena) => {
        setIsOpeningWorld(true);
        closeArenaPickModal();
        try {
            const res = await startMatchmakingAction({
                battleId: arena.id,
                title: arena.title,
                categoryName: arena.categoryName,
                difficulty: arena.difficulty,
                membersLimit: arena.members,
                durationLimit: arena.duration || 120,
                isFriendly: false,
                questions: arena.questions,
            });
            if (res.success) {
                toast.success("Arena room ready — waiting for opponents!");
                router.push("/dashboard/arena");
            }
        } catch (e) {
            toast.error(e.message || "Failed to start arena.");
        } finally {
            setIsOpeningWorld(false);
        }
    };

    const handleGenerateQrLobby = async (arena) => {
        setIsGeneratingQr(true);
        try {
            const res = await startMatchmakingAction({
                battleId: arena.id,
                title: arena.title,
                categoryName: arena.categoryName,
                difficulty: arena.difficulty,
                membersLimit: arena.members,
                durationLimit: arena.duration || 120,
                isFriendly: true,
                questions: arena.questions,
            });
            if (res.success) {
                setQrRoomId(res.roomId);
                setFriendlyChallengeStep("qr");
                toast.success("QR Lobby created! Share the code.");
            }
        } catch (e) {
            toast.error(e.message || "Failed to create QR lobby.");
        } finally {
            setIsGeneratingQr(false);
        }
    };

    const handleOpenInvites = async () => {
        setFriendlyChallengeStep("invites");
        setLoadingFriends(true);
        try {
            const data = await getUserFriendsAction();
            setFriends(data);
        } catch (e) {
            toast.error("Failed to load friends.");
        } finally {
            setLoadingFriends(false);
        }
    };

    const toggleFriendSelect = (friendId, maxOpponents) => {
        setSelectedFriends(prev => {
            if (prev.includes(friendId)) return prev.filter(id => id !== friendId);
            if (prev.length >= maxOpponents) {
                toast.error(`You can only select ${maxOpponents} opponent(s) for this battle.`);
                return prev;
            }
            return [...prev, friendId];
        });
    };

    const handleSendInvitations = async (arena) => {
        if (selectedFriends.length === 0) { toast.error("Select at least 1 friend."); return; }
        setIsSendingInvites(true);
        try {
            const res = await startMatchmakingAction({
                battleId: arena.id,
                title: arena.title,
                categoryName: arena.categoryName,
                difficulty: arena.difficulty,
                membersLimit: arena.members,
                durationLimit: arena.duration || 120,
                isFriendly: true,
                questions: arena.questions,
            });
            if (res.success) {
                await sendArenaInvitationsAction(res.roomId, selectedFriends);
                closeArenaPickModal();
                toast.success("Invitations sent! Waiting for friends to join...");
                router.push("/dashboard/arena");
            }
        } catch (e) {
            toast.error(e.message || "Failed to send invitations.");
        } finally {
            setIsSendingInvites(false);
        }
    };

    // ── QR Scanner Lifecycle ──
    const openQrScanner = () => setShowQrScanner(true);

    const closeQrScanner = () => {
        if (qrScannerInstanceRef.current) {
            try { qrScannerInstanceRef.current.stop(); } catch (e) {}
            qrScannerInstanceRef.current = null;
        }
        setShowQrScanner(false);
    };

    useEffect(() => {
        if (!showQrScanner) return;

        let mediaStream = null;
        let animFrameId = null;
        let zxingControls = null;
        let isSubscribed = true;
        let isProcessingScan = false;

        const handleScanResult = async (decodedText) => {
            if (isProcessingScan || !isSubscribed) return;
            isProcessingScan = true;
            stopCamera();

            if (decodedText.startsWith("battlebyte-arena-join:")) {
                const scannedRoomId = decodedText.replace("battlebyte-arena-join:", "");
                toast.success("QR code scanned! Joining arena...");
                closeQrScanner();
                try {
                    const res = await joinRoomAction(scannedRoomId);
                    if (res.success) {
                        toast.info("Entering Arena Room...");
                        router.push("/dashboard/arena");
                    } else {
                        toast.error("Failed to join room.");
                    }
                } catch (e) {
                    toast.error(e.message || "Failed to join room.");
                }
            } else {
                toast.error("Invalid QR code. Please scan a BattleByte lobby QR.");
                setTimeout(() => {
                    if (isSubscribed && showQrScanner) {
                        isProcessingScan = false;
                        initScanner();
                    }
                }, 1500);
            }
        };

        const stopCamera = () => {
            isSubscribed = false;
            if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
            if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null; }
            if (zxingControls) { try { zxingControls.stop(); } catch (e) {} zxingControls = null; }
            if (qrScannerInstanceRef.current) { try { qrScannerInstanceRef.current.stop(); } catch (e) {} qrScannerInstanceRef.current = null; }
        };

        const initScanner = async () => {
            try {
                const videoEl = qrScannerRef.current;
                if (!videoEl) return;

                const constraints = {
                    video: {
                        facingMode: { ideal: "environment" },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        frameRate: { ideal: 30, max: 60 }
                    }
                };

                // Engine 1: Native BarcodeDetector (fastest)
                if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
                    try {
                        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
                        if (!isSubscribed) { mediaStream.getTracks().forEach(t => t.stop()); return; }
                        videoEl.srcObject = mediaStream;
                        await videoEl.play().catch(() => {});

                        const scanFrame = async () => {
                            if (!isSubscribed || isProcessingScan) return;
                            if (videoEl && videoEl.readyState >= 2) {
                                try {
                                    const barcodes = await detector.detect(videoEl);
                                    if (barcodes && barcodes.length > 0 && !isProcessingScan) {
                                        const rawValue = barcodes[0].rawValue;
                                        if (rawValue) { handleScanResult(rawValue); return; }
                                    }
                                } catch (e) {}
                            }
                            if (isSubscribed && !isProcessingScan) animFrameId = requestAnimationFrame(scanFrame);
                        };
                        scanFrame();
                        return;
                    } catch (nativeErr) {
                        if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null; }
                    }
                }

                // Engine 2: ZXing fallback
                const { BrowserQRCodeReader } = await import('@zxing/browser');
                const codeReader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 20 });
                zxingControls = await codeReader.decodeFromConstraints(
                    constraints,
                    videoEl,
                    (result, error, controls) => {
                        if (result && !isProcessingScan && isSubscribed) {
                            const text = result.getText();
                            if (text) handleScanResult(text);
                        }
                    }
                );
                qrScannerInstanceRef.current = zxingControls;
            } catch (err) {
                console.error("QR Scanner initialization failed:", err);
                toast.error("Could not start camera. Please check permissions.");
            }
        };

        const timer = setTimeout(() => { initScanner(); }, 50);
        return () => { clearTimeout(timer); stopCamera(); };
    }, [showQrScanner]);

    if (loading) return null;

    const quota = profile?.remainingQuota || 0;
    const isAdminQuota = quota >= 900000;
    const hasQuota = isAdminQuota || quota > 0;
    const displayQuota = isAdminQuota ? "∞" : quota;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-2">
                        <BrainCircuit className="w-6 h-6 text-cyan-400" /> AI Battle Generator
                    </h1>
                    <p className="text-sm text-gray-400 mt-1">Use AI to create instantaneous custom multiplayer arenas.</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Available Quota</p>
                        <p className={cn("font-black text-xl", hasQuota ? "text-white" : "text-red-400")}>{displayQuota}</p>
                    </div>
                </div>
            </div>

            {!hasQuota && (
                <div className="glass rounded-2xl p-6 border border-red-500/30 bg-red-500/5 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                        <Lock className="w-6 h-6 text-red-400 shrink-0 mt-1" />
                        <div>
                            <h2 className="text-lg font-black text-white">Out of Generation Quota</h2>
                            <p className="text-sm text-gray-300 mt-1">You have exhausted your premium battle generations. Upgrade your plan to unlock more dynamic AI arenas instantly.</p>
                        </div>
                    </div>
                    <button onClick={() => router.push("/dashboard/payments")} className="shrink-0 whitespace-nowrap bg-linear-to-r from-cyan-600 to-cyan-600 hover:from-cyan-500 hover:to-cyan-500 text-white px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20">
                        <Zap className="w-4 h-4" /> Get Premium Quota
                    </button>
                </div>
            )}

            {/* Generator Form */}
            <div className={cn("glass rounded-3xl border border-white/5 p-6 md:p-8 transition-all relative", !hasQuota && "opacity-50 pointer-events-none")}>
                {/* Auto-Fill Button */}
                <button
                    onClick={handleAutoFill}
                    disabled={autoFilling || !hasQuota}
                    className="absolute top-6 cursor-pointer right-6 md:top-8 md:right-8 bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all z-10"
                >
                    {autoFilling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {autoFilling ? "Filling..." : "Auto-Fill"}
                </button>

                <form onSubmit={handleGenerate} className="space-y-6 mt-4">
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Battle Title</label>
                        <input
                            required
                            value={formData.battleTitle}
                            onChange={(e) => setFormData({ ...formData, battleTitle: e.target.value })}
                            placeholder="e.g. The Ultimate React Deathmatch"
                            className="w-full bg-[#0c1220] border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none transition-all placeholder-gray-600"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Topic / Category</label>
                            <select
                                value={formData.categoryName}
                                onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                                className="w-full bg-[#0c1220] border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none appearance-none transition-all"
                            >
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-2">Difficulty</label>
                            <select
                                value={formData.difficulty}
                                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                                className="w-full bg-[#0c1220] border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none appearance-none transition-all capitalize"
                            >
                                {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center justify-between mb-2">
                                <span>Duration (Seconds)</span>
                                <Clock className="w-3.5 h-3.5 text-gray-500" />
                            </label>
                            <input
                                type="number" min="30" max="600"
                                value={formData.durationLimit}
                                onChange={(e) => setFormData({ ...formData, durationLimit: e.target.value })}
                                className="w-full bg-[#0c1220] border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none transition-all"
                            />
                        </div>

                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center justify-between mb-2">
                                <span>Player Limit</span>
                                <Users className="w-3.5 h-3.5 text-gray-500" />
                            </label>
                            <input
                                type="number" min="2" max="4"
                                value={formData.membersLimit}
                                onChange={(e) => setFormData({ ...formData, membersLimit: e.target.value })}
                                className="w-full bg-[#0c1220] border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none transition-all"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-white/5">
                        <button
                            type="submit"
                            disabled={generating || !hasQuota}
                            className={cn("w-full py-4 cursor-pointer rounded-xl font-black uppercase tracking-wider transition-all flex items-center justify-center gap-3",
                                generating ? "bg-cyan-600/50 text-white cursor-wait" : "bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_20px_rgba(192,38,211,0.3)] shadow-cyan-500/20"
                            )}>
                            {generating ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> Cooking Battle...</>
                            ) : (
                                <><Sparkles className="w-5 h-5" /> Generate & Add To Arena <ArrowRight className="w-4 h-4 ml-2" /></>
                            )}
                        </button>
                        <p className="text-center cursor-pointer text-[10px] text-gray-500 mt-3 font-semibold uppercase tracking-widest">Costs 1 battle generation quota</p>
                    </div>
                </form>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                 MY GENERATED ARENAS SECTION
             ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-6">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shrink-0">
                            <Shield className="w-5 h-5 text-cyan-400" />
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-white whitespace-nowrap">My Generated Arenas</h2>
                        {myArenas.length > 0 && (
                            <span className="text-[11px] bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 px-2.5 py-0.5 rounded-full font-black shadow-xs">
                                {myArenas.length}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2.5 self-start sm:self-auto w-full sm:w-auto justify-between sm:justify-end">
                        <button
                            onClick={openQrScanner}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-linear-to-r from-emerald-600/20 to-teal-600/20 border border-emerald-500/30 hover:bg-emerald-500/30 text-emerald-300 hover:text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-950/20 whitespace-nowrap active:scale-95 cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h6v6H3V3zm0 12h6v6H3v-6zm12-12h6v6h-6V3zm-3 12h3v3h-3v-3zm3 0h3v3h-3v-3zm0 3h3v3h-3v-3zm-3 3h3v3h-3v-3zm3 0h3v3h-3v-3z" />
                            </svg>
                            <span>Scan QR</span>
                        </button>
                        <button
                            onClick={loadMyArenas}
                            disabled={loadingArenas}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all whitespace-nowrap active:scale-95 cursor-pointer disabled:opacity-50"
                        >
                            <RefreshCw className={cn("w-3.5 h-3.5 text-cyan-400 shrink-0", loadingArenas && "animate-spin")} />
                            <span>Refresh</span>
                        </button>
                    </div>
                </div>

                {loadingArenas ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
                    </div>
                ) : myArenas.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass border border-white/5 rounded-3xl p-12 text-center"
                    >
                        <div className="text-5xl mb-4">⚡</div>
                        <h3 className="font-black text-white text-base mb-2">No Custom Arenas Yet</h3>
                        <p className="text-sm text-gray-400 max-w-xs mx-auto">Generate your first AI-powered battle using the form above. It will appear here ready to fight!</p>
                    </motion.div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                    >
                        {myArenas.map((arena, idx) => (
                            <motion.div
                                key={arena.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.06 }}
                                className="glass border border-white/5 rounded-2xl p-5 hover:border-cyan-500/30 transition-all group relative overflow-hidden"
                            >
                                {/* Glow */}
                                <div className="absolute inset-0 bg-linear-to-br from-cyan-500/3 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                                <div className="relative">
                                    <div className="flex items-start justify-between gap-3 mb-3">
                                        <div className="min-w-0">
                                            <h3 className="font-black text-white text-sm group-hover:text-cyan-300 transition-colors truncate">
                                                {arena.title}
                                            </h3>
                                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{arena.description}</p>
                                        </div>
                                        <span className={cn("shrink-0 text-[9px] font-black px-2 py-0.5 rounded border capitalize", DIFF_COLORS[arena.difficulty] || DIFF_COLORS.medium)}>
                                            {arena.difficulty}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-3 text-[10px] text-gray-400 mb-4 flex-wrap">
                                        <span className="flex items-center gap-1">
                                            <Trophy className="w-3 h-3 text-cyan-400" />
                                            {arena.categoryName}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Users className="w-3 h-3 text-cyan-400" />
                                            {arena.members} Players
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-cyan-400" />
                                            {arena.duration}s
                                        </span>
                                    </div>

                                    <button
                                        onClick={() => openArenaPick(arena)}
                                        disabled={startingArenaId === arena.id}
                                        className="w-full py-2.5 bg-cyan-600/10 hover:bg-cyan-600 border border-cyan-500/20 hover:border-transparent text-cyan-400 hover:text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                                    >
                                        {startingArenaId === arena.id
                                            ? <><RefreshCw className="w-3 h-3 animate-spin" /> Starting...</>
                                            : <><Play className="w-3 h-3" /> Start This Arena</>
                                        }
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </div>

            {/* ═══════════════════════════════════════════════════════════
                 ARENA MODE SELECTION MODAL
             ═══════════════════════════════════════════════════════════ */}
            <AnimatePresence>
                {arenaPickModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        onClick={(e) => { if (e.target === e.currentTarget) closeArenaPickModal(); }}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="bg-[#0d1117] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
                        >
                            {/* Modal Header */}
                            <div className="relative bg-linear-to-r from-cyan-900/40 to-indigo-900/40 p-6 border-b border-white/5">
                                <button onClick={closeArenaPickModal} className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all">
                                    <X className="w-4 h-4" />
                                </button>
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl">
                                        <Swords className="w-5 h-5 text-cyan-400" />
                                    </div>
                                    <div>
                                        <h2 className="font-black text-white text-base">{arenaPickModal.title}</h2>
                                        <p className="text-xs text-gray-400">{arenaPickModal.members} Players • {arenaPickModal.categoryName} • <span className="capitalize">{arenaPickModal.difficulty}</span></p>
                                    </div>
                                </div>
                            </div>

                            {/* Step: Pick Mode */}
                            {friendlyChallengeStep === "pick" && (
                                <div className="p-6 space-y-4">
                                    <p className="text-xs text-gray-400 text-center font-semibold uppercase tracking-widest">Choose your challenge mode</p>

                                    {/* Open World */}
                                    <button
                                        onClick={() => handleOpenWorld(arenaPickModal)}
                                        disabled={isOpeningWorld}
                                        className="w-full flex items-center gap-4 p-4 bg-blue-500/5 border border-blue-500/20 rounded-2xl hover:bg-blue-500/10 hover:border-blue-500/40 transition-all group text-left disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl group-hover:bg-blue-500/20 transition-all shrink-0">
                                            <Wifi className="w-5 h-5 text-blue-400" />
                                        </div>
                                        <div>
                                            <div className="font-black text-white text-sm">Open World</div>
                                            <div className="text-xs text-gray-400 mt-0.5">Challenge all players globally. Room appears in live battle requests for anyone to join.</div>
                                        </div>
                                        {isOpeningWorld ? <Loader2 className="w-4 h-4 text-blue-400 ml-auto animate-spin" /> : <Play className="w-4 h-4 text-blue-400 ml-auto shrink-0" />}
                                    </button>

                                    {/* Friendly Challenge */}
                                    <button
                                        onClick={() => setFriendlyChallengeStep("friendly")}
                                        className="w-full flex items-center gap-4 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all group text-left"
                                    >
                                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl group-hover:bg-emerald-500/20 transition-all shrink-0">
                                            <UserPlus className="w-5 h-5 text-emerald-400" />
                                        </div>
                                        <div>
                                            <div className="font-black text-white text-sm">Friendly Challenge</div>
                                            <div className="text-xs text-gray-400 mt-0.5">Private match with friends. Use QR code or send direct invitations.</div>
                                        </div>
                                        <Play className="w-4 h-4 text-emerald-400 ml-auto shrink-0" />
                                    </button>
                                </div>
                            )}

                            {/* Step: Friendly Sub-Options */}
                            {friendlyChallengeStep === "friendly" && (
                                <div className="p-6 space-y-4">
                                    <button onClick={() => setFriendlyChallengeStep("pick")} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors mb-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                                        Back
                                    </button>
                                    <p className="text-xs text-gray-400 text-center font-semibold uppercase tracking-widest">Friendly Challenge — Pick Method</p>

                                    {/* QR Code */}
                                    <button
                                        onClick={() => handleGenerateQrLobby(arenaPickModal)}
                                        disabled={isGeneratingQr}
                                        className="w-full flex items-center gap-4 p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl hover:bg-cyan-500/10 hover:border-cyan-500/40 transition-all group text-left disabled:opacity-50"
                                    >
                                        <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl group-hover:bg-cyan-500/20 transition-all shrink-0">
                                            {isGeneratingQr ? <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" /> : (
                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h6v6H3V3zm0 12h6v6H3v-6zm12-12h6v6h-6V3z" />
                                                </svg>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-black text-white text-sm">Generate Lobby QR Code</div>
                                            <div className="text-xs text-gray-400 mt-0.5">
                                                Create a QR code. Share it so friends can scan and join. Match starts when {arenaPickModal.members} players are in.
                                            </div>
                                        </div>
                                    </button>

                                    {/* Invitations */}
                                    <button
                                        onClick={handleOpenInvites}
                                        className="w-full flex items-center gap-4 p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl hover:bg-amber-500/10 hover:border-amber-500/40 transition-all group text-left"
                                    >
                                        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl group-hover:bg-amber-500/20 transition-all shrink-0">
                                            <Users className="w-5 h-5 text-amber-400" />
                                        </div>
                                        <div>
                                            <div className="font-black text-white text-sm">With Invitations</div>
                                            <div className="text-xs text-gray-400 mt-0.5">Select {arenaPickModal.members - 1} friend(s) from your list. They'll get a notification to join.</div>
                                        </div>
                                    </button>
                                </div>
                            )}

                            {/* Step: QR Code Display */}
                            {friendlyChallengeStep === "qr" && qrRoomId && (
                                <div className="p-6 space-y-5 text-center">
                                    <div>
                                        <h3 className="font-black text-white text-base">Lobby QR Code</h3>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {arenaPickModal.members - 1} player(s) must scan this code to fill the lobby.
                                            Match starts automatically when {arenaPickModal.members} players join.
                                        </p>
                                    </div>
                                    <div className="flex justify-center">
                                        <div className="p-4 bg-white rounded-2xl inline-block shadow-2xl shadow-cyan-500/20">
                                            <QRCodeSVG
                                                value={`battlebyte-arena-join:${qrRoomId}`}
                                                size={220}
                                                bgColor="#ffffff"
                                                fgColor="#000000"
                                                level="M"
                                                marginSize={4}
                                            />
                                        </div>
                                    </div>
                                    <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-3">
                                        <p className="text-[10px] text-cyan-300 font-semibold">
                                            🔗 Room ID: <span className="font-mono text-cyan-200">{qrRoomId.slice(0, 16)}...</span>
                                        </p>
                                        <p className="text-[10px] text-gray-400 mt-1">Lobby is live — you're in the waiting room. Close this popup to see the lobby state.</p>
                                    </div>
                                    <button
                                        onClick={() => router.push("/dashboard/arena")}
                                        className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-2xl text-sm transition-all"
                                    >
                                        Go to Waiting Room
                                    </button>
                                </div>
                            )}

                            {/* Step: Invitations — Friend List */}
                            {friendlyChallengeStep === "invites" && (
                                <div className="p-6 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <button onClick={() => setFriendlyChallengeStep("friendly")} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                                            Back
                                        </button>
                                        <span className="text-xs text-gray-400">Select <span className="text-white font-black">{arenaPickModal.members - 1}</span> opponent(s)</span>
                                    </div>

                                    <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                                        {loadingFriends ? (
                                            <div className="flex flex-col items-center py-8 gap-3">
                                                <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin" />
                                                <p className="text-xs text-gray-400">Loading friends...</p>
                                            </div>
                                        ) : friends.length === 0 ? (
                                            <div className="text-center py-8">
                                                <Users className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                                                <p className="text-xs text-gray-400">No friends found. Add friends first!</p>
                                            </div>
                                        ) : friends.map((friend) => {
                                            const isSelected = selectedFriends.includes(friend.id);
                                            return (
                                                <button
                                                    key={friend.id}
                                                    onClick={() => toggleFriendSelect(friend.id, arenaPickModal.members - 1)}
                                                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                                                        isSelected
                                                            ? 'bg-cyan-500/15 border-cyan-500/40 text-white'
                                                            : 'bg-white/2 border-white/5 text-gray-300 hover:border-white/15 hover:bg-white/5'
                                                    }`}
                                                >
                                                    {friend.avatarUrl ? (
                                                        <img src={friend.avatarUrl} alt={friend.username} className="w-8 h-8 rounded-full shrink-0" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-cyan-600/10 border border-cyan-500/20 flex items-center justify-center text-xs font-black text-cyan-400 shrink-0">
                                                            {(friend.username || '?').slice(0, 2).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <span className="text-sm font-bold flex-1 text-left">@{friend.username || 'Unknown'}</span>
                                                    {isSelected && (
                                                        <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center shrink-0">
                                                            <CheckCircle className="w-3 h-3 text-white" />
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="text-xs text-gray-400 text-center">
                                        {selectedFriends.length} / {arenaPickModal.members - 1} selected
                                    </div>

                                    <button
                                        onClick={() => handleSendInvitations(arenaPickModal)}
                                        disabled={isSendingInvites || selectedFriends.length === 0}
                                        className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-black rounded-2xl text-sm transition-all flex items-center justify-center gap-2"
                                    >
                                        {isSendingInvites ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                        {isSendingInvites ? 'Sending...' : 'Send Invitations'}
                                    </button>
                                </div>
                            )}

                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══════════════════════════════════════════════════════════
                 QR SCANNER MODAL
             ═══════════════════════════════════════════════════════════ */}
            <AnimatePresence>
            {showQrScanner && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-200 flex items-center justify-center p-4"
                    onClick={(e) => { if (e.target === e.currentTarget) closeQrScanner(); }}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="bg-[#0d1117] border border-white/10 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden"
                    >
                        <div className="relative bg-linear-to-r from-emerald-900/40 to-teal-900/40 p-5 border-b border-white/5">
                            <button onClick={closeQrScanner} className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all">
                                <X className="w-4 h-4" />
                            </button>
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h6v6H3V3zm0 12h6v6H3v-6zm12-12h6v6h-6V3z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="font-black text-white text-sm">Scan QR Code</h2>
                                    <p className="text-xs text-gray-400">Point your camera at a BattleByte lobby QR code</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-5">
                            <div className="relative rounded-2xl overflow-hidden bg-black aspect-square flex items-center justify-center border border-white/10 shadow-inner">
                                <video
                                    id="my-arena-qr-scanner-region"
                                    ref={qrScannerRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="w-full h-full object-cover rounded-2xl"
                                />
                                {/* Scanner Reticle & Laser Scan Line */}
                                <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                                    <div className="relative w-full h-full border-2 border-emerald-400/30 rounded-xl overflow-hidden">
                                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-sm" />
                                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-sm" />
                                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-sm" />
                                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-sm" />
                                        <motion.div
                                            animate={{ y: ["0%", "100%", "0%"] }}
                                            transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
                                            className="w-full h-0.5 bg-linear-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34d399]"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center justify-center gap-2 mt-3">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                                <span className="text-[11px] text-emerald-400 font-semibold tracking-wide">
                                    Ultra-Fast Camera Scan Active
                                </span>
                            </div>
                            <p className="text-[10px] text-gray-400 text-center mt-1">
                                Position the QR code inside the frame to scan instantly.
                            </p>
                        </div>
                    </motion.div>
                </motion.div>
            )}
            </AnimatePresence>
        </div>
    );
}
