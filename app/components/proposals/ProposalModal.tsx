"use client";

import { useState, type FormEvent } from "react";
import { X, Check, Plus, AlertCircle, FileText, Sparkles } from "lucide-react";
import { useCreateProposal, useUpdateProposal } from "@/app/hooks/useProposals";
import type { Proposal } from "@/app/types";

const CURRENCIES = [
  { code: "INR", label: "INR (₹) - Indian Rupee" },
  { code: "USD", label: "USD ($) - US Dollar" },
  { code: "EUR", label: "EUR (€) - Euro" },
  { code: "GBP", label: "GBP (£) - British Pound" },
  { code: "AED", label: "AED (د.إ) - UAE Dirham" },
  { code: "SGD", label: "SGD (S$) - Singapore Dollar" },
  { code: "CAD", label: "CAD ($) - Canadian Dollar" },
  { code: "AUD", label: "AUD ($) - Australian Dollar" },
];

const PREDEFINED_SCOPES = [
  "Web Application VAPT",
  "Mobile App Security (iOS/Android)",
  "API Security Assessment",
  "Network Architecture & Penetration Testing",
  "Cloud Infrastructure Review (AWS/Azure/GCP)",
  "Source Code Security Audit",
  "Red Team Simulation",
  "Compliance & SOC2 Readiness",
];

interface ProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadId: string;
  leadName?: string;
  existingProposal?: Proposal | null;
  onSaved?: (proposal: Proposal) => void;
}

export function ProposalModal({
  isOpen,
  onClose,
  leadId,
  leadName,
  existingProposal,
  onSaved,
}: ProposalModalProps) {
  const isEdit = Boolean(existingProposal?._id);
  const createProposal = useCreateProposal();
  const updateProposal = useUpdateProposal();

  const [value, setValue] = useState<string>(() =>
    existingProposal?.value !== undefined && existingProposal?.value !== null
      ? String(existingProposal.value)
      : ""
  );
  const [currency, setCurrency] = useState<string>(() => existingProposal?.currency || "INR");
  const [testingScope, setTestingScope] = useState<string[]>(() => existingProposal?.testingScope || []);
  const [customScope, setCustomScope] = useState("");
  const [commercialTerms, setCommercialTerms] = useState<string>(() => existingProposal?.commercialTerms || "");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const isSaving = createProposal.isPending || updateProposal.isPending;

  function toggleScope(item: string) {
    setTestingScope((current) =>
      current.includes(item) ? current.filter((s) => s !== item) : [...current, item]
    );
  }

  function addCustomScope() {
    const trimmed = customScope.trim();
    if (trimmed && !testingScope.includes(trimmed)) {
      setTestingScope((current) => [...current, trimmed]);
      setCustomScope("");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const payload = {
      leadId,
      value: value ? Number(value) : undefined,
      currency,
      testingScope,
      commercialTerms: commercialTerms.trim(),
    };

    try {
      if (isEdit && existingProposal?._id) {
        const res = await updateProposal.mutateAsync({
          id: existingProposal._id,
          data: payload,
        });
        if (onSaved && res?.data?.data) {
          onSaved(res.data.data);
        }
      } else {
        const res = await createProposal.mutateAsync(payload);
        if (onSaved && res?.data?.data) {
          onSaved(res.data.data);
        }
      }
      onClose();
    } catch (err: unknown) {
      const msg =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : err instanceof Error
          ? err.message
          : "Failed to save proposal";
      setError(msg || "Failed to save proposal");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proposal-modal-title"
        className="max-h-[min(90vh,760px)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText size={18} />
            </span>
            <div>
              <h2 id="proposal-modal-title" className="text-base font-bold text-slate-900">
                {isEdit ? "Edit Proposal" : "Create Proposal"}
              </h2>
              <p className="text-xs text-slate-500">
                {leadName ? `For ${leadName} · ` : ""}
                Status: <span className="font-semibold text-emerald-600">Active</span>
                {isEdit ? ` (Revision ${(existingProposal?.currentRevisionNumber || 1) + 1})` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Informational callout */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-600">
          {isEdit ? (
            <p className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary shrink-0" />
              <span>
                Saving will archive the previous version as a <strong>revised</strong> snapshot and activate these updated terms.
              </span>
            </p>
          ) : (
            <p>
              This proposal will be created and marked as <strong>active</strong>. You can update terms at any time to create revision snapshots.
            </p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Value & Currency */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Amount
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 150000"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Scope of Service */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Scope of Service
            </label>
            <p className="text-[11px] text-slate-400 mb-2">Select included security testing services or add custom items:</p>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {PREDEFINED_SCOPES.map((scope) => {
                const active = testingScope.includes(scope);
                return (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => toggleScope(scope)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-primary bg-primary text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {scope}
                  </button>
                );
              })}
            </div>

            {/* Custom scope input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customScope}
                onChange={(e) => setCustomScope(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomScope();
                  }
                }}
                placeholder="Add other custom service scope..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={addCustomScope}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Selected scopes chip review */}
            {testingScope.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 w-full mb-1">
                  Selected Scope ({testingScope.length})
                </span>
                {testingScope.map((scope) => (
                  <span
                    key={scope}
                    className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700 shadow-xs"
                  >
                    {scope}
                    <button
                      type="button"
                      onClick={() => toggleScope(scope)}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 3. Commercial Terms & Conditions */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Commercial Terms &amp; Conditions
            </label>
            <textarea
              rows={4}
              value={commercialTerms}
              onChange={(e) => setCommercialTerms(e.target.value)}
              placeholder="e.g. 50% advance on PO, 50% upon final report delivery. Validity: 30 days. SLA: 2 retests included within 60 days."
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-800 placeholder-slate-400 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 leading-relaxed resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-primary/20 hover:bg-primary-hover disabled:opacity-50 transition"
            >
              {isSaving ? "Saving..." : isEdit ? "Update Proposal (Save Revision)" : "Create & Activate Proposal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
