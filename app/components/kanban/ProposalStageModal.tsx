"use client";

import { useState, type FormEvent } from "react";
import { FileText, Send, CheckCircle2 } from "lucide-react";
import { useCreateProposal, useSendProposal, useUpdateProposal } from "@/app/hooks/useProposals";
import {
  UniversalModal,
  UniversalModalField,
  UniversalModalGrid,
} from "@/app/core/modal/UniversalModal";
import type { Lead, Proposal } from "@/app/types";

const TEST_SCOPES = [
  "Web App Pentest",
  "API Pentest",
  "Mobile App Pentest",
  "Cloud Security",
  "Network Pentest",
  "Social Engineering",
  "Source Code Review",
  "Red Team Exercise",
];

type ProposalForm = {
  value: string;
  currency: string;
  testingScope: string[];
  notes: string;
  commercialTerms: string;
};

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
  return error instanceof Error ? error.message : "The proposal could not be sent.";
}

export function ProposalStageModal({
  lead,
  existingProposal,
  onClose,
  onSent,
  onSaved,
}: {
  lead: Lead;
  existingProposal?: Proposal;
  onClose: () => void;
  onSent: () => void;
  onSaved?: () => void;
}) {
  const initialRevision = existingProposal?.currentRevision;
  const [form, setForm] = useState<ProposalForm>({
    value: initialRevision?.value === undefined ? "" : String(initialRevision.value),
    currency: initialRevision?.currency ?? "INR",
    testingScope: initialRevision?.scope ?? initialRevision?.testingScope ?? existingProposal?.testingScope ?? [],
    notes: initialRevision?.notes ?? existingProposal?.notes ?? "",
    commercialTerms: initialRevision?.commercialTerms ?? "",
  });
  const [proposalId, setProposalId] = useState(existingProposal?._id ?? "");
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState("");
  const createProposal = useCreateProposal();
  const updateProposal = useUpdateProposal();
  const sendProposal = useSendProposal();
  const isSaving = createProposal.isPending || updateProposal.isPending || sendProposal.isPending;

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all outline-none";

  function toggleScope(scope: string) {
    setForm((current) => ({
      ...current,
      testingScope: current.testingScope.includes(scope)
        ? current.testingScope.filter((item) => item !== scope)
        : [...current.testingScope, scope],
    }));
  }

  async function saveDraftOnly() {
    setError("");
    if (form.testingScope.length === 0) {
      setError("Select at least one service in the proposal scope.");
      return;
    }

    const payload = {
      ...(form.value ? { value: Number(form.value), currency: form.currency } : {}),
      testingScope: form.testingScope,
      notes: form.notes,
      commercialTerms: form.commercialTerms,
    };

    try {
      if (proposalId) {
        await updateProposal.mutateAsync({ id: proposalId, data: payload });
      } else {
        const response = await createProposal.mutateAsync({ ...payload, lead: lead._id });
        const id = response.data.data?._id;
        if (!id) throw new Error("The proposal draft was created but its ID was not returned.");
        setProposalId(id);
      }
      if (onSaved) onSaved();
      else onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  }

  const canSend = lead.status === "Proposal Sent" || lead.status === "Negotiation";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (form.testingScope.length === 0) {
      setError("Select at least one service in the proposal scope.");
      return;
    }

    if (!canSend) {
      await saveDraftOnly();
      return;
    }

    const payload = {
      ...(form.value ? { value: Number(form.value), currency: form.currency } : {}),
      testingScope: form.testingScope,
      notes: form.notes,
      commercialTerms: form.commercialTerms,
    };

    try {
      let id = proposalId;
      if (id) {
        await updateProposal.mutateAsync({ id, data: payload });
      } else {
        const response = await createProposal.mutateAsync({ ...payload, lead: lead._id });
        id = response.data.data?._id;
        if (!id) throw new Error("The proposal draft was created but its ID was not returned.");
        setProposalId(id);
      }
      setIsConfirming(true);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  }

  async function confirmSend() {
    if (!canSend) {
      setError("Cannot send proposal unless the lead is in Proposal Sent or Negotiation stage.");
      setIsConfirming(false);
      return;
    }
    if (!proposalId) {
      setError("Save the proposal draft before sending it.");
      setIsConfirming(false);
      return;
    }
    setError("");
    try {
      await sendProposal.mutateAsync({ id: proposalId });
      onSent();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  }

  return (
    <UniversalModal
      isOpen={true}
      onClose={onClose}
      size="xl"
      isSubmitting={isSaving}
      icon={<FileText size={18} />}
      title={isConfirming ? "Review Proposal Before Sending" : "Prepare Proposal"}
      subtitle={`For ${lead.firstName} ${lead.lastName || ""}${lead.company ? ` · ${lead.company}` : ""}`}
      footer={
        !isConfirming ? (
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
              type="button"
              onClick={saveDraftOnly}
              disabled={isSaving || form.testingScope.length === 0}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? "Saving..." : existingProposal ? "Save Revision Only" : "Save Draft Only"}
            </button>
            {canSend ? (
              <button
                type="submit"
                form="proposal-stage-form"
                disabled={isSaving || form.testingScope.length === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50 shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                {isSaving ? "Saving..." : "Review & Send"}
              </button>
            ) : (
              <span className="self-center text-[11px] text-slate-500 italic pr-2">
                Draft only (Lead at {lead.status})
              </span>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => { if (onSaved) onSaved(); else onClose(); }}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              Keep as Draft
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => { setError(""); setIsConfirming(false); }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              Back to Edit
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={confirmSend}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50 shadow-md shadow-indigo-500/20 cursor-pointer"
            >
              <Send size={13} />
              {isSaving ? "Sending Proposal..." : "Confirm & Send"}
            </button>
          </>
        )
      }
    >
      {!isConfirming ? (
        <form id="proposal-stage-form" onSubmit={submit} className="space-y-4">
          <UniversalModalGrid cols={3} gap="gap-4">
            {/* Offer Amount (2 cols) & Currency (1 col) */}
            <UniversalModalField label="Offer Amount" colSpan={2} caption="Optional">
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 150000"
                value={form.value}
                onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))}
              />
            </UniversalModalField>

            <UniversalModalField label="Currency" colSpan={1} required={!!form.value}>
              <input
                className={inputClass}
                maxLength={3}
                minLength={3}
                pattern="[A-Za-z]{3}"
                required={!!form.value}
                value={form.currency}
                onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value.toUpperCase() }))}
              />
            </UniversalModalField>

            {/* Scope Selection (Full 3 cols) */}
            <div className="col-span-full">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block select-none">
                Testing Scope <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TEST_SCOPES.map((scope) => {
                  const selected = form.testingScope.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleScope(scope)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2 Side-by-Side Textareas for Commercial Terms & Internal Notes */}
            <div className="col-span-full">
              <UniversalModalGrid cols={2} gap="gap-4">
                <UniversalModalField label="Commercial Terms" caption="Visible in client agreement" colSpan={1}>
                  <textarea
                    className={`${inputClass} resize-y`}
                    rows={3}
                    placeholder="Payment milestones, deliverables schedule, or warranty terms..."
                    value={form.commercialTerms}
                    onChange={(event) => setForm((current) => ({ ...current, commercialTerms: event.target.value }))}
                  />
                </UniversalModalField>

                <UniversalModalField label="Internal Notes" caption="Internal sales notes" colSpan={1}>
                  <textarea
                    className={`${inputClass} resize-y`}
                    rows={3}
                    placeholder="Internal margin calculations, approval history, or risk notes..."
                    value={form.notes}
                    onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                  />
                </UniversalModalField>
              </UniversalModalGrid>
            </div>
          </UniversalModalGrid>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-700 animate-fade-in">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
            <div className="flex items-center gap-2 mb-2 text-indigo-700 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 size={16} />
              Review Before Sending
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Confirming send delivers this offer to the customer and officially transitions this lead to <strong>Proposal Sent</strong>.
            </p>
            {form.value && (
              <p className="mt-3 text-sm font-black text-slate-900">
                Total Value: {form.currency} {Number(form.value).toLocaleString()}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-700">
              <span className="font-bold text-slate-900">Scope:</span> {form.testingScope.join(", ")}
            </p>
            {form.commercialTerms.trim() && (
              <p className="mt-2 whitespace-pre-wrap text-xs text-slate-700">
                <span className="font-bold text-slate-900">Terms:</span> {form.commercialTerms}
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-700 animate-fade-in">
              {error}
            </p>
          )}
        </div>
      )}
    </UniversalModal>
  );
}
