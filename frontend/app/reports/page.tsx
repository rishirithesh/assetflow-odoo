"use client";

import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { toast } from "react-hot-toast";
import { Download, FileSpreadsheet, FileText, BarChart3, AlertCircle } from "lucide-react";

export default function ReportsPage() {
  const { data: summary, isLoading, error } = useQuery<any>({
    queryKey: ["reports-summary"],
    queryFn: () => request("/reports/summary"),
  });

  const exportReport = (format: "csv" | "excel" | "pdf", type: string) => {
    const token = localStorage.getItem("token");
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    // Redirect browser to trigger file download stream
    window.open(`${baseUrl}/reports/export/${format}?report_type=${type}&token=${token}`, "_blank");
    toast.success(`Exporting ${type} report to ${format.toUpperCase()}`);
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Reports & Analytics" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-white">Operational Reports</h2>
              <p className="text-xs text-zinc-400 mt-1">Export custom summaries, track idle hardware, deprecations, and utilization metrics.</p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-64 bg-zinc-900/50 border border-zinc-800 rounded-xl animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Utilization Card */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2 mb-4">
                    <BarChart3 size={18} className="text-indigo-400" /> Asset Utilization
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-zinc-800 pb-2 text-sm">
                      <span className="text-zinc-400">Total Assets Registered</span>
                      <span className="font-semibold text-white">{summary?.utilization.total_assets}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-800 pb-2 text-sm">
                      <span className="text-zinc-400">Currently Allocated</span>
                      <span className="font-semibold text-white">{summary?.utilization.allocated_assets}</span>
                    </div>
                    <div className="flex justify-between pb-2 text-sm">
                      <span className="text-zinc-400">Utilization Rate</span>
                      <span className="font-semibold text-indigo-400">{summary?.utilization.rate}%</span>
                    </div>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-850 flex gap-2">
                  <button
                    onClick={() => exportReport("pdf", "utilization")}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-2 rounded flex items-center justify-center gap-1 transition"
                  >
                    <FileText size={14} /> PDF
                  </button>
                  <button
                    onClick={() => exportReport("excel", "utilization")}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-2 rounded flex items-center justify-center gap-1 transition"
                  >
                    <FileSpreadsheet size={14} /> Excel
                  </button>
                  <button
                    onClick={() => exportReport("csv", "utilization")}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-2 rounded flex items-center justify-center gap-1 transition"
                  >
                    <Download size={14} /> CSV
                  </button>
                </div>
              </div>

              {/* Maintenance Frequency Card */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2 mb-4">
                    <AlertCircle size={18} className="text-amber-400" /> Maintenance Frequencies (Top 5)
                  </h3>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {summary?.maintenance_frequency.slice(0, 5).map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-sm py-1 border-b border-zinc-850">
                        <span className="text-zinc-300 font-medium">{item.asset_name}</span>
                        <span className="text-amber-400 font-semibold">{item.frequency} requests</span>
                      </div>
                    ))}
                    {summary?.maintenance_frequency.length === 0 && (
                      <div className="text-zinc-500 text-center py-6 text-sm">No maintenance history available</div>
                    )}
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-850 flex gap-2">
                  <button
                    onClick={() => exportReport("csv", "maintenance")}
                    className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-2.5 rounded flex items-center justify-center gap-1 transition"
                  >
                    <Download size={14} /> Export Maintenance History (CSV)
                  </button>
                </div>
              </div>

              {/* Idle Assets */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                <h3 className="text-base font-bold text-zinc-200 mb-4">Idle Stock Inventory</h3>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {summary?.idle_assets.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center bg-zinc-950 p-3 rounded-lg border border-zinc-855 text-sm">
                      <div>
                        <div className="font-semibold text-zinc-200">{item.name}</div>
                        <div className="text-xs text-zinc-500 font-mono mt-0.5">{item.tag}</div>
                      </div>
                      <span className="text-xs text-zinc-400 bg-zinc-850 px-2 py-0.5 rounded">{item.category}</span>
                    </div>
                  ))}
                  {summary?.idle_assets.length === 0 && (
                    <div className="text-zinc-500 text-center py-8 text-sm">No idle stock assets available</div>
                  )}
                </div>
              </div>

              {/* Depreciation & Retirement Forecast */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
                <h3 className="text-base font-bold text-zinc-200 mb-4">Depreciated Asset Retirement Forecast</h3>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {summary?.retirement_forecast.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center bg-zinc-950 p-3 rounded-lg border border-zinc-855 text-sm">
                      <div>
                        <div className="font-semibold text-zinc-200">{item.name}</div>
                        <div className="text-xs text-zinc-550 font-mono mt-0.5">{item.tag}</div>
                      </div>
                      <div className="text-right text-xs">
                        <div className="text-amber-500 font-semibold">{item.age} years old</div>
                        <div className="text-zinc-500 mt-0.5">Cost: ${item.cost}</div>
                      </div>
                    </div>
                  ))}
                  {summary?.retirement_forecast.length === 0 && (
                    <div className="text-zinc-500 text-center py-8 text-sm">No assets currently due for depreciation retirement</div>
                  )}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
