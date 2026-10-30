"use client";

import {
    AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

const COLORS = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

const customTooltipStyle = {
    backgroundColor: "#0e1728",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px",
    color: "#e2e8f0",
    fontSize: "12px",
};

export function RevenueChart({ data = [] }) {
    return (
        <div className="glass p-5 rounded-2xl border border-white/5 h-72">
            <p className="text-sm font-semibold text-gray-300 mb-4">Revenue Overview</p>
            <ResponsiveContainer width="100%" height="85%">
                <AreaChart data={data}>
                    <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} />
                    <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} fill="url(#revGrad)" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export function UsersGrowthChart({ data = [] }) {
    return (
        <div className="glass p-5 rounded-2xl border border-white/5 h-72">
            <p className="text-sm font-semibold text-gray-300 mb-4">User Growth</p>
            <ResponsiveContainer width="100%" height="85%">
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} />
                    <Line type="monotone" dataKey="users" stroke="#06b6d4" strokeWidth={2} dot={{ fill: "#06b6d4", r: 3 }} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export function CategoryUsageChart({ data = [] }) {
    return (
        <div className="glass p-5 rounded-2xl border border-white/5 h-72">
            <p className="text-sm font-semibold text-gray-300 mb-4">Category Usage</p>
            <ResponsiveContainer width="100%" height="85%">
                <BarChart data={data} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} width={90} />
                    <Tooltip contentStyle={customTooltipStyle} />
                    <Bar dataKey="battles" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export function PaymentDistributionChart({ data = [] }) {
    return (
        <div className="glass p-5 rounded-2xl border border-white/5 h-72">
            <p className="text-sm font-semibold text-gray-300 mb-4">Payment Distribution</p>
            <ResponsiveContainer width="100%" height="85%">
                <PieChart>
                    <Pie data={data} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {data.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={customTooltipStyle} />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}

export function BattleCompletionChart({ data = [] }) {
    return (
        <div className="glass p-5 rounded-2xl border border-white/5 h-72">
            <p className="text-sm font-semibold text-gray-300 mb-4">Battle Completion Rate</p>
            <ResponsiveContainer width="100%" height="85%">
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={customTooltipStyle} />
                    <Bar dataKey="solo" fill="#10b981" radius={[4, 4, 0, 0]} name="Solo" />
                    <Bar dataKey="arena" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Arena" />
                    <Legend wrapperStyle={{ color: "#6b7280", fontSize: 11 }} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
