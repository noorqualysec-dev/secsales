"use client";

import {
  useAdminUsers,
  useProvisionUser,
  useUpdateUserRole,
  useToggleUserStatus,
  useDeleteUserAdmin,
} from "@/app/hooks/useAdmin";
import {
  Users,
  ShieldCheck,
  ChevronDown,
  Search,
  X,
  UserPlus,
  LockKeyhole,
  LockKeyholeOpen,
} from "lucide-react";
import { useState, useMemo } from "react";
import type { User } from "@/app/types";
import { useAuth } from "@/app/hooks/useAuth";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import { AddTeamMemberModal } from "@/app/components/users/AddTeamMemberModal";

export function UserManagementTable() {
  const { user: currentUser } = useAuth();
  const { hasPermission } = useRBAC();
  const canManageUsers = hasPermission("users:manage");
  const { data, isLoading } = useAdminUsers();
  const updateRole = useUpdateUserRole();
  const toggleStatus = useToggleUserStatus();
  const provisionUser = useProvisionUser();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [provisionError, setProvisionError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const deleteUser = useDeleteUserAdmin();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteUser = async (userId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to deactivate and remove ${name}?`)) return;
    setDeletingId(userId);
    try {
      await deleteUser.mutateAsync(userId);
    } finally {
      setDeletingId(null);
    }
  };

  const users = useMemo(() => data?.data ?? [], [data?.data]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role?.toLowerCase() !== roleFilter.toLowerCase()) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, searchQuery, roleFilter]);

  const handleRoleChange = (userId: string, newRole: string) => {
    setUpdatingId(userId);
    updateRole.mutate(
      { userId, role: newRole },
      {
        onSettled: () => setUpdatingId(null),
      }
    );
  };

  const handleToggleStatus = (userId: string) => {
    setUpdatingId(userId);
    toggleStatus.mutate(userId, {
      onSettled: () => setUpdatingId(null),
    });
  };

  const handleProvisionUser = async (formData: {
    name: string;
    email: string;
    password: string;
    role: User["role"];
  }) => {
    setProvisionError("");
    try {
      await provisionUser.mutateAsync(formData);
      setShowProvisionModal(false);
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setProvisionError(message || "User could not be provisioned. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-100 rounded-xl border border-slate-200 mb-5" />
        <div className="h-10 bg-slate-100 rounded-lg border border-slate-200" />
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-14 bg-slate-100 rounded-lg border border-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <ShieldCheck size={13} /> Access governance
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">User Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Control team credentials, portal role privileges, and authorization status.
          </p>
        </div>
        {canManageUsers && (
          <div>
            <button
              type="button"
              onClick={() => {
                setShowProvisionModal(true);
                setProvisionError("");
              }}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-white hover:bg-primary-hover transition-colors shadow-2xs cursor-pointer"
            >
              <UserPlus size={15} /> Add team member
            </button>
          </div>
        )}
      </header>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by team member name or email..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All roles ({users.length})</option>
              <option value="Sales-Rep">Sales Representatives</option>
              <option value="Manager">Managers</option>
              <option value="Admin">Administrators</option>
            </select>

            {(searchQuery || roleFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                }}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-300 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X size={13} /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Team Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-4 py-3">Team member</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Account status</th>
                <th className="px-4 py-3 text-right">Access Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u: User) => {
                const isUpdating = updatingId === u._id || deletingId === u._id;
                const isSelf = currentUser?._id === u._id;
                const roleLower = u.role?.toLowerCase();

                return (
                  <tr key={u._id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0 ${
                            roleLower === "admin"
                              ? "bg-primary-light border border-primary/20 text-primary"
                              : roleLower === "manager"
                              ? "bg-purple-50 border border-purple-100 text-purple-700"
                              : "bg-slate-100 border border-slate-200 text-slate-600"
                          }`}
                        >
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate flex items-center gap-2">
                            {u.name}
                            {isSelf && (
                              <span className="text-[10px] font-medium text-primary bg-primary-light px-1.5 py-0.2 rounded border border-primary/20">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="relative inline-block w-44">
                        <select
                          disabled={!canManageUsers || isUpdating || (isSelf && roleLower === "admin")}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="w-full appearance-none bg-white hover:bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer disabled:opacity-50 pr-8 transition-colors"
                        >
                          <option value="Sales-Rep">Sales Representative</option>
                          <option value="Manager">Manager</option>
                          <option value="Admin">Administrator</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.isActive ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {u.isActive ? "Authorized" : "Revoked"}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right space-x-2">
                      <button
                        disabled={!canManageUsers || isUpdating || isSelf}
                        onClick={() => handleToggleStatus(u._id)}
                        className={`inline-flex items-center gap-1.5 font-medium text-xs px-2.5 py-1.5 rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                          u.isActive
                            ? "bg-white text-amber-700 border border-amber-200 hover:bg-amber-50"
                            : "bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
                        }`}
                        title={!canManageUsers ? "User management privileges required" : isSelf ? "You cannot revoke your own access" : u.isActive ? "Revoke account access" : "Restore account access"}
                      >
                        {u.isActive ? (
                          <>
                            <LockKeyhole size={13} /> Revoke
                          </>
                        ) : (
                          <>
                            <LockKeyholeOpen size={13} /> Restore
                          </>
                        )}
                      </button>

                      <button
                        disabled={!canManageUsers || isUpdating || isSelf}
                        onClick={() => handleDeleteUser(u._id, u.name)}
                        className="inline-flex items-center gap-1 font-medium text-xs px-2.5 py-1.5 rounded-md text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        title={isSelf ? "Cannot delete yourself" : "Soft delete user"}
                      >
                        <X size={13} /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="border-t border-slate-100 px-5 py-12 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <Users size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-800">No users match your criteria</p>
            <p className="mt-1 text-xs text-slate-500">Try adjusting your search query or role filter.</p>
          </div>
        )}
      </div>

      {/* Add Team Member Modal */}
      <AddTeamMemberModal
        isOpen={showProvisionModal}
        onClose={() => {
          setShowProvisionModal(false);
          setProvisionError("");
        }}
        onProvision={handleProvisionUser}
        isPending={provisionUser.isPending}
        errorMessage={provisionError}
        onClearError={() => setProvisionError("")}
      />
    </div>
  );
}
