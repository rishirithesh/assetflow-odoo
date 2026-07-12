"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, UserCheck } from "lucide-react";

export default function OrganizationPage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"departments" | "categories" | "employees">("departments");
  const [showAddDept, setShowAddDept] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null);

  // Form states
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [empRole, setEmpRole] = useState("Employee");

  const isAdmin = role === "Admin";

  // Queries
  const { data: departments = [], isLoading: isLoadingDepts } = useQuery<any[]>({
    queryKey: ["departments"],
    queryFn: () => request("/departments"),
  });

  const { data: categories = [], isLoading: isLoadingCats } = useQuery<any[]>({
    queryKey: ["categories"],
    queryFn: () => request("/categories"),
  });

  const { data: employees = [], isLoading: isLoadingEmps } = useQuery<any[]>({
    queryKey: ["employees"],
    queryFn: () => request("/employees"),
    enabled: isAdmin,
  });

  // Mutations
  const createDeptMutation = useMutation({
    mutationFn: (newDept: any) => request("/departments", {
      method: "POST",
      body: JSON.stringify(newDept),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department created successfully");
      setShowAddDept(false);
      setDeptName("");
      setDeptCode("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to create department"),
  });

  const createCatMutation = useMutation({
    mutationFn: (newCat: any) => request("/categories", {
      method: "POST",
      body: JSON.stringify(newCat),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category created successfully");
      setShowAddCat(false);
      setCatName("");
      setCatDesc("");
    },
    onError: (err: any) => toast.error(err.message || "Failed to create category"),
  });

  const updateEmpRoleMutation = useMutation({
    mutationFn: ({ id, newRole }: { id: number; newRole: string }) => request(`/employees/${id}`, {
      method: "PUT",
      body: JSON.stringify({ role: newRole }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee role updated successfully");
      setSelectedEmp(null);
    },
    onError: (err: any) => toast.error(err.message || "Failed to update employee role"),
  });

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Organization Setup" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          {/* Navigation tabs */}
          <div className="flex border-b border-zinc-800 space-x-6 text-sm font-medium">
            <button
              onClick={() => setActiveTab("departments")}
              className={`pb-3 transition-colors ${
                activeTab === "departments"
                  ? "border-b-2 border-indigo-500 text-white font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Departments
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`pb-3 transition-colors ${
                activeTab === "categories"
                  ? "border-b-2 border-indigo-500 text-white font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Asset Categories
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveTab("employees")}
                className={`pb-3 transition-colors ${
                  activeTab === "employees"
                    ? "border-b-2 border-indigo-500 text-white font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Employees & Roles
              </button>
            )}
          </div>

          {/* Departments Tab */}
          {activeTab === "departments" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-white">Departments Directory</h3>
                {isAdmin && (
                  <button
                    onClick={() => setShowAddDept(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
                  >
                    <Plus size={16} /> Add Department
                  </button>
                )}
              </div>
              <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Code</th>
                      <th className="px-6 py-4">Department Name</th>
                      <th className="px-6 py-4">Head / Manager</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {departments.map((dept) => (
                      <tr key={dept.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-4 font-mono text-zinc-300">{dept.code}</td>
                        <td className="px-6 py-4 font-medium text-white">{dept.name}</td>
                        <td className="px-6 py-4 text-zinc-400">{dept.manager?.name || "Unassigned"}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400">
                            {dept.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Asset Categories Tab */}
          {activeTab === "categories" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-white">Asset Categories</h3>
                {isAdmin && (
                  <button
                    onClick={() => setShowAddCat(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
                  >
                    <Plus size={16} /> Add Category
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categories.map((cat) => (
                  <div key={cat.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition">
                    <h4 className="font-bold text-white text-base">{cat.name}</h4>
                    <p className="text-zinc-400 text-sm mt-2 leading-relaxed">{cat.description || "No description provided."}</p>
                    <div className="mt-4 flex items-center gap-4 text-xs text-zinc-500">
                      <div>Warranty: <span className="text-zinc-300">{cat.warranty_period}m</span></div>
                      <div>Depreciation: <span className="text-zinc-300">{cat.depreciation_years}y</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Employees Tab (Admin only) */}
          {activeTab === "employees" && isAdmin && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Employee Roster</h3>
              <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-955 text-zinc-400 font-semibold border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Employee Name</th>
                      <th className="px-6 py-4">Email</th>
                      <th className="px-6 py-4">Designated Role</th>
                      <th className="px-6 py-4 text-right">Promote</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{emp.name}</td>
                        <td className="px-6 py-4 text-zinc-300">{emp.user.email}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            emp.user.role === "Admin" ? "bg-red-500/10 text-red-400" :
                            emp.user.role === "Asset Manager" ? "bg-amber-500/10 text-amber-400" :
                            emp.user.role === "Department Head" ? "bg-indigo-500/10 text-indigo-400" :
                            "bg-zinc-800 text-zinc-400"
                          }`}>
                            {emp.user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedEmp(emp);
                              setEmpRole(emp.user.role);
                            }}
                            className="text-indigo-400 hover:text-indigo-300 p-1.5 rounded-lg hover:bg-zinc-800 transition"
                          >
                            <UserCheck size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Add Dept Modal */}
          {showAddDept && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Create Department</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Code *</label>
                    <input
                      type="text"
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="ENG"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Department Name *</label>
                    <input
                      type="text"
                      value={deptName}
                      onChange={(e) => setDeptName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="Engineering"
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAddDept(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => createDeptMutation.mutate({ name: deptName, code: deptCode })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add Category Modal */}
          {showAddCat && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Create Asset Category</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Name *</label>
                    <input
                      type="text"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="Office Desks"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Description</label>
                    <textarea
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none h-20"
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAddCat(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => createCatMutation.mutate({ name: catName, description: catDesc })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Role Promotion Modal */}
          {selectedEmp && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Promote Employee Role</h3>
                <p className="text-sm text-zinc-400 mb-4">Update authorization role for {selectedEmp.name}.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Role</label>
                    <select
                      value={empRole}
                      onChange={(e) => setEmpRole(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="Employee">Employee</option>
                      <option value="Department Head">Department Head</option>
                      <option value="Asset Manager">Asset Manager</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setSelectedEmp(null)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => updateEmpRoleMutation.mutate({ id: selectedEmp.id, newRole: empRole })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Save Role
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
