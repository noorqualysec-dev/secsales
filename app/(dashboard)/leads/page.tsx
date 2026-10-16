"use client";

import { useMemo, useRef, useState } from "react";
import { useLeads, useCreateLead, useUpdateLead, useDeleteLead, useBulkImportLeads } from "@/app/hooks/useLeads";
import type { BulkLeadImportResult } from "@/app/hooks/useLeads";
import type { Lead } from "@/app/types";
import { PIPELINE_LEAD_STATUSES, getLeadOutcome, getLeadStage } from "@/app/lib/leadStatus";
import Papa from "papaparse";
import {
  Plus, Pencil, Trash2, X, CheckCircle2, Eye,
  Users, Upload, Download, AlertCircle
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LeadModal,
  type LeadForm,
  emptyForm,
  leadToFormInitial,
  formToApiPayload,
} from "@/app/components/leads/LeadModal";
import { useAuth } from "@/app/hooks/useAuth";
import { SystemLeadsWorkspace } from "@/app/components/leads/SystemLeadsWorkspace";



const statusColors: Record<string, string> = {
  "Lead Captured": "bg-blue-50 text-blue-600 border-blue-100",
  "Discovery Call Scheduled": "bg-purple-50 text-purple-600 border-purple-100",
  "Requirement Gathering": "bg-yellow-50 text-yellow-600 border-yellow-100",
  "Proposal Sent": "bg-cyan-50 text-cyan-600 border-cyan-100",
  "Negotiation": "bg-amber-50 text-amber-600 border-amber-100",
  "Won": "bg-emerald-50 text-emerald-600 border-emerald-100",
  "Lost": "bg-rose-50 text-rose-600 border-rose-100",
};

