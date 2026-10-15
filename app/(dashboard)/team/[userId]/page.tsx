"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Download,
  FileText,
  Search,
  Target,
  Trophy,
  UserRound,
  X,
  Calendar,
  AlertCircle,
  Building2,
} from "lucide-react";
import {
  useDownloadSalesRepReport,
  useAdminLeads,
  useAdminProposals,
  useAdminUsers,
} from "@/app/hooks/useAdmin";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import type { Lead, LeadStatusBucket, Proposal, ProposalStatus, User } from "@/app/types";
import {
  computeAllUserStats,
  createEmptyStats,
  formatLeadStatusBadgeColor,
  formatRoleBadgeColor,
  formatRoleLabel,
  getLeadStatusBucket,
  getUserLeads,
  getUserProposals,
  LEAD_STATUSES,
  PROPOSAL_STATUSES,
} from "@/app/lib/performance";

type LeadFilter = "all" | LeadStatusBucket;
type ProposalFilter = "all" | ProposalStatus;
type ReportPeriod = "current_month" | "last_3_months" | "custom";

const EMPTY_USERS: User[] = [];
const EMPTY_LEADS: Lead[] = [];
const EMPTY_PROPOSALS: Proposal[] = [];

function formatProposalAmount(proposal: Proposal): string {
  const amount = proposal.currentRevision?.value ?? proposal.value;
  if (amount === undefined || amount === null || amount === "") return "—";
  const currency = proposal.currentRevision?.currency ?? proposal.currency ?? "INR";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));
}

function getCurrentMonthToken(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function parseErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    typeof (error as { response?: unknown }).response === "object"
  ) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    const message = response?.data?.message;
    if (message) return message;
  }

  if (error instanceof Error && error.message) return error.message;
  return "Unable to export report right now. Please try again.";
}

function getProposalStatusBadgeColor(status: ProposalStatus | string): string {
  if (status === "Won" || status === "Accepted") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "Lost" || status === "Rejected" || status === "Declined") return "bg-rose-50 text-rose-700 border-rose-200";
  if (status === "Negotiation" || status === "In Negotiation" || status === "Revision") return "bg-amber-50 text-amber-700 border-amber-200";
  if (status === "Proposal Sent" || status === "Sent") return "bg-blue-50 text-blue-700 border-blue-200";
  return "bg-slate-50 text-slate-700 border-slate-200";
}

function getLeadName(
  leadRef: Lead | string | null | undefined,
  leadsMap: Map<string, Lead>
): string {
  if (!leadRef) return "Unknown Lead";

  if (typeof leadRef === "string") {
    const lead = leadsMap.get(leadRef);
    if (!lead) return "Unknown Lead";
    return `${lead.firstName} ${lead.lastName}`;
  }

  const firstName = leadRef.firstName?.trim?.() || "";
  const lastName = leadRef.lastName?.trim?.() || "";
  const fullName = `${firstName} ${lastName}`.trim();
  return fullName || "Unknown Lead";
}

