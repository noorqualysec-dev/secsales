"use client";

import { useAdminLeads, useAdminUsers, useAssignLead } from "@/app/hooks/useAdmin";
import { 
  Database, 
  ArrowRightLeft, 
  Search,
  Clock,
  History,
  X,
  MessageSquare,
  ChevronDown,
  Plus,
  UserPlus,
  Eye
} from "lucide-react";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Lead, User } from "@/app/types";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import { PIPELINE_LEAD_STATUSES, getLeadOutcome, getLeadStage } from "@/app/lib/leadStatus";

const LEADS_PAGE_SIZE = 10;
type LeadSortOption = "created_desc" | "created_asc" | "name_asc" | "name_desc";
const VALID_LEAD_SORT_OPTIONS: LeadSortOption[] = ["created_desc", "created_asc", "name_asc", "name_desc"];

function parseLeadDate(value: string | null): string {
  if (!value) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function parseLeadMonth(value: string | null): string {
  if (!value) return "";
  return /^\d{4}-\d{2}$/.test(value) ? value : "";
}

function leadCreatedAtTimestamp(lead: Lead): number {
  const ts = Date.parse(lead.createdAt);
  return Number.isNaN(ts) ? 0 : ts;
}

function getLeadStatusForFilter(lead: Lead): string {
  const outcome = getLeadOutcome(lead);
  if (outcome === "won") return "Won";
  if (outcome === "lost") return "Lost";
  return getLeadStage(lead);
}

function matchesLeadDateFilter(lead: Lead, dateFilter: string): boolean {
  if (!dateFilter) return true;
  const parsed = new Date(lead.createdAt);
  if (Number.isNaN(parsed.getTime())) return false;
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}` === dateFilter;
}

function matchesLeadMonthFilter(lead: Lead, monthFilter: string): boolean {
  if (!monthFilter) return true;
  const parsed = new Date(lead.createdAt);
  if (Number.isNaN(parsed.getTime())) return false;
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}` === monthFilter;
}

