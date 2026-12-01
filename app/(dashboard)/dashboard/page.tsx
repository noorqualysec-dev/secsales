"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  Database,
  Building2,
  FileCheck,
  ListTodo,
  PhoneCall,
  CalendarDays,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  Clock,
  Sparkles,
} from "lucide-react";
import { useDashboardStats } from "@/app/hooks/useDashboardStats";
import { useAuth } from "@/app/hooks/useAuth";
import { StatCard, Button, Badge } from "@/app/components/ui";

const STAGE_COLORS: Record<string, { bg: string; text: string; bar: string }> = {
  New: { bg: "bg-blue-50", text: "text-blue-700", bar: "bg-blue-500" },
  "Discovery Call Scheduled": { bg: "bg-purple-50", text: "text-purple-700", bar: "bg-purple-500" },
  "Requirement Gathering": { bg: "bg-amber-50", text: "text-amber-700", bar: "bg-amber-500" },
  "Proposal Sent": { bg: "bg-cyan-50", text: "text-cyan-700", bar: "bg-cyan-500" },
  Negotiation: { bg: "bg-indigo-50", text: "text-indigo-700", bar: "bg-indigo-500" },
  Won: { bg: "bg-emerald-50", text: "text-emerald-700", bar: "bg-emerald-500" },
  Lost: { bg: "bg-rose-50", text: "text-rose-700", bar: "bg-rose-500" },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: statsData, isLoading, error } = useDashboardStats();

  const stats = statsData?.data;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading live CRM metrics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-3">
        <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
        <p className="text-sm font-medium">Failed to load live database metrics. Please refresh or check connection.</p>
      </div>
    );
  }

  const {
    summary,
    leadsByStage = {},
    leadsByType = {},
    proposalsByScope = {},
    tasksByStatus = {},
    recentLeads = [],
    recentTasks = [],
    recentCalls = [],
    recentMeetings = [],
  } = stats;

  const totalLeads = summary.totalLeads || 0;
  const inBoundCount = leadsByType["InBound"] || 0;
  const outBoundCount = leadsByType["OutBound"] || 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-2xl bg-white text-slate-800 shadow-xs border border-slate-200/80">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-[11px] font-bold bg-primary-light text-primary rounded-full border border-primary/20">
              Live Database
            </span>
            <span className="text-xs text-slate-400 font-medium">SecSales Enterprise CRM</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name || "Operator"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Real-time sales performance, active pipeline, and assigned activities.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/leads">
            <Button variant="primary" size="sm" className="gap-1.5 shadow-2xs">
              <Database className="w-4 h-4" />
              Manage Leads
            </Button>
          </Link>
          <Link href="/tasks">
            <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50">
              <ListTodo className="w-4 h-4" />
              Tasks
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Leads</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{totalLeads}</span>
            <span className="text-xs text-slate-500">in pipeline</span>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>InBound: <strong className="text-slate-800">{inBoundCount}</strong></span>
            <span>•</span>
            <span>OutBound: <strong className="text-slate-800">{outBoundCount}</strong></span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Proposals Value</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              ${summary.totalPipelineValue.toLocaleString()}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Won: <strong className="text-emerald-700">${summary.totalWonValue.toLocaleString()}</strong></span>
            <span>•</span>
            <span>Total: <strong className="text-slate-800">{summary.totalProposals}</strong></span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tasks Due</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <ListTodo className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{summary.totalTasks}</span>
            <span className="text-xs text-slate-500">assigned</span>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Pending: <strong className="text-slate-800">{tasksByStatus["Pending"] || 0}</strong></span>
            <span>•</span>
            <span>Completed: <strong className="text-emerald-600">{tasksByStatus["Completed"] || 0}</strong></span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Network Directory</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{summary.totalCompanies}</span>
            <span className="text-xs text-slate-500">companies</span>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Contacts: <strong className="text-slate-800">{summary.totalContacts}</strong></span>
            <span>•</span>
            <span>Calls: <strong className="text-slate-800">{summary.totalCalls}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Breakdown Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leads by Stage (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Lead Pipeline by Stage</h2>
              <p className="text-xs text-slate-500">Real-time status of all active leads</p>
            </div>
            <Link href="/kanban" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
              View Kanban <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 pt-2">
            {Object.keys(leadsByStage).length === 0 ? (
              <div className="text-center py-8 text-sm text-slate-400">
                No leads recorded yet. Create your first lead to see stage distribution.
              </div>
            ) : (
              Object.entries(leadsByStage).map(([stage, count]) => {
                const percentage = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
                const colors = STAGE_COLORS[stage] || {
                  bg: "bg-slate-50",
                  text: "text-slate-700",
                  bar: "bg-slate-400",
                };
                return (
                  <div key={stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{stage}</span>
                      <span className="text-slate-500 font-semibold">{count} ({percentage}%)</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colors.bar} rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Proposals Scope Breakdown (1 Col) */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Proposal Scope</h2>
            <p className="text-xs text-slate-500">Active deal volume and status</p>
          </div>

          <div className="space-y-3 pt-2">
            {["Open", "Won", "Lost"].map((scope) => {
              const data = proposalsByScope[scope] || { count: 0, totalValue: 0 };
              const color =
                scope === "Won"
                  ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                  : scope === "Lost"
                  ? "text-rose-700 bg-rose-50 border-rose-200"
                  : "text-blue-700 bg-blue-50 border-blue-200";

              return (
                <div key={scope} className={`p-3 rounded-xl border ${color} flex items-center justify-between`}>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider">{scope}</span>
                    <p className="text-lg font-bold mt-0.5">${data.totalValue.toLocaleString()}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/70">
                    {data.count} deals
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Calls Scheduled: <strong className="text-slate-800">{summary.totalCalls}</strong></span>
            <span>Meetings: <strong className="text-slate-800">{summary.totalMeetings}</strong></span>
          </div>
        </div>
      </div>

      {/* Recent Records Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Leads</h2>
            <Link href="/leads" className="text-xs font-medium text-primary hover:underline">
              View All
            </Link>
          </div>

          {recentLeads.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No leads captured yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLeads.map((lead) => {
                const contact = typeof lead.LeadContact === "object" ? lead.LeadContact : null;
                return (
                  <div key={lead._id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{lead.Title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {contact ? `${contact.name} (${contact.email || "No email"})` : lead.DsicoverySource || "Direct"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-700">
                        {lead.LeadType}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-blue-50 text-blue-700">
                        {lead.Stage}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Pending Tasks</h2>
            <Link href="/tasks" className="text-xs font-medium text-primary hover:underline">
              View All
            </Link>
          </div>

          {recentTasks.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No tasks currently pending.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTasks.map((task) => (
                <div key={task._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{task.Title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {task.DueDate ? `Due ${new Date(task.DueDate).toLocaleDateString()}` : "No due date"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-md font-semibold ${
                        task.Priority === "High"
                          ? "bg-rose-50 text-rose-700"
                          : task.Priority === "Medium"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {task.Priority}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-700">
                      {task.Status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
