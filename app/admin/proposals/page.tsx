"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAdminProposals } from "@/app/hooks/useAdmin";
import {
  HandCoins,
  TrendingUp,
  FileText,
  Search,
  CheckCircle2,
  Calendar,
  X,
  Building2,
  User,
  ShieldCheck,
  Eye,
} from "lucide-react";
import type { Proposal } from "@/app/types";

function formatProposalAmount(proposal: Proposal) {
  const value = proposal.currentRevision?.value ?? proposal.value;
  if (value === undefined || value === null || value === "") return "—";
  const currency = proposal.currentRevision?.currency ?? proposal.currency ?? "INR";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value));
}

const statusBadgeStyles: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  Draft: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200", dot: "bg-slate-400" },
  "Proposal Sent": { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
  Sent: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
  Negotiation: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
  "In Negotiation": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
  Revision: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
  Won: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
  Accepted: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
  Lost: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", dot: "bg-rose-500" },
  Declined: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", dot: "bg-rose-500" },
  Rejected: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", dot: "bg-rose-500" },
};

function getStatusBadge(status: string) {
  const normalized =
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

  const style = statusBadgeStyles[normalized] || {
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
    dot: "bg-slate-400",
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style.bg} ${style.text} ${style.border}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {normalized}
    </span>
  );
}

export default function AdminProposalsPage() {
  const { data, isLoading } = useAdminProposals();
  const proposals = data?.data ?? [];

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const totalAcceptedValue = useMemo(() => {
    return proposals
      .filter((p) =>
        (p.status === "Won" || (p.status as string) === "Accepted") &&
        (p.currentRevision?.currency ?? p.currency ?? "INR") === "INR"
      )
      .reduce((sum, p) => sum + Number(p.currentRevision?.value ?? p.value ?? 0), 0);
  }, [proposals]);

  const activePipelineValue = useMemo(() => {
    return proposals
      .filter((p) =>
        (p.status === "Proposal Sent" || p.status === "Negotiation" || (p.status as string) === "Sent" || (p.status as string) === "In Negotiation") &&
        (p.currentRevision?.currency ?? p.currency ?? "INR") === "INR"
      )
      .reduce((sum, p) => sum + Number(p.currentRevision?.value ?? p.value ?? 0), 0);
  }, [proposals]);

  const wonCount = useMemo(() => {
    return proposals.filter((p) => p.status === "Won" || (p.status as string) === "Accepted").length;
  }, [proposals]);

  const winRate = proposals.length > 0 ? ((wonCount / proposals.length) * 100).toFixed(0) : "0";

  const filteredProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return proposals.filter((p) => {
      // Status filter
      if (statusFilter !== "all") {
        const pStatus = p.status.toLowerCase();
        if (statusFilter === "won" && pStatus !== "won" && pStatus !== "accepted") return false;
        if (statusFilter === "lost" && pStatus !== "lost" && pStatus !== "rejected" && pStatus !== "declined") return false;
        if (statusFilter === "sent" && pStatus !== "proposal sent" && pStatus !== "sent") return false;
        if (statusFilter === "negotiation" && pStatus !== "negotiation" && pStatus !== "in negotiation" && pStatus !== "revision") return false;
        if (statusFilter === "draft" && pStatus !== "draft") return false;
      }

      // Search query
      if (!q) return true;
      const leadName = typeof p.lead === "object" && p.lead ? `${p.lead.firstName} ${p.lead.lastName}`.toLowerCase() : "";
      const ownerName = typeof p.createdBy === "object" && p.createdBy ? p.createdBy.name.toLowerCase() : "";
      const idMatch = p._id.toLowerCase();

      return leadName.includes(q) || ownerName.includes(q) || idMatch.includes(q);
    });
  }, [proposals, searchQuery, statusFilter]);

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-100 rounded-xl border border-slate-200 mb-5" />
        <div className="h-10 bg-slate-100 rounded-lg border border-slate-200" />
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-14 bg-slate-100 rounded-lg border border-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            <HandCoins size={13} /> Commercial ledger
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">All Proposals</h1>
          <p className="mt-1 text-sm text-slate-600">
            Audit and track all system-wide commercial offers, quotes, and won deals.
          </p>
        </div>
      </header>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
            <TrendingUp size={16} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-semibold tabular-nums text-slate-900">
              ₹{totalAcceptedValue.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Accepted revenue</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
            <HandCoins size={16} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-semibold tabular-nums text-slate-900">
              ₹{activePipelineValue.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">In negotiation / sent</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
            <FileText size={16} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-semibold tabular-nums text-slate-900">
              {proposals.length}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Total proposals</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-purple-50 text-purple-600">
            <CheckCircle2 size={16} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-semibold tabular-nums text-slate-900">
              {winRate}%
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">{wonCount} won of {proposals.length}</p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by proposal ID, lead name, or owner..."
              className="h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Proposal Sent</option>
              <option value="negotiation">Negotiation</option>
              <option value="won">Won / Accepted</option>
              <option value="lost">Lost</option>
            </select>

            {(searchQuery || statusFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-300 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X size={13} /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Proposals Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[900px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-4 py-3">Proposal ID</th>
                <th className="px-4 py-3">Lead Subject</th>
                <th className="px-4 py-3">Prepared by</th>
                <th className="px-4 py-3">Pipeline Status</th>
                <th className="px-4 py-3 text-right">Offer value</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProposals.map((p: Proposal) => {
                const leadName = typeof p.lead === "object" && p.lead ? `${p.lead.firstName} ${p.lead.lastName}` : "Lead record";
                const leadCompany = typeof p.lead === "object" && p.lead ? p.lead.company : undefined;
                const ownerName = typeof p.createdBy === "object" && p.createdBy ? p.createdBy.name : "Sales Rep";

                return (
                  <tr key={p._id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50/80 text-indigo-600 shrink-0">
                          <FileText size={15} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            #{p._id.slice(-8).toUpperCase()}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar size={11} className="text-slate-400" />
                            {new Date(p.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">{leadName}</p>
                        {leadCompany && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                            <Building2 size={11} className="text-slate-400 shrink-0" />
                            {leadCompany}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                          <User size={11} />
                        </div>
                        <span className="text-xs text-slate-700 truncate">{ownerName}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      {getStatusBadge(p.status)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <span className="text-xs font-semibold tabular-nums text-slate-900">
                        {formatProposalAmount(p)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/proposals/${p._id}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition-colors shadow-2xs"
                      >
                        <Eye size={13} /> Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredProposals.length === 0 && (
          <div className="border-t border-slate-100 px-5 py-12 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <FileText size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {proposals.length === 0 ? "No proposals recorded yet" : "No proposals match your filters"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {proposals.length === 0
                ? "Proposals generated for leads will appear here."
                : "Try clearing search or selecting a different status filter."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
