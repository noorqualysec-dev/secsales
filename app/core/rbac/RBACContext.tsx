"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "@/app/services/api";
import { toast } from "@/app/core/toast/ToastContext";
import type { User } from "@/app/types";

export type RoleName = "admin" | "manager" | "sales_rep" | string;

export interface RoleConfig {
  modules: string[];
  permissions: string[];
}

export type RbacMatrix = Record<string, RoleConfig>;

const DEFAULT_RBAC_MATRIX: RbacMatrix = {
  admin: {
    modules: [
      "dashboard",
      "activities",
      "analytics",
      "teams",
      "kanban",
      "leads",
      "proposals",
      "companies",
      "users",
      "profile",
      "logs",
    ],
    permissions: [
      "leads:view_all",
      "leads:create",
      "leads:edit",
      "leads:delete",
      "leads:reassign",
      "proposals:view_all",
      "proposals:create",
      "proposals:edit",
      "proposals:delete",
      "activities:manage",
      "users:manage",
      "rbac:manage",
      "reports:download",
      "audit_logs:view",
    ],
  },
  manager: {
    modules: [
      "dashboard",
      "activities",
      "analytics",
      "teams",
      "kanban",
      "leads",
      "proposals",
      "companies",
      "profile",
    ],
    permissions: [
      "leads:view_all",
      "leads:create",
      "leads:edit",
      "leads:reassign",
      "proposals:view_all",
      "proposals:create",
      "proposals:edit",
      "activities:manage",
      "reports:download",
    ],
  },
  sales_rep: {
    modules: [
      "dashboard",
      "activities",
      "kanban",
      "leads",
      "proposals",
      "companies",
      "profile",
    ],
    permissions: [
      "leads:create",
      "leads:edit",
      "proposals:create",
      "proposals:edit",
    ],
  },
};

interface RBACContextValue {
  matrix: RbacMatrix;
  currentRole: string | null;
  isLoading: boolean;
  canAccessModule: (moduleName: string) => boolean;
  hasPermission: (permissionName: string) => boolean;
  saveMatrix: (updatedMatrix: RbacMatrix) => Promise<boolean>;
  refreshPermissions: () => Promise<void>;
}

const RBACContext = createContext<RBACContextValue | null>(null);

export function RBACProvider({
  children,
  user,
}: {
  children: React.ReactNode;
  user: User | null;
}) {
  const [matrix, setMatrix] = useState<RbacMatrix>({});
  const [isLoading, setIsLoading] = useState(false);
  const currentRole = user?.role ?? null;

  const fetchPermissions = useCallback(async () => {
    if (!user || !currentRole) return;
    try {
      setIsLoading(true);
      const res = await api.get("/rbac/permissions");
      if (res.data?.success && res.data?.data) {
        const { matrix: fetchedMatrix, myPermissions } = res.data.data;
        if (fetchedMatrix && currentRole === "admin") {
          for (const r of Object.keys(fetchedMatrix)) {
            if (Array.isArray(fetchedMatrix[r]?.modules)) {
              if (!fetchedMatrix[r].modules.includes("activities")) fetchedMatrix[r].modules.push("activities");
              if (!fetchedMatrix[r].modules.includes("dashboard")) fetchedMatrix[r].modules.push("dashboard");
              if (!fetchedMatrix[r].modules.includes("profile")) fetchedMatrix[r].modules.push("profile");
            }
          }
          setMatrix(fetchedMatrix);
        } else if (myPermissions && currentRole) {
          const modules = Array.from(
            new Set([...(myPermissions.modules || []), "activities", "dashboard", "profile"])
          );
          // Strictly store only the current user's role in local state
          setMatrix({
            [currentRole]: { ...myPermissions, modules },
          });
        }
      }
    } catch {
      // Safe isolated fallback for current role only if network fails
      const roleDefault = currentRole ? DEFAULT_RBAC_MATRIX[currentRole] : null;
      if (roleDefault && currentRole) {
        setMatrix({ [currentRole]: roleDefault });
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, currentRole]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const canAccessModule = useCallback(
    (moduleName: string): boolean => {
      if (!currentRole) return false;
      if (currentRole === "admin") return true; // Administrator always has fallback access

      const normalized = moduleName.toLowerCase().replace(/^\/+/, "");
      // Core baseline modules essential for every authenticated CRM user
      if (normalized === "dashboard" || normalized === "profile" || normalized === "activities") {
        return true;
      }

      const roleKey = currentRole.toLowerCase().replace(/[\s-]+/g, "_");
      const roleCfg =
        matrix[roleKey] ||
        matrix[currentRole] ||
        DEFAULT_RBAC_MATRIX[roleKey] ||
        DEFAULT_RBAC_MATRIX[currentRole];
      if (!roleCfg) {
        const fallback = DEFAULT_RBAC_MATRIX.sales_rep;
        return fallback.modules.some((m) => m.toLowerCase() === normalized);
      }

      return roleCfg.modules.some((m) => m.toLowerCase() === normalized);
    },
    [currentRole, matrix]
  );

  const hasPermission = useCallback(
    (permissionName: string): boolean => {
      if (!currentRole) return false;
      if (currentRole === "admin") return true;

      const roleCfg = matrix[currentRole] || DEFAULT_RBAC_MATRIX[currentRole];
      if (!roleCfg) return false;

      return roleCfg.permissions.includes(permissionName);
    },
    [currentRole, matrix]
  );

  const saveMatrix = useCallback(
    async (updatedMatrix: RbacMatrix): Promise<boolean> => {
      try {
        setIsLoading(true);
        const res = await api.put("/rbac/permissions", { matrix: updatedMatrix });
        if (res.data?.success) {
          setMatrix(res.data.data ?? updatedMatrix);
          toast.success("Permissions updated", "Role permissions saved to database successfully.");
          return true;
        } else {
          toast.error("Failed to save", res.data?.message || "Could not update role permissions.");
          return false;
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Network error";
        toast.error("Failed to save permissions", message);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return (
    <RBACContext.Provider
      value={{
        matrix,
        currentRole,
        isLoading,
        canAccessModule,
        hasPermission,
        saveMatrix,
        refreshPermissions: fetchPermissions,
      }}
    >
      {children}
    </RBACContext.Provider>
  );
}

export function useRBAC() {
  const context = useContext(RBACContext);
  if (!context) {
    return {
      matrix: DEFAULT_RBAC_MATRIX,
      currentRole: null,
      isLoading: false,
      canAccessModule: () => true,
      hasPermission: () => true,
      saveMatrix: async () => false,
      refreshPermissions: async () => {},
    };
  }
  return context;
}
