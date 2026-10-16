"use client";

import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  CircleAlert,
  FileText,
  History,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { ProposalModal } from "./ProposalModal";
import { getLeadOutcome, getLeadStage } from "@/app/lib/leadStatus";
import type { Lead, Proposal, ProposalRevision, User } from "@/app/types";

const EMPTY_REVISIONS: ProposalRevision[] = [];
const BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

function timestamp(value: number | string | Date | undefined): number {
  if (value === undefined) return 0;
  const result = typeof value === "number" ? value : new Date(value).getTime();
  return Number.isFinite(result) ? result : 0;
}

function formatDate(value: number | string | Date | undefined, includeTime = false): string {
  const date = new Date(timestamp(value));
  if (!timestamp(value)) return "Date unavailable";
  return date.toLocaleString("en-IN", includeTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}

function formatCurrency(value?: number | string, currency = "INR"): string {
  if (value === undefined || value === null || value === "") return "Amount not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Amount unavailable";
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white shadow-xs ${className}`}>{children}</section>;
}

function SectionHeading({
  icon,
  title,
  caption,
  action,
}: {
  icon: ReactNode;
  title: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span>
        <div>
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          {caption && <p className="mt-0.5 text-xs text-slate-500">{caption}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function Detail({ label, value, icon, href }: { label: string; value: string; icon: ReactNode; href?: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        {href ? (
          <a href={href} className="mt-0.5 block truncate text-xs font-semibold text-primary hover:underline">{value}</a>
        ) : (
          <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">{value}</p>
        )}
      </div>
    </div>
  );
}

export function ProposalWorkspace({
  proposal,
  lead,
  assignedUser,
}: {
  proposal: Proposal;
  lead: Lead;
  assignedUser: Pick<User, "_id" | "name" | "email" | "role"> | null;
  isAdmin?: boolean;
}) {
  const queryClient = useQueryClient();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [error, setError] = useState("");

  const revisions = proposal?.revisions ?? EMPTY_REVISIONS;
  const outcome = getLeadOutcome(lead);
  const isOpen = outcome === "open";
  const currentLeadStage = getLeadStage(lead);

  const proposalsHref = "/proposals";
  const leadWorkspaceHref = `/leads/${lead._id}`;

  const proposalValue = proposal.value;
  const proposalCurrency = proposal.currency || "INR";
  const testingScope = proposal.testingScope || [];

  return (
    <main className="mx-auto max-w-[1440px] space-y-5 pb-10">
      {isEditOpen && (
        <ProposalModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          leadId={lead._id}
          leadName={`${lead.firstName} ${lead.lastName || ""}`.trim()}
          existingProposal={proposal}
          onSaved={() => {
            setIsEditOpen(false);
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["proposals", proposal._id] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
            ]);
          }}
        />
      )}

      {/* Sticky Header */}
      <div className="sticky top-0 z-40 -mx-4 border-b border-slate-200 bg-slate-50/90 px-4 pb-3 pt-1 backdrop-blur-md shadow-xs sm:-mx-5 sm:px-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={proposalsHref}
              aria-label="Back to proposals"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-primary/30 hover:text-primary transition"
            >
              <ArrowLeft size={16} />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Proposal</p>
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900">
                #{proposal._id.slice(-8).toUpperCase()} · {lead.firstName} {lead.lastName}
              </h1>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {lead.company || "Company not specified"} {lead.industry ? `· ${lead.industry}` : ""} · Updated {formatDate(proposal.updatedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
              Active
            </span>
            <span
              className={`inline-flex min-h-8 items-center rounded-md px-2.5 text-[11px] font-semibold ${
                isOpen ? "bg-slate-100 text-slate-700" : outcome === "won" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
              }`}
            >
              Lead: {outcome === "open" ? "Open" : outcome[0].toUpperCase() + outcome.slice(1)}
            </span>
            {proposalValue !== undefined && (
              <span className="hidden min-h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-bold tabular-nums text-slate-800 md:inline-flex">
                {formatCurrency(proposalValue, proposalCurrency)}
              </span>
            )}
            <Link
              href={leadWorkspaceHref}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-primary/20 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
            >
              <UserRound size={13} />
              Open Lead Workspace
              <ChevronRight size={13} />
            </Link>
          </div>
        </header>

        {/* Lead Connection Banner */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <UserRound size={14} className="text-primary" />
            <span>Associated Lead: <strong>{lead.firstName} {lead.lastName}</strong> {lead.company ? `(${lead.company})` : ""}</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-500">Pipeline Stage: <strong>{currentLeadStage}</strong></span>
          </div>
          <Link
            href={leadWorkspaceHref}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            Go to lead view page <ChevronRight size={13} />
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error" className="ml-auto rounded p-0.5 hover:bg-rose-100">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main Workspace Body */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.8fr)]">
        <div className="space-y-5">
          {/* Active Proposal Breakdown */}
          <Panel>
            <SectionHeading
              icon={<FileText size={16} />}
              title="Active Proposal Terms"
              caption={`Revision ${proposal.currentRevisionNumber || 1} · Created ${formatDate(proposal.createdAt)}`}
              action={
                isOpen ? (
                  <button type="button" onClick={() => setIsEditOpen(true)} className={BUTTON_CLASS}>
                    <Pencil size={13} /> Edit Proposal (Create Snapshot)
                  </button>
                ) : (
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-500">
                    Lead Closed
                  </span>
                )
              }
            />
            <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
              <Detail
                label="Amount"
                value={formatCurrency(proposalValue, proposalCurrency)}
                icon={<Target size={14} />}
              />
              <Detail
                label="Currency"
                value={proposalCurrency}
                icon={<Target size={14} />}
              />
              <div className="sm:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scope of Service</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {testingScope.map((scope) => (
                    <span key={scope} className="rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary">
                      {scope}
                    </span>
                  ))}
                  {testingScope.length === 0 && <span className="text-xs text-slate-400 italic">No scope specified</span>}
                </div>
              </div>
              {proposal.commercialTerms && (
                <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Commercial Terms &amp; Conditions</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{proposal.commercialTerms}</p>
                </div>
              )}
            </div>
          </Panel>

          {/* Previous Revisions Snapshots List */}
          {revisions.length > 0 && (
            <Panel>
              <SectionHeading
                icon={<History size={16} />}
                title={`Previous Snapshots (${revisions.length})`}
                caption="Immutable snapshots archived whenever the proposal was revised."
              />
              <div className="p-5">
                <ol className="space-y-3">
                  {[...revisions]
                    .sort((a, b) => b.revisionNumber - a.revisionNumber)
                    .map((rev) => (
                      <li key={rev._id || rev.revisionNumber} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                          <span className="text-xs font-bold text-slate-900">Revision {rev.revisionNumber} (Snapshot)</span>
                          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            Revised
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-bold text-slate-800">{formatCurrency(rev.value, rev.currency)}</p>
                        <p className="mt-1 text-xs text-slate-600">{(rev.scope ?? rev.testingScope ?? []).join(", ") || "No scope specified"}</p>
                        {rev.commercialTerms && (
                          <p className="mt-1 text-xs text-slate-500 italic">Terms: {rev.commercialTerms}</p>
                        )}
                        {rev.createdAt && (
                          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                            <span>Snapshot created on {formatDate(rev.createdAt, true)}</span>
                          </div>
                        )}
                      </li>
                    ))}
                </ol>
              </div>
            </Panel>
          )}
        </div>

        {/* Right Rail: Linked Lead Summary Card */}
        <aside className="space-y-5">
          <Panel>
            <SectionHeading
              icon={<UserRound size={16} />}
              title="Linked Lead Summary"
              caption="Direct link to full lead workspace"
              action={
                <Link href={leadWorkspaceHref} className={BUTTON_CLASS}>
                  Open lead <ChevronRight size={13} />
                </Link>
              }
            />
            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <Detail
                  label="Contact Name"
                  value={`${lead.firstName} ${lead.lastName ?? ""}`.trim()}
                  icon={<UserRound size={14} />}
                />
                <Detail
                  label="Email"
                  value={lead.email || "Not provided"}
                  icon={<Mail size={14} />}
                  href={lead.email ? `mailto:${lead.email}` : undefined}
                />
                {lead.phone && (
                  <Detail
                    label="Phone"
                    value={`${lead.phoneCountryCode ?? ""} ${lead.phone}`.trim()}
                    icon={<Phone size={14} />}
                    href={`tel:${lead.phoneCountryCode ?? ""}${lead.phone}`}
                  />
                )}
                <Detail
                  label="Company"
                  value={lead.company || "Not set"}
                  icon={<Building2 size={14} />}
                />
                {lead.industry && (
                  <Detail
                    label="Industry"
                    value={lead.industry}
                    icon={<Target size={14} />}
                  />
                )}
                {(lead.country || lead.region) && (
                  <Detail
                    label="Location"
                    value={[lead.country, lead.region].filter(Boolean).join(" · ")}
                    icon={<MapPin size={14} />}
                  />
                )}
                <Detail
                  label="Owner"
                  value={assignedUser?.name || "Unassigned"}
                  icon={<ShieldCheck size={14} />}
                />
                <Detail
                  label="Pipeline Stage"
                  value={currentLeadStage}
                  icon={<Target size={14} />}
                />
                <Detail
                  label="Lead Outcome"
                  value={outcome === "open" ? "Open" : outcome[0].toUpperCase() + outcome.slice(1)}
                  icon={<Target size={14} />}
                />
              </div>

              <div className="pt-2">
                <Link
                  href={leadWorkspaceHref}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-center text-xs font-bold text-white shadow-xs transition hover:bg-primary-hover"
                >
                  <UserRound size={14} />
                  Open Full Lead Workspace
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </Panel>
        </aside>
      </div>
    </main>
  );
}
