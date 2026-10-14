"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useProposals,
  useCreateProposal,
  useUpdateProposal,
  useSendProposal,
  useRecordProposalDecision,
} from "@/app/hooks/useProposals";
import { useLeads } from "@/app/hooks/useLeads";
import type { Lead, Proposal, ProposalStatus } from "@/app/types";
import { FileText, Plus, Send, Pencil, History, Check, X, MessageSquare, Search, SlidersHorizontal, Building2, CalendarDays } from "lucide-react";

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

const statusColors: Record<ProposalStatus, string> = {
  Draft: "bg-slate-100 text-slate-700",
  "Proposal Sent": "bg-blue-50 text-blue-700",
  Negotiation: "bg-amber-50 text-amber-700",
  Won: "bg-emerald-50 text-emerald-700",
  Lost: "bg-rose-50 text-rose-700",
};

function formatProposalStage(status: ProposalStatus | string): string {
  if (status === "Draft") return "Draft";
  if (status === "Proposal Sent" || status === "Sent") return "Proposal Sent";
  if (status === "Negotiation" || status === "In Negotiation" || status === "Revision") return "Negotiation";
  if (status === "Won" || status === "Accepted") return "Won";
  if (status === "Lost" || status === "Declined" || status === "Rejected") return "Lost";
  return status;
}

type ProposalForm = {
  leadId: string;
  value: string;
  currency: string;
  testingScope: string[];
  notes: string;
  commercialTerms: string;
};

const emptyForm: ProposalForm = {
  leadId: "",
  value: "",
  currency: "INR",
  testingScope: [],
  notes: "",
  commercialTerms: "",
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = response.data;
      if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
        return data.message;
      }
    }
  }
  return error instanceof Error ? error.message : "The action could not be completed.";
}

function leadFromProposal(proposal: Proposal): Lead | null {
  const lead = proposal.lead ?? proposal.leadId;
  return typeof lead === "object" && lead !== null ? lead : null;
}

