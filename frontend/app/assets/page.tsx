"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, Search, Eye, QrCode } from "lucide-react";

interface Asset {
  id: number;
  asset_tag: string;
  serial_number: string | null;
  name: string;
  purchase_date: string;
  acquisition_cost: number;
  condition: string;
  is_shared_resource: boolean;
  current_status: string;
  qr_code_url: string | null;
  category: { name: string };
  location_rel: { name: string; building: string | null } | null;
}

export default function AssetsPage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [serial, setSerial] = useState("");
  const [cost, setCost] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("Good");
  const [isShared, setIsShared] = useState(false);

  // Queries
  const { data: assets = [], isLoading } = useQuery<Asset[]>({
    queryKey: ["assets", search],
    queryFn: () => request(`/assets?search=${search}`),
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ["categories"],
    queryFn: () => request("/categories"),
  });

  // Automatically open modal if query param is set
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setShowAddModal(true);
      }
    }
  }, []);

  const createAssetMutation = useMutation({
    mutationFn: (newAsset: any) => request("/assets", {
      method: "POST",
      body: JSON.stringify(newAsset),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset registered successfully");
      setShowAddModal(false);
      setName("");
      setTag("");
      setSerial("");
      setCost("");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to register asset");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !tag || !cost || !category) {
      toast.error("Please fill in required fields");
      return;
    }
    createAssetMutation.mutate({
      name,
      asset_tag: tag,
      serial_number: serial || null,
      acquisition_cost: parseFloat(cost),
      category_id: parseInt(category),
      purchase_date: new Date().toISOString(),
      condition,
      is_shared_resource: isShared
    });
  };

  const canManage = role === "Admin" || role === "Asset Manager";

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Asset Directory" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          {/* Search bar & Register action */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="relative w-full sm:max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Search size={18} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assets by tag, name or serial..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            {canManage && (
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 shadow-lg hover:shadow-indigo-600/10 transition"
              >
                <Plus size={18} /> Register Asset
              </button>
            )}
          </div>

          {/* Asset List Table */}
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
                    <th className="px-6 py-4">Asset Tag</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Condition</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {assets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="px-6 py-4 font-mono text-zinc-300">{asset.asset_tag}</td>
                      <td className="px-6 py-4 font-medium text-white">{asset.name}</td>
                      <td className="px-6 py-4 text-zinc-300">{asset.category.name}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          asset.current_status === "Available" ? "bg-emerald-500/10 text-emerald-400" :
                          asset.current_status === "Allocated" ? "bg-indigo-500/10 text-indigo-400" :
                          "bg-zinc-800 text-zinc-400"
                        }`}>
                          {asset.current_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-400">{asset.condition}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedAsset(asset)}
                          className="text-indigo-400 hover:text-indigo-300 p-1.5 rounded-lg hover:bg-zinc-800 transition"
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {assets.length === 0 && (
                <div className="px-6 py-12 text-center text-zinc-500">No assets registered</div>
              )}
            </div>
          )}

          {/* Details Modal */}
          {selectedAsset && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-xl shadow-2xl p-6 relative">
                <h3 className="text-lg font-bold text-white mb-4">Asset Details</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">Name</div>
                      <div className="text-zinc-200 font-medium">{selectedAsset.name}</div>
                    </div>
                    {selectedAsset.qr_code_url && (
                      <div className="border border-zinc-800 p-2 rounded bg-white flex items-center justify-center">
                        <img src={selectedAsset.qr_code_url} alt="QR Code" className="w-24 h-24" />
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">Asset Tag</div>
                      <div className="text-zinc-200 font-mono">{selectedAsset.asset_tag}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">Serial Number</div>
                      <div className="text-zinc-200">{selectedAsset.serial_number || "N/A"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">Cost</div>
                      <div className="text-zinc-200">${selectedAsset.acquisition_cost}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">Condition</div>
                      <div className="text-zinc-200">{selectedAsset.condition}</div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="mt-6 w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium py-2 rounded-lg transition"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* Add Asset Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Register New Asset</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Asset Tag *</label>
                    <input
                      type="text"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500"
                      placeholder="AST-0001"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Asset Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500"
                      placeholder="MacBook Pro 16"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Category *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500"
                      required
                    >
                      <option value="">Select category</option>
                      {categories.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">Serial Number</label>
                      <input
                        type="text"
                        value={serial}
                        onChange={(e) => setSerial(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">Cost ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={cost}
                        onChange={(e) => setCost(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                    <input
                      type="checkbox"
                      id="isShared"
                      checked={isShared}
                      onChange={(e) => setIsShared(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 bg-zinc-950 border-zinc-800 rounded focus:ring-indigo-500"
                    />
                    <label htmlFor="isShared" className="text-sm font-medium text-zinc-300">
                      Designate as Shared Resource
                    </label>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium py-2.5 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createAssetMutation.status === "pending"}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
                    >
                      Register
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
