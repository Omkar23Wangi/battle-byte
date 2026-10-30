"use client";

import { useState, useEffect } from "react";
import { CreditCard, ArrowRightLeft, DollarSign, Search, Loader2 } from "lucide-react";
import { getAllPaymentsAction, adminRefundPaymentAction } from "@/actions/billing";
import { useLoading } from "@/context/LoadingContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AdminPaymentsPage() {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refundingId, setRefundingId] = useState(null);
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        startLoading();
        loadPayments();
    }, []);

    const loadPayments = async () => {
        try {
            const data = await getAllPaymentsAction();
            setPayments(data);
        } catch (e) {
            toast.error("Failed to load payments");
        } finally {
            setLoading(false);
            stopLoading();
        }
    };

    const handleRefund = async (paymentId) => {
        if (!confirm("Are you sure you want to refund this payment? The user will lose access to the quota and receive an email notification.")) return;

        setRefundingId(paymentId);
        try {
            await adminRefundPaymentAction(paymentId);
            toast.success("Payment refunded successfully");
            loadPayments();
        } catch (e) {
            toast.error(e.message || "Failed to refund payment");
        } finally {
            setRefundingId(null);
        }
    };

    const stats = payments.reduce((acc, p) => {
        if (p.status === "success") {
            acc.revenue += (p.amount / 100);
            acc.successCount++;
        } else if (p.status === "refunded") {
            acc.refundedCount++;
        }
        return acc;
    }, { revenue: 0, successCount: 0, refundedCount: 0 });

    if (loading) return null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                    <CreditCard className="w-6 h-6 text-cyan-500" /> Payments & Billing
                </h1>
                <p className="text-sm text-white/50">Manage transactions, monitor revenue, and issue refunds.</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/2 border border-white/10 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center shrink-0">
                        <DollarSign className="w-6 h-6 text-cyan-400" />
                    </div>
                    <div>
                        <p className="text-xs uppercase font-bold text-white/60 tracking-wider">Total Net Revenue</p>
                        <p className="text-2xl font-black text-white">₹{stats.revenue.toLocaleString()}</p>
                    </div>
                </div>
                <div className="bg-white/2 border border-white/10 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                        <CreditCard className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div>
                        <p className="text-xs uppercase font-bold text-white/60 tracking-wider">Successful Orders</p>
                        <p className="text-2xl font-black text-white">{stats.successCount}</p>
                    </div>
                </div>
                <div className="bg-white/2 border border-white/10 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
                        <ArrowRightLeft className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                        <p className="text-xs uppercase font-bold text-white/60 tracking-wider">Refunded Orders</p>
                        <p className="text-2xl font-black text-white">{stats.refundedCount}</p>
                    </div>
                </div>
            </div>

            {/* Transactions Table */}
            <div className="bg-white/2 border border-white/10 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <h2 className="font-bold text-white">Recent Transactions</h2>
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                        <input
                            placeholder="Search by order or email..."
                            className="bg-black/20 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 w-64"
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-white/2 text-white/60 text-xs uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4 font-semibold">User Email</th>
                                <th className="px-6 py-4 font-semibold">Invoice / Order ID</th>
                                <th className="px-6 py-4 font-semibold">Plan</th>
                                <th className="px-6 py-4 font-semibold">Amount</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                               
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                            {payments.map((p) => (
                                <tr key={p.id} className="hover:bg-white/2 transition-colors">
                                    <td className="px-6 py-4">
                                        <span className="text-white font-medium">{p.userEmail}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-white font-mono">{p.invoiceNumber || p.orderId}</p>
                                        <p className="text-xs text-white/40">{new Date(p.createdAt).toLocaleString()}</p>
                                    </td>
                                    <td className="px-6 py-4 text-white/80 capitalize">{p.planId}</td>
                                    <td className="px-6 py-4 text-white font-semibold flex items-center gap-1">
                                       ₹{(p.amount / 100).toFixed(2)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={cn(
                                            "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                            p.status === "success" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                                                p.status === "refunded" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                                                    "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                                        )}>
                                            {p.status}
                                        </span>
                                    </td>
                                  
                                </tr>
                            ))}
                            {payments.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-white/50">No payments found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
