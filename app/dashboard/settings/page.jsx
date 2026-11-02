"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Settings, User, Upload, Bell, Trash2, Loader2, Save, AlertTriangle } from "lucide-react";
import { updateUsernameAction, getNotificationPrefsAction, updateNotificationPrefsAction, updateAvatarAction, deleteAccountAction } from "@/actions/user";
import { useUser } from "@/hooks/useUser";
import { useUser as useClerkUser, useClerk } from "@clerk/nextjs";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { useRef } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { useLoading } from "@/context/LoadingContext";

const TABS = [
    { id: "profile", label: "Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "danger", label: "Danger Zone", icon: Trash2 },
];

export default function SettingsPage() {
    const { stopLoading } = useLoading();
    const [activeTab, setActiveTab] = useState("profile");
    const { user, refreshUser } = useUser();
    const { user: clerkUser } = useClerkUser();
    const [username, setUsername] = useState("");
    const [savingUsername, setSavingUsername] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const fileInputRef = useRef(null);
    const [notifPrefs, setNotifPrefs] = useState({
        emailNotifications: true,
        battleNotifications: true,
        friendNotifications: true,
        paymentNotifications: true,
        marketingEmails: false,
    });
    const [savingPrefs, setSavingPrefs] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState("");
    const { signOut } = useClerk();
    const [deletingAccount, setDeletingAccount] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    useEffect(() => {
        loadPrefs();
    }, []);

    useEffect(() => {
        if (user && !username) {
            setUsername(user.username || "");
        }
    }, [user]);

    const loadPrefs = async () => {
        try {
            const prefs = await getNotificationPrefsAction();
            setNotifPrefs(prefs);
        } catch (e) {
        } finally {
            stopLoading();
        }
    }

    const handleSaveUsername = async () => {
        if (!username.trim() || username.length < 3) {
            toast.error("Username must be at least 3 characters.");
            return;
        }
        setSavingUsername(true);
        try {
            await updateUsernameAction(username.trim());
            toast.success("Username updated successfully!");
            setUsername("");
        } catch (err) {
            toast.error(err.message || "Failed to update username");
        } finally {
            setSavingUsername(false);
        }
    };

    const handleSavePrefs = async () => {
        setSavingPrefs(true);
        try {
            await updateNotificationPrefsAction(notifPrefs);
            toast.success("Settings saved successfully!");
        } catch (e) {
            toast.error(e.message || "Failed to save settings");
        } finally {
            setSavingPrefs(false);
        }
    };

    const handleAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            toast.error("File size must be less than 2MB");
            return;
        }

        setUploadingAvatar(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("upload_preset", "battlebyte");
            formData.append("folder", "battlebyte");

            const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
            if (!cloudName) throw new Error("Cloudinary not configured");

            const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
                method: "POST",
                body: formData,
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error?.message || "Upload failed");

            await updateAvatarAction(data.secure_url);
            
            if (clerkUser) {
                try {
                    await clerkUser.setProfileImage({ file });
                } catch (clerkErr) {
                }
            }

            toast.success("Avatar updated successfully!");
            if (refreshUser) refreshUser();
        } catch (err) {
            toast.error(err.message || "Failed to upload avatar");
        } finally {
            setUploadingAvatar(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleDeleteAccount = async () => {
        if (deleteConfirm !== "DELETE MY ACCOUNT") {
            toast.error('Please type "DELETE MY ACCOUNT" to confirm.');
            return;
        }

        setDeletingAccount(true);
        try {
            await deleteAccountAction();
            toast.success("Your account has been deleted successfully.");
            setShowDeleteModal(false);
            if (signOut) {
                await signOut({ redirectUrl: "/" });
            } else {
                window.location.href = "/";
            }
        } catch (err) {
            toast.error(err.message || "Failed to delete account");
            setDeletingAccount(false);
            setShowDeleteModal(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto py-4">
            <div className="mb-8">
                <h1 className="text-3xl font-black text-white flex items-center gap-3">
                    <Settings className="w-7 h-7 text-[#17a6e2]" />
                    <span className="text-gradient-cyan">Settings</span>
                </h1>
                <p className="text-sm text-gray-300 mt-1">Manage your BattleByte account preferences</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-1 space-y-1.5">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                                className={cn("w-full text-left px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-all border",
                                    activeTab === tab.id
                                        ? "bg-[#08485e]/40 text-[#17a6e2] border-[#00a2a6]/40 shadow-lg shadow-[#00a2a6]/10 backdrop-blur-md"
                                        : "text-gray-400 hover:bg-[#08485e]/20 hover:text-white border-transparent"
                                )}>
                                <Icon className={cn("w-4 h-4 shrink-0", activeTab === tab.id ? "text-[#17a6e2]" : "text-gray-400")} />{tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="md:col-span-3 glass-form rounded-2xl border border-[#00a2a6]/30 p-6 sm:p-8 shadow-[0_16px_40px_rgba(0,0,0,0.8)]">
                    {activeTab === "profile" && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                            <h2 className="font-black text-white text-lg">Profile Settings</h2>

                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] block mb-2">Change Username</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input value={username} onChange={(e) => setUsername(e.target.value)}
                                        className="flex-1 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-400"
                                        placeholder="Enter new username (min 3 chars)" />
                                    <button onClick={handleSaveUsername} disabled={savingUsername}
                                        className={cn("px-5 py-3 bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(0,162,166,0.4)] transition-all hover:scale-[1.02]",
                                            savingUsername ? "opacity-60 cursor-not-allowed" : ""
                                        )}>
                                        {savingUsername ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" />Save</>}
                                    </button>
                                </div>
                                <p className="text-[10px] text-gray-400 mt-2">Your username is publicly visible on the leaderboard.</p>
                            </div>

                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-[#17a6e2] block mb-2">Profile Avatar</label>
                                <div className="flex items-center gap-4">
                                    {user?.avatarUrl ? (
                                        <img src={user.avatarUrl} alt="Avatar" className="w-16 h-16 rounded-2xl object-cover shadow-[0_0_15px_rgba(23,166,226,0.4)]" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-[#08485e] via-[#00a2a6] to-[#17a6e2] flex items-center justify-center font-black text-white text-xl shadow-[0_0_15px_rgba(23,166,226,0.4)]">
                                            {user?.username?.charAt(0)?.toUpperCase() || "W"}
                                        </div>
                                    )}
                                    <div>
                                        <input type="file" ref={fileInputRef} onChange={handleAvatarUpload} accept="image/png, image/jpeg, image/gif" className="hidden" />
                                        <button onClick={() => fileInputRef.current?.click()} disabled={uploadingAvatar} className="flex items-center gap-2 px-4 py-2.5 bg-[#08485e]/40 border border-[#00a2a6]/30 hover:bg-[#00a2a6]/20 text-white rounded-xl text-xs font-bold transition-all shadow-md disabled:opacity-50">
                                            {uploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[#17a6e2]" />}
                                            {uploadingAvatar ? "Uploading..." : "Upload New Avatar"}
                                        </button>
                                        <p className="text-[10px] text-gray-400 mt-1.5">PNG, JPG or GIF up to 2MB</p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === "notifications" && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                            <h2 className="font-black text-white text-lg">Notification Preferences</h2>
                            {[
                                { key: "emailNotifications", label: "Email Notifications", desc: "Receive important system updates via email" },
                                { key: "paymentNotifications", label: "Payment Confirmations", desc: "Email receipts after successful plan purchases" },
                                { key: "friendNotifications", label: "Friend Requests", desc: "Get notified when someone sends you a friend request" },
                                { key: "battleNotifications", label: "Battle Invitations", desc: "Get notified when you receive battle challenges" },
                                { key: "marketingEmails", label: "Marketing Emails", desc: "Updates on new features and promotions" },
                            ].map((pref) => (
                                <div key={pref.key} className="flex items-center justify-between p-4 bg-[#08485e]/20 border border-[#00a2a6]/20 rounded-xl backdrop-blur-md">
                                    <div>
                                        <div className="text-sm font-semibold text-white">{pref.label}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{pref.desc}</div>
                                    </div>
                                    <button onClick={() => setNotifPrefs((p) => ({ ...p, [pref.key]: !p[pref.key] }))}
                                        className={cn("relative w-11 h-6 rounded-full border transition-all duration-300 shrink-0",
                                            notifPrefs[pref.key] ? "bg-[#17a6e2] border-[#00a2a6] shadow-[0_0_10px_#17a6e2]" : "bg-[#08485e]/40 border-white/10"
                                        )}>
                                        <span className={cn("absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300",
                                            notifPrefs[pref.key] ? "translate-x-5" : ""
                                        )} />
                                    </button>
                                </div>
                            ))}
                            <button disabled={savingPrefs} onClick={handleSavePrefs}
                                className="w-full h-12 bg-linear-to-r from-[#08485e] via-[#00a2a6] to-[#17a6e2] text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center shadow-[0_4px_25px_rgba(23,166,226,0.4)] hover:scale-[1.01]">
                                {savingPrefs ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save Preferences"}
                            </button>
                        </motion.div>
                    )}

                    {activeTab === "danger" && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                            <h2 className="font-black text-lg text-red-400 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5" />Danger Zone
                            </h2>
                            <div className="border border-red-500/30 bg-red-500/10 rounded-2xl p-5 backdrop-blur-md">
                                <h3 className="font-bold text-red-300 mb-1">Delete Account</h3>
                                <p className="text-xs text-gray-300 mb-4">This will permanently delete your account, battle history, progress, and all data. This cannot be undone.</p>
                                <div className="mb-3">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block mb-1.5">Type <span className="text-red-400 font-mono">DELETE MY ACCOUNT</span> to confirm</label>
                                    <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)}
                                        disabled={deletingAccount}
                                        className="w-full border border-red-500/30 focus:border-red-500 rounded-xl px-4 py-2.5 text-sm text-white bg-black/40 outline-none transition-colors"
                                        placeholder="DELETE MY ACCOUNT" />
                                </div>
                                <button
                                    disabled={deleteConfirm !== "DELETE MY ACCOUNT" || deletingAccount}
                                    onClick={() => setShowDeleteModal(true)}
                                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer">
                                    {deletingAccount ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    {deletingAccount ? "Deleting Account..." : "Delete Account Permanently"}
                                </button>
                            </div>

                            <ConfirmDialog
                                open={showDeleteModal}
                                onClose={() => !deletingAccount && setShowDeleteModal(false)}
                                onConfirm={handleDeleteAccount}
                                title="Delete Your Account Permanently?"
                                description="Are you sure you want to proceed? All your rankings, battle statistics, XP, and credits will be lost forever. This action cannot be reversed."
                                confirmLabel="Yes, Delete My Account"
                                cancelLabel="Cancel"
                                danger={true}
                                loading={deletingAccount}
                            />
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
}
