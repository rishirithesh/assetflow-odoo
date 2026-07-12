"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, Check, Play, AlertCircle, Sparkles } from "lucide-react";

export default function AuditsPage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [showAddCycle, setShowAddCycle] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<any | null>(null);
  const [activeCycleTab, setActiveCycleTab] = useState<"verify" | "discrepancies">("verify");

  // Form states
  const [cycleName, setCycleName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Verification states
  const [verifyAssetId, setVerifyAssetId] = useState("");
  const [verifyStatus, setVerifyStatus] = useState("Verified");
  const [verifyNotes, setVerifyNotes] = useState("");

  // Queries
  const { data: cycles = [], isLoading: isLoadingCycles } = useQuery<any[]>({
    queryKey: ["audit-cycles"],
    queryFn: () => request("/audits/cycles"),
  });

  const { data: assets = [] } = useQuery<any[]>({
    queryKey: ["assets"],
    queryFn: () => request("/assets"),
  });

  const { data: results = [], refetch: refetchResults } = useQuery<any[]>({
    queryKey: ["audit-results", selectedCycle?.id],
    queryFn: () => request(`/audits/cycles/${selectedCycle.id}/results`),
    enabled: !!selectedCycle,
  });

  const { data: discrepancies = { missing: [], damaged: [], unverified: [] }, refetch: refetchDiscrepancies } = useQuery<any>({
    queryKey: ["audit-discrepancies", selectedCycle?.id],
    queryFn: () => request(`/audits/cycles/${selectedCycle.id}/discrepancies`),
    enabled: !!selectedCycle && activeCycleTab === "discrepancies",
  });

  const createCycleMutation = useMutation({
    mutationFn: (newCycle: any) => request("/audits/cycles", {
      method: "POST",
      body: JSON.stringify(newCycle),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audit-cycles"] });
      toast.success("Audit cycle scheduled successfully");
      setShowAddCycle(false);
      setCycleName("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to schedule audit"),
  });

  const startCycleMutation = useMutation({
    mutationFn: (id: number) => request(`/audits/cycles/${id}/start`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audit-cycles"] });
      toast.success("Audit cycle started!");
    },
  });

  const verifyAssetMutation = useMutation({
    mutationFn: ({ cycleId, payload }: { cycleId: number; payload: any }) => request(`/audits/cycles/${cycleId}/verify`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
    onSuccess: () => {
      refetchResults();
      if (activeCycleTab === "discrepancies") {
        refetchDiscrepancies();
      }
      toast.success("Asset verification logged");
      setVerifyAssetId("");
      setVerifyNotes("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to log verification"),
  });

  const closeCycleMutation = useMutation({
    mutationFn: (id: number) => request(`/audits/cycles/${id}/close`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audit-cycles"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Audit cycle completed and asset catalog updated");
      setSelectedCycle(null);
    },
  });

  const isAdmin = role === "Admin";
  const canVerify = role === "Admin" || role === "Asset Manager";

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Asset Audits" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          {!selectedCycle ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-white">Compliance Audit Cycles</h2>
                  <p className="text-xs text-zinc-400 mt-1">Manage physical verification schedules to align physical stock with digital directory.</p>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setShowAddCycle(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition"
                  >
                    <Plus size={18} /> Schedule Audit
                  </button>
                )}
              </div>

              {/* Cycle cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cycles.map((cycle) => (
                  <div key={cycle.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col justify-between hover:border-zinc-700 transition">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-white text-base">{cycle.name}</h4>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          cycle.status === "Scheduled" ? "bg-amber-500/10 text-amber-400" :
                          cycle.status === "In Progress" ? "bg-indigo-500/10 text-indigo-400 animate-pulse" :
                          "bg-emerald-500/10 text-emerald-400"
                        }`}>
                          {cycle.status}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-500 mt-3 space-y-1">
                        <div>Start: {new Date(cycle.start_date).toLocaleDateString()}</div>
                        <div>End: {new Date(cycle.end_date).toLocaleDateString()}</div>
                      </div>
                    </div>

                    <div className="mt-6 flex gap-3">
                      {cycle.status === "Scheduled" && canVerify && (
                        <button
                          onClick={() => startCycleMutation.mutate(cycle.id)}
                          className="flex-1 bg-indigo-650 hover:bg-indigo-550 text-white text-xs font-semibold py-2 rounded transition flex items-center justify-center gap-1"
                        >
                          <Play size={12} /> Start Cycle
                        </button>
                      )}
                      {cycle.status !== "Scheduled" && (
                        <button
                          onClick={() => setSelectedCycle(cycle)}
                          className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold py-2 rounded transition"
                        >
                          Open Dashboard
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Back & Cycle Title */}
              <div className="flex justify-between items-center">
                <div>
                  <button onClick={() => setSelectedCycle(null)} className="text-xs text-indigo-400 hover:underline mb-1">
                    &larr; Back to Audit list
                  </button>
                  <h2 className="text-xl font-bold text-white">{selectedCycle.name} Audit Dashboard</h2>
                </div>
                {selectedCycle.status === "In Progress" && canVerify && (
                  <button
                    onClick={() => closeCycleMutation.mutate(selectedCycle.id)}
                    className="bg-emerald-650 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
                  >
                    Close & Resolve Discrepancies
                  </button>
                )}
              </div>

              {/* Sub-tabs */}
              <div className="flex border-b border-zinc-800 space-x-6 text-sm font-medium">
                <button
                  onClick={() => {
                    setActiveCycleTab("verify");
                    refetchResults();
                  }}
                  className={`pb-3 transition-colors ${
                    activeCycleTab === "verify" ? "border-b-2 border-indigo-500 text-white" : "text-zinc-400"
                  }`}
                >
                  Verification List ({results.length})
                </button>
                <button
                  onClick={() => {
                    setActiveCycleTab("discrepancies");
                    refetchDiscrepancies();
                  }}
                  className={`pb-3 transition-colors ${
                    activeCycleTab === "discrepancies" ? "border-b-2 border-indigo-500 text-white" : "text-zinc-400"
                  }`}
                >
                  Discrepancy Report
                </button>
              </div>

              {/* Verify Tab */}
              {activeCycleTab === "verify" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Log verification */}
                  {selectedCycle.status === "In Progress" && canVerify && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 h-fit">
                      <h3 className="text-sm font-bold text-zinc-200 uppercase tracking-wider mb-4">Log Physical Asset Status</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Asset *</label>
                          <select
                            value={verifyAssetId}
                            onChange={(e) => setVerifyAssetId(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                          >
                            <option value="">Select asset tag</option>
                            {assets.map((a: any) => (
                              <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1">Audit verification *</label>
                          <select
                            value={verifyStatus}
                            onChange={(e) => setVerifyStatus(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                          >
                            <option value="Verified">Verified (Present & Good)</option>
                            <option value="Missing">Missing</option>
                            <option value="Damaged">Damaged</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1">Auditor Notes</label>
                          <textarea
                            value={verifyNotes}
                            onChange={(e) => setVerifyNotes(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none h-20"
                            placeholder="e.g. slight scratches, verified serial..."
                          />
                        </div>
                        <button
                          onClick={() => verifyAssetMutation.mutate({
                            cycleId: selectedCycle.id,
                            payload: {
                              asset_id: parseInt(verifyAssetId),
                              status: verifyStatus,
                              notes: verifyNotes
                            }
                          })}
                          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-lg transition"
                        >
                          Log Verification
                        </button>
                      </div>
                    </div>
                  )}

                  {/* List verification log */}
                  <div className="lg:col-span-2 border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900 h-fit">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                        <tr>
                          <th className="px-6 py-4">Asset Tag</th>
                          <th className="px-6 py-4">Name</th>
                          <th className="px-6 py-4">Verification</th>
                          <th className="px-6 py-4">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {results.map((r) => (
                          <tr key={r.id} className="hover:bg-zinc-800/30 transition-colors">
                            <td className="px-6 py-4 font-mono text-zinc-300">{r.asset.asset_tag}</td>
                            <td className="px-6 py-4 text-white font-medium">{r.asset.name}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                r.status === "Verified" ? "bg-emerald-500/10 text-emerald-400" :
                                r.status === "Missing" ? "bg-rose-500/10 text-rose-400" :
                                "bg-amber-500/10 text-amber-400"
                              }`}>
                                {r.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-zinc-400">{r.notes || "None"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {results.length === 0 && (
                      <div className="px-6 py-12 text-center text-zinc-500">No assets verified yet</div>
                    )}
                  </div>
                </div>
              )}

              {/* Discrepancies Tab */}
              {activeCycleTab === "discrepancies" && (
                <div className="space-y-6">
                  {/* Missing/Damaged */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Missing */}
                    <div className="border border-zinc-800 rounded-xl p-5 bg-zinc-900">
                      <h4 className="font-bold text-white flex items-center gap-2 mb-4">
                        <AlertCircle className="text-rose-500" size={18} /> Missing Assets ({discrepancies.missing.length})
                      </h4>
                      <div className="space-y-3 max-h-80 overflow-y-auto">
                        {discrepancies.missing.map((item: any, i: number) => (
                          <div key={i} className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 flex justify-between items-center text-sm">
                            <div>
                              <div className="font-semibold text-zinc-200">{item.asset.name}</div>
                              <div className="text-xs text-zinc-500 font-mono mt-0.5">{item.asset.asset_tag}</div>
                            </div>
                            <div className="text-right text-xs text-zinc-400">
                              <div>Notes: {item.notes || "None"}</div>
                            </div>
                          </div>
                        ))}
                        {discrepancies.missing.length === 0 && (
                          <div className="text-zinc-500 text-center py-6 text-sm">No missing items reported</div>
                        )}
                      </div>
                    </div>

                    {/* Damaged */}
                    <div className="border border-zinc-800 rounded-xl p-5 bg-zinc-900">
                      <h4 className="font-bold text-white flex items-center gap-2 mb-4">
                        <AlertCircle className="text-amber-500" size={18} /> Damaged Assets ({discrepancies.damaged.length})
                      </h4>
                      <div className="space-y-3 max-h-80 overflow-y-auto">
                        {discrepancies.damaged.map((item: any, i: number) => (
                          <div key={i} className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 flex justify-between items-center text-sm">
                            <div>
                              <div className="font-semibold text-zinc-200">{item.asset.name}</div>
                              <div className="text-xs text-zinc-500 font-mono mt-0.5">{item.asset.asset_tag}</div>
                            </div>
                            <div className="text-right text-xs text-zinc-400">
                              <div>Notes: {item.notes || "None"}</div>
                            </div>
                          </div>
                        ))}
                        {discrepancies.damaged.length === 0 && (
                          <div className="text-zinc-500 text-center py-6 text-sm">No damaged items reported</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Unverified */}
                  <div className="border border-zinc-800 rounded-xl p-5 bg-zinc-900">
                    <h4 className="font-bold text-white mb-4">Unverified Assets Directory ({discrepancies.unverified.length})</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-80 overflow-y-auto">
                      {discrepancies.unverified.map((a: any) => (
                        <div key={a.id} className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 flex justify-between items-center text-sm">
                          <div>
                            <div className="font-semibold text-zinc-200">{a.name}</div>
                            <div className="text-xs text-zinc-500 font-mono mt-0.5">{a.asset_tag}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Add Cycle Modal */}
          {showAddCycle && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Schedule Compliance Audit</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Cycle Name *</label>
                    <input
                      type="text"
                      value={cycleName}
                      onChange={(e) => setCycleName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="e.g. Q3 Annual Asset Review"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">Start Date *</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">End Date *</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAddCycle(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => createCycleMutation.mutate({
                        name: cycleName,
                        start_date: new Date(startDate).toISOString(),
                        end_date: new Date(endDate).toISOString()
                      })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Schedule
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
