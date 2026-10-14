"use client";

import { useState, type FormEvent } from "react";
import { MessageSquare } from "lucide-react";
import { useRecordProposalDecision } from "@/app/hooks/useProposals";
import {
  UniversalModal,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import type { Lead, Proposal } from "@/app/types";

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
  return error instanceof Error ? error.message : "The proposal decision could not be recorded.";
}

export function NegotiationStageModal({
  lead,
  proposal,
  onClose,
  onComplete,
  onSkip,
}: {
  lead: Lead;
  proposal: Proposal;
  onClose: () => void;
  onComplete: () => void;
  onSkip?: () => void;
}) {
  const [customerMessage, setCustomerMessage] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const recordDecision = useRecordProposalDecision();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await recordDecision.mutateAsync({
        id: proposal._id,
        data: {
          status: "Negotiation",
          ...(customerMessage.trim() ? { customerMessage: customerMessage.trim() } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      });
      onComplete();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  }

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all outline-none resize-y";

  return (
    <UniversalModal
      isOpen={true}
      onClose={onClose}
      size="md"
      isSubmitting={recordDecision.isPending}
      icon={<MessageSquare size={18} className="text-emerald-600" />}
      title="Record Negotiation Note"
      subtitle={`For ${lead.firstName} ${lead.lastName ?? ""} · Moving to Negotiation`}
      footer={
        <>
          <button
            type="button"
            disabled={recordDecision.isPending}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          {onSkip && (
            <button
              type="button"
              disabled={recordDecision.isPending}
              onClick={onSkip}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              Skip Note
            </button>
          )}
          <button
            type="submit"
            form="negotiation-stage-form"
            disabled={recordDecision.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50 shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            {recordDecision.isPending ? "Saving..." : "Save Note & Move"}
          </button>
        </>
      }
    >
      <form id="negotiation-stage-form" onSubmit={submit} className="space-y-4">
        <UniversalModalField
          label="Customer Response"
          caption="Optional client feedback"
        >
          <textarea
            className={inputClass}
            rows={3}
            value={customerMessage}
            placeholder="Record feedback, objection, or discount request from client."
            onChange={(event) => setCustomerMessage(event.target.value)}
          />
        </UniversalModalField>

        <UniversalModalField
          label="Internal Strategy Note"
          caption="Saved to activity timeline"
        >
          <textarea
            className={inputClass}
            rows={2}
            value={note}
            placeholder="Internal negotiation context or next adjustment strategy."
            onChange={(event) => setNote(event.target.value)}
          />
        </UniversalModalField>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-600">
            {error}
          </p>
        )}
      </form>
    </UniversalModal>
  );
}
