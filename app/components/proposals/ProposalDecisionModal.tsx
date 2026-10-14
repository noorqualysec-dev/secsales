"use client";

import { useState, type FormEvent } from "react";
import { Check, MessageSquare, Send, X, AlertTriangle, ShieldCheck } from "lucide-react";
import { useSendProposal, useRecordProposalDecision } from "@/app/hooks/useProposals";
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
    "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="proposal-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                actionType === "send"
                  ? "bg-blue-50 text-blue-600"
                  : actionType === "negotiate" || actionType === "revision"
                  ? "bg-amber-50 text-amber-600"
                  : actionType === "accept"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              {actionType === "send" && <Send size={15} />}
              {(actionType === "negotiate" || actionType === "revision") && <MessageSquare size={15} />}
              {actionType === "accept" && <Check size={15} />}
              {(actionType === "reject" || actionType === "decline") && <AlertTriangle size={15} />}
            </span>
            <div>
              <h2 id="proposal-modal-title" className="text-sm font-semibold text-slate-900">
                {actionType === "send" && "Send Proposal to Customer"}
                {actionType === "negotiate" && "Record Negotiation & Feedback"}
                {actionType === "revision" && "Move Proposal to Revision (Negotiation)"}
                {actionType === "accept" && "Accept Proposal & Win Deal"}
                {(actionType === "reject" || actionType === "decline") && "Decline Proposal"}
              </h2>
              <p className="text-[11px] text-slate-500">
                Proposal #{proposal._id.slice(-8).toUpperCase()} · Current value: {formattedAmount}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </header>

        <form onSubmit={submit} className="space-y-4 p-5">
          {actionType === "send" && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-800">
              <p className="font-medium">Ready to deliver the proposal?</p>
              <p className="mt-1 text-blue-700 leading-relaxed">
                Confirming send updates the proposal status to <strong>Sent</strong> and moves the linked lead stage to{" "}
                <strong>Proposal Sent</strong>.
              </p>
            </div>
          )}

          {actionType === "revision" && (
            <div className="rounded-lg border border-amber-100 bg-amber-50/70 p-3.5 text-xs text-amber-800">
              <p className="font-medium">Move Proposal to Revision Stage</p>
              <p className="mt-1 text-amber-700 leading-relaxed">
                Moving this proposal to <strong>Revision</strong> stage automatically moves the linked lead stage to{" "}
                <strong>Negotiation</strong>. Any note entered below will be recorded directly on the proposal timeline.
              </p>
            </div>
          )}

          {actionType === "accept" && (
            <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-3.5 text-xs text-emerald-800">
              <p className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck size={14} className="text-emerald-600" />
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
              <div className="rounded-lg border border-rose-100 bg-rose-50/60 p-3.5 text-xs text-rose-800">
                <p className="font-medium">Record customer decline or requested changes</p>
                <p className="mt-1 text-rose-700 leading-relaxed">
                  You can either mark the deal permanently lost, or record this decline while keeping the lead open to
                  prepare a revised counter-proposal.
                </p>
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFinalDecision}
                    onChange={(e) => setIsFinalDecision(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <div>
                    <span className="block text-xs font-medium text-slate-800">
                      Final decision: Mark lead as Lost
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Check this if customer decided not to proceed. A reason is required when marking as lost.
                    </span>
                  </div>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-700">
                  Decline Reason {isFinalDecision && <span className="text-rose-600">*</span>}
                </span>
                <input
                  type="text"
                  required={isFinalDecision}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Budget constraints, Competitor chosen, Project postponed"
                  className={inputClass}
                />
              </label>
            </div>
          )}

          {(actionType === "negotiate" || actionType === "revision" || actionType === "reject" || actionType === "decline" || actionType === "accept") && (
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">Customer feedback / message (optional)</span>
              <textarea
                rows={2}
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder="What did the client say or request?"
                className={`${inputClass} resize-y`}
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">
              {actionType === "send" ? "Send note (optional)" : "Internal note (saved to proposal timeline)"}
            </span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Notes recorded on this proposal..."
              className={`${inputClass} resize-y`}
            />
          </label>

          {validationError && (
            <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {validationError}
            </div>
          )}

          <footer className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium text-white transition disabled:opacity-50 ${
                actionType === "send"
                  ? "bg-blue-600 hover:bg-blue-700"
                  : actionType === "negotiate" || actionType === "revision"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : actionType === "accept"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {isSaving ? "Saving..." : (
                <>
                  {actionType === "send" && <Send size={13} />}
                  {(actionType === "negotiate" || actionType === "revision") && <MessageSquare size={13} />}
                  {actionType === "accept" && <Check size={13} />}
                  {(actionType === "reject" || actionType === "decline") && <X size={13} />}
                  {actionType === "send" && "Confirm & Send"}
                  {actionType === "negotiate" && "Save Negotiation"}
                  {actionType === "revision" && "Move to Revision"}
                  {actionType === "accept" && "Accept & Win Deal"}
                  {(actionType === "reject" || actionType === "decline") && (isFinalDecision ? "Confirm Loss" : "Record Decline")}
                </>
              )}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
