"use client";

import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { ProposalStageModal } from "@/app/components/kanban/ProposalStageModal";
import { ProposalDecisionModal, type ProposalActionType } from "./ProposalDecisionModal";
import { ProposalStageWorkflow } from "./ProposalStageWorkflow";
import { getLeadOutcome, getLeadStage } from "@/app/lib/leadStatus";
import type {
  Lead,
  Proposal,
  ProposalNegotiationEvent,
  ProposalRevision,
  User,
} from "@/app/types";

const EMPTY_REVISIONS: ProposalRevision[] = [];
const EMPTY_PROPOSAL_EVENTS: ProposalNegotiationEvent[] = [];
const BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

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

function getActorName(actor?: string | { name?: string }): string {
  return typeof actor === "object" && actor !== null ? actor.name ?? "CRM user" : "CRM user";
}



function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</section>;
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
        <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">{icon}</span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {caption && <p className="mt-1 text-xs text-slate-500">{caption}</p>}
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
        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {href ? (
          <a href={href} className="mt-0.5 block truncate text-xs font-medium text-indigo-700 hover:underline">{value}</a>
        ) : (
          <p className="mt-0.5 truncate text-xs font-medium text-slate-800">{value}</p>
        )}
      </div>
    </div>
  );
}

export function ProposalWorkspace({
  proposal,
  lead,
  assignedUser,
  isAdmin = false,
}: {
  proposal: Proposal;
  lead: Lead;
  assignedUser: Pick<User, "_id" | "name" | "email" | "role"> | null;
  isAdmin?: boolean;
}) {
  const queryClient = useQueryClient();
  const [proposalDialog, setProposalDialog] = useState(false);
  const [proposalAction, setProposalAction] = useState<ProposalActionType | null>(null);
  const [error, setError] = useState("");

  const revisions = proposal?.revisions ?? EMPTY_REVISIONS;
  const proposalEvents = proposal?.negotiationEvents ?? EMPTY_PROPOSAL_EVENTS;
  const currentRevision = proposal?.currentRevision;

  const outcome = getLeadOutcome(lead);
  const isOpen = outcome === "open";
  const currentLeadStage = getLeadStage(lead);

  const proposalsHref = isAdmin ? "/admin/proposals" : "/proposals";
  const leadWorkspaceHref = isAdmin ? `/admin/leads/${lead._id}` : `/leads/${lead._id}`;

  const proposalValue = currentRevision?.value ?? proposal.value;
  const proposalCurrency = currentRevision?.currency ?? proposal.currency ?? "INR";
  const testingScope = currentRevision?.scope ?? currentRevision?.testingScope ?? proposal.testingScope ?? [];

  const statusBadge = (status: Proposal["status"] | string) => {
    const cls =
      status === "Won" || status === "Accepted"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : status === "Lost" || status === "Rejected" || status === "Declined"
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : status === "Proposal Sent" || status === "Sent"
        ? "border-blue-200 bg-blue-50 text-blue-700"
        : status === "Negotiation" || status === "In Negotiation" || status === "Revision"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-slate-50 text-slate-700";
    const label =
      status === "Draft"
        ? "Draft"
        : status === "Proposal Sent" || status === "Sent"
        ? "Proposal Sent"
        : status === "Negotiation" || status === "In Negotiation" || status === "Revision"
        ? "Negotiation"
        : status === "Won" || status === "Accepted"
        ? "Won"
        : status === "Lost" || status === "Rejected" || status === "Declined"
        ? "Lost"
        : status;
    return <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
  };

  return (
    <main className="mx-auto max-w-[1440px] space-y-5 pb-10">
      {proposalDialog && (
        <ProposalStageModal
          lead={lead}
          existingProposal={proposal}
          onClose={() => setProposalDialog(false)}
          onSaved={() => {
            setProposalDialog(false);
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["proposals", proposal._id] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
            ]);
          }}
          onSent={() => {
            setProposalDialog(false);
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["proposals", proposal._id] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
            ]);
          }}
        />
      )}

      {proposalAction && (
        <ProposalDecisionModal
          proposal={proposal}
          actionType={proposalAction}
          onClose={() => setProposalAction(null)}
          onSuccess={() => {
            setProposalAction(null);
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
      <div className="sticky top-0 z-40 -mx-4 border-b border-slate-200 bg-slate-50 px-4 pb-3 pt-1 shadow-md sm:-mx-5 sm:px-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={proposalsHref}
              aria-label="Back to proposals"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
            >
              <ArrowLeft size={16} />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">Proposal workspace</p>
              <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                #{proposal._id.slice(-8).toUpperCase()} · {lead.firstName} {lead.lastName}
              </h1>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {lead.company || "Company not specified"} {lead.industry ? `· ${lead.industry}` : ""} · Updated {formatDate(proposal.updatedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusBadge(proposal.status)}
            <span
              className={`inline-flex min-h-8 items-center rounded-md px-2.5 text-[11px] font-semibold ${
                isOpen ? "bg-emerald-50 text-emerald-700" : outcome === "won" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
              }`}
            >
              Lead: {outcome === "open" ? "Open" : outcome[0].toUpperCase() + outcome.slice(1)}
            </span>
            {proposalValue !== undefined && (
              <span className="hidden min-h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-semibold tabular-nums text-slate-700 md:inline-flex">
                {formatCurrency(proposalValue, proposalCurrency)}
              </span>
            )}
            <Link
              href={leadWorkspaceHref}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <UserRound size={13} />
              Open Lead Workspace
              <ChevronRight size={13} />
            </Link>
          </div>
        </header>

        {/* Lead Connection Banner */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <UserRound size={14} className="text-indigo-600" />
            <span>Associated Lead: <strong>{lead.firstName} {lead.lastName}</strong> {lead.company ? `(${lead.company})` : ""}</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-500">Pipeline Stage: <strong>{currentLeadStage}</strong></span>
          </div>
          <Link
            href={leadWorkspaceHref}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
          >
            Go to lead view page <ChevronRight size={13} />
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error" className="ml-auto rounded p-0.5 hover:bg-rose-100">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main Workspace Body */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.8fr)]">
        <div className="space-y-5">
          {/* Proposal Stage & Next Step Section */}
          <Panel>
            <SectionHeading
              icon={<Target size={16} />}
              title="Proposal Stage & Actions"
              caption="Advance this proposal through its revision and customer decision lifecycle."
              action={statusBadge(proposal.status)}
            />
            <div className="p-5">
              <ProposalStageWorkflow
                proposal={proposal}
                lead={lead}
                isOpen={isOpen}
                onOpenEditRevision={() => setProposalDialog(true)}
                onOpenAction={(type) => setProposalAction(type)}
              />
            </div>
          </Panel>

          {/* Current Proposal Breakdown */}
          <Panel>
            <SectionHeading
              icon={<FileText size={16} />}
              title="Current Offer Specifications"
              caption={`Revision ${currentRevision?.revisionNumber ?? 1} · Created on ${formatDate(proposal.createdAt)}`}
              action={
                isOpen && (
                  <button type="button" onClick={() => setProposalDialog(true)} className={BUTTON_CLASS}>
                    <Pencil size={13} /> Modify revision
                  </button>
                )
              }
            />
            <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
              <Detail
                label="Offer Value"
                value={formatCurrency(proposalValue, proposalCurrency)}
                icon={<Target size={14} />}
              />
              <Detail
                label="Currency"
                value={proposalCurrency}
                icon={<Target size={14} />}
              />
              <div className="sm:col-span-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Testing Scope</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {testingScope.map((scope) => (
                    <span key={scope} className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
                      {scope}
                    </span>
                  ))}
                  {testingScope.length === 0 && <span className="text-xs text-slate-500">No scope selected</span>}
                </div>
              </div>
              {currentRevision?.commercialTerms && (
                <div className="sm:col-span-2 rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Commercial Terms</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{currentRevision.commercialTerms}</p>
                </div>
              )}
              {currentRevision?.notes && (
                <div className="sm:col-span-2 rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Internal Notes</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{currentRevision.notes}</p>
                </div>
              )}
            </div>
          </Panel>

          {/* Saved Revisions List */}
          <Panel>
            <SectionHeading
              icon={<History size={16} />}
              title={`Saved Revisions (${revisions.length})`}
              caption="Immutable revision log preserved across all proposal modifications."
            />
            <div className="p-5">
              {revisions.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No revisions recorded.</p>
              ) : (
                <ol className="space-y-3">
                  {[...revisions].sort((a, b) => b.revisionNumber - a.revisionNumber).map((rev) => {
                    const isCurrent = rev._id === proposal.currentRevision?._id || rev.revisionNumber === currentRevision?.revisionNumber;
                    return (
                      <li key={rev._id} className={`rounded-xl border p-4 transition ${isCurrent ? "border-indigo-300 bg-indigo-50/30 ring-1 ring-indigo-100" : "border-slate-200 bg-white"}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">Revision {rev.revisionNumber}</span>
                            {isCurrent && <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">Active</span>}
                          </div>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">Status at creation: {rev.statusAtCreation}</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-800">{formatCurrency(rev.value, rev.currency)}</p>
                        <p className="mt-1 text-xs text-slate-600">{(rev.scope ?? rev.testingScope ?? []).join(", ") || "No scope specified"}</p>
                        {rev.reason && <p className="mt-1 text-xs text-slate-500">Reason: {rev.reason}</p>}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                          <span>Prepared by {getActorName(rev.preparedBy)}</span>
                          <span>{formatDate(rev.preparedAt, true)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </Panel>
        </div>

        {/* Right Rail: Progression Events & Linked Lead Summary Card */}
        <aside className="space-y-5">
          <Panel>
            <SectionHeading
              icon={<MessageSquare size={16} />}
              title={`Progression & Events (${proposalEvents.length})`}
              caption="Customer feedback and stage change audits."
              action={
                isOpen && ["Sent", "In Negotiation"].includes(proposal.status) && (
                  <button type="button" onClick={() => setProposalAction("negotiate")} className={BUTTON_CLASS}>
                    <Plus size={12} /> Log feedback
                  </button>
                )
              }
            />
            <div className="p-5">
              {proposalEvents.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  <Clock3 size={18} className="mx-auto text-slate-400 mb-1" />
                  No customer responses or events recorded yet.
                </div>
              ) : (
                <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-px before:bg-slate-200">
                  {[...proposalEvents].sort((a, b) => timestamp(b.occurredAt) - timestamp(a.occurredAt)).map((event) => (
                    <li key={event._id} className="relative pl-8">
                      <span className="absolute left-0 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-indigo-200 bg-white text-indigo-700">
                        <MessageSquare size={12} />
                      </span>
                      <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-1">
                          <span className="text-xs font-semibold text-slate-800">
                            {event.fromStatus ? `${event.fromStatus} → ` : ""}{event.toStatus}
                          </span>
                          <time className="text-[10px] text-slate-400">{formatDate(event.occurredAt, true)}</time>
                        </div>
                        {event.customerMessage && (
                          <p className="mt-1 text-xs text-slate-700 font-medium">Customer: &ldquo;{event.customerMessage}&rdquo;</p>
                        )}
                        {event.note && <p className="mt-1 text-xs text-slate-500">{event.note}</p>}
                        <p className="mt-2 text-[10px] text-slate-400">By {getActorName(event.actorId as unknown as User | string)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Panel>

          {/* Linked Lead Summary with Direct Link to Lead Workspace */}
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2.5 text-center text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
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
