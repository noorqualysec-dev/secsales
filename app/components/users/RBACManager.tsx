"use client";

import React, { useState, useEffect } from "react";
import { useRBAC, type RbacMatrix } from "@/app/core/rbac/RBACContext";
import { ShieldCheck, Save, RefreshCw, Lock, CheckCircle2, AlertCircle } from "lucide-react";
import { UNIVERSAL_NAV_ITEMS } from "@/app/components/universal/UniversalSidebar";

const ALL_ROLES = [
  { id: "admin", label: "Administrator", desc: "Full organization access & configuration" },
  { id: "manager", label: "Manager", desc: "Team oversight, analytics, and operational approvals" },
  { id: "sales_rep", label: "Sales Rep", desc: "Individual pipeline execution and customer followups" },
];

const GRANULAR_PERMISSIONS = [
  { id: "leads:view_all", label: "View All Organization Leads" },
  { id: "leads:create", label: "Create New Leads" },
  { id: "leads:edit", label: "Edit Lead Details" },
  { id: "leads:delete", label: "Delete Leads" },
  { id: "leads:reassign", label: "Reassign Leads Between Reps" },
  { id: "proposals:view_all", label: "View All Proposals" },
  { id: "proposals:create", label: "Create & Draft Proposals" },
  { id: "proposals:edit", label: "Edit Proposals" },
  { id: "proposals:delete", label: "Delete Proposals" },
  { id: "activities:manage", label: "Manage & Assign Team Activities" },
  { id: "users:manage", label: "Manage Platform Users & Credentials" },
  { id: "rbac:manage", label: "Configure RBAC & Role Privileges" },
  { id: "reports:download", label: "Export & Download Performance Reports" },
];

export function RBACManager() {
  const { matrix, isLoading, saveMatrix, refreshPermissions } = useRBAC();
  const [localMatrix, setLocalMatrix] = useState<RbacMatrix>(matrix);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"modules" | "actions">("modules");

  useEffect(() => {
    setLocalMatrix(matrix);
  }, [matrix]);

  const toggleModule = (roleId: string, moduleId: string) => {
    if (roleId === "admin") return; // Admin keeps full access

    setLocalMatrix((prev) => {
      const currentRole = prev[roleId] || { modules: [], permissions: [] };
      const hasMod = currentRole.modules.includes(moduleId);
      const newModules = hasMod
        ? currentRole.modules.filter((m) => m !== moduleId)
        : [...currentRole.modules, moduleId];

      return {
        ...prev,
        [roleId]: {
          ...currentRole,
          modules: newModules,
        },
      };
    });
  };

  const togglePermission = (roleId: string, permId: string) => {
    if (roleId === "admin") return; // Admin keeps full permissions

    setLocalMatrix((prev) => {
      const currentRole = prev[roleId] || { modules: [], permissions: [] };
      const hasPerm = currentRole.permissions.includes(permId);
      const newPerms = hasPerm
        ? currentRole.permissions.filter((p) => p !== permId)
        : [...currentRole.permissions, permId];

      return {
        ...prev,
        [roleId]: {
          ...currentRole,
          permissions: newPerms,
        },
      };
    });
  };

  const handleRefresh = async () => {
    await refreshPermissions(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const success = await saveMatrix(localMatrix);
    if (success) {
      setLocalMatrix(JSON.parse(JSON.stringify(localMatrix)));
    }
    setIsSaving(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-md bg-primary-light text-primary">
              <ShieldCheck size={16} />
            </span>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              Role-Based Access Control (RBAC) Governance
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Configure dynamic portal navigation and action privileges saved in MongoDB. Changes apply immediately across the entire CRM without hardcoded constraints.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
            title="Refresh latest permissions from MongoDB"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>Refresh from DB</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Save size={14} />
            {isSaving ? "Saving to DB…" : "Save to Database"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "modules"
              ? "bg-primary-light text-primary border border-primary/20"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          }`}
        >
          Navigation Modules Access
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("actions")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === "actions"
              ? "bg-primary-light text-primary border border-primary/20"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          }`}
        >
          Granular Capabilities & Actions
        </button>
      </div>

      {/* Content: Module Matrix */}
      {activeTab === "modules" && (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4">Navigation Module</th>
                <th className="py-3 px-4">Route Path</th>
                {ALL_ROLES.map((r) => (
                  <th key={r.id} className="py-3 px-4 text-center">
                    <div>{r.label}</div>
                    <span className="text-[10px] font-normal text-slate-400">{r.id}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {UNIVERSAL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <Icon size={15} className="text-slate-400" />
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {item.href}
                    </td>
                    {ALL_ROLES.map((role) => {
                      const isAdmin = role.id === "admin";
                      const roleConfig = localMatrix[role.id] || { modules: [], permissions: [] };
                      const isChecked = isAdmin || roleConfig.modules.includes(item.id);

                      return (
                        <td key={role.id} className="py-3 px-4 text-center">
                          {isAdmin ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                              <Lock size={11} className="text-slate-400" /> Granted
                            </span>
                          ) : (
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleModule(role.id, item.id)}
                              className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary cursor-pointer"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Content: Actions Matrix */}
      {activeTab === "actions" && (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4">Action Permission</th>
                <th className="py-3 px-4">Permission Key</th>
                {ALL_ROLES.map((r) => (
                  <th key={r.id} className="py-3 px-4 text-center">
                    <div>{r.label}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GRANULAR_PERMISSIONS.map((perm) => (
                <tr key={perm.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {perm.label}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                    {perm.id}
                  </td>
                  {ALL_ROLES.map((role) => {
                    const isAdmin = role.id === "admin";
                    const roleConfig = localMatrix[role.id] || { modules: [], permissions: [] };
                    const isChecked = isAdmin || roleConfig.permissions.includes(perm.id);

                    return (
                      <td key={role.id} className="py-3 px-4 text-center">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                            <Lock size={11} className="text-slate-400" /> Granted
                          </span>
                        ) : (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePermission(role.id, perm.id)}
                            className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary cursor-pointer"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
