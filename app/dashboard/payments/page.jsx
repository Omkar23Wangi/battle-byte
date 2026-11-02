"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CreditCard, CheckCircle2, Zap, Gem, Clock, Download, Loader2 } from "lucide-react";
import { getUserDashboardState } from "@/actions/user";
import { getUserInvoicesAction } from "@/actions/billing";
import { useLoading } from "@/context/LoadingContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PLANS = [
    {
        id: "basic",
        name: "Basic",
        price: 99,
        duration: "15 Days",
        durationDays: 15,
        icon: Zap,
        color: "text-blue-400",
        border: "border-blue-500",
        bg: "bg-blue-500",
        features: [
            "15 Days Unlimited Credits",
            "Unlimited Solo Battles ",
            "Unlimited Live Arena ",
            "Invoice & Receipt Included",
        ],
    },
    {
        id: "pro",
        name: "Pro",
        price: 199,
        duration: "1 Month ",
        durationDays: 30,
        icon: Gem,
        color: "text-cyan-400",
        border: "border-cyan-500",
        bg: "bg-cyan-500",
        popular: true,
        features: [
            "30 Days Unlimited Credits",
            "Unlimited Solo Battles ",
            "Unlimited Live Arena ",
            "Priority Matchmaking",
            "Invoice & Receipt Included",
        ],
    },
    {
        id: "advanced",
        name: "Premium",
        price: 299,
        duration: "2 Months",
        durationDays: 60,
        icon: CreditCard,
        color: "text-amber-400",
        border: "border-amber-500",
        bg: "bg-amber-500",
        features: [
            "60 Days Unlimited Credits",
            "Unlimited Solo Battles ",
            "Unlimited Live Arena ",
            "Exclusive Champion Badge",
            "Priority Support & Invoicing",
        ],
    }
];

