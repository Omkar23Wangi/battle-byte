"use client";

import { useState, useEffect } from "react";
import { Trophy, Zap } from "lucide-react";
import { toast } from "sonner";
import AdminHeader from "@/components/admin/AdminHeader";
import DataTable from "@/components/admin/DataTable";
import { getLeaderboard } from "@/actions/admin";
import { useLoading } from "@/context/LoadingContext";

export default function LeaderboardPage() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const { startLoading, stopLoading } = useLoading();

    const load = async () => {
        setLoading(true);
        try {
            const res = await getLeaderboard({ page });
            setData(res.leaderboard || []);
            setTotalPages(res.totalPages || 1);
        } catch { toast.error("Failed to load leaderboard"); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        startLoading();
        load().finally(() => stopLoading());
    }, [page]);

    const rankBadge = (rank) => {
        if (rank === 1) return "🥇";
        if (rank === 2) return "🥈";
        if (rank === 3) return "🥉";
        return `#${rank}`;
    };

    const columns = [
        {
            key: "rank", label: "Rank", sortable: false,
            render: (v, row) => <span className="text-lg font-bold">{rankBadge(row.rank || v)}</span>
        },
        {
            key: "player", label: "Player", sortable: false,
            render: (_v, row) => {
                const name = row.displayName || row.username || row.userId?.slice(0, 8);
                return (
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-cyan-600/20 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                            {row.avatarUrl ? <img src={row.avatarUrl} alt={name} className="w-full h-full object-cover" /> : <span className="text-sm font-bold text-cyan-400">{name?.charAt(0)?.toUpperCase()}</span>}
                        </div>
                        <div>
                            <div className="text-sm font-semibold text-white">{name}</div>
                            {row.username && <div className="text-[10px] text-gray-500">@{row.username}</div>}
                        </div>
                    </div>
                );
            }
        },
        {
            key: "warriorPoints", label: "Warrior Points", sortable: true,
            render: (v) => <span className="font-bold text-amber-400 flex items-center gap-1"><Zap className="w-3.5 h-3.5" />{v?.toLocaleString()}</span>
        },
       
        {
            key: "updatedAt", label: "Last Updated", sortable: false,
            render: (v) => <span className="text-xs text-gray-400">{new Date(v).toLocaleDateString()}</span>
        }
    ];

    return (
        <div>
            <AdminHeader title="Leaderboard" subtitle="Global warrior points rankings and competitive standings" />

          

            <DataTable
                columns={columns}
                data={data}
                loading={loading}
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                emptyMessage="No leaderboard data yet. Users will appear here after earning Warrior Points in Arena battles."
            />
        </div>
    );
}
