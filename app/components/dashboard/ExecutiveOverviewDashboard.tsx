"use client";

import { 
  useAdminUsers, 
  useAdminLeads, 
  useAdminProposals,
  useAdminStats 
} from "@/app/hooks/useAdmin";
import { 
  Users, 
  Database, 
  HandCoins, 
  TrendingUp, 
  Activity, 
  Clock, 
  ChevronRight,
  ShieldCheck,
  UserPlus,
  Target,
  BarChart3,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import { PIPELINE_LEAD_STATUSES } from "@/app/lib/leadStatus";
import { useAuth } from "@/app/hooks/useAuth";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import { canManageUsers } from "@/app/utils/permissions";

export function ExecutiveOverviewDashboard() {
  const { user } = useAuth();
  const { hasPermission, canAccessModule } = useRBAC();
  const { data: userData, isLoading: userLoading } = useAdminUsers();
  const { data: leadData, isLoading: leadLoading } = useAdminLeads();
  const { data: proposalData, isLoading: proposalLoading } = useAdminProposals();
  const { data: statsData, isLoading: statsLoading } = useAdminStats();
  const showUserManagement = hasPermission("users:manage") || canAccessModule("users") || canManageUsers(user?.role);

  const users = userData?.data ?? [];
  const leads = leadData?.data ?? [];
  const proposals = proposalData?.data ?? [];
  const stats = statsData?.data ?? {};

  const totalRevenue = proposals
    .filter((proposal) =>
      (proposal.status === "Won" || (proposal.status as string) === "Accepted") &&
      (proposal.currentRevision?.currency ?? proposal.currency ?? "INR") === "INR"
    )
    .reduce(
      (total, proposal) =>
        total + Number(proposal.currentRevision?.value ?? proposal.value ?? 0),
      0
    );

  const isLoading = userLoading || leadLoading || proposalLoading || statsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-100 rounded-xl border border-slate-200 mb-5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-lg border border-slate-200" />
          ))}
        </div>
        <div className="h-48 bg-slate-100 rounded-xl border border-slate-200" />
      </div>
    );
  }

  const isManager = user?.role === "manager";
  const dashboardTitle = isManager ? "Manager Dashboard" : "Admin Dashboard";
  const dashboardSubtitle = isManager
    ? "Team performance, pipeline throughput, and assigned sales rep coverage"
    : "Comprehensive view of team performance, commercial pipelines, and system activity";

  const mainStats = [
    { label: "Active Team", value: users.filter((u) => u.isActive).length, icon: Users, color: "text-indigo-600", bg: "bg-indigo-50 border border-indigo-100" },
    { label: "Tracked Leads", value: leads.length, icon: Database, color: "text-blue-600", bg: "bg-blue-50 border border-blue-100" },
    { label: "Won Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, icon: HandCoins, color: "text-emerald-600", bg: "bg-emerald-50 border border-emerald-100" },
    { label: "Active Proposals", value: proposals.length, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-50 border border-purple-100" },
  ];

  const pipelineStages = [
    { name: PIPELINE_LEAD_STATUSES[0], color: "bg-slate-500", icon: Target },
    { name: PIPELINE_LEAD_STATUSES[1], color: "bg-blue-500", icon: Activity },
    { name: PIPELINE_LEAD_STATUSES[2], color: "bg-indigo-500", icon: ShieldCheck },
    { name: PIPELINE_LEAD_STATUSES[3], color: "bg-amber-500", icon: HandCoins },
    { name: PIPELINE_LEAD_STATUSES[4], color: "bg-orange-500", icon: Clock },
  ];

  const closedOutcomes = [
    { label: "Won", count: leads.filter((lead) => lead.outcome === "won").length, color: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
    { label: "Lost", count: leads.filter((lead) => lead.outcome === "lost").length, color: "bg-rose-50 text-rose-700 border border-rose-200" },
    { label: "Cancelled", count: leads.filter((lead) => lead.outcome === "cancelled").length, color: "bg-slate-100 text-slate-700 border border-slate-200" },
  ];

  const recentUsers = users.slice(0, 5);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            <ShieldCheck size={13} /> Management workspace
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{dashboardTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{dashboardSubtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/analytics" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors">
            <BarChart3 size={14} /> View analytics
          </Link>
          <Link href="/leads" className="inline-flex min-h-9 items-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors shadow-2xs">
            <Database size={14} /> Manage leads
          </Link>
        </div>
      </header>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {mainStats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
            <div className={`${stat.bg} flex h-9 w-9 shrink-0 items-center justify-center rounded-md`}>
              <stat.icon size={16} className={stat.color} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold tabular-nums text-slate-900">{stat.value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Pipeline View */}
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="text-indigo-600" size={16} />
            <h2 className="text-sm font-semibold text-slate-900">Open pipeline</h2>
          </div>
          <Link href="/kanban" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
            Open board <ArrowRight size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <div className="flex min-w-[760px] items-stretch gap-2">
            {pipelineStages.map((stage, idx) => (
              <Link 
                key={stage.name} 
                href={`/leads?status=${stage.name}`} 
                className="group relative flex-1 rounded-lg border border-slate-200 bg-slate-50 p-3 transition-colors hover:border-indigo-200 hover:bg-white"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`${stage.color} rounded-md p-1.5 text-white`}>
                    <stage.icon size={13} />
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-slate-900">{stats[stage.name] || 0}</span>
                </div>
                <p className="text-xs font-medium text-slate-600 group-hover:text-indigo-700">{stage.name}</p>
                {idx < pipelineStages.length - 1 && (
                  <div className="absolute top-1/2 -right-3 transform -translate-y-1/2 text-slate-200 group-hover:text-indigo-400 transition-colors z-20">
                    <ArrowRight size={14} />
                  </div>
                )}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs text-slate-500">Closed outcomes</span>
          {closedOutcomes.map((outcome) => (
            <span key={outcome.label} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${outcome.color}`}>
              {outcome.label}<span>{outcome.count}</span>
            </span>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Admin Activity */}
        <section className="lg:col-span-2 overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Platform users</h2>
              <p className="mt-0.5 text-xs text-slate-500">Account access and user roles</p>
            </div>
            {showUserManagement && (
              <Link href="/users" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                View all <ArrowRight size={13} />
              </Link>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {recentUsers.length > 0 ? recentUsers.map((u) => (
              <div key={u._id} className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-indigo-100 bg-indigo-50 text-indigo-600">
                    {u.role === "admin" ? <ShieldCheck size={16} /> : <UserPlus size={16} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-slate-900">{u.name}</h3>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">{u.role.replace("_", " ")}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium ${u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                  {u.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            )) : <p className="px-4 py-8 text-center text-xs text-slate-500">No platform users found.</p>}
          </div>
        </section>

        {/* Action Center */}
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck size={16} className="text-indigo-600" /> Quick actions
            </h3>
            <p className="mt-1 text-xs text-slate-500">Common management tasks</p>
          </div>
          <div className="space-y-2">
            {[
              { label: "Manage User Access", href: "/users", icon: Users, requiresAdmin: true },
              { label: "Lead Pipeline Board", href: "/kanban", icon: Target },
              { label: "Team Performance", href: "/team", icon: Activity },
              { label: "Commercial Proposals", href: "/proposals", icon: HandCoins },
              { label: "Lead Reassignment", href: "/leads", icon: Database },
            ]
              .filter((link) => !link.requiresAdmin || showUserManagement)
              .map((link) => (
              <Link key={link.label} href={link.href} className="flex min-h-10 items-center justify-between rounded-md border border-slate-200 px-3 py-2.5 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 group/btn">
                <span className="flex items-center gap-2.5 text-xs font-medium text-slate-700"><link.icon size={14} className="text-indigo-600" /> {link.label}</span>
                <ChevronRight size={14} className="text-slate-400 group-hover/btn:text-indigo-600 transition-colors" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
