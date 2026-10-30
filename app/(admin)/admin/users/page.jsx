"use client";

import { useState, useEffect } from "react";
import { Eye, Edit2, Trash2, ShieldOff, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import AdminHeader from "@/components/admin/AdminHeader";
import DataTable from "@/components/admin/DataTable";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { getAdminUsers, updateUserRole, deleteUser } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";
import { cn } from "@/lib/utils";

const ROLE_STYLES = {
    admin: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    user: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

export default function UsersPage() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleteId, setDeleteId] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);

    const { startLoading, stopLoading } = useLoading();

    const load = async () => {
        setLoading(true);
        try {
            const res = await getAdminUsers({ page, search });
            setData(res.users || []);
            setTotalPages(res.totalPages || 1);
        } catch { toast.error("Failed to load users"); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        startLoading();
        load().finally(() => stopLoading());
    }, [page, search]);

    const handleRoleToggle = async (user) => {
        const newRole = user.role === "admin" ? "user" : "admin";
        setActionLoading(user.id);
        try {
            await updateUserRole(user.id, newRole);
            toast.success(`User role changed to ${newRole}`);
            load();
        } catch { toast.error("Failed to change role"); }
        finally { setActionLoading(null); }
    };

    const handleDelete = async () => {
        try {
            await deleteUser(deleteId);
            toast.success("User deleted successfully");
            setDeleteId(null);
            load();
        } catch { toast.error("Failed to delete user"); }
    };

    const columns = [
        {
            key: "user", label: "User", sortable: true,
            render: (_v, row) => {
                const displayName = row.displayName || row.username || row.email?.split('@')[0];
                const avatarUrl = row.avatarUrl || null;
                const initial = displayName?.charAt(0).toUpperCase() || 'U';
                return (
                    <div className="flex items-center gap-3">
                        {avatarUrl ? (
                            <img src={avatarUrl} alt={displayName} className="w-8 h-8 rounded-full object-cover" />
                        ) : (
                            <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
                                {initial}
                            </div>
                        )}
                        <div>
                            <div className="font-bold text-white text-sm">{displayName}</div>
                            <div className="text-[10px] text-gray-500">{row.email}</div>
                        </div>
                    </div>
                );
            }
        },
        {
            key: "createdAt", label: "Joined", sortable: true,
            render: (v) => <span className="text-xs text-gray-400">{new Date(v).toLocaleDateString()}</span>
        },
        {
            key: "actions", label: "Actions", sortable: false,
            render: (_v, row) => (
                <div className="flex items-center gap-1">
                    <button onClick={() => setDeleteId(row.id)} className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-500 hover:text-red-400 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            )
        },
    ];

    return (
        <div>
            <AdminHeader title="Users" subtitle="Manage all registered platform members" />
            <DataTable
                columns={columns}
                data={data}
                loading={loading}
                searchPlaceholder="Search by email..."
                onSearch={(v) => { setSearch(v); setPage(1); }}
                searchValue={search}
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                emptyMessage="No users registered yet."
            />
            <ConfirmDialog open={!!deleteId} onConfirm={handleDelete} onCancel={() => setDeleteId(null)}
                title="Delete User" message="This permanently deletes the user account and all their data. This cannot be undone." confirmLabel="Delete User"
            />
        </div>
    );
}
