"use client";

import { useState, type FormEvent } from "react";
import { Check, MessageSquare, Send, AlertTriangle, ShieldCheck } from "lucide-react";
import { useSendProposal, useRecordProposalDecision } from "@/app/hooks/useProposals";
import {
  UniversalModal,
  UniversalModalField,
  UniversalModalGrid,
} from "@/app/core/modal/UniversalModal";
import type { Proposal } from "@/app/types";

export type ProposalActionType = "send" | "negotiate" | "revision" | "accept" | "reject" | "decline";

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = response.data;
      if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
        return data.message;
      }
    }
  }
  return error instanceof Error ? error.message : "The proposal action could not be completed.";
}

export function ProposalDecisionModal({
  proposal,
  actionType,
  onClose,
  onSuccess,
}: {
  proposal: Proposal;
  actionType: ProposalActionType;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [customerMessage, setCustomerMessage] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [isFinalDecision, setIsFinalDecision] = useState(false);
  const [validationError, setValidationError] = useState("");

  const sendProposal = useSendProposal();
  const recordDecision = useRecordProposalDecision();
  const isSaving = sendProposal.isPending || recordDecision.isPending;

  const currentRevision = proposal.currentRevision;
  const proposalValue = currentRevision?.value ?? proposal.value;
  const proposalCurrency = currentRevision?.currency ?? proposal.currency ?? "INR";
  const formattedAmount = proposalValue !== undefined
    ? new Intl.NumberFormat("en", { style: "currency", currency: proposalCurrency }).format(Number(proposalValue))
    : "Amount not specified";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError("");

    try {
      if (actionType === "send") {
        await sendProposal.mutateAsync({
          id: proposal._id,
          note: note.trim() || undefined,
        });
      } else if (actionType === "negotiate" || actionType === "revision") {
        await recordDecision.mutateAsync({
          id: proposal._id,
          data: {
            status: "Negotiation",
            customerMessage: customerMessage.trim() || undefined,
            note: note.trim() || undefined,
          },
        });
      } else if (actionType === "accept") {
        await recordDecision.mutateAsync({
          id: proposal._id,
          data: {
            status: "Won",
            customerMessage: customerMessage.trim() || undefined,
            note: note.trim() || undefined,
          },
        });
      } else if (actionType === "reject" || actionType === "decline") {
        if (isFinalDecision && !reason.trim()) {
          setValidationError("Please specify a reason when marking the deal as lost / final decline.");
          return;
        }
        await recordDecision.mutateAsync({
          id: proposal._id,
          data: {
            status: "Lost",
            finalDecision: isFinalDecision,
            reason: reason.trim() || undefined,
            customerMessage: customerMessage.trim() || undefined,
            note: note.trim() || undefined,
          },
        });
      }
      onSuccess();
    } catch (err) {
      setValidationError(getErrorMessage(err));
    }
  }

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all outline-none resize-y";

  const modalTitles: Record<ProposalActionType, string> = {
    send: "Send Proposal to Customer",
    negotiate: "Record Negotiation & Feedback",
    revision: "Move Proposal to Revision",
    accept: "Accept Proposal & Win Deal",
    reject: "Decline Proposal",
    decline: "Decline Proposal",
  };

  const modalIcons: Record<ProposalActionType, React.ReactNode> = {
    send: <Send size={18} className="text-blue-600" />,
    negotiate: <MessageSquare size={18} className="text-amber-600" />,
    revision: <MessageSquare size={18} className="text-amber-600" />,
    accept: <Check size={18} className="text-emerald-600" />,
    reject: <AlertTriangle size={18} className="text-rose-600" />,
    decline: <AlertTriangle size={18} className="text-rose-600" />,
  };

  const actionButtonColors: Record<ProposalActionType, string> = {
    send: "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20",
    negotiate: "bg-amber-600 hover:bg-amber-700 shadow-amber-500/20",
    revision: "bg-amber-600 hover:bg-amber-700 shadow-amber-500/20",
    accept: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20",
    reject: "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20",
    decline: "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20",
  };

  return (
    <UniversalModal
      isOpen={true}
      onClose={onClose}
      size="lg"
      isSubmitting={isSaving}
      icon={modalIcons[actionType]}
      title={modalTitles[actionType]}
      subtitle={`Proposal #${proposal._id.slice(-8).toUpperCase()} · Current value: ${formattedAmount}`}
      footer={
        <>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="proposal-decision-form"
            disabled={isSaving}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white transition disabled:opacity-50 shadow-md cursor-pointer ${actionButtonColors[actionType]}`}
          >
            {isSaving ? "Saving..." : (
              <>
                {actionType === "send" && <Send size={14} />}
                {(actionType === "negotiate" || actionType === "revision") && <MessageSquare size={14} />}
                {actionType === "accept" && <Check size={14} />}
                {(actionType === "reject" || actionType === "decline") && <AlertTriangle size={14} />}
                {actionType === "send" && "Confirm & Send"}
                {actionType === "negotiate" && "Save Negotiation"}
                {actionType === "revision" && "Move to Revision"}
                {actionType === "accept" && "Accept & Win Deal"}
                {(actionType === "reject" || actionType === "decline") && (isFinalDecision ? "Confirm Loss" : "Record Decline")}
              </>
            )}
          </button>
        </>
      }
    >
      <form id="proposal-decision-form" onSubmit={submit} className="space-y-4">
        {/* Context Alert Banner */}
        {actionType === "send" && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-blue-800">
            <p className="font-bold">Ready to deliver the proposal?</p>
            <p className="mt-1 text-blue-700 leading-relaxed">
              Confirming send updates the proposal status to <strong>Sent</strong> and moves the linked lead stage to{" "}
              <strong>Proposal Sent</strong>.
            </p>
          </div>
        )}

        {actionType === "revision" && (
          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-xs text-amber-800">
            <p className="font-bold">Move Proposal to Revision Stage</p>
            <p className="mt-1 text-amber-700 leading-relaxed">
              Moving this proposal to <strong>Revision</strong> stage automatically moves the linked lead stage to{" "}
              <strong>Negotiation</strong>. Any note entered below will be recorded directly on the proposal timeline.
            </p>
          </div>
        )}

        {actionType === "accept" && (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-xs text-emerald-800">
            <p className="flex items-center gap-1.5 font-bold">
              <ShieldCheck size={16} className="text-emerald-600" />
              Customer Accepted the Offer!
            </p>
            <p className="mt-1 text-emerald-700 leading-relaxed">
              Recording acceptance marks this proposal as <strong>Accepted</strong> and officially marks the lead
              outcome as <strong className="uppercase">Won</strong> in the CRM pipeline.
            </p>
          </div>
        )}

        {(actionType === "reject" || actionType === "decline") && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4 text-xs text-rose-800">
              <p className="font-bold">Record customer decline or requested changes</p>
              <p className="mt-1 text-rose-700 leading-relaxed">
                You can either mark the deal permanently lost, or record this decline while keeping the lead open to
                prepare a revised counter-proposal.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFinalDecision}
                  onChange={(e) => setIsFinalDecision(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-800">
                    Final decision: Mark lead as Lost
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Check this if customer decided not to proceed. A reason is required when marking as lost.
                  </span>
                </div>
              </label>
            </div>

            <UniversalModalField
              label="Decline Reason"
              required={isFinalDecision}
              caption="Required if marking deal lost"
            >
              <input
                type="text"
                required={isFinalDecision}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Budget constraints, Competitor chosen, Project postponed"
                className={inputClass}
              />
            </UniversalModalField>
          </div>
        )}

        {/* 2-Column Responsive Grid for Messages and Notes */}
        <UniversalModalGrid cols={2} gap="gap-4">
          {(actionType === "negotiate" || actionType === "revision" || actionType === "reject" || actionType === "decline" || actionType === "accept") && (
            <UniversalModalField
              label="Customer Feedback"
              caption="Optional client remarks"
              colSpan={1}
            >
              <textarea
                rows={3}
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder="What did the client say or request?"
                className={inputClass}
              />
            </UniversalModalField>
          )}

          <UniversalModalField
            label={actionType === "send" ? "Send Note" : "Internal Strategy Note"}
            caption="Saved to proposal timeline"
            colSpan={actionType === "send" ? "full" : 1}
          >
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Notes recorded on this proposal..."
              className={inputClass}
            />
          </UniversalModalField>
        </UniversalModalGrid>

        {validationError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-700 animate-fade-in">
            {validationError}
          </div>
        )}
      </form>
    </UniversalModal>
  );
}
