"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { useProposal } from "@/app/hooks/useProposals";
import { useLeadJourney } from "@/app/hooks/useLeads";
import { ProposalWorkspace } from "@/app/components/proposals/ProposalWorkspace";
import type { Lead } from "@/app/types";

export default function ProposalDetailsPage() {
  const params = useParams<{ id: string }>();
  const proposalId = params.id;

  const { data: proposalResponse, isLoading: proposalLoading, error: proposalError } = useProposal(proposalId);
  const proposal = proposalResponse?.data;

  const rawLead = proposal?.leadId ?? proposal?.lead;
  const leadId = typeof rawLead === "object" && rawLead !== null ? rawLead._id : typeof rawLead === "string" ? rawLead : "";

  const { data: journeyData, isLoading: journeyLoading } = useLeadJourney(leadId);
  const journey = journeyData?.data;

  if (proposalLoading || (leadId && journeyLoading)) {
    return (
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-5 pb-10">
        <div className="h-12 w-80 rounded-lg bg-slate-200" />
        <div className="grid gap-5 xl:grid-cols-[1.7fr_0.8fr]">
          <div className="space-y-5">
            <div className="h-64 rounded-xl bg-slate-100" />
            <div className="h-64 rounded-xl bg-slate-100" />
          </div>
          <div className="h-[600px] rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (proposalError || !proposal) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <FileText size={21} />
        </span>
        <h1 className="mt-4 text-base font-semibold text-slate-900">
          {proposalError ? "Could not load proposal" : "Proposal not found"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {proposalError instanceof Error ? proposalError.message : "This proposal may not exist or you may not have access."}
        </p>
        <Link
          href="/proposals"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"
        >
          <ArrowLeft size={13} /> Return to proposals
        </Link>
      </div>
    );
  }

  // Fallback lead object if journey is loading or lead was deleted
  const fallbackLead: Lead = typeof rawLead === "object" && rawLead !== null ? rawLead as Lead : {
    _id: leadId,
    firstName: "Lead",
    lastName: "Subject",
    email: "lead@example.com",
    company: "Company not found",
    source: "website",
    status: "Proposal Sent",
    createdBy: "system",
    timeline: [],
    createdAt: proposal.createdAt,
    updatedAt: proposal.updatedAt,
  };

  const activeLead = journey?.lead ?? fallbackLead;

  return (
    <ProposalWorkspace
      key={`${proposal._id}:${proposal.status}:${proposal.currentRevision?.revisionNumber ?? ""}`}
      proposal={proposal}
      lead={activeLead}
      assignedUser={journey?.assignedUser ?? null}
    />
  );
}
