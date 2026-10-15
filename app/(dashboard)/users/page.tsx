"use client";

import React, { useState } from "react";
import { UserManagementTable } from "@/app/components/users/UserManagementTable";
import { RBACManager } from "@/app/components/users/RBACManager";
import { Users, ShieldCheck } from "lucide-react";
import { useRBAC } from "@/app/core/rbac/RBACContext";

export default function UsersManagementPage() {
  const { hasPermission } = useRBAC();
  const canManageRBAC = hasPermission("rbac:manage");
  const [activeTab, setActiveTab] = useState<"users" | "rbac">("users");

  const effectiveTab = canManageRBAC ? activeTab : "users";

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top View Selector */}
      {canManageRBAC && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-white p-3 px-4 rounded-xl shadow-2xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                effectiveTab === "users"
                  ? "bg-primary text-white shadow-sm shadow-primary/20"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Users size={14} /> Team Accounts & Credentials
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rbac")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                effectiveTab === "rbac"
                  ? "bg-primary text-white shadow-sm shadow-primary/20"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ShieldCheck size={14} /> Database RBAC Matrix
            </button>
          </div>
        </div>
      )}

      {effectiveTab === "users" ? <UserManagementTable /> : <RBACManager />}
    </div>
  );
}
