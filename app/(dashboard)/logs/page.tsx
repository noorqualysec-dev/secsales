"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/app/services/api";
import { useAuth } from "@/app/hooks/useAuth";
import { AccessDenied } from "@/app/components/universal/AccessDenied";
import {
  ScrollText,
  Search,
  Filter,
  RefreshCw,
  Download,
  Calendar,
  User,
  Shield,
  Layers,
  Activity,
  ArrowRight,
  Eye,
  X,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Laptop,
  Globe,
  FileSpreadsheet,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";

interface AuditChange {
  field: string;
  before?: any;
  after?: any;
}

interface AuditLogItem {
  _id: string;
  entityType: string;
  entityId: string;
  leadId?: string | null;
  eventType: string;
  actorId?: string | null;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  ipAddress?: string;
  userAgent?: string;
  occurredAt: string;
  changes?: AuditChange[];
  note?: string;
  reason?: string;
  meaningfulActivity?: boolean;
  metadata?: Record<string, any>;
}

interface AuditLogResponse {
  success: boolean;
  data: AuditLogItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

const ENTITY_TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  lead: { label: "Lead", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  user: { label: "User", color: "text-purple-700", bg: "bg-purple-50", border: "border-purple-200" },
  proposal: { label: "Proposal", color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
  task: { label: "Task", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  meeting: { label: "Meeting", color: "text-indigo-700", bg: "bg-indigo-50", border: "border-indigo-200" },
  auth: { label: "Auth", color: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200" },
  rbac: { label: "RBAC", color: "text-cyan-700", bg: "bg-cyan-50", border: "border-cyan-200" },
};

function formatEventLabel(eventType: string): string {
  const map: Record<string, string> = {
    "auth.login": "User Sign In",
    "auth.logout": "User Sign Out",
    "user.provisioned": "Account Provisioned",
    "user.deactivated": "Account Deactivated",
    "user.role_changed": "Role Changed",
    "user.status_toggled": "Status Toggled",
    "user.profile_updated": "Profile Updated",
    "user.password_changed": "Password Changed",
    "user.updated": "User Updated",
    "lead.created": "Lead Created",
    "lead.updated": "Lead Updated",
    "lead.stage_changed": "Lead Stage Changed",
    "lead.assigned": "Lead Reassigned",
    "lead.won": "Lead Closed Won",
    "lead.lost": "Lead Marked Lost",
    "lead.cancelled": "Lead Cancelled",
    "lead.deleted": "Lead Deleted",
    "lead.bulk_imported": "Leads Bulk Imported",
    "lead.proposal_sent": "Proposal Dispatched",
    "proposal.created": "Proposal Draft Created",
    "proposal.sent": "Proposal Sent",
    "proposal.decision": "Customer Decision",
    "proposal.updated": "Proposal Updated",
    "task.created": "Task Created",
    "task.updated": "Task Updated",
    "task.status_changed": "Task Status Changed",
    "task.deleted": "Task Deleted",
    "meeting.scheduled": "Meeting Scheduled",
    "meeting.updated": "Meeting Updated",
    "meeting.deleted": "Meeting Deleted",
    "rbac.permissions_updated": "RBAC Permissions Saved",
  };

  return map[eventType] || eventType.replace(/([._])/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getRoleBadge(role?: string) {
  switch (role) {
    case "admin":
      return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-800 border border-red-200">Admin</span>;
    case "manager":
      return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">Manager</span>;
    case "sales_rep":
      return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">Sales Rep</span>;
    default:
      return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">{role || "System"}</span>;
  }
}

function timeAgo(dateString: string): string {
  const now = Date.now();
  const past = new Date(dateString).getTime();
  const diffInSec = Math.floor((now - past) / 1000);

  if (diffInSec < 60) return "Just now";
  const diffInMin = Math.floor(diffInSec / 60);
  if (diffInMin < 60) return `${diffInMin}m ago`;
  const diffInHour = Math.floor(diffInMin / 60);
  if (diffInHour < 24) return `${diffInHour}h ago`;
  const diffInDays = Math.floor(diffInHour / 24);
  if (diffInDays < 30) return `${diffInDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function AuditLogsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === "admin";

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState("all");
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<"all" | "today" | "7d" | "30d">("all");

  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, any> = {
        page,
        limit,
      };

      if (search.trim()) params.search = search.trim();
      if (entityType !== "all") params.entityType = entityType;

      if (dateRange !== "all") {
        const now = new Date();
        if (dateRange === "today") {
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          params.startDate = startOfToday.toISOString();
        } else if (dateRange === "7d") {
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          params.startDate = sevenDaysAgo.toISOString();
        } else if (dateRange === "30d") {
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          params.startDate = thirtyDaysAgo.toISOString();
        }
      }

      const res = await api.get<AuditLogResponse>("/admin/audit-logs", { params });
      if (res.data?.success) {
        setLogs(res.data.data);
        setTotalCount(res.data.pagination.total);
        setTotalPages(res.data.pagination.pages || 1);
      }
    } catch (err: any) {
      console.error("Failed to load audit logs:", err);
      setError(err?.response?.data?.message || "Failed to load audit records.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, page, limit, search, entityType, dateRange]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCSV = () => {
    if (!logs.length) return;
    const headers = ["Timestamp", "Entity Type", "Entity ID", "Event", "Actor Name", "Actor Email", "Actor Role", "IP Address", "Note", "Reason"];
    const rows = logs.map((log) => [
      `"${new Date(log.occurredAt).toISOString()}"`,
      `"${log.entityType}"`,
      `"${log.entityId}"`,
      `"${log.eventType}"`,
      `"${log.actorName || ""}"`,
      `"${log.actorEmail || ""}"`,
      `"${log.actorRole || ""}"`,
      `"${log.ipAddress || ""}"`,
      `"${(log.note || "").replace(/"/g, '""')}"`,
      `"${(log.reason || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isAdmin) {
    return <AccessDenied />;
  }

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      {/* Top Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ScrollText size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                System Governance & Compliance
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Admin Exclusive
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Database Audit Logs</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Immutable chronological record of all system state changes, authentication events, pipeline movements, and administrative actions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => fetchLogs()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs disabled:opacity-50"
            title="Refresh logs"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-primary" : ""} />
            Refresh
          </button>
          <button
            onClick={handleExportCSV}
            disabled={!logs.length}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary-dark transition-colors shadow-2xs disabled:opacity-50"
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </header>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        {/* Search */}
        <div className="md:col-span-5 relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by event, actor, entity ID, or note..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 placeholder:text-slate-400"
          />
          {search && (
            <button
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Entity Type Filter */}
        <div className="md:col-span-4 flex items-center gap-1.5">
          <Filter size={14} className="text-slate-400 shrink-0 hidden sm:block" />
          <div className="w-full flex gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto text-xs font-medium">
            {["all", "lead", "proposal", "task", "user", "auth"].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setEntityType(type);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize whitespace-nowrap transition-all ${
                  entityType === type
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {type === "all" ? "All Entities" : type}
              </button>
            ))}
          </div>
        </div>

        {/* Date Filter */}
        <div className="md:col-span-3 flex items-center justify-end gap-1 text-xs">
          <Calendar size={13} className="text-slate-400 mr-1 hidden sm:block" />
          <select
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as any);
              setPage(1);
            }}
            aria-label="Filter by date range"
            className="w-full py-2 px-2.5 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Dates</option>
            <option value="today">Today Only</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading database audit logs...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertCircle size={28} className="mx-auto text-rose-500 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">Failed to Retrieve Audit Logs</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{error}</p>
            <button
              onClick={() => fetchLogs()}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
            >
              Try Again
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <ScrollText size={32} className="mx-auto text-slate-300 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">No Audit Events Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              No audit logs matched your current filters. Clear the search or date filter to view full history.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Action / Event</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Summary & Note</th>
                  <th className="py-3 px-4">Origin IP</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-normal text-slate-700">
                {logs.map((log) => {
                  const entityConf = ENTITY_TYPE_CONFIG[log.entityType] || {
                    label: log.entityType,
                    color: "text-slate-700",
                    bg: "bg-slate-100",
                    border: "border-slate-200",
                  };
                  const hasChanges = Array.isArray(log.changes) && log.changes.length > 0;

                  return (
                    <tr key={log._id} className="hover:bg-slate-50/70 transition-colors group">
                      {/* Timestamp */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">
                            {timeAgo(log.occurredAt)}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(log.occurredAt).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Entity */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${entityConf.bg} ${entityConf.color} ${entityConf.border}`}
                          >
                            {entityConf.label}
                          </span>
                          <button
                            onClick={() => handleCopy(log.entityId, log._id)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded transition-colors"
                            title="Click to copy Entity ID"
                          >
                            <span>{log.entityId?.length > 10 ? `${log.entityId.slice(0, 8)}...` : log.entityId}</span>
                            {copiedId === log._id ? (
                              <Check size={10} className="text-emerald-600" />
                            ) : (
                              <Copy size={10} className="text-slate-400 group-hover:text-slate-600" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Event Type */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 text-xs">
                            {formatEventLabel(log.eventType)}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {log.eventType}
                          </span>
                        </div>
                      </td>

                      {/* Actor */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-900">
                              {log.actorName || (log.actorEmail ? log.actorEmail.split("@")[0] : "System Engine")}
                            </span>
                            {getRoleBadge(log.actorRole)}
                          </div>
                          {log.actorEmail && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              {log.actorEmail}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Note / Summary */}
                      <td className="py-3 px-4 max-w-[280px]">
                        <div className="truncate text-slate-600" title={log.note || log.reason || "No remark recorded"}>
                          {log.note || (log.reason ? `Reason: ${log.reason}` : (
                            <span className="text-slate-400 italic">No notes</span>
                          ))}
                        </div>
                        {hasChanges && (
                          <div className="flex items-center gap-1 mt-0.5 text-[10px] text-primary font-medium">
                            <Activity size={10} />
                            <span>{log.changes!.length} field change{log.changes!.length > 1 ? "s" : ""} recorded</span>
                          </div>
                        )}
                      </td>

                      {/* Origin IP */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                        {log.ipAddress && log.ipAddress !== "unknown" ? log.ipAddress : "—"}
                      </td>

                      {/* Details Inspection Button */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-primary bg-slate-100 hover:bg-primary-light rounded-lg transition-colors"
                        >
                          <Eye size={12} />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-3.5 px-4 bg-slate-50/70 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-slate-900">{logs.length > 0 ? (page - 1) * limit + 1 : 0}</strong> to{" "}
              <strong className="text-slate-900">{Math.min(page * limit, totalCount)}</strong> of{" "}
              <strong className="text-slate-900">{totalCount}</strong> recorded events
            </span>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1">
              <span>Per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Records per page"
                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-medium text-slate-700"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 py-0.5 text-xs font-semibold text-slate-800">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Next Page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Inspect Detail Slide-over / Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-scale-in">
            {/* Modal Header */}
            <div className="p-4 px-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Activity size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Audit Event Inspection
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    ID: {selectedLog._id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar text-xs">
              {/* Event & Actor Info Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Event Details
                  </span>
                  <div className="font-semibold text-slate-900 text-sm">
                    {formatEventLabel(selectedLog.eventType)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {selectedLog.eventType}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Entity: <span className="font-semibold uppercase">{selectedLog.entityType}</span> ({selectedLog.entityId})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Occurred: {new Date(selectedLog.occurredAt).toLocaleString()}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Actor & Origin
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-sm">
                      {selectedLog.actorName || "System Engine"}
                    </span>
                    {getRoleBadge(selectedLog.actorRole)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {selectedLog.actorEmail || "no-email-recorded"}
                  </div>
                  <div className="text-[11px] text-slate-600 flex items-center gap-1">
                    <Globe size={11} className="text-slate-400" />
                    <span>IP: {selectedLog.ipAddress || "unknown"}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate" title={selectedLog.userAgent}>
                    Agent: {selectedLog.userAgent || "system"}
                  </div>
                </div>
              </div>

              {/* Note / Reason */}
              {(selectedLog.note || selectedLog.reason) && (
                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 text-blue-950 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                    Audit Remarks & Narrative
                  </span>
                  {selectedLog.note && <p className="font-medium">{selectedLog.note}</p>}
                  {selectedLog.reason && (
                    <p className="text-[11px] text-blue-800">
                      <strong>Reason Provided:</strong> {selectedLog.reason}
                    </p>
                  )}
                </div>
              )}

              {/* State Changes Diff Table */}
              <div>
                <h4 className="font-bold text-xs text-slate-900 mb-2 flex items-center gap-1.5">
                  <Layers size={13} className="text-primary" />
                  Field Mutations & State Changes
                </h4>

                {Array.isArray(selectedLog.changes) && selectedLog.changes.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold text-[10px] uppercase">
                          <th className="py-2 px-3">Field</th>
                          <th className="py-2 px-3">Previous State</th>
                          <th className="py-2 px-3">New State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                        {selectedLog.changes.map((ch, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {ch.field}
                            </td>
                            <td className="py-2.5 px-3 text-rose-700 bg-rose-50/40">
                              {ch.before !== undefined && ch.before !== null ? (
                                typeof ch.before === "object" ? JSON.stringify(ch.before) : String(ch.before)
                              ) : (
                                <span className="text-slate-400 italic font-sans text-xs">unset / empty</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-emerald-700 bg-emerald-50/40 font-medium">
                              {ch.after !== undefined && ch.after !== null ? (
                                typeof ch.after === "object" ? JSON.stringify(ch.after) : String(ch.after)
                              ) : (
                                <span className="text-slate-400 italic font-sans text-xs">cleared</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-slate-400">
                    No field-level diff was recorded for this event.
                  </div>
                )}
              </div>

              {/* Metadata Inspector (Collapsible JSON) */}
              {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                <div>
                  <h4 className="font-bold text-xs text-slate-900 mb-1.5">Extended Metadata</h4>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-[10px] overflow-x-auto max-h-40">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 px-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
