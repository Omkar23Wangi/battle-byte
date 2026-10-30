"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Trophy,
    Search,
    Filter,
    Users,
    Clock,
    AlertCircle,
    Play,
    ShieldAlert,
    CheckCircle,
    Flame,
    Star,
    Sparkles,
    LogIn,
    Swords,
    UserPlus,
    X,
    RefreshCw,
    Award,
    LogOut,
    Sliders,
    Tv,
    HelpCircle,
    Wifi,
    WifiOff,
} from "lucide-react";
import { useUserDashboard } from "@/context/UserDashboardContext";
import { useAction } from "@/hooks/useAction";
import { getPublicArenasAction } from "@/actions/arena";
import {
    startMatchmakingAction,
    joinRoomAction,
    cancelRoomAction,
    leaveRoomAction,
    submitMultiplayerAnswerAction,
    getActiveWaitingRoomsAction,
    getActiveUserRoomAction,
    joinSpectateAction,
    forfeitMatchAction
} from "@/actions/multiplayer";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { getUserFriendsAction } from "@/actions/user";
import { sendArenaInvitationsAction } from "@/actions/multiplayer";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useLoading } from "@/context/LoadingContext";

// Custom Confetti Component
function GoldConfetti() {
    const [particles, setParticles] = useState([]);
    useEffect(() => {
        const pts = Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            left: Math.random() * 100,
            size: Math.random() * 8 + 4,
            delay: Math.random() * 2,
            duration: Math.random() * 3 + 2,
            color: ["#f59e0b", "#fbbf24", "#a855f7", "#3b82f6", "#10b981"][Math.floor(Math.random() * 5)],
        }));
        setParticles(pts);
    }, []);

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
            {particles.map((p) => (
                <span
                    key={p.id}
                    className="absolute rounded-full opacity-70 animate-bounce"
                    style={{
                        left: `${p.left}%`,
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        backgroundColor: p.color,
                        top: `-20px`,
                        animation: `fall ${p.duration}s linear infinite`,
                        animationDelay: `${p.delay}s`,
                    }}
                />
            ))}
            <style jsx global>{`
        @keyframes fall {
          0% {
            transform: translateY(0px) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
      `}</style>
        </div>
    );
}

