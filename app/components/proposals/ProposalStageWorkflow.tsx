"use client";

import { Check, MessageSquare, Pencil, Plus, Send, X } from "lucide-react";
import type { Lead, Proposal, ProposalStatus } from "@/app/types";
import type { ProposalActionType } from "./ProposalDecisionModal";

const PROPOSAL_STAGES: { status: ProposalStatus; label: string; stepNumber: number }[] = [
  { status: "Draft", label: "Draft", stepNumber: 1 },
  { status: "Proposal Sent", label: "Proposal Sent", stepNumber: 2 },
  { status: "Negotiation", label: "Negotiation", stepNumber: 3 },
  { status: "Won", label: "Won", stepNumber: 4 },
  { status: "Lost", label: "Lost", stepNumber: 5 },
];

function getStageIndex(status: ProposalStatus): number {
  if (status === "Draft") return 0;
  if (status === "Proposal Sent" || (status as string) === "Sent") return 1;
  if (status === "Negotiation" || (status as string) === "Revision" || (status as string) === "In Negotiation") return 2;
  if (status === "Won" || (status as string) === "Accepted") return 3;
  if (status === "Lost" || (status as string) === "Declined" || (status as string) === "Rejected") return 4;
  return 0;
}

export function ProposalStageWorkflow({
  proposal,
  lead,
  isOpen,
  onOpenEditRevision,
  onOpenAction,
}: {
  proposal: Proposal;
  lead: Lead;
  isOpen: boolean;
  onOpenEditRevision: () => void;
  onOpenAction: (type: ProposalActionType) => void;
}) {
  const currentIndex = getStageIndex(proposal.status);
  const isAccepted = proposal.status === "Won" || (proposal.status as string) === "Accepted";
  const isDeclined = proposal.status === "Lost" || (proposal.status as string) === "Declined" || (proposal.status as string) === "Rejected";
  const isSent = proposal.status === "Proposal Sent" || (proposal.status as string) === "Sent";
  const isRevision = proposal.status === "Negotiation" || (proposal.status as string) === "Revision" || (proposal.status as string) === "In Negotiation";
  const isDraft = proposal.status === "Draft";
  const canSend = ["Proposal Sent", "Negotiation"].includes(lead.status);

  return (
    <div className="space-y-4">
      {/* Visual Stepper */}
      <ol aria-label={`Proposal stage: ${proposal.status}`} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PROPOSAL_STAGES.map((stage, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone =
            (idx === 0 && (isSent || isRevision || isAccepted || isDeclined)) ||
            (idx === 1 && (isRevision || isAccepted || isDeclined)) ||
            (idx === 2 && (isAccepted || isDeclined) && proposal.revisions && proposal.revisions.length > 1) ||
            (idx === 3 && isAccepted);
          const isDeclinedStep = idx === 4 && isDeclined;
          const isAcceptedStep = idx === 3 && isAccepted;

          return (
            <li key={stage.status}>
              <div
                className={`flex min-h-12 w-full items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                  isDeclinedStep
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : isAcceptedStep
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-100"
                    : isCurrent
                    ? "border-indigo-400 bg-indigo-50/80 text-indigo-900 ring-2 ring-indigo-100"
                    : isDone
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                    isDeclinedStep
                      ? "bg-rose-600 text-white"
                      : isAcceptedStep || isDone
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-500 ring-1 ring-slate-200"
                  }`}
                >
                  {isDeclinedStep ? <X size={12} /> : isDone || isAcceptedStep ? <Check size={12} /> : stage.stepNumber}
                </span>
                <div className="min-w-0 leading-tight">
                  <span className="font-medium">{stage.label}</span>
                  {(isCurrent || isDeclinedStep) && (
                    <span className="mt-0.5 block text-[10px] opacity-75 font-medium">Current stage</span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Stage Status & Next Step Guidance */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Proposal flow:</span>{" "}
            <strong className="font-semibold text-slate-800">
              {isDraft && (canSend ? "Proposal is in Draft. Prepare terms and confirm sending to deliver to customer." : `Proposal is in Draft (Lead is at ${lead.status}). Move lead to Proposal Sent to send to customer.`)}
              {isSent && "Proposal has been Sent. Awaiting customer feedback or requested revisions."}
              {isRevision && "Proposal is in Negotiation. Prepare revised revisions or record customer feedback."}
              {isAccepted && "Proposal was Accepted! Deal has been won."}
              {isDeclined && "Proposal was Declined. Review feedback to prepare a revision or mark deal lost."}
            </strong>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/60 pt-3">
          {isOpen && isDraft && (
            <>
              {canSend ? (
                <button
                  type="button"
                  onClick={() => onOpenAction("send")}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
                >
                  <Send size={13} /> Review & Send Proposal
                </button>
              ) : (
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600">
                  Draft saved. Move lead to <strong>Proposal Sent</strong> to deliver.
                </span>
              )}
              <button
                type="button"
                onClick={onOpenEditRevision}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={13} /> Edit Draft
              </button>
            </>
          )}

          {isOpen && isSent && (
            <>
              <button
                type="button"
                onClick={() => onOpenAction("revision")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                <MessageSquare size={13} /> Move to Revision / Negotiation
              </button>
              <button
                type="button"
                onClick={onOpenEditRevision}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={13} /> Create New Revision
              </button>
              <button
                type="button"
                onClick={() => onOpenAction("accept")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Check size={13} /> Accept Proposal
              </button>
              <button
                type="button"
                onClick={() => onOpenAction("decline")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <X size={13} /> Decline Proposal
              </button>
            </>
          )}

          {isOpen && isRevision && (
            <>
              <button
                type="button"
                onClick={onOpenEditRevision}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={13} /> Create New Revision
              </button>
              <button
                type="button"
                onClick={() => onOpenAction("negotiate")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                <MessageSquare size={13} /> Record Negotiation Note
              </button>
              <button
                type="button"
                onClick={() => onOpenAction("accept")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Check size={13} /> Accept Proposal
              </button>
              <button
                type="button"
                onClick={() => onOpenAction("decline")}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <X size={13} /> Decline Proposal
              </button>
            </>
          )}

          {isOpen && isDeclined && (
            <button
              type="button"
              onClick={onOpenEditRevision}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus size={13} /> Prepare Revised Proposal
            </button>
          )}

          {!isOpen && (
            <span className="text-xs text-slate-500 italic">
              Lead is closed ({lead.outcome}). Proposal actions are disabled.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
