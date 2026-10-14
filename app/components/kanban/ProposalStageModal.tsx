"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { useCreateProposal, useSendProposal, useUpdateProposal } from "@/app/hooks/useProposals";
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
  const inputClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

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
      }
      if (onSaved) {
        onSaved();
      } else {
        onClose();
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  }

  const canSend = ["Proposal Sent", "Negotiation"].includes(lead.status);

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
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="kanban-proposal-title" className="max-h-[min(90vh,800px)] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2 id="kanban-proposal-title" className="text-sm font-semibold text-slate-900">Prepare and send proposal</h2>
            <p className="mt-1 text-xs text-slate-500">For {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ""}. Sending the offer moves this lead to Proposal Sent.</p>
          </div>
          <button type="button" onClick={onClose} disabled={isSaving} aria-label="Close proposal dialog" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X size={16} /></button>
        </header>
        {!isConfirming ? <form className="space-y-4 p-5" onSubmit={submit}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_100px]">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Offer amount (optional)</span>
              <input className={inputClass} type="number" min="0" step="0.01" value={form.value} onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Currency</span>
              <input className={inputClass} maxLength={3} minLength={3} pattern="[A-Za-z]{3}" required={!!form.value} value={form.currency} onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value.toUpperCase() }))} />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-slate-600">Testing scope</legend>
            <div className="flex flex-wrap gap-2">
              {TEST_SCOPES.map((scope) => {
                const selected = form.testingScope.includes(scope);
                return (
                  <button key={scope} type="button" aria-pressed={selected} onClick={() => toggleScope(scope)} className={`rounded-full border px-2.5 py-1 text-xs transition ${selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"}`}>
                    {scope}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Commercial terms</span>
            <textarea className={`${inputClass} resize-y`} rows={2} value={form.commercialTerms} onChange={(event) => setForm((current) => ({ ...current, commercialTerms: event.target.value }))} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Internal notes</span>
            <textarea className={`${inputClass} resize-y`} rows={2} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
          {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
          <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" onClick={onClose} disabled={isSaving} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="button" onClick={saveDraftOnly} disabled={isSaving || form.testingScope.length === 0} className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50">
              {isSaving ? "Saving..." : existingProposal ? "Save revision only" : "Save draft only"}
            </button>
            {canSend ? (
              <button type="submit" disabled={isSaving || form.testingScope.length === 0} className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                {isSaving ? "Saving draft..." : "Save and review send"}
              </button>
            ) : (
              <span className="self-center text-[11px] text-slate-500 italic">
                Draft only (Lead is at {lead.status})
              </span>
            )}
          </footer>
        </form> : (
          <div className="space-y-4 p-5">
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Review before sending</h3>
              <p className="mt-1 text-xs text-slate-600">Saving the draft has not changed the lead stage. Confirm sending only when this offer is ready to be presented to the customer.</p>
              {form.value && <p className="mt-3 text-xs font-semibold text-slate-800">{form.currency} {Number(form.value).toLocaleString()}</p>}
              <p className="mt-2 text-xs text-slate-600"><span className="font-medium text-slate-700">Scope:</span> {form.testingScope.join(", ")}</p>
              {form.commercialTerms.trim() && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600"><span className="font-medium text-slate-700">Terms:</span> {form.commercialTerms}</p>}
            </div>
            {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
            <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => { if (onSaved) onSaved(); else onClose(); }} disabled={isSaving} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">Keep as draft / Close</button>
              <button type="button" onClick={() => { setError(""); setIsConfirming(false); }} disabled={isSaving} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">Back to edit</button>
              <button type="button" onClick={confirmSend} disabled={isSaving} className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                {isSaving ? "Sending proposal..." : "Confirm send"}
              </button>
            </footer>
          </div>
        )}
      </section>
    </div>
  );
}
