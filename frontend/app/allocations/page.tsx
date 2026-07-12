"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, Check, X, ArrowLeftRight } from "lucide-react";

export default function AllocationsPage() {
  const { role, userId } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"allocations" | "transfers">("allocations");
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Form states
  const [assetId, setAssetId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [toEmployeeId, setToEmployeeId] = useState("");

  // Queries
  const { data: allocations = [], isLoading: isLoadingAllocs } = useQuery<any[]>({
    queryKey: ["allocations"],
    queryFn: () => request("/allocations"),
  });

  const { data: transfers = [], isLoading: isLoadingTransfers } = useQuery<any[]>({
    queryKey: ["transfers"],
    queryFn: () => request("/transfers"),
  });

  const { data: assets = [] } = useQuery<any[]>({
    queryKey: ["assets"],
    queryFn: () => request("/assets"),
  });

  const { data: employees = [] } = useQuery<any[]>({
    queryKey: ["employees-list"],
    queryFn: () => request("/employees"),
    enabled: role === "Admin" || role === "Asset Manager",
  });

  const { data: allEmployees = [] } = useQuery<any[]>({
    queryKey: ["all-employees-list"],
    queryFn: () => request("/employees"),
  });

  // Automatically open modal if query param is set
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setShowAllocateModal(true);
      }
    }
  }, []);

  // Mutations
  const allocateMutation = useMutation({
    mutationFn: (newAlloc: any) => request("/allocations", {
      method: "POST",
      body: JSON.stringify(newAlloc),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allocations"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset allocated successfully");
      setShowAllocateModal(false);
      setAssetId("");
      setEmployeeId("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to allocate asset"),
  });

  const returnMutation = useMutation({
    mutationFn: (id: number) => request(`/allocations/${id}/return`, {
      method: "POST",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allocations"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset return marked successfully");
    },
    onError: (err: any) => toast.error(err.message || "Failed to return asset"),
  });

  const transferMutation = useMutation({
    mutationFn: (newTransfer: any) => request("/transfers", {
      method: "POST",
      body: JSON.stringify(newTransfer),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      toast.success("Transfer request submitted");
      setShowTransferModal(false);
      setAssetId("");
      setToEmployeeId("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to request transfer"),
  });

  const approveTransferMutation = useMutation({
    mutationFn: (id: number) => request(`/transfers/${id}/approve`, {
      method: "POST",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      queryClient.invalidateQueries({ queryKey: ["allocations"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Transfer approved and asset re-allocated");
    },
    onError: (err: any) => toast.error(err.message || "Failed to approve transfer"),
  });

  const rejectTransferMutation = useMutation({
    mutationFn: (id: number) => request(`/transfers/${id}/reject`, {
      method: "POST",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      toast.success("Transfer request rejected");
    },
    onError: (err: any) => toast.error(err.message || "Failed to reject transfer"),
  });

  const canAllocate = role === "Admin" || role === "Asset Manager";
  const canApproveTransfer = role === "Admin" || role === "Asset Manager" || role === "Department Head";

  // Filter available assets
  const availableAssets = assets.filter((a: any) => a.current_status === "Available");
  
  // Filter active assets for own transfer
  const myActiveAssets = allocations
    .filter((al: any) => al.status === "Active")
    .map((al: any) => al.asset);

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Allocations & Transfers" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          {/* Navigation tabs */}
          <div className="flex border-b border-zinc-800 space-x-6 text-sm font-medium">
            <button
              onClick={() => setActiveTab("allocations")}
              className={`pb-3 transition-colors ${
                activeTab === "allocations"
                  ? "border-b-2 border-indigo-500 text-white font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Active Allocations
            </button>
            <button
              onClick={() => setActiveTab("transfers")}
              className={`pb-3 transition-colors ${
                activeTab === "transfers"
                  ? "border-b-2 border-indigo-500 text-white font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Transfers & Requests
            </button>
          </div>

          {/* Allocations Tab */}
          {activeTab === "allocations" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-white">Asset Allocations Log</h3>
                {canAllocate && (
                  <button
                    onClick={() => setShowAllocateModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition animate-fade-in"
                  >
                    <Plus size={16} /> Allocate Asset
                  </button>
                )}
              </div>

              <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Asset Name</th>
                      <th className="px-6 py-4">Tag</th>
                      <th className="px-6 py-4">Assigned To</th>
                      <th className="px-6 py-4">Assigned Date</th>
                      <th className="px-6 py-4">Due Date</th>
                      <th className="px-6 py-4">Status</th>
                      {canAllocate && <th className="px-6 py-4 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {allocations.map((alloc) => (
                      <tr key={alloc.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{alloc.asset.name}</td>
                        <td className="px-6 py-4 font-mono text-zinc-300">{alloc.asset.asset_tag}</td>
                        <td className="px-6 py-4 text-zinc-300">{alloc.employee.name}</td>
                        <td className="px-6 py-4 text-zinc-400">{new Date(alloc.allocated_at).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-zinc-400">{alloc.return_due_date ? new Date(alloc.return_due_date).toLocaleDateString() : "Permanent"}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            alloc.status === "Active" ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-800 text-zinc-400"
                          }`}>
                            {alloc.status}
                          </span>
                        </td>
                        {canAllocate && (
                          <td className="px-6 py-4 text-right">
                            {alloc.status === "Active" && (
                              <button
                                onClick={() => returnMutation.mutate(alloc.id)}
                                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs px-3 py-1.5 rounded transition"
                              >
                                Return
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {allocations.length === 0 && (
                  <div className="px-6 py-12 text-center text-zinc-500">No allocations active</div>
                )}
              </div>
            </div>
          )}

          {/* Transfers Tab */}
          {activeTab === "transfers" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-white">Asset Transfer Requests</h3>
                <button
                  onClick={() => setShowTransferModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
                >
                  <ArrowLeftRight size={16} /> Request Transfer
                </button>
              </div>

              <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Asset</th>
                      <th className="px-6 py-4">From</th>
                      <th className="px-6 py-4">To</th>
                      <th className="px-6 py-4">Requested At</th>
                      <th className="px-6 py-4">Status</th>
                      {canApproveTransfer && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {transfers.map((trans) => (
                      <tr key={trans.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-white">{trans.asset.name}</div>
                          <div className="text-xs text-zinc-400 font-mono">{trans.asset.asset_tag}</div>
                        </td>
                        <td className="px-6 py-4 text-zinc-300">{trans.from_employee.name}</td>
                        <td className="px-6 py-4 text-zinc-300">{trans.to_employee.name}</td>
                        <td className="px-6 py-4 text-zinc-400">{new Date(trans.request_date).toLocaleDateString()}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            trans.status === "Pending" ? "bg-amber-500/10 text-amber-400" :
                            trans.status === "Approved" ? "bg-emerald-500/10 text-emerald-400" :
                            "bg-rose-500/10 text-rose-400"
                          }`}>
                            {trans.status}
                          </span>
                        </td>
                        {canApproveTransfer && (
                          <td className="px-6 py-4 text-right space-x-2">
                            {trans.status === "Pending" && (
                              <>
                                <button
                                  onClick={() => approveTransferMutation.mutate(trans.id)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white p-1.5 rounded transition inline-flex items-center"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={() => rejectTransferMutation.mutate(trans.id)}
                                  className="bg-rose-600 hover:bg-rose-500 text-white p-1.5 rounded transition inline-flex items-center"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {transfers.length === 0 && (
                  <div className="px-6 py-12 text-center text-zinc-500">No transfer requests pending</div>
                )}
              </div>
            </div>
          )}

          {/* Allocate Asset Modal */}
          {showAllocateModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Allocate Asset</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Asset *</label>
                    <select
                      value={assetId}
                      onChange={(e) => setAssetId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select available asset</option>
                      {availableAssets.map((a: any) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Employee *</label>
                    <select
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select employee</option>
                      {employees.map((e: any) => (
                        <option key={e.id} value={e.id}>{e.name} ({e.user.email})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Return Due Date</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAllocateModal(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => allocateMutation.mutate({
                        asset_id: parseInt(assetId),
                        employee_id: parseInt(employeeId),
                        return_due_date: dueDate ? new Date(dueDate).toISOString() : null
                      })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Allocate
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Transfer Request Modal */}
          {showTransferModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Request Asset Transfer</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Asset in your custody *</label>
                    <select
                      value={assetId}
                      onChange={(e) => setAssetId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select asset</option>
                      {role === "Admin" || role === "Asset Manager" ? (
                        assets.map((a: any) => (
                          <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                        ))
                      ) : (
                        myActiveAssets.map((a: any) => (
                          <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Transfer to Employee *</label>
                    <select
                      value={toEmployeeId}
                      onChange={(e) => setToEmployeeId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select target employee</option>
                      {allEmployees.map((e: any) => (
                        <option key={e.id} value={e.id}>{e.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowTransferModal(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => transferMutation.mutate({
                        asset_id: parseInt(assetId),
                        to_employee_id: parseInt(toEmployeeId)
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

        </main>
      </div>
    </div>
  );
}
