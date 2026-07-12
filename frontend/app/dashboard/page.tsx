"use client";

import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { 
  PackageCheck, 
  PackageOpen, 
  Wrench, 
  CalendarCheck, 
  ArrowLeftRight, 
  CalendarClock, 
  AlertTriangle 
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

export default function DashboardPage() {
  const { data: kpis, isLoading, error } = useQuery({
    queryKey: ["dashboardKpis"],
    queryFn: () => request("/dashboard/kpis"),
    refetchInterval: 15000,
  });

  const cards = [
    { title: "Assets Available", val: kpis?.assets_available ?? 0, icon: PackageCheck, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Assets Allocated", val: kpis?.assets_allocated ?? 0, icon: PackageOpen, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Maintenance Today", val: kpis?.maintenance_today ?? 0, icon: Wrench, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Active Bookings", val: kpis?.active_bookings ?? 0, icon: CalendarCheck, color: "text-sky-500", bg: "bg-sky-500/10" },
    { title: "Pending Transfers", val: kpis?.pending_transfers ?? 0, icon: ArrowLeftRight, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Upcoming Returns", val: kpis?.upcoming_returns ?? 0, icon: CalendarClock, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Overdue Returns", val: kpis?.overdue_returns ?? 0, icon: AlertTriangle, color: "text-rose-500", bg: "bg-rose-500/10" },
  ];

  const chartData = kpis?.asset_distribution || [];
  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#ec4899"];

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Dashboard Overview" />
        <main className="flex-1 overflow-y-auto p-8 space-y-8">
          
          {/* Header & welcome */}
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Welcome back</h2>
            <p className="text-zinc-400 text-sm mt-1">Here is a summary of organization assets and resource activities.</p>
          </div>

          {/* KPIs Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 bg-zinc-900/50 border border-zinc-800 rounded-xl animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
              {cards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition duration-200 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{card.title}</p>
                      <h3 className="text-3xl font-bold mt-2 text-white">{card.val}</h3>
                    </div>
                    <div className={`p-3 rounded-lg ${card.color} ${card.bg}`}>
                      <Icon size={24} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Main sections */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Chart Area */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold text-zinc-200 mb-4">Asset Distribution by Category</h3>
              <div className="h-72 w-full flex items-center justify-center">
                {chartData.length === 0 ? (
                  <p className="text-zinc-500 text-sm">No asset data available to display chart</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="count"
                        nameKey="category"
                      >
                        {chartData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ background: "#18181b", border: "1px solid #27272a", borderRadius: "8px", color: "#f4f4f5" }}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-zinc-200 mb-4">Quick Operations</h3>
              <div className="space-y-4">
                <a 
                  href="/assets?action=new" 
                  className="w-full block text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm py-3 rounded-lg transition"
                >
                  Register Asset
                </a>
                <a 
                  href="/allocations?action=new" 
                  className="w-full block text-center bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm py-3 rounded-lg border border-zinc-700 transition"
                >
                  Allocate Asset
                </a>
                <a 
                  href="/bookings" 
                  className="w-full block text-center bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm py-3 rounded-lg border border-zinc-700 transition"
                >
                  Book Shareable Resource
                </a>
                <a 
                  href="/maintenance" 
                  className="w-full block text-center bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm py-3 rounded-lg border border-zinc-700 transition"
                >
                  Raise Maintenance Request
                </a>
              </div>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