export default function ArenaPage() {
    const { refresh } = useUserDashboard();
    const { startLoading, stopLoading } = useLoading();
    // Navigation & Lists
    const [activeTab, setActiveTab] = useState("arenas"); // "arenas", "requests"
    const [arenas, setArenas] = useState([]);
    const [waitingRooms, setWaitingRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [liveUsersCount, setLiveUsersCount] = useState(135);

    // Search & Filter
    const [search, setSearch] = useState("");
    const [catFilter, setCatFilter] = useState("all");
    const [diffFilter, setDiffFilter] = useState("all");

    // Host Modals
    const [showHostModal, setShowHostModal] = useState(false);
    const [hostConfig, setHostConfig] = useState({
        categoryName: "Coding",
        difficulty: "medium",
        membersLimit: 2,
        durationLimit: 30, // seconds per question
        isFriendly: false,
    });

    // Game Engine State
    const [roomId, setRoomId] = useState(null);
    const [roomState, setRoomState] = useState(null);
    const [isPageLoading, setIsPageLoading] = useState(false);
    const [startingArenaId, setStartingArenaId] = useState(null);
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [typingAnswer, setTypingAnswer] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [connStatus, setConnStatus] = useState("connected"); // connected, reconnecting, disconnected

    // ── Start Arena Mode Selection Modal ──
    const [arenaPickModal, setArenaPickModal] = useState(null); // null | arena object
    const [friendlyChallengeStep, setFriendlyChallengeStep] = useState("pick"); // "pick" | "qr" | "invites"

    // ── QR Code State ──
    const [qrRoomId, setQrRoomId] = useState(null);
    const [qrLobbyLoading, setQrLobbyLoading] = useState(false);

    // ── Invitations State ──
    const [friends, setFriends] = useState([]);
    const [selectedFriends, setSelectedFriends] = useState([]);
    const [loadingFriends, setLoadingFriends] = useState(false);
    const [sendingInvites, setSendingInvites] = useState(false);

    // ── QR Scanner Modal ──
    const [showQrScanner, setShowQrScanner] = useState(false);
    const qrScannerRef = useRef(null);
    const qrScannerInstanceRef = useRef(null);

    const pollIntervalRef = useRef(null);
    const requestsIntervalRef = useRef(null);

    // 1. Initial State Restoration & Page Sync
    useEffect(() => {
        startLoading();
        // Run both initial fetches in parallel, stop loader only when both complete
        Promise.all([
            getActiveUserRoomAction()
                .then((activeRoomId) => {
                    if (activeRoomId) {
                        setRoomId(activeRoomId);
                        toast.success("Restoring active battle battle session!");
                    }
                })
                .catch((e) => console.error("Active room check failed", e)),
            getPublicArenasAction()
                .then(setArenas)
                .catch(() => toast.error("Could not download arena list"))
        ]).finally(() => {
            setLoading(false);
            stopLoading();
        });

        // Poll live requests/rooms list every 3s
        fetchWaitingRooms();
        requestsIntervalRef.current = setInterval(fetchWaitingRooms, 3000);

        // Random live counter
        const tick = setInterval(() => {
            setLiveUsersCount((prev) => Math.max(10, prev + (Math.random() > 0.5 ? 2 : -2)));
        }, 5000);

        return () => {
            clearInterval(requestsIntervalRef.current);
            clearInterval(tick);
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        };
    }, []);

    // 2. Poll Active Room State (adaptive interval)
    useEffect(() => {
        if (!roomId) {
            setRoomState(null);
            setConnStatus("connected");
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
                pollIntervalRef.current = null;
            }
            return;
        }

        let failCount = 0;
        const pollRoom = async () => {
            try {
                const res = await fetch(`/api/multiplayer/room?roomId=${roomId}`, {
                    cache: "no-store",
                });
                const data = await res.json().catch(() => ({}));

                if (res.status === 404 || res.status === 401 || res.status === 400 || data.error) {
                    toast.error(data.error || "Battle session ended or room not found.");
                    setRoomId(null);
                    setRoomState(null);
                    setConnStatus("connected");
                    refresh();
                    return;
                }

                if (!res.ok) {
                    failCount++;
                    if (failCount >= 3) {
                        toast.error("Connection lost to battle room.");
                        leaveRoomAction(roomId).catch(console.error).finally(() => {
                            setRoomId(null);
                            setRoomState(null);
                            refresh();
                        });
                        setConnStatus("connected");
                    } else {
                        setConnStatus("reconnecting");
                    }
                    return;
                }

                failCount = 0;
                setRoomState((prev) => {
                    if (!prev) return data;

                    const serverMy = data.myCurrQuestionIndex;
                    const prevMy = prev.myCurrQuestionIndex ?? 0;

                    // Keep optimistic per-player advance until server catches up
                    if (
                        data.status === "live" &&
                        typeof serverMy === "number" &&
                        prevMy > serverMy
                    ) {
                        return {
                            ...data,
                            myCurrQuestionIndex: prevMy,
                            hasAnsweredMyCurrent:
                                prev.hasAnsweredMyCurrent ?? data.hasAnsweredMyCurrent,
                        };
                    }

                    return data;
                });
                setConnStatus("connected");

                if (data.status === "cancelled") {
                    toast.error("Battle Room has been cancelled by host.");
                    setTimeout(() => {
                        setRoomId(null);
                        setRoomState(null);
                        refresh();
                    }, 2500);
                }
            } catch (err) {
                console.error("Connection polling lost: ", err);
                failCount++;
                if (failCount >= 3) {
                    toast.error("Connection to battle room lost.");
                    leaveRoomAction(roomId).catch(console.error).finally(() => {
                        setRoomId(null);
                        setRoomState(null);
                        refresh();
                    });
                    setConnStatus("connected");
                } else {
                    setConnStatus("reconnecting");
                }
            }
        };

        pollRoom();

        const getPollMs = () => {
            const status = roomState?.status;
            if (status === "live" || status === "countdown") return 700;
            return 1500;
        };

        pollIntervalRef.current = setInterval(pollRoom, getPollMs());

        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
                pollIntervalRef.current = null;
            }
        };
    }, [roomId, roomState?.status]);

    // 3. Fetch requests helper
    const fetchWaitingRooms = async () => {
        try {
            const activeRooms = await getActiveWaitingRoomsAction();
            setWaitingRooms(activeRooms);
        } catch (e) {
            console.error("Error updates on rooms list", e);
        }
    };

    // 3a. Open arena pick modal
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

    // 3b. Open World (direct matchmaking)
    const [handleOpenWorld, isOpeningWorld] = useAction(async (arena) => {
        closeArenaPickModal();
        const res = await startMatchmakingAction({
            battleId: arena.id,
            title: arena.title,
            categoryName: arena.categoryName,
            difficulty: arena.difficulty,
            membersLimit: arena.members,
            durationLimit: arena.duration || 30,
            isFriendly: false,
            questions: arena.questions,
        });
        if (res.success) {
            setRoomId(res.roomId);
            toast.success("Arena room ready — waiting for opponents!");
        }
    });

    // 3c. Generate QR lobby
    const [handleGenerateQrLobby, isGeneratingQr] = useAction(async (arena) => {
        const res = await startMatchmakingAction({
            battleId: arena.id,
            title: arena.title,
            categoryName: arena.categoryName,
            difficulty: arena.difficulty,
            membersLimit: arena.members,
            durationLimit: arena.duration || 30,
            isFriendly: true,
            questions: arena.questions,
        });
        if (res.success) {
            setQrRoomId(res.roomId);
            setRoomId(res.roomId);
            setFriendlyChallengeStep("qr");
            toast.success("QR Lobby created! Share the code to invite players.");
        }
    });

    // 3d. Load friends for invites
    const [handleOpenInvites, isLoadingFriends] = useAction(async () => {
        setFriendlyChallengeStep("invites");
        const data = await getUserFriendsAction();
        setFriends(data);
    });

    // 3e. Toggle friend selection (respecting membersLimit - 1)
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

    // 3f. Send invitations
    const [handleSendInvitations, isSendingInvites] = useAction(async (arena) => {
        if (selectedFriends.length === 0) { toast.error("Select at least 1 friend."); return; }
        const res = await startMatchmakingAction({
            battleId: arena.id,
            title: arena.title,
            categoryName: arena.categoryName,
            difficulty: arena.difficulty,
            membersLimit: arena.members,
            durationLimit: arena.duration || 30,
            isFriendly: true,
            questions: arena.questions,
        });
        if (res.success) {
            await sendArenaInvitationsAction(res.roomId, selectedFriends);
            setRoomId(res.roomId);
            closeArenaPickModal();
            toast.success("Invitations sent! Waiting for friends to join...");
        }
    });

    // 3g. QR Scanner lifecycle
    const openQrScanner = () => {
        setShowQrScanner(true);
    };

    const closeQrScanner = () => {
        if (qrScannerInstanceRef.current) {
            qrScannerInstanceRef.current.stop();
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

            // Stop camera streams immediately
            stopCamera();

            if (decodedText.startsWith("battlebyte-arena-join:")) {
                const scannedRoomId = decodedText.replace("battlebyte-arena-join:", "");
                toast.success("QR code scanned successfully! Joining arena...");
                closeQrScanner();
                await handleJoinRoom(scannedRoomId);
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
            if (animFrameId) {
                cancelAnimationFrame(animFrameId);
                animFrameId = null;
            }
            if (mediaStream) {
                mediaStream.getTracks().forEach(track => track.stop());
                mediaStream = null;
            }
            if (zxingControls) {
                try { zxingControls.stop(); } catch (e) {}
                zxingControls = null;
            }
            if (qrScannerInstanceRef.current) {
                try { qrScannerInstanceRef.current.stop(); } catch (e) {}
                qrScannerInstanceRef.current = null;
            }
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

                // Engine 1: Native BarcodeDetector (Hardware GPU accelerated, instant sub-10ms scanning)
                if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
                    try {
                        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
                        
                        if (!isSubscribed) {
                            mediaStream.getTracks().forEach(t => t.stop());
                            return;
                        }
                        
                        videoEl.srcObject = mediaStream;
                        await videoEl.play().catch(() => {});

                        const scanFrame = async () => {
                            if (!isSubscribed || isProcessingScan) return;
                            if (videoEl && videoEl.readyState >= 2) {
                                try {
                                    const barcodes = await detector.detect(videoEl);
                                    if (barcodes && barcodes.length > 0 && !isProcessingScan) {
                                        const rawValue = barcodes[0].rawValue;
                                        if (rawValue) {
                                            handleScanResult(rawValue);
                                            return;
                                        }
                                    }
                                } catch (e) {
                                    // Ignore individual frame errors
                                }
                            }
                            if (isSubscribed && !isProcessingScan) {
                                animFrameId = requestAnimationFrame(scanFrame);
                            }
                        };

                        scanFrame();
                        return;
                    } catch (nativeErr) {
                        console.log("Native BarcodeDetector fallback to ZXing:", nativeErr);
                        if (mediaStream) {
                            mediaStream.getTracks().forEach(t => t.stop());
                            mediaStream = null;
                        }
                    }
                }

                // Engine 2: Optimized ZXing Browser QRCodeReader (Fallback)
                const { BrowserQRCodeReader } = await import('@zxing/browser');
                const codeReader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 20 });
                
                zxingControls = await codeReader.decodeFromConstraints(
                    constraints,
                    videoEl,
                    (result, error, controls) => {
                        if (result && !isProcessingScan && isSubscribed) {
                            const text = result.getText();
                            if (text) {
                                handleScanResult(text);
                            }
                        }
                    }
                );
                qrScannerInstanceRef.current = zxingControls;

            } catch (err) {
                console.error("QR Scanner initialization failed:", err);
                toast.error("Could not start camera. Please check permissions.");
            }
        };

        // Small delay to ensure DOM element video is rendered
        const timer = setTimeout(() => {
            initScanner();
        }, 50);

        return () => {
            clearTimeout(timer);
            stopCamera();
        };
    }, [showQrScanner]);


    const [handleHostBattle, isHosting] = useAction(async () => {
        setShowHostModal(false);
        const res = await startMatchmakingAction(hostConfig);
        if (res.success) {
            setRoomId(res.roomId);
            toast.success("Matchmaking Battle Room Created! Waiting for competitors...");
        }
    });

    const [handleJoinRoom, isJoiningRoom] = useAction(async (targetRoomId) => {
        const res = await joinRoomAction(targetRoomId);
        if (res.success) {
            setRoomId(targetRoomId);
            toast.info("Entering Arena Room...");
        }
    });

    const [handleSpectateRoom, isSpectating] = useAction(async (targetRoomId) => {
        const res = await joinSpectateAction(targetRoomId);
        if (res.success) {
            setRoomId(targetRoomId);
            toast.info("Spectating live battle...");
        }
    });

    const [handleLeaveLobby, isLeavingLobby] = useAction(async () => {
        if (!roomId) return;
        try {
            const res = await leaveRoomAction(roomId);
            if (res?.roomCancelled) {
                toast.info("You left the lobby, so the room was cancelled.");
            } else if (res?.forfeited) {
                toast.info("You left the live battle.");
            } else {
                toast.info("You left the lobby.");
            }
        } catch (e) {
            toast.error(e.message || "Failed to leave lobby.");
        }
        setRoomId(null);
        setRoomState(null);
        refresh();
    });

    const [handleCancelRoom, isCancelling] = useAction(async () => {
        if (!roomId) return;
        await cancelRoomAction(roomId);
        toast.info("Removed matchmaking request.");
        setRoomId(null);
        setRoomState(null);
        refresh();
    });

    // 5. Answer Submission Flow
    const handleAnswerSubmit = async () => {
        if (!roomState || isSubmitting) return;

        const pIdx =
            typeof roomState.myCurrQuestionIndex === "number"
                ? roomState.myCurrQuestionIndex
                : 0;
        const currentQ = roomState.questions[pIdx];
        if (!currentQ) return;

        let ans = selectedAnswer;
        if (currentQ.type === "Typing" || currentQ.type === "Math" || currentQ.type === "Coding") {
            ans = typingAnswer;
            if (!ans.trim()) {
                toast.error("Please enter a response.");
                return;
            }
        } else {
            if (!ans) {
                toast.error("Choose an option.");
                return;
            }
        }

        setIsSubmitting(true);
        const payload = {
            roomId,
            questionIndex: pIdx,
            answerText: ans,
        };

        // Optimistically update the UI to instantly move to the next question
        const totalQuestions = roomState.questionCount || roomState.questions?.length || 5;
        const nextIdx = pIdx + 1 >= totalQuestions ? pIdx : pIdx + 1;
        setRoomState((prev) =>
            prev ? { ...prev, myCurrQuestionIndex: nextIdx, hasAnsweredMyCurrent: true } : prev);

        setSelectedAnswer("");
        setTypingAnswer("");

        try {
            const res = await submitMultiplayerAnswerAction(payload);
            if (res.success) {
                if (res.isCorrect) {
                    toast.success(`Correct! +${res.pointsEarned} Points (Speed bonus included)`);
                } else {
                    toast.error("Incorrect response submitted! Keep pacing.");
                }
            }
        } catch (err) {
            toast.error(err.message || "Answer submission failed.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Filters listings
    const filteredArenas = arenas.filter((a) => {
        const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase()) ||
            a.description.toLowerCase().includes(search.toLowerCase());
        const matchesCat = catFilter === "all" || a.categoryName.toLowerCase() === catFilter.toLowerCase();
        const matchesDiff = diffFilter === "all" || a.difficulty.toLowerCase() === diffFilter.toLowerCase();
        return matchesSearch && matchesCat && matchesDiff;
    });

    if (loading) return null;

    return (
        <div className="space-y-8 min-h-[85vh] relative">
            {/* Reconnection Status indicator */}
            {connStatus === "reconnecting" && (
                <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-amber-500/90 border border-amber-600 outline outline-amber-500/20 text-white font-bold px-4 py-2 rounded-2xl text-xs shadow-2xl animate-pulse">
                    <WifiOff className="w-4 h-4" /> Reconnecting to Battle Engine...
                </div>
            )}


            {/* LOBBY VIEW */}
            {!roomId && (
                <div className="space-y-6">
                    {/* Header Stats */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between bg-white/2 border border-white/5 p-6 rounded-3xl gap-4">
                        <div>
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-cyan-500/10 rounded-2xl border border-cyan-500/20 text-cyan-400">
                                    <Swords className="w-6 h-6" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-black text-white flex items-center gap-2 select-none">
                                        Multiplayer Arena <span className="text-xs bg-cyan-500/20 text-cyan-400 font-bold px-2 py-0.5 rounded-full">v1.2</span>
                                    </h1>
                                    <p className="text-xs text-gray-400">Battle against global coders in real time question rooms.</p>
                                </div>
                            </div>
                        </div>

                      
                    </div>

                    {/* Search controls */}
                    <div className="flex flex-col sm:flex-row gap-4 bg-white/2 p-4 rounded-3xl border border-white/5">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Lookup active battle templates..."
                                className="w-full pl-10 pr-4 py-3 bg-[#070b13] border border-white/5 rounded-2xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2.5">
                            <select
                                aria-label="Realm selector"
                                value={catFilter}
                                onChange={(e) => setCatFilter(e.target.value)}
                                className="px-4 py-3 bg-[#070b13] border border-white/5 text-xs text-gray-300 rounded-2xl outline-none focus:border-cyan-500"
                            >
                                <option value="all">All Realms</option>
                                <option value="coding">Coding</option>
                                <option value="mathematics">Mathematics</option>
                                <option value="logical reasoning">Logical Reasoning</option>
                                <option value="puzzles">Puzzles</option>
                                <option value="aptitude">Aptitude</option>
                                <option value="english grammar">English Grammar</option>
                            </select>
                            <select
                                aria-label="Difficulty selector"
                                value={diffFilter}
                                onChange={(e) => setDiffFilter(e.target.value)}
                                className="px-4 py-3 bg-[#070b13] border border-white/5 text-xs text-gray-300 rounded-2xl outline-none focus:border-cyan-500"
                            >
                                <option value="all">All Levels</option>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                                <option value="expert">Expert</option>
                                <option value="insane">Insane</option>
                            </select>
                        </div>
                    </div>

                    {/* Navigation tabs */}
                    <div className="border-b border-white/5 flex gap-6 select-none">
                        <button
                            onClick={() => setActiveTab("arenas")}
                            className={cn(
                                "pb-3.5 text-xs uppercase font-extrabold tracking-wider transition-colors relative",
                                activeTab === "arenas" ? "text-cyan-400" : "text-gray-500 hover:text-white"
                            )}
                        >
                            Global Battles
                            {activeTab === "arenas" && (
                                <motion.div layoutId="tabLine" className="absolute bottom-0 inset-x-0 h-0.5 bg-cyan-500" />
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab("requests")}
                            className={cn(
                                "pb-3.5 text-xs uppercase font-extrabold tracking-wider transition-colors relative flex items-center gap-1.5",
                                activeTab === "requests" ? "text-cyan-400" : "text-gray-500 hover:text-white"
                            )}
                        >
                            Join Live Battle Requests
                            {waitingRooms.length > 0 && (
                                <span className="bg-red-500 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-full">
                                    {waitingRooms.length}
                                </span>
                            )}
                            {activeTab === "requests" && (
                                <motion.div layoutId="tabLine" className="absolute bottom-0 inset-x-0 h-0.5 bg-cyan-500" />
                            )}
                        </button>
                    </div>

                    {/* Tab content */}
                    <AnimatePresence mode="wait">
                        {activeTab === "arenas" ? (
                            <motion.div
                                key="arenas"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                            >
                                {filteredArenas.map((arena) => (
                                    <div
                                        key={arena.id}
                                        className="glass border border-white/5 p-6 rounded-3xl flex flex-col justify-between hover:border-cyan-500/20 hover:shadow-2xl hover:shadow-cyan-500/2 transition-all group relative"
                                    >
                                        <div>
                                            <div className="flex justify-between items-start mb-4">
                                                <span className="text-[10px] font-black bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                                    {arena.categoryName}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "text-[10px] font-black border px-2.5 py-1 rounded-lg uppercase tracking-wider",
                                                        arena.difficulty === "insane"
                                                            ? "bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-400"
                                                            : arena.difficulty === "expert"
                                                                ? "bg-purple-500/10 border-purple-500/20 text-purple-400"
                                                                : arena.difficulty === "hard"
                                                                    ? "bg-red-500/10 border-red-500/20 text-red-400"
                                                                    : arena.difficulty === "medium"
                                                                        ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                                                                        : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                                                    )}
                                                >
                                                    {arena.difficulty}
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-black text-white group-hover:text-cyan-400 transition-colors">
                                                {arena.title}
                                            </h3>
                                            <p className="text-xs text-gray-400 mt-2 line-clamp-3 leading-relaxed">
                                                {arena.description}
                                            </p>
                                        </div>

                                        <div className="border-t border-white/5 mt-6 pt-5 flex items-center justify-between">
                                            <div className="flex items-center gap-4 text-xs text-gray-400">
                                                <span className="flex items-center gap-1.5">
                                                    <Users className="w-4 h-4 text-cyan-400" />
                                                    {arena.members} Players
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <Clock className="w-4 h-4 text-cyan-400" />
                                                    {arena.duration}s
                                                </span>
                                            </div>
                                             <button
                                                disabled={startingArenaId === arena.id}
                                                onClick={() => openArenaPick(arena)}
                                                className="bg-cyan-600/10 border border-cyan-500/20 hover:bg-cyan-500 hover:text-white hover:border-transparent text-cyan-400 text-[10px] font-black uppercase tracking-wider px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 disabled:opacity-50"
                                            >
                                                {startingArenaId === arena.id ? (
                                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                                ) : (
                                                    <Play className="w-3 h-3" />
                                                )}
                                                Start Arena
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        ) : (
                            <motion.div
                                key="requests"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="space-y-5"
                            >
                                {/* Scan QR Code button */}
                                <div className="flex justify-end">
                                    <button
                                        id="scan-qr-btn"
                                        onClick={openQrScanner}
                                        className="flex items-center gap-2 bg-emerald-600/10 border border-emerald-500/20 hover:bg-emerald-500 hover:border-transparent text-emerald-400 hover:text-white text-[10px] font-black uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h6v6H3V3zm0 12h6v6H3v-6zm12-12h6v6h-6V3zm-3 12h3v3h-3v-3zm3 0h3v3h-3v-3zm0 3h3v3h-3v-3zm-3 3h3v3h-3v-3zm3 0h3v3h-3v-3z" />
                                        </svg>
                                        Scan QR Code to Join
                                    </button>
                                </div>

                                {waitingRooms.length === 0 ? (
                                    <div className="glass border border-white/5 p-12 rounded-3xl text-center">
                                        <HelpCircle className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                                        <h3 className="font-extrabold text-sm text-gray-400">No battle requests online</h3>
                                        <p className="text-xs text-gray-500 mt-1">Host your own lobby or scan a QR code to join a private match!</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {waitingRooms.map((req) => (
                                            <div
                                                key={req.id}
                                                className="glass border border-white/5 p-5 rounded-2xl hover:border-cyan-500/20 transition-all group"
                                            >
                                                <div className="flex items-start gap-3.5">
                                                    {req.hostAvatar ? (
                                                        <img src={req.hostAvatar} alt={req.hostName} className="w-11 h-11 rounded-full border border-cyan-500/20 shrink-0" />
                                                    ) : (
                                                        <div className="w-11 h-11 rounded-full bg-cyan-600/10 border border-cyan-500/20 flex items-center justify-center text-sm font-black text-cyan-400 shrink-0">
                                                            {req.hostName.slice(0, 2).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-extrabold text-sm text-white flex flex-wrap items-center gap-2">
                                                            {req.categoryName} Room
                                                            {req.isFriendly ? (
                                                                <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-black">
                                                                    Friendly
                                                                </span>
                                                            ) : (
                                                                <span className="text-[9px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-black">
                                                                    Open World
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-gray-400 mt-0.5">
                                                            Host: <span className="text-cyan-400 font-semibold">@{req.hostName}</span> • <span className="capitalize">{req.difficulty}</span>
                                                        </div>
                                                        <div className="mt-3 flex items-center justify-between">
                                                            <div className="flex items-center gap-1.5">
                                                                {Array.from({ length: req.membersLimit }).map((_, i) => (
                                                                    <div
                                                                        key={i}
                                                                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                                                            i < req.currentJoined
                                                                                ? 'bg-cyan-500/30 border-cyan-500'
                                                                                : 'bg-white/5 border-white/10'
                                                                        }`}
                                                                    >
                                                                        {i < req.currentJoined && <div className="w-2 h-2 rounded-full bg-cyan-400" />}
                                                                    </div>
                                                                ))}
                                                                <span className="text-[10px] text-gray-400 ml-1">{req.currentJoined}/{req.membersLimit} joined</span>
                                                            </div>
                                                            <button
                                                                onClick={() => handleJoinRoom(req.id)}
                                                                disabled={req.currentJoined >= req.membersLimit || isJoiningRoom}
                                                                className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-[10px] uppercase tracking-wider py-2 px-4 rounded-xl flex items-center gap-1.5 shadow-lg transition-all"
                                                            >
                                                                {isJoiningRoom ? <Loader2 className="w-3 h-3 animate-spin" /> : req.currentJoined >= req.membersLimit ? 'Full' : <><LogIn className="w-3 h-3" /> Join</>}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* ═══════════════════════════════════════════════════════════
                 ARENA MODE SELECTION MODAL (Open World / Friendly Challenge)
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
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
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
                                    <p className="text-xs text-gray-400">{arenaPickModal.members} Players • {arenaPickModal.categoryName} • {arenaPickModal.difficulty}</p>
                                </div>
                            </div>
                        </div>

                        {/* Step: Pick Mode */}
                        {friendlyChallengeStep === 'pick' && (
                            <div className="p-6 space-y-4">
                                <p className="text-xs text-gray-400 text-center font-semibold uppercase tracking-widest">Choose your challenge mode</p>

                                {/* Open World */}
                                <button
                                    id="open-world-btn"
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
                                    <Play className="w-4 h-4 text-blue-400 ml-auto shrink-0" />
                                </button>

                                {/* Friendly Challenge */}
                                <button
                                    id="friendly-challenge-btn"
                                    onClick={() => setFriendlyChallengeStep('friendly')}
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
                        {friendlyChallengeStep === 'friendly' && (
                            <div className="p-6 space-y-4">
                                <button onClick={() => setFriendlyChallengeStep('pick')} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors mb-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                                    Back
                                </button>
                                <p className="text-xs text-gray-400 text-center font-semibold uppercase tracking-widest">Friendly Challenge — Pick Method</p>

                                {/* QR Code */}
                                <button
                                    id="qr-lobby-btn"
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
                                    id="invite-friends-btn"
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
                        {friendlyChallengeStep === 'qr' && qrRoomId && (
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
                                    onClick={closeArenaPickModal}
                                    className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-2xl text-sm transition-all"
                                >
                                    Go to Waiting Room
                                </button>
                            </div>
                        )}

                        {/* Step: Invitations — Friend List */}
                        {friendlyChallengeStep === 'invites' && (
                            <div className="p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <button onClick={() => setFriendlyChallengeStep('friendly')} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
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
                                    id="send-invites-btn"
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
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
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
                                    id="qr-scanner-region"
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

            {/* GAME ROOM: WAITING ROOM STATE */}
            {roomId && roomState && roomState.status === "waiting" && (
                <div className="max-w-2xl mx-auto glass border border-white/5 rounded-3xl p-8 space-y-6 shadow-2xl relative">
                    <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-cyan-500 to-indigo-500 rounded-t-3xl" />

                    {/* Lobby Metadata */}
                    <div className="text-center space-y-2">
                        <Swords className="w-12 h-12 text-cyan-500 mx-auto animate-pulse" />
                        <h2 className="text-2xl font-black text-white">Matchmaking Waiting Room</h2>
                        <p className="text-xs text-gray-400">
                            Host: <span className="font-semibold text-cyan-400">@{roomState.players[0]?.username}</span> • Category: {roomState.categoryName} • Difficulty: {roomState.difficulty}
                        </p>
                    </div>

                    {/* Players Grid */}
                    <div className="bg-[#070b13] p-5 rounded-2xl border border-white/5 space-y-3.5">
                        <h3 className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">
                            Connected Combatants ({roomState.players.length} / {roomState.membersLimit})
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {roomState.players.map((p) => (
                                <div key={p.id} className="bg-white/2 border border-white/5 p-3 rounded-xl flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        {p.avatarUrl ? (
                                            <img src={p.avatarUrl} alt={p.username} className="w-8 h-8 rounded-full border border-white/5" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-xs font-black text-cyan-400">
                                                {p.username.slice(0, 2).toUpperCase()}
                                            </div>
                                        )}
                                        <span className="text-xs font-bold text-white">@{p.username}</span>
                                    </div>
                                    <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded uppercase font-black tracking-widest">
                                        Ready
                                    </span>
                                </div>
                            ))}
                            {Array.from({ length: Math.max(0, roomState.membersLimit - roomState.players.length) }).map((_, i) => (
                                <div key={i} className="bg-white/1 border border-dashed border-white/5 p-3 rounded-xl flex items-center justify-between opacity-50">
                                    <span className="text-xs text-gray-500 italic">Searching for competitor...</span>
                                    <span className="text-[9px] bg-gray-500/10 border border-gray-500/20 text-gray-400 px-2 py-0.5 rounded uppercase font-black tracking-widest">
                                        Pending
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[#070b13] border border-white/5 p-4 rounded-xl text-center text-xs text-gray-450 leading-relaxed max-w-md mx-auto">
                        💡 <strong className="text-white">Quick Tip:</strong> Speed matters! You get +10 points for a correct answer, and up to +10 bonus points based on how fast you answer.
                    </div>

                    <div className="pt-4 flex gap-4 select-none">
                        <button
                            onClick={handleLeaveLobby}
                            disabled={isLeavingLobby}
                            className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white rounded-2xl text-xs font-extrabold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isLeavingLobby ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                            Leave Lobby
                        </button>
                        {roomState.isSpectator && (
                            <button
                                onClick={() => {
                                    setRoomId(null);
                                    setRoomState(null);
                                    refresh();
                                }}
                                className="flex-1 py-3.5 bg-white/10 border border-white/10 text-white rounded-2xl text-xs font-extrabold transition-all"
                            >
                                Exit Spectating
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* GAME ROOM: COUNTDOWN STATE */}
            {roomId && roomState && roomState.status === "countdown" && (
                <div className="fixed inset-0 z-50 bg-[#040810] flex flex-col items-center justify-center space-y-6">
                    <div className="text-center max-w-sm space-y-2">
                        <h3 className="text-xs uppercase font-extrabold tracking-widest text-cyan-400">Match Arena Ready</h3>
                        <h2 className="text-lg font-black text-white">Grid loaded, spawning combatants...</h2>
                    </div>

                    <motion.div
                        key={roomState.timeLeft}
                        initial={{ scale: 0.2, opacity: 0 }}
                        animate={{ scale: 1.2, opacity: 1 }}
                        exit={{ scale: 2, opacity: 0 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="text-8xl font-black text-cyan-500 select-none shadow-glow"
                    >
                        {roomState.timeLeft > 0 ? roomState.timeLeft : "START!"}
                    </motion.div>

                    <span className="text-[10px] uppercase font-bold text-gray-500 animate-pulse tracking-widest pt-8">
                        Starting synchronized match
                    </span>
                </div>
            )}

            {/* GAME ROOM: LIVE PLAYING STATE */}
            {roomId && roomState && roomState.status === "live" && (
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    {/* ★ PER-PLAYER QUESTION INDEX (NOT global room index)
                        Fast players advance themselves; slower players catch up at their own pace. */}
                    {(() => {
                        const myQ =
                            typeof roomState.myCurrQuestionIndex === "number"
                                ? roomState.myCurrQuestionIndex
                                : 0;
                        const question = roomState.questions[myQ];
                        const myIdToFind = roomState.userId;
                        const me = roomState.players.find(
                            (p) => p.userId === myIdToFind
                        );
                        const meAnswers = Array.isArray(me?.answers) ? me.answers : [];
                        // Lock inputs if THIS PLAYER already answered THEIR current question
                        // (uses per-player hasAnsweredMyCurrent + fallback to that player's answers[])
                        const myAnsweredThisOne =
                            roomState.hasAnsweredMyCurrent ||
                            meAnswers.some(
                                (a) => a.questionIndex === myQ
                            );
                        const answeredDisabled =
                            myAnsweredThisOne ||
                            roomState.isSpectator ||
                            (me?.status || "") === "finished";

                    return (
                    <>
                    {/* Main Question Panel */}
                    <div className="lg:col-span-2 glass border border-white/5 p-6 sm:p-8 rounded-3xl space-y-8 min-h-[50vh] flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-1 bg-cyan-500" />

                        {/* Top Question Header */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center pb-4 border-b border-white/5">
                                <div>
                                    <h3 className="font-black text-white text-base">
                                        Question {myQ + 1} of {roomState.questionCount}
                                    </h3>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Realm: {roomState.categoryName} • Difficulty: {roomState.difficulty}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    {/* Timer UI Element */}
                                    <div className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 px-3.5 py-1.5 rounded-xl font-black text-xs">
                                        <Clock className="w-4 h-4 animate-spin" />
                                        <span>{roomState.myTimeLeft ?? roomState.timeLeft}s</span>
                                    </div>
                                </div>
                            </div>

                            {/* Question Text */}
                            {question && (
                                <div className="space-y-6">
                                    <h2 className="text-lg font-black text-white leading-relaxed">
                                        {question.question}
                                    </h2>

                                    {/* Render Question Inputs depending on type */}
                                    {question.type === "MCQ" ? (
                                        <div className="grid grid-cols-1 gap-3">
                                            {(question.options || []).map((opt) => {
                                                return (
                                                    <button
                                                        key={opt}
                                                        disabled={answeredDisabled}
                                                        onClick={() => setSelectedAnswer(opt)}
                                                        className={cn(
                                                            "p-4 rounded-2xl text-left text-xs font-semibold border transition-all duration-200",
                                                            selectedAnswer === opt
                                                                ? "bg-cyan-600 border-cyan-505 text-white shadow-xl shadow-cyan-500/10"
                                                                : "bg-[#070b13] border-white/5 text-gray-300 hover:border-cyan-500/25",
                                                            answeredDisabled && "opacity-60 cursor-not-allowed"
                                                        )}
                                                    >
                                                        {opt}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <label htmlFor="text-response" className="text-xs font-bold text-gray-400 uppercase tracking-wide">Enter response:</label>
                                            <input
                                                id="text-response"
                                                type="text"
                                                disabled={answeredDisabled}
                                                placeholder="Type answer here..."
                                                className="w-full bg-[#070b13] border border-white/5 rounded-2xl py-4 px-5 text-sm text-black focus:outline-none focus:border-cyan-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                                value={typingAnswer}
                                                onChange={(e) => setTypingAnswer(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") handleAnswerSubmit();
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Bottom Actions */}
                        <div className="border-t border-white/5 mt-8 pt-6 flex gap-4 select-none">
                            <button
                                onClick={async () => {
                                    if (roomId) {
                                        try {
                                            await forfeitMatchAction(roomId);
                                        } catch (e) {
                                            console.error("Forfeit failed", e);
                                        }
                                    }
                                    setRoomId(null);
                                    setRoomState(null);
                                    refresh();
                                }}
                                className="py-3 px-5 border border-white/5 hover:bg-red-500/10 hover:text-red-400 text-gray-400 text-xs font-bold rounded-2xl transition-all"
                            >
                                Forfeit Match
                            </button>

                            <button
                                onClick={handleAnswerSubmit}
                                disabled={roomState.isSpectator || isSubmitting}
                                className="flex-1 py-3.5 bg-linear-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50"
                            >
                                {isSubmitting ? "Submitting..." : "Submit Answer"}
                            </button>
                        </div>
                    </div>

                    {/* Live Standings Panel */}
                    <div className="space-y-6">
                        <div className="glass border border-white/5 p-6 rounded-3xl space-y-4">
                            <h3 className="text-xs uppercase font-extrabold text-gray-450 tracking-wider flex items-center justify-between">
                                <span>Live Scoreboard</span>
                                {roomState.isSpectator && (
                                    <span className="text-[10px] bg-indigo-550/10 border border-indigo-500/30 text-indigo-400 px-2 py-0.5 rounded uppercase font-black">
                                        Spectating
                                    </span>
                                )}
                            </h3>
                            <div className="space-y-3">
                                {roomState.players
                                    .sort((a, b) => b.score - a.score)
                                    .map((p, index) => {
                                        const isDisconnected = p.status === "disconnected";
                                        return (
                                            <div
                                                key={p.id}
                                                className={cn(
                                                    "flex items-center justify-between p-3.5 rounded-2xl border transition-all",
                                                    p.username === roomState.players.find((d) => d.userId === roomState.userId)?.username
                                                        ? "bg-cyan-500/5 border-cyan-500/20"
                                                        : "bg-[#070b13] border-white/5"
                                                )}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs font-black text-gray-500">#{index + 1}</span>
                                                    {p.avatarUrl ? (
                                                        <img src={p.avatarUrl} alt={p.username} className="w-8 h-8 rounded-full border border-white/5" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-xs font-black text-cyan-400">
                                                            {p.username.slice(0, 2).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                                            @{p.username}
                                                            {isDisconnected && (
                                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                                                            )}
                                                        </div>
                                                        <span className="text-[9px] text-gray-500">
                                                            {isDisconnected ? "Disconnected" : p.status === "finished" ? "Finished" : "Answering..."}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <span className={cn(
                                                        "w-2 h-2 rounded-full",
                                                        p.hasAnsweredCurrent ? "bg-emerald-500" : "bg-gray-600"
                                                    )} />
                                                    <span className="text-xs font-extrabold text-white">{p.score} score</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    </div>
                    </>
                    );
                    })()}
                </div>
            )}

            {/* GAME ROOM: COMPLETED OR RESULT STATE */}
            {roomId && roomState && roomState.status === "completed" && (
                <div className="max-w-2xl mx-auto glass border border-white/10 p-8 rounded-3xl space-y-8 text-center shadow-2xl relative overflow-hidden">
                    {/* Confetti if player is winner */}
                    <GoldConfetti />
                    <div className="absolute top-0 inset-x-0 h-1.5 bg-linear-to-r from-yellow-500 to-amber-500" />

                    {/* Victory Icon details */}
                    <div className="space-y-3">
                        <Trophy className="w-16 h-16 text-amber-500  mx-auto filter drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]" />
                        <h2 className="text-3xl font-black text-white italic">BATTLE COMPLETION</h2>
                        <p className="text-xs text-cyan-400 tracking-wide font-bold uppercase">Standings & Scores Validated</p>
                    </div>

                    {/* Podium lists */}
                    <div className="bg-[#070b13] border border-white/5 p-6 rounded-2xl space-y-4">
                        <h3 className="text-xs uppercase font-extrabold text-gray-450 tracking-wider text-left border-b border-white/5 pb-2">Standings scoreboard</h3>
                        <div className="space-y-3">
                            {roomState.players
                                .sort((a, b) => {
                                    if (b.score !== a.score) return b.score - a.score;
                                    const aAns = Array.isArray(a.answers) ? a.answers : [];
                                    const bAns = Array.isArray(b.answers) ? b.answers : [];
                                    const aTime = aAns.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
                                    const bTime = bAns.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
                                    return aTime - bTime;
                                })
                                .map((p, index) => {
                                    const pAns = Array.isArray(p.answers) ? p.answers : [];
                                    const totalTime = pAns.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
                                    const correctCount = pAns.filter((a) => a.isCorrect).length;
                                    return (
                                        <div
                                            key={p.id}
                                            className={cn(
                                                "flex items-center justify-between p-3.5 rounded-xl border",
                                                index === 0 ? "bg-amber-500/5 border-amber-500/20" : "bg-white/1 border-white/5"
                                            )}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className={cn(
                                                    "w-6 h-6 flex items-center justify-center text-xs font-black rounded-lg",
                                                    index === 0 ? "bg-amber-500 text-black" : index === 1 ? "bg-gray-400 text-black" : "bg-gray-700 text-white"
                                                )}>
                                                    {index + 1}
                                                </span>
                                                <div>
                                                    <span className="text-xs font-bold text-white">@{p.username}</span>
                                                    <div className="text-[10px] text-gray-500">
                                                        Accuracy: {Math.round((correctCount / roomState.questionCount) * 100) || 0}% • Total: {totalTime}s
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <div className="text-xs font-black text-white">{p.score} pts</div>
                                                <span className="text-[9px] uppercase font-black tracking-widest text-[#f59e0b]">
                                                    {index === 0 ? "Winner" : "Finished"}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>

                    <div className="bg-[#070b13] border border-white/5 p-4 rounded-xl text-center text-xs text-gray-400">
                        📊 Warrior Points adjusted dynamically on the leaderboard. Friendly games do not adjust rank points.
                    </div>

                    <button
                        onClick={() => {
                            setRoomId(null);
                            setRoomState(null);
                            refresh();
                        }}
                        className="w-full py-4 bg-cyan-650 hover:bg-cyan-600 text-white font-extrabold uppercase text-xs tracking-wider rounded-2xl shadow-xl transition-all select-none"
                    >
                        Return to Arena Lobby
                    </button>
                </div>
            )}

            {/* CREATE MULTIPLAYER LOBBY CONFIG MODAL */}
            {showHostModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="max-w-md w-full glass border border-white/10 p-6 sm:p-8 rounded-3xl space-y-6 shadow-2xl relative"
                    >
                        <div className="absolute top-0 inset-x-0 h-1 bg-cyan-500 rounded-t-3xl" />
                        <button
                            onClick={() => setShowHostModal(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-white"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="space-y-1">
                            <h2 className="text-xl font-black text-white flex items-center gap-2">
                                <Sliders className="w-5 h-5 text-cyan-400" /> Host Custom Battle Room
                            </h2>
                            <p className="text-xs text-gray-400">Modify limits and settings of your matchmaking slot.</p>
                        </div>

                        <div className="space-y-4">
                            {/* Category */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Realm / Category</label>
                                <select
                                    aria-label="Category type"
                                    value={hostConfig.categoryName}
                                    onChange={(e) => setHostConfig((c) => ({ ...c, categoryName: e.target.value }))}
                                    className="w-full px-4 py-3 bg-[#070b13] border border-white/5 text-xs text-white rounded-xl outline-none"
                                >
                                    <option value="Coding">Coding</option>
                                    <option value="Mathematics">Mathematics</option>
                                    <option value="English Grammar">English Grammar</option>
                                    <option value="Aptitude">Aptitude</option>
                                    <option value="Logical Reasoning">Logical Reasoning</option>
                                    <option value="Puzzles">Puzzles</option>
                                </select>
                            </div>

                            {/* Difficulty */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Difficulty Level</label>
                                <select
                                    aria-label="Difficulty setting"
                                    value={hostConfig.difficulty}
                                    onChange={(e) => setHostConfig((c) => ({ ...c, difficulty: e.target.value }))}
                                    className="w-full px-4 py-3 bg-[#070b13] border border-white/5 text-xs text-white rounded-xl outline-none"
                                >
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                    <option value="expert">Expert</option>
                                    <option value="insane">Insane</option>
                                </select>
                            </div>

                            {/* Size */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Players Required</label>
                                <select
                                    aria-label="Battle group size"
                                    value={hostConfig.membersLimit}
                                    onChange={(e) => setHostConfig((c) => ({ ...c, membersLimit: parseInt(e.target.value, 10) }))}
                                    className="w-full px-4 py-3 bg-[#070b13] border border-white/5 text-xs text-white rounded-xl outline-none"
                                >
                                    <option value="2">2 Players (1v1)</option>
                                    <option value="3">3 Players (1v1v1)</option>
                                    <option value="4">4 Players (Squad Blitz)</option>
                                </select>
                            </div>

                            {/* Friendly game toggle */}
                            <div className="flex items-center justify-between bg-white/1 border border-white/5 p-4 rounded-xl">
                                <div>
                                    <div className="text-xs font-bold text-white">Friendly Custom Match</div>
                                    <div className="text-[10px] text-gray-400">Skip Warrior Points distribution and rank updates.</div>
                                </div>
                                <input
                                    aria-label="Friendly matchmaking room toggle"
                                    type="checkbox"
                                    checked={hostConfig.isFriendly}
                                    onChange={(e) => setHostConfig((c) => ({ ...c, isFriendly: e.target.checked }))}
                                    className="w-4 h-4 text-cyan-600 bg-black border-white/10 rounded focus:ring-cyan-500"
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleHostBattle}
                            disabled={isHosting}
                            className="w-full py-4 bg-linear-to-r from-cyan-600 to-indigo-650 hover:from-cyan-500 hover:to-indigo-600 text-white font-extrabold uppercase text-xs tracking-wider rounded-2xl shadow-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isHosting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            Host Matchmaking Slot
                        </button>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
