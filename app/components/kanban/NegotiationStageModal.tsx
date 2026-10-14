"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useRecordProposalDecision } from "@/app/hooks/useProposals";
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

  const modalInputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all outline-none";

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !recordDecision.isPending) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="kanban-negotiation-title"
        className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl animate-scale-in sm:p-7"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="kanban-negotiation-title" className="text-sm font-black uppercase tracking-wider text-slate-900">
              RECORD NEGOTIATION NOTE
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Suggested note for moving lead {lead.firstName} {lead.lastName ?? ""} to Negotiation (not mandatory).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={recordDecision.isPending}
            aria-label="Close dialog"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form className="space-y-4 pt-5" onSubmit={submit}>
          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              CUSTOMER RESPONSE (OPTIONAL)
            </label>
            <textarea
              className={`${modalInputClass} resize-y`}
              rows={3}
              value={customerMessage}
              placeholder="Record feedback, objection, or discount request from client."
              onChange={(event) => setCustomerMessage(event.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              INTERNAL NOTE (SAVED TO TIMELINE)
            </label>
            <textarea
              className={`${modalInputClass} resize-y`}
              rows={2}
              value={note}
              placeholder="Internal negotiation context or next adjustment strategy."
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
              {error}
            </p>
          )}

          <div className="space-y-2 pt-2">
            <button
              type="submit"
              disabled={recordDecision.isPending}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3.5 text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-emerald-500/10 transition-all hover:bg-slate-900 disabled:opacity-50"
            >
              {recordDecision.isPending ? "Saving..." : "SAVE NOTE & MOVE STAGE"}
            </button>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                disabled={recordDecision.isPending}
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200 py-3 text-[10px] font-black uppercase tracking-widest text-slate-700 transition-all hover:bg-slate-50"
              >
                SKIP & MOVE STAGE ONLY
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
