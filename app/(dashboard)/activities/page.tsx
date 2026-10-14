"use client";

import { ActivitiesWorkspace } from "@/app/components/activities/ActivitiesWorkspace";
import { useAuth } from "@/app/hooks/useAuth";

export default function ActivitiesPage() {
  const { user } = useAuth();

  return <ActivitiesWorkspace currentUser={user} />;
}
