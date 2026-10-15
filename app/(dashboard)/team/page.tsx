"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  Download,
  Eye,
  Search,
  TrendingUp,
  Trophy,
  Users2,
  X,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import {
  useDownloadCombinedSalesRepReport,
  useDownloadSalesRepReport,
  useAdminLeads,
  useAdminProposals,
  useAdminUsers,
} from "@/app/hooks/useAdmin";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import type { Lead, LeadStatusBucket, Proposal, User } from "@/app/types";
import {
  computeAllUserStats,
  createEmptyStats,
  formatRoleBadgeColor,
  formatRoleLabel,
  LEAD_STATUSES,
} from "@/app/lib/performance";

type RoleFilter = "all" | User["role"];
type ActiveFilter = "all" | "active" | "inactive";
type StageFilter = "all" | LeadStatusBucket;
type ReportPeriod = "current_month" | "last_3_months" | "custom";

const EMPTY_USERS: User[] = [];
const EMPTY_LEADS: Lead[] = [];
const EMPTY_PROPOSALS: Proposal[] = [];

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

function formatCompactINR(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function TeamPerformancePage() {
  const { hasPermission } = useRBAC();
  const canDownloadReports = hasPermission("reports:download");
  const { data: usersData, isLoading: usersLoading } = useAdminUsers();
  const { data: leadsData, isLoading: leadsLoading } = useAdminLeads();
  const { data: proposalData, isLoading: proposalLoading } = useAdminProposals();
  const downloadCombinedReport = useDownloadCombinedSalesRepReport();
  const downloadSalesRepReport = useDownloadSalesRepReport();

  const users = usersData?.data ?? EMPTY_USERS;
  const leads = leadsData?.data ?? EMPTY_LEADS;
  const proposals = proposalData?.data ?? EMPTY_PROPOSALS;

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>("current_month");
  const [reportFromMonth, setReportFromMonth] = useState(getCurrentMonthToken());
  const [reportToMonth, setReportToMonth] = useState(getCurrentMonthToken());
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingUserId, setDownloadingUserId] = useState<string | null>(null);

  const isLoading = usersLoading || leadsLoading || proposalLoading;

  const statsMap = useMemo(
    () => computeAllUserStats(users, leads, proposals),
    [users, leads, proposals]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      const stats = statsMap.get(user._id) ?? createEmptyStats(user._id);

      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (activeFilter === "active" && !user.isActive) return false;
      if (activeFilter === "inactive" && user.isActive) return false;
      if (stageFilter !== "all" && stats.leadsByStatus[stageFilter] === 0) {
        return false;
      }

      if (!q) return true;
      return (
        user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q)
      );
    });
  }, [activeFilter, roleFilter, searchQuery, stageFilter, statsMap, users]);

  const filteredStats = useMemo(
    () =>
      filteredUsers.map((user) => statsMap.get(user._id) ?? createEmptyStats(user._id)),
    [filteredUsers, statsMap]
  );

  const totalPipeline = filteredStats.reduce(
    (sum, stats) => sum + stats.pipelineValue,
    0
  );
  const totalRevenue = filteredStats.reduce((sum, stats) => sum + stats.revenue, 0);
  const isCustomRangeInvalid =
    reportPeriod === "custom" &&
    (!reportFromMonth || !reportToMonth || reportFromMonth > reportToMonth);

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

  const handleDownloadAllSalesReps = async () => {
    setDownloadError(null);
    try {
      await downloadCombinedReport.mutateAsync(buildReportPayload());
    } catch (error) {
      setDownloadError(parseErrorMessage(error));
    }
  };

  const handleDownloadIndividualSalesRep = async (userId: string) => {
    setDownloadError(null);
    setDownloadingUserId(userId);

    try {
      await downloadSalesRepReport.mutateAsync({
        userId,
        filters: buildReportPayload(),
      });
    } catch (error) {
      setDownloadError(parseErrorMessage(error));
    } finally {
      setDownloadingUserId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-100 rounded-xl border border-slate-200 mb-5" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-slate-100 rounded-lg border border-slate-200" />
          ))}
        </div>
        <div className="h-64 bg-slate-100 rounded-lg border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            <Users2 size={13} /> Performance oversight
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Team Performance</h1>
          <p className="mt-1 text-sm text-slate-600">
            Comprehensive tracking of sales rep pipeline conversions, revenue, and audit reports.
          </p>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Users2 size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-2xl font-semibold tabular-nums text-slate-900 tracking-tight">
              {filteredUsers.length}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Visible team members</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <TrendingUp size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-2xl font-semibold tabular-nums text-slate-900 tracking-tight">
              {formatCompactINR(totalPipeline)}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Active pipeline volume</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Trophy size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-2xl font-semibold tabular-nums text-slate-900 tracking-tight">
              {formatCompactINR(totalRevenue)}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Total won revenue</p>
          </div>
        </div>
      </div>

      {/* Filter and Export Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-1">
            <label className="mb-1 block text-xs font-medium text-slate-600">Search team</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name or email..."
                className="h-9 w-full pl-9 pr-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Filter role</label>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
              className="h-9 w-full px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Roles</option>
              <option value="sales_rep">Sales Representatives</option>
              <option value="manager">Managers</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Account status</label>
            <select
              value={activeFilter}
              onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
              className="h-9 w-full px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Active in stage</label>
            <select
              value={stageFilter}
              onChange={(event) => setStageFilter(event.target.value as StageFilter)}
              className="h-9 w-full px-3 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Stages</option>
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Export Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <Calendar size={13} /> Export period:
            </span>
            <select
              value={reportPeriod}
              onChange={(event) => setReportPeriod(event.target.value as ReportPeriod)}
              className="h-8 px-2.5 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
                  className="h-8 px-2 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500"
                />
                <span className="text-slate-400 text-xs">to</span>
                <input
                  type="month"
                  value={reportToMonth}
                  onChange={(event) => setReportToMonth(event.target.value)}
                  className="h-8 px-2 border border-slate-300 rounded-md text-xs text-slate-700 bg-white outline-none focus:border-indigo-500"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(searchQuery || roleFilter !== "all" || activeFilter !== "all" || stageFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                  setActiveFilter("all");
                  setStageFilter("all");
                }}
                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-md border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X size={13} /> Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadAllSalesReps}
              disabled={!canDownloadReports || downloadCombinedReport.isPending || isCustomRangeInvalid}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-md bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-2xs"
              title={!canDownloadReports ? "Report export privileges required" : "Export combined sales rep report"}
            >
              <Download size={13} />
              {downloadCombinedReport.isPending ? "Generating Excel..." : "Export All Reps"}
            </button>
          </div>
        </div>

        {isCustomRangeInvalid && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
            <AlertCircle size={13} /> Please select a valid from/to month range.
          </p>
        )}
        {downloadError && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
            <AlertCircle size={13} /> {downloadError}
          </p>
        )}
      </div>

      {/* Team Directory Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-4 py-3">Team Member</th>
                <th className="px-4 py-3 text-center">Role</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Open</th>
                <th className="px-4 py-3 text-right">Won</th>
                <th className="px-4 py-3 text-right">Lost</th>
                <th className="px-4 py-3 text-right">Pipeline</th>
                <th className="px-4 py-3 text-right">Won Revenue</th>
                <th className="px-4 py-3 text-right">Win %</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => {
                const stats = statsMap.get(user._id) ?? createEmptyStats(user._id);
                const canExportRow = canDownloadReports && user.role !== "admin";

                return (
                  <tr
                    key={user._id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/team/${user._id}`}
                        className="flex items-center gap-3"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-xs shrink-0">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-xs group-hover:text-indigo-600 transition-colors truncate">
                            {user.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
                        </div>
                      </Link>
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${formatRoleBadgeColor(
                          user.role
                        )}`}
                      >
                        {formatRoleLabel(user.role)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? "bg-emerald-500" : "bg-rose-500"}`} />
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-slate-900">
                      {stats.totalLeads}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-blue-700">
                      {stats.openDeals}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-emerald-700">
                      {stats.wonDeals}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-rose-600">
                      {stats.lostDeals}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-slate-900">
                      ₹{stats.pipelineValue.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-xs tabular-nums text-emerald-700">
                      ₹{stats.revenue.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-xs tabular-nums text-slate-900">
                      {stats.acceptanceRate}%
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadIndividualSalesRep(user._id)}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title={canExportRow ? "Download Performance Excel" : "Admin export not available"}
                          disabled={!canExportRow || downloadingUserId === user._id || isCustomRangeInvalid}
                        >
                          <Download size={14} />
                        </button>
                        <Link
                          href={`/team/${user._id}`}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                          title="Open detailed rep profile"
                        >
                          <Eye size={14} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="py-14 text-center border-t border-slate-100">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <Users2 size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              No team members match the selected filters
            </p>
            <p className="mt-1 text-xs text-slate-500">Try adjusting your search query or filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