function formatAmount(value?: number | string, currency?: string) {
  if (value === undefined || value === null || value === "") return "Amount not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Amount unavailable";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function ProposalModal({
  initial,
  leads,
  onSave,
  onClose,
  isSaving,
  isEdit,
}: {
  initial: ProposalForm;
  leads: Lead[];
  onSave: (form: ProposalForm) => void;
  onClose: () => void;
  isSaving: boolean;
  isEdit: boolean;
}) {
  const [form, setForm] = useState(initial);
  const inputClass =
    "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

  function toggleScope(scope: string) {
    setForm((current) => ({
      ...current,
      testingScope: current.testingScope.includes(scope)
        ? current.testingScope.filter((item) => item !== scope)
        : [...current.testingScope, scope],
    }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-labelledby="proposal-editor-title" className="max-h-[min(90vh,800px)] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-5 py-4">
          <h2 id="proposal-editor-title" className="text-sm font-semibold text-slate-900">
            {isEdit ? "Prepare next revision" : "Create proposal draft"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Saving creates a proposal revision. It does not send the offer.
          </p>
        </div>
        <form
          className="space-y-4 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(form);
          }}
        >
          {!isEdit && (
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Lead</span>
              <select
                className={inputClass}
                required
                value={form.leadId}
                onChange={(event) => setForm((current) => ({ ...current, leadId: event.target.value }))}
              >
                <option value="">Select an open lead</option>
                {leads.map((lead) => (
                  <option key={lead._id} value={lead._id}>
                    {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_100px]">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Offer amount (optional)</span>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={form.value}
                onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">Currency</span>
              <input
                className={inputClass}
                maxLength={3}
                minLength={3}
                pattern="[A-Za-z]{3}"
                required={!!form.value}
                value={form.currency}
                onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value.toUpperCase() }))}
              />
            </label>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-medium text-slate-600">Testing scope</legend>
            <div className="flex flex-wrap gap-2">
              {TEST_SCOPES.map((scope) => {
                const selected = form.testingScope.includes(scope);
                return (
                  <button
                    key={scope}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleScope(scope)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {scope}
                  </button>
                );
              })}
            </div>
            {form.testingScope.length === 0 && (
              <p className="mt-1.5 text-xs text-rose-600">Select at least one scope.</p>
            )}
          </fieldset>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Commercial terms</span>
            <textarea
              className={`${inputClass} resize-y`}
              rows={2}
              value={form.commercialTerms}
              onChange={(event) => setForm((current) => ({ ...current, commercialTerms: event.target.value }))}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Internal notes</span>
            <textarea
              className={`${inputClass} resize-y`}
              rows={2}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </label>

          <div className="sticky bottom-0 -mx-5 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur">
            <button type="button" onClick={onClose} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || form.testingScope.length === 0}
              className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving…" : "Save draft revision"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProposalsPage() {
  const { data: proposalsData, isLoading, error } = useProposals();
  const { data: leadsData } = useLeads();
  const createProposal = useCreateProposal();
  const updateProposal = useUpdateProposal();
  const sendProposal = useSendProposal();
  const recordDecision = useRecordProposalDecision();
  const [modal, setModal] = useState<{ proposal?: Proposal } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProposalStatus | "All">("All");

  const proposals = proposalsData?.data ?? [];
  const normalizedSearch = search.trim().toLowerCase();
  const visibleProposals = proposals.filter((proposal) => {
    if (statusFilter !== "All" && proposal.status !== statusFilter) return false;
    if (!normalizedSearch) return true;
    const lead = leadFromProposal(proposal);
    const searchableValues = [
      lead ? `${lead.firstName} ${lead.lastName ?? ""}` : "",
      lead?.company ?? "",
      lead?.email ?? "",
      proposal._id,
      ...(proposal.currentRevision?.scope ?? proposal.currentRevision?.testingScope ?? proposal.testingScope ?? []),
    ];
    return searchableValues.some((value) => value.toLowerCase().includes(normalizedSearch));
  });
  const statusCounts = {
    all: proposals.length,
    draft: proposals.filter((proposal) => proposal.status === "Draft").length,
    awaiting: proposals.filter((proposal) => ["Proposal Sent", "Negotiation"].includes(proposal.status)).length,
    accepted: proposals.filter((proposal) => proposal.status === "Won").length,
  };
  const leads = leadsData?.data ?? [];
  const existingLeadIds = new Set(
    proposals.map((proposal) => {
      const lead = proposal.lead ?? proposal.leadId;
      return typeof lead === "string" ? lead : lead?._id;
    }).filter((id): id is string => Boolean(id))
  );
  const leadsWithoutProposal = leads.filter(
    (lead) => lead.outcome === "open" && !existingLeadIds.has(lead._id)
  );

  const saveError = createProposal.error ?? updateProposal.error;
  const actionError = sendProposal.error ?? recordDecision.error;

  function openEditor(proposal?: Proposal) {
    if (!proposal) {
      setModal({});
      return;
    }
    const revision = proposal.currentRevision;
    setModal({
      proposal,
    });
    setInitialForm({
      leadId: proposal.leadId && typeof proposal.leadId === "string" ? proposal.leadId : leadFromProposal(proposal)?._id ?? "",
      value: revision?.value === undefined ? "" : String(revision.value),
      currency: revision?.currency ?? "INR",
      testingScope: revision?.scope ?? revision?.testingScope ?? proposal.testingScope ?? [],
      notes: revision?.notes ?? proposal.notes ?? "",
      commercialTerms: revision?.commercialTerms ?? "",
    });
  }

  const [initialForm, setInitialForm] = useState<ProposalForm>(emptyForm);

  function closeEditor() {
    setModal(null);
    setInitialForm(emptyForm);
  }

  function saveForm(form: ProposalForm) {
    const payload = {
      ...(form.value ? { value: Number(form.value), currency: form.currency } : {}),
      testingScope: form.testingScope,
      notes: form.notes,
      commercialTerms: form.commercialTerms,
    };
    const onSuccess = () => closeEditor();

    if (modal?.proposal) {
      updateProposal.mutate({ id: modal.proposal._id, data: payload }, { onSuccess });
    } else {
      createProposal.mutate({ ...payload, lead: form.leadId }, { onSuccess });
    }
  }

  function confirmSend(proposal: Proposal) {
    if (!window.confirm("Send this saved proposal revision and move the lead to Proposal Sent?")) return;
    sendProposal.mutate({ id: proposal._id });
  }

  function recordCustomerDecision(
    proposal: Proposal,
    status: "Negotiation" | "Won" | "Lost",
    finalDecision = false
  ) {
    let reason: string | undefined;
    if (status === "Lost" && finalDecision) {
      reason = window.prompt("Enter the required reason for closing this lead as lost:")?.trim();
      if (!reason) return;
    }
    const customerMessage = window.prompt("Optional customer response (leave blank if none):")?.trim();
    if (customerMessage === null) return;
    const outcomeEffect =
      status === "Won"
        ? " and close the lead as won"
        : finalDecision
          ? " and close the lead as lost"
          : "";
    if (!window.confirm(`Record this customer decision as "${status}"${outcomeEffect}?`)) return;
    recordDecision.mutate({
      id: proposal._id,
      data: {
        status,
        ...(finalDecision ? { finalDecision: true, reason } : {}),
        ...(customerMessage ? { customerMessage } : {}),
      },
    });
  }

  if (error) {
    return <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Failed to load proposals. Please refresh and try again.</div>;
  }

  return (
    <>
      {modal && (
        <ProposalModal
          key={modal.proposal?._id ?? "new-proposal"}
          initial={modal.proposal ? initialForm : emptyForm}
          leads={leadsWithoutProposal}
          isEdit={!!modal.proposal}
          isSaving={createProposal.isPending || updateProposal.isPending}
          onSave={saveForm}
          onClose={closeEditor}
        />
      )}
      <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
        <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600"><FileText size={13} /> Sales workspace</p>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Proposals</h1>
            <p className="mt-1 text-sm text-slate-600">
              Prepare offers, track customer decisions, and manage revisions in one place.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
            <button
              type="button"
              disabled={leadsWithoutProposal.length === 0}
              onClick={() => openEditor()}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={15} /> New proposal
            </button>
            {leadsWithoutProposal.length === 0 && (
              <span className="text-xs text-slate-500">No open leads are available for a new proposal.</span>
            )}
          </div>
        </header>

        {(saveError || actionError) && (
          <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {getErrorMessage(saveError ?? actionError)}
          </div>
        )}

        {!isLoading && proposals.length > 0 && (
          <>
            <section aria-label="Proposal overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "All proposals", value: statusCounts.all, detail: "Across all stages" },
                { label: "Drafts", value: statusCounts.draft, detail: "Ready to prepare or send" },
                { label: "Awaiting response", value: statusCounts.awaiting, detail: "Sent or in negotiation" },
                { label: "Accepted", value: statusCounts.accepted, detail: "Customer-approved offers" },
              ].map((metric) => (
                <div key={metric.label} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{metric.value}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{metric.detail}</p>
                </div>
              ))}
            </section>

            <section aria-label="Find proposals" className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_220px] sm:items-end">
                <label>
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">Search proposals</span>
                  <span className="flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 shadow-sm transition focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                    <Search size={15} className="shrink-0 text-slate-400" />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Lead, company, email, scope or ID"
                      className="min-w-0 w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                    />
                  </span>
                </label>
                <label>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600"><SlidersHorizontal size={13} /> Status</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as ProposalStatus | "All")}
                    className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="All">All statuses</option>
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="In Negotiation">In negotiation</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500" aria-live="polite">
                  Showing <span className="font-semibold text-slate-700">{visibleProposals.length}</span> of {proposals.length} proposals
                </p>
                {(search || statusFilter !== "All") && (
                  <button
                    type="button"
                    onClick={() => { setSearch(""); setStatusFilter("All"); }}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-900"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </section>
          </>
        )}

        {isLoading ? (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4" aria-label="Loading proposals" aria-busy="true">
            {[1, 2, 3].map((item) => <div key={item} className="h-10 animate-pulse rounded-md bg-slate-100" />)}
          </div>
        ) : proposals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"><FileText size={21} /></div>
            <p className="text-sm font-semibold text-slate-900">Your proposals will appear here</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Create a proposal from an open lead when you are ready to define the offer and testing scope.</p>
            <button
              type="button"
              disabled={leadsWithoutProposal.length === 0}
              onClick={() => openEditor()}
              className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} /> Create first proposal
            </button>
          </div>
        ) : visibleProposals.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white px-5 py-10 text-center">
            <Search className="mx-auto mb-2 text-slate-400" size={22} />
            <p className="text-sm font-medium text-slate-800">No matching proposals</p>
            <p className="mt-1 text-xs text-slate-500">Try a different search term or status.</p>
            <button type="button" onClick={() => { setSearch(""); setStatusFilter("All"); }} className="mt-3 text-xs font-medium text-indigo-700 hover:text-indigo-900">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleProposals.map((proposal) => {
              const lead = leadFromProposal(proposal);
              const revision = proposal.currentRevision;
              const scope = revision?.scope ?? revision?.testingScope ?? proposal.testingScope ?? [];
              const isOpen = lead?.outcome === "open";
              const canDecide = isOpen && ["Proposal Sent", "Negotiation"].includes(proposal.status);
              const revisions = proposal.revisions ?? [];
              const events = proposal.negotiationEvents ?? [];
              const currentRevisionWasSent = events.some((event) => {
                const eventRevisionId =
                  typeof event.revisionId === "string" ? event.revisionId : event.revisionId?._id;
                return (
                  (event.type === "Proposal Sent" || event.type === "sent" || event.type === "proposal_sent") &&
                  eventRevisionId === revision?._id
                );
              });
              const canSendCurrentRevision = isOpen && !!revision && !currentRevisionWasSent;

              return (
                <article key={proposal._id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-slate-900">
                          {lead ? `${lead.firstName} ${lead.lastName ?? ""}`.trim() : "Lead unavailable"}
                        </h2>
                        <span className={`rounded-md border border-current/10 px-2 py-0.5 text-[11px] font-medium ${statusColors[proposal.status]}`}>
                          {formatProposalStage(proposal.status)}
                        </span>
                        {revision && <span className="text-xs text-slate-500">Revision {revision.revisionNumber}</span>}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {lead?.company && <span className="inline-flex items-center gap-1"><Building2 size={12} /> {lead.company}</span>}
                        <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Updated {new Date(proposal.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                        <span className="text-slate-400">ID · {proposal._id.slice(-8).toUpperCase()}</span>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,auto)] sm:items-start">
                        <div>
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Testing scope</p>
                          <div className="flex flex-wrap gap-1.5">
                            {scope.map((item) => (
                              <span key={item} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600">{item}</span>
                            ))}
                            {scope.length === 0 && <span className="text-xs text-slate-500">No scope recorded</span>}
                          </div>
                        </div>
                        <div className="sm:text-right">
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Offer amount</p>
                          <p className="text-base font-semibold tabular-nums text-slate-900">
                            {formatAmount(revision?.value ?? proposal.value, revision?.currency ?? proposal.currency)}
                          </p>
                        </div>
                      </div>
                      {revision?.commercialTerms && (
                        <div className="mt-3 rounded-md bg-slate-50 px-3 py-2">
                          <p className="text-[11px] font-semibold text-slate-500">Commercial terms</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-xs leading-5 text-slate-700">{revision.commercialTerms}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap content-start gap-2 border-t border-slate-100 pt-3 lg:max-w-[330px] lg:justify-end lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                      <Link
                        href={`/proposals/${proposal._id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <FileText size={13} /> View details
                      </Link>
                      {isOpen && (
                        <button
                          type="button"
                          onClick={() => openEditor(proposal)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil size={13} /> New revision
                        </button>
                      )}
                      {canSendCurrentRevision && (
                        <button
                          type="button"
                          disabled={sendProposal.isPending}
                          onClick={() => confirmSend(proposal)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Send size={13} /> Confirm send
                        </button>
                      )}
                      {canDecide && proposal.status !== "Negotiation" && (
                        <button
                          type="button"
                          disabled={recordDecision.isPending}
                          onClick={() => recordCustomerDecision(proposal, "Negotiation")}
                          className="min-h-9 rounded-md border border-amber-200 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                        >
                          Negotiating
                        </button>
                      )}
                      {canDecide && (
                        <>
                          <button
                            type="button"
                            disabled={recordDecision.isPending}
                            onClick={() => recordCustomerDecision(proposal, "Won")}
                            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                          >
                            <Check size={13} /> Accept
                          </button>
                          <button
                            type="button"
                            disabled={recordDecision.isPending}
                            onClick={() => recordCustomerDecision(proposal, "Negotiation")}
                            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <MessageSquare size={13} /> Continue negotiation
                          </button>
                          <button
                            type="button"
                            disabled={recordDecision.isPending}
                            onClick={() => recordCustomerDecision(proposal, "Lost", true)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <X size={13} /> Mark lost
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {(revisions.length > 0 || events.length > 0) && (
                    <details className="border-t border-slate-100">
                      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                        <History size={13} /> Revision and negotiation history
                        <span className="text-slate-400">({revisions.length} revisions, {events.length} events)</span>
                      </summary>
                      <div className="grid gap-4 border-t border-slate-100 bg-slate-50/60 p-4 md:grid-cols-2">
                        <section>
                          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Saved revisions</h3>
                          <ol className="space-y-2">
                            {revisions.map((item) => (
                              <li key={item._id} className="rounded-md border border-slate-200 bg-white p-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-slate-800">Revision {item.revisionNumber}</span>
                                  <span className="text-[10px] text-slate-500">{item.statusAtCreation}</span>
                                </div>
                                <p className="mt-1 text-xs text-slate-700">{formatAmount(item.value, item.currency)}</p>
                                <p className="mt-1 text-[10px] text-slate-500">{(item.scope ?? item.testingScope ?? []).join(", ") || "No scope recorded"}</p>
                                {item.reason && <p className="mt-1 text-[10px] text-slate-500">Reason: {item.reason}</p>}
                              </li>
                            ))}
                          </ol>
                        </section>
                        <section>
                          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Customer and decision events</h3>
                          {events.length === 0 ? (
                            <p className="text-xs text-slate-500">No negotiation events recorded.</p>
                          ) : (
                            <ol className="space-y-2">
                              {events.map((event) => {
                                const actorName =
                                  typeof event.actorId === "object" && event.actorId
                                    ? event.actorId.name
                                    : "CRM user";
                                const revisionNumber =
                                  event.revisionNumber ??
                                  (typeof event.revisionId === "object" ? event.revisionId?.revisionNumber : undefined);
                                return (
                                  <li key={event._id} className="rounded-md border border-slate-200 bg-white p-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-1">
                                      <span className="text-xs font-medium text-slate-800">
                                        {event.fromStatus ? `${event.fromStatus} → ` : ""}{event.toStatus}
                                      </span>
                                      <time className="text-[10px] text-slate-500">
                                        {new Date(event.occurredAt).toLocaleString()}
                                      </time>
                                    </div>
                                    <p className="mt-1 text-[10px] text-slate-500">Recorded by {actorName}</p>
                                    {event.customerMessage && <p className="mt-1 text-xs text-slate-700">Customer: {event.customerMessage}</p>}
                                    {event.note && <p className="mt-1 text-xs text-slate-500">{event.note}</p>}
                                    {revisionNumber && <p className="mt-1 text-[10px] text-slate-500">Revision {revisionNumber}</p>}
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </section>
                      </div>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
