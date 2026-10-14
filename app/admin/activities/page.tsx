"use client";

import { ActivitiesWorkspace } from "@/app/components/activities/ActivitiesWorkspace";
import { useAdminUsers } from "@/app/hooks/useAdmin";
import { useAdminAuth } from "@/app/hooks/useAdminAuth";

export default function AdminActivitiesPage() {
  const { user } = useAdminAuth();
  const { data: usersData } = useAdminUsers();

  return (
    <ActivitiesWorkspace
      currentUser={user}
      users={usersData?.data ?? []}
      adminView
    />
  );
}
