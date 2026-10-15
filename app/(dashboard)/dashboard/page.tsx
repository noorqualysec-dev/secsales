"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  ExternalLink,
  FileText,
  Flame,
  Layers,
  Phone,
  PieChart,
  Plus,
  Target,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import { useLeads } from "@/app/hooks/useLeads";
import { useProposals } from "@/app/hooks/useProposals";
import { useTasks, useMeetings } from "@/app/hooks/useProductivity";
import { useAuth } from "@/app/hooks/useAuth";
import { canAccessAdminPortal } from "@/app/utils/permissions";
import { ExecutiveOverviewDashboard } from "@/app/components/dashboard/ExecutiveOverviewDashboard";
import type { Lead, Proposal, ProposalStatus } from "@/app/types";

type TimeRangeFilter = "all" | "30d" | "month" | "quarter";

const CANONICAL_LEAD_STAGES = [
  "Lead Captured",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
] as const;

const CANONICAL_PROPOSAL_STAGES: ProposalStatus[] = [
  "Draft",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const STAGE_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; border: string; text: string; bar: string }
> = {
  "Lead Captured": {
    label: "Lead Captured",
    color: "slate",
    bg: "bg-slate-50",
    border: "border-slate-200",
    text: "text-slate-700",
    bar: "bg-slate-400",
  },
  "Discovery Call Scheduled": {
    label: "Discovery Call",
    color: "blue",
    bg: "bg-blue-50/70",
    border: "border-blue-200",
    text: "text-blue-700",
    bar: "bg-blue-500",
  },
  "Requirement Gathering": {
    label: "Requirement Gathering",
    color: "amber",
    bg: "bg-amber-50/70",
    border: "border-amber-200",
    text: "text-amber-700",
    bar: "bg-amber-500",
  },
  "Proposal Sent": {
    label: "Proposal Sent",
    color: "indigo",
    bg: "bg-indigo-50/70",
    border: "border-indigo-200",
    text: "text-indigo-700",
    bar: "bg-indigo-500",
  },
  Negotiation: {
    label: "Negotiation",
    color: "violet",
    bg: "bg-violet-50/70",
    border: "border-violet-200",
    text: "text-violet-700",
    bar: "bg-violet-500",
  },
  Won: {
    label: "Won",
    color: "emerald",
    bg: "bg-emerald-50/70",
    border: "border-emerald-200",
    text: "text-emerald-700",
    bar: "bg-emerald-500",
  },
  Lost: {
    label: "Lost",
    color: "rose",
    bg: "bg-rose-50/70",
    border: "border-rose-200",
    text: "text-rose-700",
    bar: "bg-rose-500",
  },
};

