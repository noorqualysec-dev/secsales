"use client";

import { ActivitiesWorkspace } from "@/app/components/activities/ActivitiesWorkspace";
import { useAuth } from "@/app/hooks/useAuth";

export default function TasksPage() {
  const { user } = useAuth();

  return <ActivitiesWorkspace currentUser={user} />;
}