function TimelineModal({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  // ... (keeping internal logic same, but adding icons)
  const getEventIcon = (event: string) => {
    switch (event) {
      case "Creation": return <Plus className="w-4 h-4" />;
      case "Status Changed": return <History className="w-4 h-4" />;
      case "Remark Added": return <MessageSquare className="w-4 h-4" />;
      case "Assigned": return <UserPlus className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px] animate-fade-in">
    <div role="dialog" aria-modal="true" aria-labelledby="lead-timeline-title" className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
          <h2 id="lead-timeline-title" className="text-sm font-semibold text-slate-900">Lead activity</h2>
          <p className="mt-1 text-xs text-slate-500">{lead.firstName} {lead.lastName}</p>
          </div>
        <button type="button" aria-label="Close activity timeline" onClick={onClose} className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          <div className="relative space-y-5 before:absolute before:inset-0 before:left-[15px] before:w-px before:bg-slate-200 before:h-full">
            {[...(lead.timeline || [])].reverse().map((ev, i) => (
              <div key={i} className="group relative pl-10">
                <div className="absolute left-0 top-1 h-8 w-8 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center z-10">
                   {getEventIcon(ev.event)}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-900">{ev.event}</p>
                    <p className="text-[10px] text-slate-500">{new Date(ev.timestamp).toLocaleString("en-IN")}</p>
                  </div>
                  {ev.remark && (
                    <p className="rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-600">{`"${ev.remark}"`}</p>
                  )}
                  <p className="pt-1 text-[10px] text-slate-500">
                      By {typeof ev.performedBy === 'object' ? ev.performedBy.name : 'System'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SystemLeadsWorkspace() {
  const { hasPermission } = useRBAC();
  const canReassign = hasPermission("leads:reassign");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const { data: leadsData, isLoading: leadsLoading } = useAdminLeads();
  const { data: usersData } = useAdminUsers();
  const assignLead = useAssignLead();

  const [assigningLead, setAssigningLead] = useState<Lead | null>(null);
  const [timelineLead, setTimelineLead] = useState<Lead | null>(null);
  const [targetUser, setTargetUser] = useState<string>("");

  const leads = useMemo(() => leadsData?.data ?? [], [leadsData?.data]);
  const users = useMemo(() => usersData?.data ?? [], [usersData?.data]);
  const nameFilter = searchParams.get("name")?.trim() ?? "";
  const statusFilter = searchParams.get("status")?.trim() ?? "";
  const dateFilter = parseLeadDate(searchParams.get("date"));
  const monthFilter = parseLeadMonth(searchParams.get("month"));
  const requestedSort = searchParams.get("sort");
  const sortOption: LeadSortOption = VALID_LEAD_SORT_OPTIONS.includes(requestedSort as LeadSortOption)
    ? (requestedSort as LeadSortOption)
    : "created_desc";
  const requestedPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.floor(requestedPage) : 1;

  const updateQueryParams = (updates: Record<string, string | null>, options: { resetPage?: boolean } = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value && value.trim()) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    if (options.resetPage) {
      params.delete("page");
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const filteredLeads = useMemo(() => {
    const normalizedName = nameFilter.toLowerCase();
    const working = leads
      .filter((lead) => {
        if (!normalizedName) return true;
        const fullName = `${lead.firstName} ${lead.lastName}`.toLowerCase();
        const email = (lead.email ?? "").toLowerCase();
        const company = (lead.company ?? "").toLowerCase();
        const country = (lead.country ?? "").toLowerCase();
        const region = (lead.region ?? "").toLowerCase();
        const assignedTo = typeof lead.assignedTo === "object" && lead.assignedTo
          ? lead.assignedTo.name.toLowerCase()
          : "";
        return (
          fullName.includes(normalizedName) ||
          email.includes(normalizedName) ||
          company.includes(normalizedName) ||
          country.includes(normalizedName) ||
          region.includes(normalizedName) ||
          assignedTo.includes(normalizedName)
        );
      })
      .filter((lead) => (statusFilter ? getLeadStatusForFilter(lead) === statusFilter : true))
      .filter((lead) => matchesLeadDateFilter(lead, dateFilter))
      .filter((lead) => matchesLeadMonthFilter(lead, monthFilter));

    return [...working].sort((a, b) => {
      if (sortOption === "created_asc") {
        return leadCreatedAtTimestamp(a) - leadCreatedAtTimestamp(b);
      }
      if (sortOption === "name_asc") {
        return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      }
      if (sortOption === "name_desc") {
        return `${b.firstName} ${b.lastName}`.localeCompare(`${a.firstName} ${a.lastName}`);
      }
      return leadCreatedAtTimestamp(b) - leadCreatedAtTimestamp(a);
    });
  }, [dateFilter, leads, monthFilter, nameFilter, sortOption, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / LEADS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * LEADS_PAGE_SIZE;
    return filteredLeads.slice(start, start + LEADS_PAGE_SIZE);
  }, [filteredLeads, safePage]);
  const hasActiveFilters = Boolean(nameFilter || statusFilter || dateFilter || monthFilter || requestedSort);

  const handleAssign = () => {
    if (!assigningLead || !targetUser) return;
    assignLead.mutate({ leadId: assigningLead._id, userId: targetUser }, {
      onSuccess: () => setAssigningLead(null)
    });
  };

  const statusBadgeConfig: Record<string, { bg: string; text: string; border: string; dot: string }> = {
    "Lead Captured": { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200", dot: "bg-slate-400" },
    "Discovery Call Scheduled": { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
    "Requirement Gathering": { bg: "bg-primary-light", text: "text-primary", border: "border-primary/20", dot: "bg-primary" },
    "Proposal Sent": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" },
    "Negotiation": { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", dot: "bg-purple-500" },
    "Won": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
    "Lost": { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", dot: "bg-rose-500" },
  };

  const getStatusBadge = (lead: Lead) => {
    const outcome = getLeadOutcome(lead);
    const status = outcome === "won" ? "Won" : outcome === "lost" ? "Lost" : getLeadStage(lead);
    const config = statusBadgeConfig[status] || {
      bg: "bg-slate-50",
      text: "text-slate-700",
      border: "border-slate-200",
      dot: "bg-slate-400",
    };
    
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${config.bg} ${config.text} ${config.border}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
        {status}
      </span>
    );
  };

  const formatCreatedDate = (createdAt?: string) => {
    if (!createdAt) return "N/A";
    const parsed = new Date(createdAt);
    if (Number.isNaN(parsed.getTime())) return "N/A";
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (leadsLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-48 bg-slate-200 rounded-lg mb-6" />
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-16 bg-slate-100 rounded-2xl border border-slate-200 shadow-sm" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
      {/* Reassignment Modal */}
      {assigningLead && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px] animate-fade-in">
          <div role="dialog" aria-modal="true" aria-labelledby="lead-reassign-title" className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-fade-in-up">
            <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-light text-primary">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <div>
                <h3 id="lead-reassign-title" className="text-sm font-semibold text-slate-900">Reassign lead</h3>
                <p className="mt-1 text-xs text-slate-500">Choose an owner for {assigningLead.firstName} {assigningLead.lastName}.</p>
              </div>
            </div>
            <div className="space-y-4 p-5">
               <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Target representative</label>
                <div className="relative group">
                  <select
                    value={targetUser}
                    onChange={(e) => setTargetUser(e.target.value)}
                    className="h-10 w-full appearance-none rounded-md border border-slate-300 bg-white px-3 pr-10 text-xs text-slate-700 shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">— DISPATCH TO... —</option>
                    {users.filter(u => u.role !== 'admin').map((u: User) => (
                      <option key={u._id} value={u._id}>
                        {u.name} · {u.role.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button onClick={() => setAssigningLead(null)} className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
                  Cancel
                </button>
                <button
                  onClick={handleAssign}
                  disabled={!targetUser || assignLead.isPending}
                  className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  {assignLead.isPending ? "Assigning..." : "Confirm Handoff"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {timelineLead && <TimelineModal lead={timelineLead} onClose={() => setTimelineLead(null)} />}

      {/* Header Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Database size={13} /> Pipeline registry
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">All Leads</h1>
          <p className="mt-1 text-sm text-slate-600">
            System-wide overview of all prospective clients and account ownership.
          </p>
        </div>
      </header>

      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Search leads</label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={nameFilter}
                onChange={(e) => updateQueryParams({ name: e.target.value || null }, { resetPage: true })}
                placeholder="Search by lead, company, country, assignee..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                const value = e.target.value;
                updateQueryParams({ date: value || null, month: value ? null : monthFilter || null }, { resetPage: true });
              }}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Month</label>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => {
                const value = e.target.value;
                updateQueryParams({ month: value || null, date: value ? null : dateFilter || null }, { resetPage: true });
              }}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => updateQueryParams({ status: e.target.value || null }, { resetPage: true })}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All Statuses</option>
              {PIPELINE_LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Sort by</label>
            <select
              value={sortOption}
              onChange={(e) => updateQueryParams({ sort: e.target.value === "created_desc" ? null : e.target.value }, { resetPage: true })}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            >
              <option value="created_desc">Newest First</option>
              <option value="created_asc">Oldest First</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="name_desc">Name (Z-A)</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-800">{filteredLeads.length}</span> of <span className="font-semibold text-slate-800">{leads.length}</span> leads
          </p>
          {hasActiveFilters && (
            <button
              onClick={() => updateQueryParams({ name: null, status: null, date: null, month: null, sort: null, page: null })}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {filteredLeads.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {leads.length === 0 ? "No Leads Available" : "No Leads Match Current Filters"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {leads.length === 0 ? "Lead data will appear here once records are created." : "Try adjusting name/date/month/status filters."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[1260px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3">Lead / source rep</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Pipeline stage</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Date added</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedLeads.map((lead: Lead) => (
                    <tr key={lead._id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                           <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary-light text-xs font-semibold text-primary shrink-0">
                            {(lead.firstName?.[0] || lead.title?.[0] || "L").toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {lead.title || `${lead.firstName || ""} ${lead.lastName || ""}`.trim() || "Lead"}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 truncate">Source rep: {typeof lead.createdBy === "object" ? lead.createdBy.name : "System"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                         <div className="space-y-0.5">
                            <p className="text-xs font-medium text-slate-800">{lead.company ?? "Company not set"}</p>
                            <p className="text-xs text-slate-500">{lead.industry || "Industry not set"}</p>
                            <p className="text-[11px] text-slate-500">
                              {[lead.country, lead.region].filter(Boolean).join(" | ") || "Country / region not set"}
                            </p>
                         </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {getStatusBadge(lead)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-700">
                            {typeof lead.assignedTo === "object" && lead.assignedTo ? lead.assignedTo.name : "Unassigned Pool"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-600">
                          {formatCreatedDate(lead.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/leads/${lead._id}`}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                            title="View Full Lead Journey"
                          >
                            <Eye size={15} />
                          </Link>
                          <button
                            onClick={() => setTimelineLead(lead)}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                            title="Quick Lifecycle Audit"
                          >
                            <History size={15} />
                          </button>
                          {canReassign && (
                            <button
                              onClick={() => setAssigningLead(lead)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                              title="Reassign lead to team member"
                            >
                              <ArrowRightLeft size={13} className="group-hover:rotate-180 transition-transform duration-500" /> Dispatch
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredLeads.length > LEADS_PAGE_SIZE && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 md:flex-row">
                <p className="text-xs text-slate-500">
                  Page <span className="text-slate-900">{safePage}</span> of <span className="text-slate-900">{totalPages}</span>
                </p>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    onClick={() => updateQueryParams({ page: safePage <= 2 ? null : String(safePage - 1) })}
                    disabled={safePage === 1}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-40"
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => updateQueryParams({ page: pageNum === 1 ? null : String(pageNum) })}
                      className={`h-8 min-w-8 rounded-md border px-2 text-xs font-medium transition ${
                        pageNum === safePage
                          ? "bg-primary text-white border-primary"
                          : "bg-white text-slate-600 border-slate-200 hover:border-primary/30 hover:text-primary"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    onClick={() => updateQueryParams({ page: String(Math.min(totalPages, safePage + 1)) })}
                    disabled={safePage === totalPages}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}