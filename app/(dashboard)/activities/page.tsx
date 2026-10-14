"use client";

import { ActivitiesWorkspace } from "@/app/components/activities/ActivitiesWorkspace";
import { useAuth } from "@/app/hooks/useAuth";
import { useAdminUsers } from "@/app/hooks/useAdmin";

export default function ActivitiesPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "admin" || user?.role === "manager";
  const { data: usersData } = useAdminUsers({ enabled: Boolean(isAdminOrManager) });

  return (
    <ActivitiesWorkspace
      currentUser={user}
      users={isAdminOrManager ? (usersData?.data ?? []) : []}
      adminView={isAdminOrManager}
    />
  );
}