export default function SalesRepProfilePage() {
  const { hasPermission } = useRBAC();
  const canDownloadReports = hasPermission("reports:download");
  const params = useParams<{ userId: string | string[] }>();
  const rawUserId = params.userId;
  const userId = Array.isArray(rawUserId) ? rawUserId[0] : rawUserId;
  const downloadSalesRepReport = useDownloadSalesRepReport();

  const { data: usersData, isLoading: usersLoading } = useAdminUsers();
  const { data: leadsData, isLoading: leadsLoading } = useAdminLeads();
  const { data: proposalData, isLoading: proposalLoading } = useAdminProposals();

  const users = usersData?.data ?? EMPTY_USERS;
  const leads = leadsData?.data ?? EMPTY_LEADS;
  const proposals = proposalData?.data ?? EMPTY_PROPOSALS;

  const [leadFilter, setLeadFilter] = useState<LeadFilter>("all");
  const [proposalFilter, setProposalFilter] = useState<ProposalFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>("current_month");
  const [reportFromMonth, setReportFromMonth] = useState(getCurrentMonthToken());
  const [reportToMonth, setReportToMonth] = useState(getCurrentMonthToken());
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isLoading = usersLoading || leadsLoading || proposalLoading;

  const statsMap = useMemo(
    () => computeAllUserStats(users, leads, proposals),
    [users, leads, proposals]
  );

  const user = useMemo(
    () => users.find((item) => item._id === userId) || null,
    [userId, users]
  );

  const userStats = user ? statsMap.get(user._id) ?? createEmptyStats(user._id) : null;
  const userLeads = useMemo(
    () => (user ? getUserLeads(user._id, leads) : []),
    [user, leads]
  );
  const userProposals = useMemo(
    () => (user ? getUserProposals(user._id, proposals) : []),
    [user, proposals]
  );

  const leadsMap = useMemo(
    () => new Map(leads.map((lead) => [lead._id, lead])),
    [leads]
  );

  const statusValueMap = useMemo(() => {
    const map = Object.fromEntries(
      LEAD_STATUSES.map((status) => [status, 0])
    ) as Record<LeadStatusBucket, number>;

    userLeads.forEach((lead) => {
      const statusBucket = getLeadStatusBucket(lead);
      map[statusBucket] += lead.dealValue || 0;
    });

    return map;
  }, [userLeads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return userLeads.filter((lead) => {
      const statusBucket = getLeadStatusBucket(lead);
      if (leadFilter !== "all" && statusBucket !== leadFilter) return false;

      if (!q) return true;
      const fullName = `${lead.firstName} ${lead.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        (lead.company || "").toLowerCase().includes(q)
      );
    });
  }, [leadFilter, searchQuery, userLeads]);

  const filteredProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return userProposals.filter((proposal) => {
      if (proposalFilter !== "all" && proposal.status !== proposalFilter) {
        return false;
      }

      if (!q) return true;
      const leadName = getLeadName(proposal.lead, leadsMap).toLowerCase();
      return (
        leadName.includes(q) ||
        proposal.status.toLowerCase().includes(q) ||
        String(proposal.currentRevision?.value ?? proposal.value ?? "").includes(q) ||
        (proposal.currentRevision?.currency ?? proposal.currency ?? "").toLowerCase().includes(q)
      );
    });
  }, [leadsMap, proposalFilter, searchQuery, userProposals]);

  const isCustomRangeInvalid =
    reportPeriod === "custom" &&
    (!reportFromMonth || !reportToMonth || reportFromMonth > reportToMonth);
  const canExportProfile = canDownloadReports && user ? user.role !== "admin" : false;

  const buildReportPayload = () => {
    if (reportPeriod !== "custom") {
      return { period: reportPeriod as Exclude<ReportPeriod, "custom"> };
    }

    if (reportFromMonth && reportToMonth && reportFromMonth === reportToMonth) {
      return { period: "custom" as const, month: reportFromMonth };
    }

    return {
      period: "custom" as const,
      fromMonth: reportFromMonth,
      toMonth: reportToMonth || reportFromMonth,
    };
  };

  const handleDownloadReport = async () => {
    if (!userId) return;

    setDownloadError(null);
    try {
      await downloadSalesRepReport.mutateAsync({
        userId,
        filters: buildReportPayload(),
      });
    } catch (error) {
      setDownloadError(parseErrorMessage(error));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-48 bg-slate-100 rounded-md mb-4" />
        <div className="h-48 bg-slate-100 rounded-xl border border-slate-200" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-64 bg-slate-100 rounded-xl border border-slate-200" />
          <div className="h-64 bg-slate-100 rounded-xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (!user || !userStats) {
    return (
      <div className="space-y-4">
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft size={14} /> Back to Team Directory
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">User not found</p>
          <p className="mt-1 text-xs text-slate-500">The requested team profile could not be located.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft size={14} /> Back to Team Directory
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-primary-light border border-primary/20 flex items-center justify-center text-primary text-lg font-bold shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
                  {user.name}
                </h1>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${formatRoleBadgeColor(
                    user.role
                  )}`}
                >
                  {formatRoleLabel(user.role)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    user.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? "bg-emerald-500" : "bg-rose-500"}`} />
                  {user.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>
          </div>

          {/* Export Controls for this Rep */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportPeriod}
              onChange={(event) => setReportPeriod(event.target.value as ReportPeriod)}
              className="h-8 px-2.5 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="current_month">Current Month</option>
              <option value="last_3_months">Last 3 Months</option>
              <option value="custom">Custom Range</option>
            </select>

            {reportPeriod === "custom" && (
              <>
                <input
                  type="month"
                  value={reportFromMonth}
                  onChange={(event) => setReportFromMonth(event.target.value)}
                  className="h-8 px-2 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none"
                />
                <input
                  type="month"
                  value={reportToMonth}
                  onChange={(event) => setReportToMonth(event.target.value)}
                  className="h-8 px-2 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none"
                />
              </>
            )}

            <button
              type="button"
              onClick={handleDownloadReport}
              disabled={!canExportProfile || downloadSalesRepReport.isPending || isCustomRangeInvalid}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md bg-primary text-xs font-medium text-white hover:bg-primary-hover shadow-sm shadow-primary/20 disabled:opacity-50 transition-colors"
            >
              <Download size={13} />
              {downloadSalesRepReport.isPending ? "Exporting..." : "Export Excel"}
            </button>
          </div>
        </div>

        {downloadError && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
            <AlertCircle size={13} /> {downloadError}
          </p>
        )}

        {/* 5 KPI Stat Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Leads</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 mt-1">{userStats.totalLeads}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Open Deals</p>
            <p className="text-xl font-semibold tabular-nums text-blue-700 mt-1">{userStats.openDeals}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Won Deals</p>
            <p className="text-xl font-semibold tabular-nums text-emerald-700 mt-1">{userStats.wonDeals}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Pipeline Value</p>
            <p className="text-xl font-semibold tabular-nums text-slate-900 mt-1">
              ₹{userStats.pipelineValue.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Won Revenue</p>
            <p className="text-xl font-semibold tabular-nums text-emerald-700 mt-1">
              ₹{userStats.revenue.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search leads or proposals by name, email, company, amount..."
              className="h-9 w-full pl-9 pr-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={leadFilter}
              onChange={(event) => setLeadFilter(event.target.value as LeadFilter)}
              className="h-9 px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Lead Stages</option>
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={proposalFilter}
              onChange={(event) => setProposalFilter(event.target.value as ProposalFilter)}
              className="h-9 px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Proposal States</option>
              {PROPOSAL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {(searchQuery || leadFilter !== "all" || proposalFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setLeadFilter("all");
                  setProposalFilter("all");
                }}
                className="h-9 inline-flex items-center gap-1 px-2.5 border border-slate-300 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X size={13} /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Pipeline Breakdown & Proposal Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Pipeline Breakdown */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <BarChart3 size={15} className="text-primary" /> Pipeline Stage Breakdown
            </h2>
          </div>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[480px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5 text-right">Leads</th>
                  <th className="px-4 py-2.5 text-right">Stage Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {LEAD_STATUSES.map((status) => (
                  <tr key={status} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${formatLeadStatusBadgeColor(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs font-medium tabular-nums text-slate-900">
                      {userStats.leadsByStatus[status]}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs font-medium tabular-nums text-slate-900">
                      ₹{statusValueMap[status].toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Proposal Summary */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Target size={15} className="text-primary" /> Commercial Proposals Summary
            </h2>
          </div>
          <div className="p-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Proposals</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900 mt-1">
                {userStats.totalProposals}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Accepted Offers</p>
              <p className="text-xl font-semibold tabular-nums text-emerald-700 mt-1">
                {userStats.acceptedProposals}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Offered Value</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900 mt-1">
                ₹{userStats.proposalValue.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Acceptance Rate</p>
              <p className="text-xl font-semibold tabular-nums text-primary mt-1">
                {userStats.acceptanceRate}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Leads Table & Proposals Table */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Leads Table */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <UserRound size={15} className="text-primary" />
              Assigned Leads ({filteredLeads.length}/{userLeads.length})
            </h2>
          </div>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[500px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                  <th className="px-4 py-2.5">Lead</th>
                  <th className="px-4 py-2.5">Company</th>
                  <th className="px-4 py-2.5 text-center">Stage</th>
                  <th className="px-4 py-2.5 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((lead) => {
                  const statusBucket = getLeadStatusBucket(lead);
                  return (
                    <tr key={lead._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5">
                        <Link href={`/leads/${lead._id}`} className="font-semibold text-xs text-slate-900 hover:text-primary transition-colors">
                          {lead.firstName} {lead.lastName}
                        </Link>
                        <p className="text-[11px] text-slate-500 mt-0.5">{lead.email}</p>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700">
                        {lead.company || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${formatLeadStatusBadgeColor(
                            statusBucket
                          )}`}
                        >
                          {statusBucket}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-900">
                        ₹{(lead.dealValue || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredLeads.length === 0 && (
            <div className="py-10 text-center border-t border-slate-100 text-xs text-slate-500">
              No leads found matching current filters.
            </div>
          )}
        </div>

        {/* Proposals Table */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <FileText size={15} className="text-primary" />
              Proposals ({filteredProposals.length}/{userProposals.length})
            </h2>
          </div>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[500px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                  <th className="px-4 py-2.5">Lead Subject</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Value</th>
                  <th className="px-4 py-2.5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProposals.map((proposal) => (
                  <tr key={proposal._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5">
                      <Link href={`/proposals/${proposal._id}`} className="font-semibold text-xs text-slate-900 hover:text-primary transition-colors">
                        {getLeadName(proposal.lead, leadsMap)}
                      </Link>
                      <p className="text-[11px] text-slate-500 mt-0.5">#{proposal._id.slice(-8).toUpperCase()}</p>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${getProposalStatusBadgeColor(
                          proposal.status
                        )}`}
                      >
                        {proposal.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-900">
                      {formatProposalAmount(proposal)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-slate-500">
                      {new Date(proposal.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredProposals.length === 0 && (
            <div className="py-10 text-center border-t border-slate-100 text-xs text-slate-500">
              No proposals found matching current filters.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
