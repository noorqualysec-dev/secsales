"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2 } from "lucide-react";
import { LeadWorkspace } from "@/app/components/leads/LeadWorkspace";
import { useAdminLeadJourney } from "@/app/hooks/useAdmin";

export default function AdminLeadJourneyPage() {
  const params = useParams<{ id: string }>();
  const { data: journeyData, isLoading, error } = useAdminLeadJourney(params.id);
  const journey = journeyData?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-5">
        <div className="h-12 w-80 rounded-lg bg-slate-200" />
        <div className="grid gap-5 xl:grid-cols-[1.7fr_0.8fr]">
          <div className="space-y-5"><div className="h-64 rounded-xl bg-slate-100" /><div className="h-64 rounded-xl bg-slate-100" /></div>
          <div className="h-[600px] rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !journey?.lead) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500"><Building2 size={21} /></span>
        <h1 className="mt-4 text-base font-semibold text-slate-900">{error ? "Could not load lead" : "Lead not found"}</h1>
        <p className="mt-1 text-xs text-slate-500">{error instanceof Error ? error.message : "This lead may have been removed or you may not have access."}</p>
        <Link href="/admin/leads" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"><ArrowLeft size={13} /> Return to leads</Link>
      </div>
    );
  }

  return <LeadWorkspace key={`${journey.lead._id}:${journey.lead.status}`} lead={journey.lead} assignedUser={journey.assignedUser} isAdmin />;
}
