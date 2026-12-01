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
      "kanban",
      "leads",
      "contacts",
      "proposals",
      "companies",
      "tasks",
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
      "kanban",
      "leads",
      "contacts",
      "proposals",
      "companies",
      "tasks",
      "users",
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
      "contacts",
      "proposals",
      "companies",
      "tasks",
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
  refreshPermissions: (showToast?: boolean) => Promise<void>;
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

  const fetchPermissions = useCallback(
    async (showToast = false) => {
      if (!user || !currentRole) return;
      try {
        setIsLoading(true);
        const res = await api.get("/rbac/permissions");
        if (res.data?.success && res.data?.data) {
          const { matrix: fetchedMatrix, myPermissions } = res.data.data;
          if (fetchedMatrix) {
            // Deep clone to ensure fresh object reference for React state
            const fresh: RbacMatrix = JSON.parse(JSON.stringify(fetchedMatrix));
            setMatrix(fresh);
            if (showToast) {
              toast.success("RBAC Matrix Refreshed", "Synchronized latest permissions from database.");
            }
          } else if (myPermissions && currentRole) {
            const roleKey = currentRole.toLowerCase().trim().replace(/[-_]/g, "");
            const fallbackKey = roleKey === "admin" ? "admin" : roleKey === "manager" ? "manager" : "sales_rep";
            setMatrix({
              [currentRole]: myPermissions,
              [fallbackKey]: myPermissions,
            });
            if (showToast) {
              toast.success("Permissions Refreshed", "Loaded latest permissions from database.");
            }
          }
        }
      } catch (err: unknown) {
        console.error("Failed to fetch RBAC permissions:", err);
        const roleDefault = currentRole ? DEFAULT_RBAC_MATRIX[currentRole] : null;
        if (roleDefault && currentRole) {
          setMatrix({ [currentRole]: roleDefault });
        }
        if (showToast) {
          toast.error("Refresh Failed", "Could not synchronize RBAC matrix from database.");
        }
      } finally {
        setIsLoading(false);
      }
    },
    [user, currentRole]
  );

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const canAccessModule = useCallback(
    (moduleName: string): boolean => {
      if (!currentRole) return false;
      const normalizedRole = currentRole.toLowerCase().trim().replace(/[-_]/g, "");
      if (normalizedRole === "admin") return true; // Administrator always has fallback access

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
      const normalizedRole = currentRole.toLowerCase().trim().replace(/[-_]/g, "");
      if (normalizedRole === "admin") return true;

      const roleKey = currentRole.toLowerCase().replace(/[\s-]+/g, "_");
      const roleCfg =
        matrix[roleKey] ||
        matrix[currentRole] ||
        DEFAULT_RBAC_MATRIX[roleKey] ||
        DEFAULT_RBAC_MATRIX[currentRole];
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
          const fresh = res.data.data
            ? JSON.parse(JSON.stringify(res.data.data))
            : JSON.parse(JSON.stringify(updatedMatrix));
          setMatrix(fresh);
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
