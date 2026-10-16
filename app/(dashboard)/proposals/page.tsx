"use client";

import { useState } from "react";
import Link from "next/link";
import { useProposals } from "@/app/hooks/useProposals";
import { useLeads } from "@/app/hooks/useLeads";
import type { Lead, Proposal } from "@/app/types";
import { ProposalModal } from "@/app/components/proposals/ProposalModal";
import {
  FileText,
  Plus,
  Pencil,
  History,
  Search,
  Building2,
  CalendarDays,
  Target,
} from "lucide-react";

function leadFromProposal(proposal: Proposal): Lead | null {
  const lead = proposal.lead ?? proposal.leadId;
  return typeof lead === "object" && lead !== null ? lead : null;
}

function formatAmount(value?: number | string, currency = "INR") {
  if (value === undefined || value === null || value === "") return "Amount not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Amount unavailable";
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export default function ProposalsPage() {
  const { data: proposalsData, isLoading, error } = useProposals();
  const { data: leadsData } = useLeads();
  const [search, setSearch] = useState("");
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    leadId: string;
    leadName?: string;
    existingProposal?: Proposal | null;
  }>({ isOpen: false, leadId: "" });

  const [leadPickerOpen, setLeadPickerOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("");

  const proposals = proposalsData?.data ?? [];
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

  const normalizedSearch = search.trim().toLowerCase();
  const visibleProposals = proposals.filter((proposal) => {
    if (!normalizedSearch) return true;
    const lead = leadFromProposal(proposal);
    const searchableValues = [
      lead ? `${lead.firstName} ${lead.lastName ?? ""}` : "",
      lead?.company ?? "",
      lead?.email ?? "",
      proposal._id,
      ...(proposal.testingScope ?? []),
    ];
    return searchableValues.some((value) => value.toLowerCase().includes(normalizedSearch));
  });

  function startCreateProposal() {
    if (leadsWithoutProposal.length === 1) {
      const singleLead = leadsWithoutProposal[0]!;
      setModalState({
        isOpen: true,
        leadId: singleLead._id,
        leadName: `${singleLead.firstName} ${singleLead.lastName || ""}`.trim(),
        existingProposal: null,
      });
    } else {
      setLeadPickerOpen(true);
    }
  }

  function handleLeadSelected() {
    const lead = leads.find((l) => l._id === selectedLeadId);
    if (!lead) return;
    setLeadPickerOpen(false);
    setSelectedLeadId("");
    setModalState({
      isOpen: true,
      leadId: lead._id,
      leadName: `${lead.firstName} ${lead.lastName || ""}`.trim(),
      existingProposal: null,
    });
  }

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Failed to load proposals. Please refresh and try again.
      </div>
    );
  }

  return (
    <>
      {modalState.isOpen && (
        <ProposalModal
          isOpen={modalState.isOpen}
          leadId={modalState.leadId}
          leadName={modalState.leadName}
          existingProposal={modalState.existingProposal}
          onClose={() => setModalState({ isOpen: false, leadId: "" })}
        />
      )}

      {/* Select Lead Modal for new proposal */}
      {leadPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Select Lead for Proposal</h3>
            <p className="mt-1 text-xs text-slate-500">
              Choose an open lead to create an active proposal for:
            </p>

            <select
              value={selectedLeadId}
              onChange={(e) => setSelectedLeadId(e.target.value)}
              className="mt-4 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">-- Select an open lead --</option>
              {leadsWithoutProposal.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.firstName} {l.lastName} {l.company ? `· ${l.company}` : ""}
                </option>
              ))}
            </select>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLeadPickerOpen(false);
                  setSelectedLeadId("");
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedLeadId}
                onClick={handleLeadSelected}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-hover disabled:opacity-50"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <FileText size={14} /> Commercial Proposals
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Proposals</h1>
            <p className="mt-1 text-xs text-slate-500">
              Create and manage active proposals. Editing archives previous terms as revised snapshots.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
            <button
              type="button"
              disabled={leadsWithoutProposal.length === 0}
              onClick={startCreateProposal}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-hover shadow-sm shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={15} /> Create Proposal
            </button>
            {leadsWithoutProposal.length === 0 && (
              <span className="text-[11px] text-slate-400">All open leads already have an active proposal.</span>
            )}
          </div>
        </header>

        {!isLoading && proposals.length > 0 && (
          <section aria-label="Find proposals" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by lead name, company, email, or scope..."
                  className="w-full bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="mt-2.5 px-1">
              <p className="text-[11px] text-slate-400">
                Showing <strong className="text-slate-700">{visibleProposals.length}</strong> of {proposals.length} proposals
              </p>
            </div>
          </section>
        )}

        {isLoading ? (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs" aria-busy="true">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : proposals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-14 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText size={22} />
            </div>
            <p className="text-sm font-bold text-slate-900">No proposals created yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Proposals define the offer amount, currency, testing scope, and commercial terms.
            </p>
            <button
              type="button"
              disabled={leadsWithoutProposal.length === 0}
              onClick={startCreateProposal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition"
            >
              <Plus size={14} /> Create First Proposal
            </button>
          </div>
        ) : visibleProposals.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
            <Search className="mx-auto mb-2 text-slate-400" size={24} />
            <p className="text-sm font-bold text-slate-800">No matching proposals</p>
            <p className="mt-1 text-xs text-slate-500">Try a different search query.</p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-3 text-xs font-semibold text-primary hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleProposals.map((proposal) => {
              const lead = leadFromProposal(proposal);
              const scope = proposal.testingScope || [];
              const revisions = proposal.revisions ?? [];
              const isOpen = lead?.outcome === "open";

              return (
                <article
                  key={proposal._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-bold text-slate-900">
                            {lead ? `${lead.firstName} ${lead.lastName ?? ""}`.trim() : "Lead unavailable"}
                          </h2>
                          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Active
                          </span>
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            Revision {proposal.currentRevisionNumber || 1}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          {lead?.company && (
                            <span className="inline-flex items-center gap-1 font-medium">
                              <Building2 size={12} /> {lead.company}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={12} /> Updated {new Date(proposal.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/proposals/${proposal._id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 transition"
                      >
                        <FileText size={13} /> View Proposal
                      </Link>
                      {isOpen && (
                        <button
                          type="button"
                          onClick={() =>
                            setModalState({
                              isOpen: true,
                              leadId: typeof proposal.leadId === "string" ? proposal.leadId : lead?._id || "",
                              leadName: lead ? `${lead.firstName} ${lead.lastName || ""}`.trim() : undefined,
                              existingProposal: proposal,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          <Pencil size={13} /> Edit (Create Snapshot)
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4 Fields Grid */}
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Offer Amount</p>
                      <p className="mt-1 text-base font-bold text-slate-900">
                        {formatAmount(proposal.value, proposal.currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scope of Service</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {scope.map((item) => (
                          <span key={item} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {item}
                          </span>
                        ))}
                        {scope.length === 0 && <span className="text-xs text-slate-400 italic">No scope specified</span>}
                      </div>
                    </div>

                    {proposal.commercialTerms && (
                      <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Commercial Terms &amp; Conditions</p>
                        <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700 leading-relaxed">{proposal.commercialTerms}</p>
                      </div>
                    )}
                  </div>

                  {/* Revisions Snapshots Summary */}
                  {revisions.length > 0 && (
                    <details className="mt-4 border-t border-slate-100 pt-3">
                      <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900">
                        <History size={13} />
                        Previous Snapshots ({revisions.length})
                      </summary>
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {[...revisions]
                          .sort((a, b) => b.revisionNumber - a.revisionNumber)
                          .map((rev) => (
                            <div key={rev._id || rev.revisionNumber} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800">Revision {rev.revisionNumber} (Snapshot)</span>
                                <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                  Revised
                                </span>
                              </div>
                              <p className="mt-1 font-semibold text-slate-900">{formatAmount(rev.value, rev.currency)}</p>
                              <p className="mt-0.5 text-[11px] text-slate-600">{(rev.scope ?? rev.testingScope ?? []).join(", ") || "No scope specified"}</p>
                              {rev.commercialTerms && (
                                <p className="mt-1 text-[11px] text-slate-500 italic">&ldquo;{rev.commercialTerms}&rdquo;</p>
                              )}
                            </div>
                          ))}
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
