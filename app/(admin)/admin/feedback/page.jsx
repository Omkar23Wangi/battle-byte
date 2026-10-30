"use client";

import { useState, useEffect } from "react";
import { MessageSquare, AlertTriangle, Reply, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AdminHeader from "@/components/admin/AdminHeader";
import DataTable from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { getAdminContacts, getAdminReports, resolveReport } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";
import { cn } from "@/lib/utils";

export default function FeedbackPage() {
    const [tab, setTab] = useState("feedback");
    const [feedbackData, setFeedbackData] = useState([]);
    const [reportsData, setReportsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [resolveId, setResolveId] = useState(null);

    const { startLoading, stopLoading } = useLoading();

    const load = async () => {
        setLoading(true);
        try {
            if (tab === "feedback") {
                const res = await getAdminContacts({ page });
                setFeedbackData(res.contacts || []);
                setTotalPages(res.totalPages || 1);
            } else {
                const res = await getAdminReports({ page });
                setReportsData(res.reports || []);
                setTotalPages(res.totalPages || 1);
            }
        } catch { toast.error("Failed to load data"); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        startLoading();
        load().finally(() => stopLoading());
    }, [tab, page]);

    const handleResolve = async () => {
        try { await resolveReport(resolveId); toast.success("Report resolved"); setResolveId(null); load(); }
        catch { toast.error("Failed to resolve report"); }
    };

    const feedbackColumns = [
        {
            key: "name", label: "Name",
            render: (v, row) => (
                <div>
                    <p className="text-sm font-medium text-white">{v}</p>
                    <p className="text-xs text-gray-400">{row.email}</p>
                </div>
            )
        },
        {
            key: "subject", label: "Subject",
            render: (v) => <p className="text-sm text-cyan-400 truncate max-w-37.5">{v}</p>
        },
        {
            key: "message", label: "Message",
            render: (v) => <p className="text-sm text-gray-300 max-w-sm truncate" title={v}>{v}</p>
        },
        {
            key: "createdAt", label: "Date",
            render: (v) => <span className="text-xs text-gray-400">{new Date(v).toLocaleDateString()}</span>
        },
        {
            key: "actions", label: "Actions",
            render: (_, row) => (
                <a href={`mailto:${row.email}`} className="p-1.5 hover:bg-blue-500/10 rounded-lg text-gray-500 hover:text-blue-400 transition-colors inline-block" title="Reply">
                    <Reply className="w-3.5 h-3.5" />
                </a>
            )
        }
    ];

    const reportColumns = [
        {
            key: "reason", label: "Reason",
            render: (v) => <p className="text-sm text-gray-300 max-w-xs truncate">{v}</p>
        },
        {
            key: "itemType", label: "Type",
            render: (v) => <span className="text-xs text-cyan-400 capitalize">{v || "general"}</span>
        },
        {
            key: "status", label: "Status",
            render: (v) => (
                <span className={cn("px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border",
                    v === "resolved" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                )}>{v}</span>
            )
        },
        {
            key: "createdAt", label: "Date",
            render: (v) => <span className="text-xs text-gray-400">{new Date(v).toLocaleDateString()}</span>
        },
        {
            key: "actions", label: "Actions",
            render: (_, row) => row.status !== "resolved" ? (
                <button onClick={() => setResolveId(row.id)} className="p-1.5 hover:bg-emerald-500/10 rounded-lg text-gray-500 hover:text-emerald-400 transition-colors" title="Mark Resolved">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                </button>
            ) : null
        }
    ];

    return (
        <div>
            <AdminHeader title="Feedback & Reports" subtitle="Review user feedback, friend reports, and contacts" />

            <div className="flex gap-1 mb-6 glass p-1 rounded-xl border border-white/5 w-fit">
                {[
                    { key: "feedback", label: "User Feedback", icon: MessageSquare },
                    { key: "reports", label: "Reports", icon: AlertTriangle },
                ].map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        onClick={() => { setTab(key); setPage(1); }}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                            tab === key ? "bg-cyan-600 text-white" : "text-gray-400 hover:text-white"
                        )}
                    >
                        <Icon className="w-4 h-4" /> {label}
                    </button>
                ))}
            </div>

            <DataTable
                columns={tab === "feedback" ? feedbackColumns : reportColumns}
                data={tab === "feedback" ? feedbackData : reportsData}
                loading={loading}
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                emptyMessage={tab === "feedback" ? "No user feedback received yet." : "No reports filed."}
            />

            <ConfirmDialog
                open={!!resolveId} onConfirm={handleResolve} onCancel={() => setResolveId(null)}
                title="Resolve Report" message="Mark this report as resolved? This will close the investigation." confirmLabel="Resolve"
            />
        </div>
    );
}