function formatCreatedDate(createdAt?: string): string {
  if (!createdAt) return "N/A";
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return "N/A";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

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

// ── Utilities ─────────────────────────────────────────────────────────────────

function exportLeadsToCSV(leads: Lead[]) {
  const esc = (v: unknown) => {
    if (v == null) return "";
    const value = String(v);
    const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
    return safeValue.includes(",") || safeValue.includes('"') || /[\r\n]/.test(safeValue)
      ? `"${safeValue.replace(/"/g, '""')}"` : safeValue;
  };
  const headers = [
    "First Name", "Last Name", "Email", "Phone", "Designation",
    "Company", "Industry", "Country", "Region", "Employee Strength",
    "Status", "Source", "Deal Value", "Closing Date", "Remarks",
  ];
  const rows = leads.map((l: Lead) => [
    l.firstName, l.lastName, l.email,
    l.phoneCountryCode && l.phone ? `${l.phoneCountryCode}${l.phone}` : (l.phone ?? ""),
    l.designation ?? "", l.company ?? "", l.industry ?? "",
    l.country ?? "", l.region ?? "", l.employeeStrength ?? "",
    l.status, l.source,
    l.dealValue ?? "",
    l.closingDate ? new Date(l.closingDate).toISOString().split("T")[0] : "",
    l.latestRemark ?? "",
  ].map(esc).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `leads_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

type CsvLeadRow = Partial<Omit<Lead, "status" | "source" | "region">> & {
  status?: string;
  source?: string;
  region?: string;
  contactPerson?: string;
};

const CSV_FIELD_MAP: Record<string, keyof CsvLeadRow> = {
  "first name": "firstName", "firstname": "firstName", "first_name": "firstName",
  "last name": "lastName", "lastname": "lastName", "last_name": "lastName",
  "contact person": "contactPerson",
  "email": "email", "email address": "email", "email_address": "email",
  "phone": "phone", "phone number": "phone", "mobile": "phone",
  "company": "company", "company name": "company", "organization": "company",
  "designation": "designation", "title": "designation", "job title": "designation",
  "industry": "industry", "industry sector": "industry", "industry vertical": "industry", "industrial vertical": "industry",
  "country": "country",
  "region": "region",
  "employee strength": "employeeStrength", "employees": "employeeStrength", "employee_strength": "employeeStrength",
  "status": "status", "pipeline state": "status",
  "source": "source", "lead source": "source",
  "deal value": "dealValue", "value": "dealValue", "deal_value": "dealValue",
  "closing date": "closingDate", "closing_date": "closingDate",
  "remarks": "latestRemark", "notes": "latestRemark", "remark": "latestRemark", "latest remark": "latestRemark",
};

function splitContactPersonName(fullName: string): { firstName: string; lastName: string } {
  const clean = String(fullName || "").trim();
  if (!clean) return { firstName: "", lastName: "" };
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0] || "", lastName: "" };
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" "),
  };
}



function leadFullName(lead: { firstName?: string; lastName?: string; title?: string }): string {
  const name = `${lead.firstName || ""} ${lead.lastName ?? ""}`.trim();
  return name || lead.title || "Untitled Lead";
}

// ── Components ────────────────────────────────────────────────────────────────

// LeadModal and associated types/helpers are imported from @/app/components/leads/LeadModal


function ImportModal({ onClose, onImport, isImporting, result }: {
  onClose: () => void;
  onImport: (file: File) => void;
  isImporting: boolean;
  result: { imported: number; skipped: number } | null;
}) {
  const [parsedRows, setParsedRows] = useState<CsvLeadRow[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) { alert("Please upload a .csv file"); return; }
    setSelectedFile(file);
    setFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const mapped = res.data.map((row) => {
          const lead: CsvLeadRow = {};
          Object.entries(row).forEach(([key, val]) => {
            const fieldName = CSV_FIELD_MAP[key.trim().toLowerCase()];
            if (!fieldName) return;
            if (fieldName === "closingDate") {
              lead.closingDate = val ? (new Date(val).getTime() || 0) : 0;
            } else if (fieldName === "dealValue") {
              lead.dealValue = Number(val) || 0;
            } else {
              Object.assign(lead, { [fieldName]: val });
            }
          });
          const hasFirstName = String(lead.firstName ?? "").trim().length > 0;
          const contactPerson = String(lead.contactPerson ?? "").trim();
          if (!hasFirstName && contactPerson) {
            const split = splitContactPersonName(contactPerson);
            lead.firstName = split.firstName;
            if (!String(lead.lastName ?? "").trim()) {
              lead.lastName = split.lastName;
            }
          }
          delete lead.contactPerson;
          return lead;
        });
        setParsedRows(mapped);
      },
    });
  };

  const downloadTemplate = () => {
    const csv = [
      "First Name,Last Name,Email,Phone,Designation,Company,Industry,Country,Employee Strength,Status,Source,Deal Value,Closing Date,Remarks",
      "John,Doe,john@example.com,+91 9999999999,CTO,Tech Corp,SaaS,India,51-200,Lead Captured,linkedin,500000,2026-04-30,Interested in security audit",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "leads_import_template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const validRows = parsedRows.filter(r => r.firstName && r.email);
  const invalidCount = parsedRows.length - validRows.length;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Import Leads</h2>
            <p className="text-slate-500 text-sm font-medium mt-1">Upload a CSV to bulk import leads into the pipeline.</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-50 rounded-2xl text-slate-400 transition-all duration-300 hover:rotate-90">
            <X size={24} />
          </button>
        </div>

        <div className="overflow-y-auto px-10 py-8 space-y-6 flex-1">
          {result ? (
            /* ── Success state ── */
            <div className="flex flex-col items-center justify-center py-12 gap-6">
              <div className="w-20 h-20 bg-emerald-50 rounded-4xl flex items-center justify-center">
                <CheckCircle2 size={40} className="text-emerald-500" />
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-slate-900">{result.imported} Leads Imported</p>
                {result.skipped > 0 && (
                  <p className="text-sm text-slate-400 mt-2">
                    {result.skipped} rows skipped — duplicates or missing required fields
                  </p>
                )}
              </div>
              <button onClick={onClose} className="px-8 py-4 bg-primary text-white rounded-2xl font-extrabold text-xs uppercase tracking-widest hover:bg-primary-hover transition active:scale-95 shadow-lg shadow-primary/20">
                Done
              </button>
            </div>
          ) : (
            <>
              {/* ── Drop zone ── */}
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                className="border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center cursor-pointer hover:border-primary/50 hover:bg-primary-light/30 transition-all group"
              >
                <Upload size={32} className="mx-auto text-slate-300 group-hover:text-primary mb-3 transition" />
                {fileName ? (
                  <p className="font-extrabold text-slate-700 text-sm">{fileName}</p>
                ) : (
                  <>
                    <p className="font-extrabold text-slate-500">Drop your CSV here or <span className="text-primary font-bold">click to browse</span></p>
                    <p className="text-xs text-slate-400 mt-1">CSV files only.</p>
                  </>
                )}
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              </div>

              {/* ── Template download ── */}
              <div className="flex items-center justify-between bg-slate-50 rounded-2xl px-6 py-4">
                <div>
                  <p className="text-xs font-extrabold text-slate-700">First time? Download our template</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Pre-formatted CSV with the correct column headers</p>
                </div>
                <button onClick={downloadTemplate}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-extrabold text-slate-600 hover:text-primary hover:border-primary/30 transition shadow-sm">
                  <Download size={14} /> Template
                </button>
              </div>

              {/* ── Preview table ── */}
              {parsedRows.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                      {parsedRows.length} rows found · {validRows.length} valid
                    </p>
                    {invalidCount > 0 && (
                      <span className="flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-100">
                        <AlertCircle size={11} /> {invalidCount} invalid rows will be skipped
                      </span>
                    )}
                  </div>
                  <div className="border border-slate-100 rounded-2xl overflow-hidden overflow-x-auto">
                    <table className="w-full text-xs min-w-[560px]">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 text-[9px] font-extrabold uppercase tracking-widest">
                          <th className="px-4 py-3 text-left">First Name</th>
                          <th className="px-4 py-3 text-left">Last Name</th>
                          <th className="px-4 py-3 text-left">Email</th>
                          <th className="px-4 py-3 text-left">Company</th>
                          <th className="px-4 py-3 text-left">Status</th>
                          <th className="px-4 py-3 text-center">Valid</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {parsedRows.slice(0, 8).map((row, i) => {
                          const isValid = !!(row.firstName && row.email);
                          return (
                            <tr key={i} className={isValid ? "" : "bg-rose-50/40"}>
                              <td className="px-4 py-2.5 font-bold text-slate-700">
                                {row.firstName || <span className="text-rose-400 italic text-[10px]">missing</span>}
                              </td>
                              <td className="px-4 py-2.5 text-slate-500">{row.lastName || "—"}</td>
                              <td className="px-4 py-2.5 text-slate-500">
                                {row.email || <span className="text-rose-400 italic text-[10px]">missing</span>}
                              </td>
                              <td className="px-4 py-2.5 text-slate-500">{row.company || "—"}</td>
                              <td className="px-4 py-2.5">
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full text-[9px] font-bold">
                                  {row.status || "Lead Captured"}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                {isValid
                                  ? <CheckCircle2 size={14} className="text-emerald-500 mx-auto" />
                                  : <AlertCircle size={14} className="text-rose-400 mx-auto" />
                                }
                              </td>
                            </tr>
                          );
                        })}
                        {parsedRows.length > 8 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-3 text-center text-[10px] text-slate-400 italic bg-slate-50/50">
                              +{parsedRows.length - 8} more rows not shown in preview
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!result && (
          <div className="px-10 py-6 border-t border-slate-100 flex gap-4 shrink-0">
            <button onClick={onClose} className="flex-1 px-8 py-4 rounded-2xl border border-slate-200 text-slate-500 font-extrabold text-xs uppercase tracking-widest hover:bg-slate-50 transition active:scale-95">
              Cancel
            </button>
            <button
              disabled={!selectedFile || validRows.length === 0 || isImporting}
              onClick={() => {
                if (!selectedFile) return;
                onImport(selectedFile);
              }}
              className="flex-1 px-8 py-4 rounded-2xl bg-primary text-white font-extrabold text-xs uppercase tracking-widest hover:bg-primary-hover transition active:scale-95 shadow-xl shadow-primary/20 disabled:opacity-40"
            >
              {isImporting ? "Importing..." : `Import ${validRows.length} Lead${validRows.length !== 1 ? "s" : ""} →`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "admin" || user?.role === "manager";
  const [viewMode, setViewMode] = useState<"system" | "rep">("system");

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data, isLoading, error } = useLeads();
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const bulkImport = useBulkImportLeads();

  const [modal, setModal] = useState<{ open: boolean; lead?: Lead }>({ open: false });
  const [importModal, setImportModal] = useState<{
    open: boolean;
    result: { imported: number; skipped: number } | null;
  }>({ open: false, result: null });

  const leads = useMemo(() => data?.data ?? [], [data?.data]);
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
        const fullName = leadFullName(lead).toLowerCase();
        const email = (lead.email ?? "").toLowerCase();
        const company = (lead.company ?? "").toLowerCase();
        return fullName.includes(normalizedName) || email.includes(normalizedName) || company.includes(normalizedName);
      })
      .filter((lead) => (statusFilter ? getLeadStatusForFilter(lead) === statusFilter : true))
      .filter((lead) => matchesLeadDateFilter(lead, dateFilter))
      .filter((lead) => matchesLeadMonthFilter(lead, monthFilter));

    return [...working].sort((a, b) => {
      if (sortOption === "created_asc") {
        return leadCreatedAtTimestamp(a) - leadCreatedAtTimestamp(b);
      }
      if (sortOption === "name_asc") {
        return leadFullName(a).localeCompare(leadFullName(b));
      }
      if (sortOption === "name_desc") {
        return leadFullName(b).localeCompare(leadFullName(a));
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

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this lead?")) {
      deleteLead.mutate(id);
    }
  };

  const handleSave = (form: LeadForm) => {
    const payload = formToApiPayload(form);
    if (modal.lead) {
      updateLead.mutate(
        { id: modal.lead._id, data: payload },
        { onSuccess: () => setModal({ open: false }) }
      );
    } else {
      createLead.mutate(payload, { onSuccess: () => setModal({ open: false }) });
    }
  };

  const handleImport = (file: File) => {
    bulkImport.mutate(file, {
      onSuccess: (response: { data: BulkLeadImportResult }) => {
        setImportModal({
          open: true,
          result: {
            imported: response.data.importedCount,
            skipped: response.data.failedCount,
          },
        });
      },
    });
  };

  if (error) return (
    <div role="alert" className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-5 text-rose-700">
      <p className="text-sm font-semibold">Unable to load leads</p>
      <p className="text-xs">Check your connection and try again.</p>
    </div>
  );

  if (isAdminOrManager && viewMode === "system") {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs">
          <span className="text-xs font-medium text-slate-500">
            Current view: <strong className="text-slate-800">System-wide Leads Oversight</strong>
          </span>
          <button
            type="button"
            onClick={() => setViewMode("rep")}
            className="text-xs font-semibold text-primary hover:text-primary-hover bg-primary-light border border-primary/20 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-primary-light/80 transition-colors"
          >
            Switch to Personal Pipeline View →
          </button>
        </div>
        <SystemLeadsWorkspace />
      </div>
    );
  }

  return (
    <>
      {isAdminOrManager && (
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs mb-4">
          <span className="text-xs font-medium text-slate-500">
            Current view: <strong className="text-slate-800">Personal Pipeline View</strong>
          </span>
          <button
            type="button"
            onClick={() => setViewMode("system")}
            className="text-xs font-semibold text-primary hover:text-primary-hover bg-primary-light border border-primary/20 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-primary-light/80 transition-colors"
          >
            ← Switch to System-wide Leads Oversight
          </button>
        </div>
      )}
      {modal.open && (
        <LeadModal
          key={modal.lead?._id ?? "new-lead"}
          initial={modal.lead ? leadToFormInitial(modal.lead) : emptyForm}
          onSave={handleSave}
          onClose={() => setModal({ open: false })}
          isSaving={createLead.isPending || updateLead.isPending}
        />
      )}

      {importModal.open && (
        <ImportModal
          onClose={() => setImportModal({ open: false, result: null })}
          onImport={handleImport}
          isImporting={bulkImport.isPending}
          result={importModal.result}
        />
      )}

      <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in-up">
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-2">
              <Users size={14} className="text-primary" /> Lead workspace
            </p>
            <p className="text-xl font-semibold text-slate-900 tracking-tight">
              Leads <span className="text-slate-500 font-normal">({filteredLeads.length})</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportLeadsToCSV(leads)}
              disabled={leads.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-40"
            >
              <Download size={15} /> Export CSV
            </button>
            <button
              onClick={() => setImportModal({ open: true, result: null })}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary"
            >
              <Upload size={15} /> Import CSV
            </button>
            <button
              onClick={() => setModal({ open: true })}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-hover"
            >
              <Plus size={16} /> Add Lead
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="xl:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Search leads</label>
              <input
                value={nameFilter}
                onChange={(e) => updateQueryParams({ name: e.target.value || null }, { resetPage: true })}
                placeholder="Search by name, email, or company"
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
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
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Showing <span className="text-slate-800">{filteredLeads.length}</span> of <span className="text-slate-800">{leads.length}</span> leads
            </p>
            {hasActiveFilters && (
              <button
                onClick={() => updateQueryParams({ name: null, status: null, date: null, month: null, sort: null, page: null })}
                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Leads Table */}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-14 rounded-md bg-slate-50 animate-pulse" />
              ))}
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <Users size={22} />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {leads.length === 0 ? "No leads yet" : "No leads match these filters"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {leads.length === 0 ? "Initialize your database by adding your first lead entry." : "Try changing the selected name/date/month/status filters."}
              </p>
            </div>
          ) : (
            <>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[1160px]">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th className="hidden md:table-cell">Company</th>
                    <th>Pipeline stage</th>
                    <th className="hidden lg:table-cell">Latest note</th>
                    <th>Date added</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedLeads.map((lead: Lead) => {
                    const outcome = getLeadOutcome(lead);
                    const stage = getLeadStage(lead);
                    const badgeKey = outcome === "won" ? "Won" : outcome === "lost" ? "Lost" : stage;
                    const badgeClass = statusColors[badgeKey] || "bg-slate-50 text-slate-600 border-slate-100";
                    const dotClass = badgeClass.split(" ")[1]?.replace("text-", "bg-") || "bg-slate-500";
                    const stageLabel = outcome === "won"
                      ? `Won at ${stage}`
                      : outcome === "lost"
                        ? `Lost at ${stage}`
                        : stage;
                    const notePreview = outcome === "lost"
                      ? (lead.lostReason || lead.latestRemark || "Marked lost with no note.")
                      : (lead.latestRemark || "No remarks recorded.");

                    return (
                    <tr key={lead._id} className="group">
                      <td>
                        <div className="flex items-center gap-3">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-md border text-xs font-semibold ${
                            outcome === "won"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                              : outcome === "lost"
                                ? "bg-rose-50 text-rose-600 border-rose-100"
                                : "bg-primary-light text-primary border-primary/20"
                          }`}>
                            {(lead.firstName?.[0] || lead.title?.[0] || "L").toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900">{leadFullName(lead)}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{lead.designation || lead.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden md:table-cell">
                        <div className="space-y-0.5">
                          {lead.company ? (
                            <Link
                              href={`/companies/${encodeURIComponent(lead.company.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""))}`}
                              className="text-xs font-medium text-slate-800 transition hover:text-primary"
                            >
                              {lead.company}
                            </Link>
                          ) : (
                            <p className="text-xs font-medium text-slate-700">Company not set</p>
                          )}
                          <p className="text-xs text-slate-500">{lead.industry || "Industry not set"}</p>
                          <p className="text-[11px] text-slate-500">
                            {[lead.country, lead.region].filter(Boolean).join(" | ") || "Country / region not set"}
                          </p>
                        </div>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium ${badgeClass}`}>
                          <div className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                          {stageLabel}
                        </span>
                      </td>
                      <td className="hidden max-w-[240px] lg:table-cell">
                        <p className="truncate text-xs text-slate-500" title={notePreview}>
                          {notePreview || "No remarks recorded"}
                        </p>
                      </td>
                      <td>
                        <span className="text-xs text-slate-600">
                          {formatCreatedDate(lead.createdAt)}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/leads/${lead._id}`}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-500 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                            title="View Full Journey"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            onClick={() => setModal({ open: true, lead })}
                            aria-label={`Edit ${leadFullName(lead)}`}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-500 transition hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(lead._id)}
                            disabled={deleteLead.isPending}
                            aria-label={`Delete ${leadFullName(lead)}`}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )})}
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
    </>
  );
}