const PROPOSAL_STAGE_COLORS: Record<ProposalStatus, { text: string; bg: string; border: string; bar: string }> = {
  Draft: { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", bar: "bg-amber-400" },
  "Proposal Sent": { text: "text-indigo-700", bg: "bg-indigo-50", border: "border-indigo-200", bar: "bg-indigo-500" },
  Negotiation: { text: "text-violet-700", bg: "bg-violet-50", border: "border-violet-200", bar: "bg-violet-500" },
  Won: { text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", bar: "bg-emerald-500" },
  Lost: { text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200", bar: "bg-rose-400" },
};

function formatCurrency(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString()}`;
  }
}

function formatCompactCurrency(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `₹${amount.toLocaleString()}`;
  }
}

function getLeadDealValue(l: Lead): number {
  const num = Number(l.dealValue ?? 0);
  return Number.isFinite(num) ? num : 0;
}

function getProposalValue(p: Proposal): number {
  const val = p.value ?? p.currentRevision?.value ?? 0;
  const num = Number(val);
  return Number.isFinite(num) ? num : 0;
}

export default function AnalyticalDashboardPage() {
  const { user } = useAuth();
  const adminView = canAccessAdminPortal(user?.role);
  const [viewMode, setViewMode] = useState<"executive" | "sales">("executive");

  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("all");

  const { data: leadsData, isLoading: leadsLoading } = useLeads();
  const { data: proposalsData, isLoading: proposalsLoading } = useProposals();
  const { data: tasksData, isLoading: tasksLoading } = useTasks();
  const { data: meetingsData, isLoading: meetingsLoading } = useMeetings();

  const leads = useMemo(() => leadsData?.data ?? [], [leadsData?.data]);
  const proposals = useMemo(() => proposalsData?.data ?? [], [proposalsData?.data]);
  const tasks = useMemo(() => tasksData?.data ?? [], [tasksData?.data]);
  const meetings = useMemo(() => meetingsData?.data ?? [], [meetingsData?.data]);

  const isLoading = leadsLoading || proposalsLoading || tasksLoading || meetingsLoading;

  // Static time bounds computed safely with useMemo
  const timeBounds = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const thirtyDaysAgo = todayStart - 30 * 24 * 60 * 60 * 1000;
    const quarterMonth = Math.floor(now.getMonth() / 3) * 3;
    const quarterStart = new Date(now.getFullYear(), quarterMonth, 1).getTime();
    return { todayStart, monthStart, thirtyDaysAgo, quarterStart };
  }, []);

  // Filtered Leads based on timeRange
  const scopedLeads = useMemo(() => {
    if (timeRange === "all") return leads;
    const minTimestamp =
      timeRange === "30d"
        ? timeBounds.thirtyDaysAgo
        : timeRange === "month"
        ? timeBounds.monthStart
        : timeBounds.quarterStart;

    return leads.filter((l) => {
      const created = new Date(l.createdAt).getTime();
      return Number.isFinite(created) && created >= minTimestamp;
    });
  }, [leads, timeRange, timeBounds]);

  // Lead Pipeline Stats
  const leadStats = useMemo(() => {
    const total = scopedLeads.length;
    const activeLeads = scopedLeads.filter(
      (l) =>
        l.status !== "Won" &&
        l.status !== "Lost" &&
        l.outcome !== "won" &&
        l.outcome !== "lost" &&
        l.outcome !== "cancelled"
    );
    const wonLeads = scopedLeads.filter((l) => l.status === "Won" || l.outcome === "won");
    const lostLeads = scopedLeads.filter((l) => l.status === "Lost" || l.outcome === "lost");

    const totalPipelineValue = activeLeads.reduce((acc, l) => acc + getLeadDealValue(l), 0);
    const wonPipelineValue = wonLeads.reduce((acc, l) => acc + getLeadDealValue(l), 0);

    const closedCount = wonLeads.length + lostLeads.length;
    const winRate = closedCount > 0 ? Math.round((wonLeads.length / closedCount) * 100) : 0;
    const avgDealSize = activeLeads.length > 0 ? Math.round(totalPipelineValue / activeLeads.length) : 0;

    // By Stage Breakdown
    const stageCounts: Record<string, { count: number; value: number }> = {};
    for (const stage of CANONICAL_LEAD_STAGES) {
      stageCounts[stage] = { count: 0, value: 0 };
    }

    activeLeads.forEach((l) => {
      let stageKey = l.status;
      if (stageKey === "Pre-Assessment Form Sent") stageKey = "Requirement Gathering";
      if (stageKey === "Proposal Preparation") stageKey = "Proposal Sent";

      if (!stageCounts[stageKey]) {
        stageCounts[stageKey] = { count: 0, value: 0 };
      }
      stageCounts[stageKey].count += 1;
      stageCounts[stageKey].value += getLeadDealValue(l);
    });

    return {
      total,
      activeCount: activeLeads.length,
      wonCount: wonLeads.length,
      lostCount: lostLeads.length,
      totalPipelineValue,
      wonPipelineValue,
      winRate,
      avgDealSize,
      stageCounts,
      activeLeads,
    };
  }, [scopedLeads]);

  // Proposals Stats
  const proposalStats = useMemo(() => {
    const total = proposals.length;
    const stageData: Record<ProposalStatus, { count: number; value: number }> = {
      Draft: { count: 0, value: 0 },
      "Proposal Sent": { count: 0, value: 0 },
      Negotiation: { count: 0, value: 0 },
      Won: { count: 0, value: 0 },
      Lost: { count: 0, value: 0 },
    };

    let activeValue = 0;
    let wonValue = 0;
    let activeCount = 0;

    proposals.forEach((p) => {
      const val = getProposalValue(p);
      const st = p.status;
      if (stageData[st]) {
        stageData[st].count += 1;
        stageData[st].value += val;
      }
      if (st === "Draft" || st === "Proposal Sent" || st === "Negotiation") {
        activeValue += val;
        activeCount += 1;
      } else if (st === "Won") {
        wonValue += val;
      }
    });

    const wonCount = stageData["Won"].count;
    const lostCount = stageData["Lost"].count;
    const closed = wonCount + lostCount;
    const winRate = closed > 0 ? Math.round((wonCount / closed) * 100) : 0;

    return { total, activeCount, activeValue, wonValue, winRate, stageData };
  }, [proposals]);

  // Activities Stats & Unified List
  const activityStats = useMemo(() => {
    const allActivities: Array<{
      id: string;
      kind: "task" | "call" | "meeting";
      title: string;
      description?: string;
      dateTime: number;
      status: string;
      leadName?: string;
      leadId?: string;
      company?: string;
      meetLink?: string;
    }> = [];

    tasks.forEach((t) => {
      allActivities.push({
        id: `t-${t.id}`,
        kind: "task",
        title: t.subject,
        description: t.description,
        dateTime: Number(t.dueDate) || 0,
        status: t.status,
        leadName: t.leadName,
        leadId: t.leadId ?? undefined,
        company: t.company,
      });
    });

    meetings.forEach((m, idx) => {
      const isCall = m.meetingMode === "phone";
      const mId = m.id ?? m._id ?? String(idx);
      allActivities.push({
        id: `m-${mId}`,
        kind: isCall ? "call" : "meeting",
        title: m.subject || m.title || (isCall ? "Phone Call" : "Scheduled Meeting"),
        description: m.description,
        dateTime: Number(m.startTime ?? m.from ?? 0),
        status: m.status ?? (isCall ? "Pending" : "Scheduled"),
        leadName: m.leadName,
        leadId: m.leadId,
        company: m.company,
        meetLink: m.meetLink || m.googleEventLink,
      });
    });

    const total = allActivities.length;
    const completed = allActivities.filter((a) => a.status === "Completed").length;
    const overdue = allActivities.filter(
      (a) =>
        a.status !== "Completed" &&
        a.status !== "Cancelled" &&
        a.dateTime > 0 &&
        a.dateTime < timeBounds.todayStart
    ).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Upcoming meetings or calls
    const upcoming = allActivities
      .filter(
        (a) =>
          a.status !== "Completed" &&
          a.status !== "Cancelled" &&
          a.dateTime >= timeBounds.todayStart
      )
      .sort((a, b) => a.dateTime - b.dateTime)
      .slice(0, 4);

    return {
      total,
      tasksCount: tasks.length,
      callsCount: meetings.filter((m) => m.meetingMode === "phone").length,
      meetingsCount: meetings.filter((m) => m.meetingMode !== "phone").length,
      completed,
      overdue,
      completionRate,
      upcoming,
    };
  }, [tasks, meetings, timeBounds.todayStart]);

  // Lead Acquisition Channels Breakdown
  const channelBreakdown = useMemo(() => {
    const counts: Record<string, { count: number; value: number }> = {};
    scopedLeads.forEach((l) => {
      const src = l.source || "other";
      if (!counts[src]) counts[src] = { count: 0, value: 0 };
      counts[src].count += 1;
      counts[src].value += getLeadDealValue(l);
    });

    return Object.entries(counts)
      .map(([source, data]) => ({
        source: source.replace(/_/g, " "),
        ...data,
        percentage: scopedLeads.length > 0 ? Math.round((data.count / scopedLeads.length) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value || b.count - a.count)
      .slice(0, 5);
  }, [scopedLeads]);

  // Top High-Value Active Leads
  const topActiveDeals = useMemo(() => {
    return [...leadStats.activeLeads]
      .sort((a, b) => getLeadDealValue(b) - getLeadDealValue(a))
      .slice(0, 5);
  }, [leadStats.activeLeads]);

  if (adminView && viewMode === "executive") {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Current view: <strong className="text-slate-800">Executive Overview</strong>
          </span>
          <button
            type="button"
            onClick={() => setViewMode("sales")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-indigo-100 transition-colors"
          >
            Switch to Personal Sales View →
          </button>
        </div>
        <ExecutiveOverviewDashboard />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-12 animate-fade-in text-slate-900">
      {adminView && (
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Current view: <strong className="text-slate-800">Personal Sales View</strong>
          </span>
          <button
            type="button"
            onClick={() => setViewMode("executive")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-indigo-100 transition-colors"
          >
            ← Switch to Executive Overview
          </button>
        </div>
      )}
      {/* ── Header & Time Filter ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
              <BarChart3 size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Executive Sales Analytics
              </h1>
              <p className="text-xs text-slate-500">
                Pipeline health, conversion velocity, proposal distribution, and operational metrics.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Time Filter Pills */}
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            {(
              [
                { id: "all", label: "All Time" },
                { id: "30d", label: "Last 30 Days" },
                { id: "month", label: "This Month" },
                { id: "quarter", label: "This Quarter" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTimeRange(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  timeRange === tab.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href="/kanban"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-600 transition"
          >
            <Layers size={14} />
            Pipeline Kanban
          </Link>

          <Link
            href="/activities"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <Plus size={14} />
            Activities Tab
          </Link>
        </div>
      </div>

      {/* ── Attention Banner (Overdue Activities) ── */}
      {activityStats.overdue > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50/80 via-rose-50/40 to-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-900">
                Action Required: {activityStats.overdue} Overdue{" "}
                {activityStats.overdue === 1 ? "Activity" : "Activities"}
              </p>
              <p className="text-[11px] text-rose-700">
                You have overdue client touchpoints or tasks requiring immediate follow-up to keep deals moving.
              </p>
            </div>
          </div>
          <Link
            href="/activities?status=Overdue"
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition sm:self-center"
          >
            Resolve Overdue Activities
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* ── Top Executive KPI Metric Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Total Pipeline Value */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pipeline Value
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">
            {isLoading ? "..." : formatCompactCurrency(leadStats.totalPipelineValue)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{leadStats.activeCount} active deals</span>
            <span className="font-semibold text-indigo-600">
              avg {formatCompactCurrency(leadStats.avgDealSize)}
            </span>
          </div>
        </div>

        {/* Active Pipeline Leads */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Pipeline
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">
            {isLoading ? "..." : leadStats.activeCount}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{leadStats.total} total leads</span>
            <span className="font-semibold text-emerald-600">+{leadStats.wonCount} won</span>
          </div>
        </div>

        {/* Win Rate */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Deal Win Rate
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Award size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">
            {isLoading ? "..." : `${leadStats.winRate}%`}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{leadStats.wonCount} won · {leadStats.lostCount} lost</span>
            <span className="font-semibold text-emerald-600">
              {formatCompactCurrency(leadStats.wonPipelineValue)}
            </span>
          </div>
        </div>

        {/* Active Proposals */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Proposals in Play
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <FileText size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">
            {isLoading ? "..." : formatCompactCurrency(proposalStats.activeValue)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{proposalStats.activeCount} in negotiation/sent</span>
            <span className="font-semibold text-violet-600">
              {proposalStats.winRate}% win
            </span>
          </div>
        </div>

        {/* Activity Velocity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Activity Velocity
            </p>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                activityStats.overdue > 0 ? "bg-rose-50 text-rose-600" : "bg-teal-50 text-teal-600"
              }`}
            >
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900">
            {isLoading ? "..." : `${activityStats.completionRate}%`}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>{activityStats.completed} completed</span>
            <span className={activityStats.overdue > 0 ? "font-bold text-rose-600" : "text-slate-500"}>
              {activityStats.overdue} overdue
            </span>
          </div>
        </div>
      </div>

      {/* ── Main Analytics Grid: Pipeline Funnel & Proposal Status ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pipeline Stage Funnel Analysis (7 Cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Target size={16} className="text-indigo-600" />
                Pipeline Stage Funnel Analysis
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Lead distribution across the 5 canonical pipeline stages
              </p>
            </div>
            <Link
              href="/kanban"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Open Pipeline Board
              <ExternalLink size={12} />
            </Link>
          </div>

          <div className="mt-4 space-y-4">
            {CANONICAL_LEAD_STAGES.map((stage) => {
              const data = leadStats.stageCounts[stage] ?? { count: 0, value: 0 };
              const percentOfActive =
                leadStats.activeCount > 0 ? Math.round((data.count / leadStats.activeCount) * 100) : 0;
              const cfg = STAGE_CONFIG[stage] ?? STAGE_CONFIG["Lead Captured"];

              return (
                <div key={stage} className="rounded-xl border border-slate-100 bg-slate-50/40 p-3.5 transition hover:bg-slate-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-block h-2.5 w-2.5 rounded-full ${cfg.bar}`} />
                      <span className="text-xs font-bold text-slate-800">{stage}</span>
                      <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {data.count} {data.count === 1 ? "lead" : "leads"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-slate-900">
                        {formatCurrency(data.value)}
                      </span>
                      <span className="ml-2 text-[11px] font-medium text-slate-400">
                        ({percentOfActive}%)
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/60">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`}
                      style={{ width: `${Math.max(percentOfActive, data.count > 0 ? 5 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-indigo-50/50 p-3 text-xs">
            <span className="font-semibold text-indigo-950">
              Total Active Pipeline Deal Value:
            </span>
            <span className="font-black text-indigo-700">
              {formatCurrency(leadStats.totalPipelineValue)}
            </span>
          </div>
        </div>

        {/* Proposals Performance & Distribution (5 Cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <PieChart size={16} className="text-violet-600" />
                  Proposal Lifecycle Status
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Distribution across canonical proposal states
                </p>
              </div>
              <Link
                href="/proposals"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                Proposals Tab
                <ExternalLink size={12} />
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {CANONICAL_PROPOSAL_STAGES.map((st) => {
                const item = proposalStats.stageData[st] ?? { count: 0, value: 0 };
                const pct =
                  proposalStats.total > 0 ? Math.round((item.count / proposalStats.total) * 100) : 0;
                const colors = PROPOSAL_STAGE_COLORS[st];

                return (
                  <div
                    key={st}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 transition hover:bg-slate-50/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-block h-2 w-2 rounded-full ${colors.bar}`} />
                      <div>
                        <span className="text-xs font-bold text-slate-800">{st}</span>
                        <div className="text-[10px] text-slate-400">
                          {item.count} proposals ({pct}%)
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-slate-900">
                        {formatCompactCurrency(item.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Proposals Conversion Card */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/30 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Proposal Win Rate</span>
              <span className="font-black text-emerald-600">{proposalStats.winRate}%</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>Won: {formatCompactCurrency(proposalStats.wonValue)}</span>
              <span>Active in Play: {formatCompactCurrency(proposalStats.activeValue)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Operational Row: Upcoming Agenda & Lead Source Performance ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Next Priority Client Interactions Agenda (6 Cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CalendarDays size={16} className="text-blue-600" />
                  Upcoming Client Agenda & Touchpoints
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Next scheduled calls and meetings across all leads
                </p>
              </div>
              <Link
                href="/activities"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                All Activities
                <ExternalLink size={12} />
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  <CircleDashed className="mx-auto mb-2 animate-spin text-indigo-600" size={20} />
                  Loading schedule...
                </div>
              ) : activityStats.upcoming.length === 0 ? (
                <div className="py-8 text-center">
                  <CalendarDays size={28} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-xs font-bold text-slate-700">No upcoming meetings or calls</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Schedule client discovery or demo calls in the Activities tab.
                  </p>
                  <Link
                    href="/activities"
                    className="mt-3 inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
                  >
                    <Plus size={13} /> Schedule Interaction
                  </Link>
                </div>
              ) : (
                activityStats.upcoming.map((item) => {
                  const dateObj = new Date(item.dateTime);
                  const formattedDate = dateObj.toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                  });
                  const formattedTime = dateObj.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            item.kind === "call"
                              ? "bg-violet-100 text-violet-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {item.kind === "call" ? <Phone size={14} /> : <CalendarDays size={14} />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 leading-tight">
                            {item.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-500">
                            <span>
                              {formattedDate} at {formattedTime}
                            </span>
                            {item.leadName && (
                              <span className="font-semibold text-slate-700">
                                · {item.leadName} {item.company && `(${item.company})`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {item.meetLink && (
                        <a
                          href={item.meetLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-xs sm:self-center"
                        >
                          <Video size={12} />
                          Join Meet
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>
              Total execution: {activityStats.tasksCount} tasks · {activityStats.callsCount} calls ·{" "}
              {activityStats.meetingsCount} meetings
            </span>
            <Link
              href="/activities"
              className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-0.5"
            >
              Open Workspace <ArrowRight size={12} />
            </Link>
          </div>
        </div>

        {/* Lead Source Acquisition Channels (6 Cols) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Flame size={16} className="text-amber-500" />
                  Top Acquisition Channels
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Lead source breakdown by volume and generated pipeline value
                </p>
              </div>
              <Link
                href="/leads"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                All Leads
                <ExternalLink size={12} />
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {channelBreakdown.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No source data available.
                </div>
              ) : (
                channelBreakdown.map((ch) => (
                  <div
                    key={ch.source}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 transition hover:bg-slate-50/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold uppercase">
                        {ch.source.slice(0, 2)}
                      </span>
                      <div>
                        <p className="text-xs font-bold capitalize text-slate-800">
                          {ch.source}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {ch.count} {ch.count === 1 ? "lead" : "leads"} ({ch.percentage}% of intake)
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-slate-900">
                        {formatCurrency(ch.value)}
                      </p>
                      <p className="text-[10px] font-medium text-emerald-600">pipeline value</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Intake across {channelBreakdown.length} unique sales channels</span>
            <span className="font-semibold text-slate-700">{scopedLeads.length} total leads</span>
          </div>
        </div>
      </div>

      {/* ── High-Value Deals Momentum Table ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Building2 size={16} className="text-indigo-600" />
              High-Value Opportunities in Pipeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Highest impact active deals currently under progress
            </p>
          </div>
          <Link
            href="/leads"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
          >
            View All Leads
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          {topActiveDeals.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No active deals found in the current time filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3">Lead / Company</th>
                  <th className="py-2.5 px-3">Current Stage</th>
                  <th className="py-2.5 px-3">Deal Value</th>
                  <th className="py-2.5 px-3">Region / Source</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topActiveDeals.map((lead) => {
                  const dealVal = getLeadDealValue(lead);
                  const stageCfg = STAGE_CONFIG[lead.status] ?? STAGE_CONFIG["Lead Captured"];
                  const leadUrl = `/leads/${lead._id}`;

                  return (
                    <tr key={lead._id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-3">
                        <Link href={leadUrl} className="font-bold text-slate-900 hover:text-indigo-600">
                          {lead.firstName} {lead.lastName ?? ""}
                        </Link>
                        {lead.company && (
                          <p className="text-[11px] text-slate-500">{lead.company}</p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stageCfg.bg} ${stageCfg.border} ${stageCfg.text}`}
                        >
                          {lead.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-black text-slate-900">
                          {dealVal > 0 ? formatCurrency(dealVal) : "Not estimated"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        <span className="capitalize">{lead.region || "Global"}</span> ·{" "}
                        <span className="capitalize">{lead.source?.replace(/_/g, " ") || "Organic"}</span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={leadUrl}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-600 transition"
                        >
                          View Deal
                          <ArrowRight size={11} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