export default function PaymentsPage() {
    const [profile, setProfile] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const { startLoading, stopLoading } = useLoading();

    useEffect(() => {
        startLoading();
        loadData();
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        document.body.appendChild(script);
    }, []);

    const loadData = async () => {
        try {
            const [profData, invData] = await Promise.all([
                getUserDashboardState(),
                getUserInvoicesAction()
            ]);
            setProfile(profData);
            setInvoices(invData);
        } catch (e) {
            toast.error("Failed to load invoice history");
        } finally {
            setLoading(false);
            stopLoading();
        }
    };

    const handlePurchase = async (plan) => {
        setProcessingId(plan.id);
        try {
            const res = await fetch("/api/user/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ planId: plan.id, amount: plan.price }),
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error);

            const options = {
                key: data.razorpayKeyId,
                amount: plan.price * 100,
                currency: "INR",
                name: "BattleByte Premium",
                description: `${plan.name} Plan - ${plan.duration} Unlimited Credits`,
                order_id: data.orderId,
                handler: async function (response) {
                    try {
                        // 3. Verify Payment
                        const verifyRes = await fetch("/api/user/verify-payment", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                planId: plan.id
                            })
                        });
                        const vData = await verifyRes.json();
                        if (!verifyRes.ok) throw new Error(vData.error);

                        toast.success("Payment successful! Unlimited credits activated.");
                        loadData();
                    } catch (e) {
                        toast.error(e.message || "Payment verification failed");
                    }
                },
                prefill: {
                    name: profile?.displayName || "Warrior",
                    email: "player@battlebyte.app",
                },
                theme: { color: "#9333ea" }
            };

            const rzp = new window.Razorpay(options);
            rzp.on("payment.failed", function (response) {
                toast.error(response.error.description || "Payment failed");
            });
            rzp.open();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) return null;

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-6">
                <div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-2"><CreditCard className="w-6 h-6 text-cyan-400" /> Subscription & Billing</h1>
                    <p className="text-sm text-gray-400 mt-1">Manage your battle quota, plans, and invoices</p>
                </div>
                <div className="bg-white/5 p-4 rounded-xl flex items-center gap-4 border border-white/10 shrink-0">
                    <div>
                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Active Plan</p>
                        <p className="font-black text-white">{profile?.activePlan || "Free"}</p>
                    </div>
                    <div className="w-px h-8 bg-white/10" />
                    <div>
                        <p className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Credit Balance</p>
                        <p className="font-black text-amber-400">
                            {profile?.isSubscribed ? "⚡ Unlimited Credits" : `🪙 ${profile?.creditPoints ?? 50} Credits`}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {PLANS.map((plan) => (
                    <div key={plan.id} className={cn("relative glass rounded-3xl p-6 border transition-all hover:-translate-y-1",
                        plan.popular ? "border-cyan-500/50 shadow-[0_0_30px_rgba(168,85,247,0.15)]" : "border-white/5"
                    )}>
                        {plan.popular && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-linear-to-r from-cyan-600 to-cyan-600 px-3 py-1 rounded-full text-[10px] font-black uppercase text-white shadow-lg tracking-widest">
                                Most Popular
                            </div>
                        )}
                        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center bg-white/5 border border-white/10 mb-4 text-white")}>
                            <plan.icon className={cn("w-6 h-6", plan.color)} />
                        </div>
                        <h3 className="text-lg font-black text-white mb-1">{plan.name}</h3>
                        <div className="flex items-baseline gap-1 mb-1">
                            <span className="text-3xl font-black text-white">₹{plan.price}</span>
                            <span className="text-sm text-gray-400">/{plan.duration}</span>
                        </div>
                        <p className="text-xs text-amber-300 font-bold mb-4">⚡ Unlimited Credit Points</p>

                        <ul className="space-y-3 mb-8">
                            {plan.features.map((feat, i) => (
                                <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                                    <CheckCircle2 className={cn("w-4 h-4 shrink-0", plan.color)} />
                                    <span>{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <button
                            onClick={() => handlePurchase(plan)}
                            disabled={processingId !== null}
                            className={cn("w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-white cursor-pointer",
                                plan.popular ? "bg-cyan-600 hover:bg-cyan-500 shadow-lg shadow-cyan-500/25" : "bg-white/5 hover:bg-white/10 border border-white/10"
                            )}>
                            {processingId === plan.id ? <Loader2 className="w-5 h-5 animate-spin" /> : `Subscribe`}
                        </button>
                    </div>
                ))}
            </div>

            <div className="pt-8">
                <h2 className="text-lg font-black text-white mb-4">Invoice History</h2>
                {invoices.length === 0 ? (
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
                        <Clock className="w-8 h-8 text-gray-500 mx-auto mb-3" />
                        <p className="text-gray-400">No payment history found.</p>
                    </div>
                ) : (
                    <div className="glass border border-white/5 rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-white/5 border-b border-white/5 text-[10px] font-black uppercase text-gray-400 tracking-widest hidden sm:table-row">
                                        <th className="p-4">Invoice No</th>
                                        <th className="p-4">Plan</th>
                                        <th className="p-4">Date</th>
                                        <th className="p-4">Amount</th>
                                        <th className="p-4">Status</th>
                                       
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoices.map((inv) => (
                                        <tr key={inv.id} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-all text-sm flex flex-col sm:table-row gap-2 sm:gap-0 p-4 sm:p-0">
                                            <td className="sm:p-4 text-white font-mono break-all sm:break-normal">
                                                <span className="sm:hidden text-xs text-gray-500 block mb-1">Invoice: </span>
                                                {inv.invoiceNumber || inv.orderId.substring(0, 15) + '...'}
                                            </td>
                                            <td className="sm:p-4 text-gray-300">
                                                <span className="sm:hidden text-xs text-gray-500 mr-2">Plan: </span>
                                                {inv.planId.toUpperCase()}
                                            </td>
                                            <td className="sm:p-4 text-gray-400">
                                                <span className="sm:hidden text-xs text-gray-500 mr-2">Date: </span>
                                                {new Date(inv.purchaseDate || inv.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="sm:p-4 font-bold text-white">
                                                <span className="sm:hidden text-xs text-gray-500 mr-2">Amount: </span>
                                                ₹{(inv.amount / 100).toFixed(2)}
                                            </td>
                                            <td className="sm:p-4">
                                                <span className={cn("px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wider items-center gap-1 inline-flex",
                                                    inv.status === "success" ? "bg-emerald-500/10 text-emerald-400" :
                                                        inv.status === "refunded" ? "bg-red-500/10 text-red-400" :
                                                            "bg-yellow-500/10 text-yellow-400"
                                                )}>
                                                    {inv.status}
                                                </span>
                                            </td>
                                         
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
