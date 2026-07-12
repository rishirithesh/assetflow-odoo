"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, Check, X, User, Play, CheckCircle2 } from "lucide-react";

export default function MaintenancePage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMaint, setSelectedMaint] = useState<any | null>(null);

  // Form states
  const [assetId, setAssetId] = useState("");
  const [description, setDescription] = useState("");
  const [techName, setTechName] = useState("");

  // Queries
  const { data: requests = [], isLoading } = useQuery<any[]>({
    queryKey: ["maintenance-requests"],
    queryFn: () => request("/maintenance"),
  });

  const { data: assets = [] } = useQuery<any[]>({
    queryKey: ["assets"],
    queryFn: () => request("/assets"),
  });

  const createRequestMutation = useMutation({
    mutationFn: (newReq: any) => request("/maintenance", {
      method: "POST",
      body: JSON.stringify(newReq),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      toast.success("Maintenance request submitted");
      setShowAddModal(false);
      setDescription("");
      setAssetId("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to submit request"),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => request(`/maintenance/${id}/approve`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      toast.success("Request approved, asset set to Under Maintenance");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => request(`/maintenance/${id}/reject`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      toast.success("Request rejected");
    },
  });

  const assignTechMutation = useMutation({
    mutationFn: ({ id, technician_name }: { id: number; technician_name: string }) => request(`/maintenance/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ technician_name }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      toast.success("Technician assigned");
      setSelectedMaint(null);
      setTechName("");
    },
  });

  const startMutation = useMutation({
    mutationFn: (id: number) => request(`/maintenance/${id}/start`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      toast.success("Maintenance marked In Progress");
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => request(`/maintenance/${id}/resolve`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-requests"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Maintenance resolved. Asset marked Available.");
    },
  });

  const canManage = role === "Admin" || role === "Asset Manager";

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Maintenance Logs" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-white">Maintenance Tickets</h2>
              <p className="text-xs text-zinc-400 mt-1">Track organization hardware servicing, repairs, and support requests.</p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus size={18} /> Request Servicing
            </button>
          </div>

          {/* List Table */}
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-zinc-900/50 border border-zinc-800 rounded-lg animate-pulse"></div>
              ))}
            </div>
          ) : (
            <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                  <tr>
                    <th className="px-6 py-4">Asset Name</th>
                    <th className="px-6 py-4">Tag</th>
                    <th className="px-6 py-4">Problem Description</th>
                    <th className="px-6 py-4">Technician</th>
                    <th className="px-6 py-4">Status</th>
                    {canManage && <th className="px-6 py-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="px-6 py-4 font-medium text-white">{req.asset.name}</td>
                      <td className="px-6 py-4 font-mono text-zinc-300">{req.asset.asset_tag}</td>
                      <td className="px-6 py-4 text-zinc-300 truncate max-w-xs">{req.description}</td>
                      <td className="px-6 py-4 text-zinc-400">{req.technician_name || "Unassigned"}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          req.status === "Pending" ? "bg-amber-500/10 text-amber-400" :
                          req.status === "Approved" ? "bg-blue-500/10 text-blue-400" :
                          req.status === "Technician Assigned" ? "bg-purple-500/10 text-purple-400" :
                          req.status === "In Progress" ? "bg-indigo-500/10 text-indigo-400" :
                          req.status === "Resolved" ? "bg-emerald-500/10 text-emerald-400" :
                          "bg-rose-500/10 text-rose-400"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-6 py-4 text-right space-x-2">
                          {req.status === "Pending" && (
                            <>
                              <button
                                onClick={() => approveMutation.mutate(req.id)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white p-1.5 rounded transition inline-flex items-center"
                                title="Approve"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => rejectMutation.mutate(req.id)}
                                className="bg-rose-600 hover:bg-rose-500 text-white p-1.5 rounded transition inline-flex items-center"
                                title="Reject"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                          {req.status === "Approved" && (
                            <button
                              onClick={() => setSelectedMaint(req)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded transition inline-flex items-center gap-1"
                            >
                              <User size={12} /> Assign Tech
                            </button>
                          )}
                          {req.status === "Technician Assigned" && (
                            <button
                              onClick={() => startMutation.mutate(req.id)}
                              className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-3 py-1.5 rounded transition inline-flex items-center gap-1"
                            >
                              <Play size={12} /> Start Work
                            </button>
                          )}
                          {req.status === "In Progress" && (
                            <button
                              onClick={() => resolveMutation.mutate(req.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded transition inline-flex items-center gap-1"
                            >
                              <CheckCircle2 size={12} /> Resolve
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {requests.length === 0 && (
                <div className="px-6 py-12 text-center text-zinc-500">No maintenance tickets found</div>
              )}
            </div>
          )}

          {/* Request Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Request Maintenance</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Asset *</label>
                    <select
                      value={assetId}
                      onChange={(e) => setAssetId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select asset</option>
                      {assets.map((a: any) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Description of Issue *</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none h-24"
                      placeholder="Describe the physical damage, software crash, or general issue..."
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAddModal(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => createRequestMutation.mutate({
                        asset_id: parseInt(assetId),
                        description
                      })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Submit Request
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Assign Tech Modal */}
          {selectedMaint && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Assign Technician</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Technician Name *</label>
                    <input
                      type="text"
                      value={techName}
                      onChange={(e) => setTechName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="e.g. David Miller"
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setSelectedMaint(null)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => assignTechMutation.mutate({
                        id: selectedMaint.id,
                        technician_name: techName
                      })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Assign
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
