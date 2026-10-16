"use client";

import { useState } from "react";
import type { Lead, LeadOutcome, LeadRegion, LeadSource } from "@/app/types";
import { PIPELINE_LEAD_STATUSES, getLeadOutcome, getLeadStage, type PipelineLeadStatus } from "@/app/lib/leadStatus";
import type { LeadPayload } from "@/app/hooks/useLeads";
import { useAuth } from "@/app/hooks/useAuth";
import { useAdminUsers } from "@/app/hooks/useAdmin";
import { useCompaniesList } from "@/app/hooks/useCompanies";
import { useContactsList } from "@/app/hooks/useContacts";
import {
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Info,
  Plus,
  Trash2,
  UserCheck,
  UserPlus2,
  Users,
  X,
} from "lucide-react";

// ── Configuration Constants ───────────────────────────────────────────────────

export const LEAD_SOURCES: LeadSource[] = [
  "website",
  "email_marketing",
  "linkedin",
  "referral",
  "events",
  "recurring",
  "partnership",
  "offline_source",
  "other",
];

export const EMPLOYEE_STRENGTHS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

export const LEAD_REGIONS: LeadRegion[] = [
  "India",
  "Middle-East",
  "Europe",
  "Africa",
  "North-America",
  "SouthEast-Asia",
  "Australia",
  "South-America",
];

export const LEAD_INDUSTRY_PRESETS = [
  "Technology",
  "Healthcare",
  "Financial Services",
  "Manufacturing",
  "Retail",
] as const;

export const INDUSTRY_OTHER = "__other__";

export const PHONE_COUNTRY_OPTIONS: { name: string; dial: string }[] = [
  { name: "Australia", dial: "+61" },
  { name: "Bangladesh", dial: "+880" },
  { name: "Brazil", dial: "+55" },
  { name: "Canada", dial: "+1" },
  { name: "China", dial: "+86" },
  { name: "Egypt", dial: "+20" },
  { name: "France", dial: "+33" },
  { name: "Germany", dial: "+49" },
  { name: "India", dial: "+91" },
  { name: "Indonesia", dial: "+62" },
  { name: "Italy", dial: "+39" },
  { name: "Japan", dial: "+81" },
  { name: "Kenya", dial: "+254" },
  { name: "Malaysia", dial: "+60" },
  { name: "Mexico", dial: "+52" },
  { name: "Netherlands", dial: "+31" },
  { name: "Nigeria", dial: "+234" },
  { name: "Philippines", dial: "+63" },
  { name: "Saudi Arabia", dial: "+966" },
  { name: "Singapore", dial: "+65" },
  { name: "South Africa", dial: "+27" },
  { name: "South Korea", dial: "+82" },
  { name: "Spain", dial: "+34" },
  { name: "Thailand", dial: "+66" },
  { name: "United Arab Emirates", dial: "+971" },
  { name: "United Kingdom", dial: "+44" },
  { name: "United States", dial: "+1" },
  { name: "Vietnam", dial: "+84" },
].sort((a, b) => a.name.localeCompare(b.name));

export const PHONE_DIAL_OPTIONS = Array.from(
  PHONE_COUNTRY_OPTIONS.reduce((acc, option) => {
    const names = acc.get(option.dial) ?? [];
    names.push(option.name);
    acc.set(option.dial, names);
    return acc;
  }, new Map<string, string[]>()).entries()
)
  .map(([dial, names]) => ({
    dial,
    label: `${names.join(" / ")} (${dial})`,
  }))
  .sort((a, b) => a.dial.localeCompare(b.dial, undefined, { numeric: true }));

// ── Types & Forms ────────────────────────────────────────────────────────────

export type StakeholderForm = {
  id?: string;
  isNew: boolean;
  name: string;
  email: string;
  phoneCountryCode: string;
  phone: string;
  designation: string;
  description: string;
};

export const emptyStakeholder = (): StakeholderForm => ({
  isNew: true,
  name: "",
  email: "",
  phoneCountryCode: "+91",
  phone: "",
  designation: "",
  description: "",
});

export const emptyForm = {
  // Top Section: Lead Details
  title: "",
  description: "",
  discoverySource: "website" as LeadSource,
  leadType: "inbound" as "inbound" | "outbound",
  stage: "Lead Captured" as PipelineLeadStatus,

  // Company Section
  companyMode: "new" as "new" | "existing",
  companyId: "",
  companyName: "",
  region: "India" as LeadRegion | "",
  country: "",
  industrySelect: "",
  industryOther: "",
  employeeStrength: "",
  companyDescription: "",

  // Primary Contact Section
  contactMode: "new" as "new" | "existing",
  primaryContactId: "",
  contactName: "",
  contactEmail: "",
  contactPhoneCountryCode: "+91",
  contactPhone: "",
  contactDesignation: "",
  contactDescription: "",

  // Stakeholders Section
  stakeholders: [] as StakeholderForm[],

  // Assignment Section
  assignedTo: "",

  // Operational / Outcome
  outcome: "open" as LeadOutcome,
  lostReason: "",
  latestRemark: "",
  closingDate: 0,
  dealValue: 0,
};

export type LeadForm = typeof emptyForm;

export function leadToFormInitial(lead: Lead): LeadForm {
  const comp = typeof lead.companyId === "object" && lead.companyId !== null ? lead.companyId : null;
  const primary = typeof lead.primaryContactId === "object" && lead.primaryContactId !== null ? lead.primaryContactId : null;

  const companyName = comp?.name || lead.company || "";
  const companyId = comp?._id || (typeof lead.companyId === "string" ? lead.companyId : "");

  const contactName = primary?.name || `${lead.firstName || ""} ${lead.lastName || ""}`.trim();
  const contactEmail = primary?.email || lead.email || "";
  const primaryContactId = primary?._id || (typeof lead.primaryContactId === "string" ? lead.primaryContactId : "");

  const ind = comp?.industry || lead.industry || "";
  const presetList = LEAD_INDUSTRY_PRESETS as readonly string[];
  const industrySelect = ind && presetList.includes(ind) ? ind : ind ? INDUSTRY_OTHER : "";
  const industryOther = industrySelect === INDUSTRY_OTHER ? ind : "";

  const stakeholdersList: StakeholderForm[] = [];
  if (Array.isArray(lead.stakeholderIds)) {
    for (const sid of lead.stakeholderIds) {
      if (typeof sid === "object" && sid !== null) {
        stakeholdersList.push({
          id: sid._id,
          isNew: false,
          name: sid.name || "",
          email: sid.email || "",
          phoneCountryCode: sid.phoneCountryCode || "+91",
          phone: (sid.phone || "").replace(/\D/g, ""),
          designation: sid.designation || "",
          description: sid.description || "",
        });
      } else if (typeof sid === "string") {
        stakeholdersList.push({
          id: sid,
          isNew: false,
          name: "",
          email: "",
          phoneCountryCode: "+91",
          phone: "",
          designation: "",
          description: "",
        });
      }
    }
  } else if (Array.isArray(lead.contacts)) {
    for (const c of lead.contacts) {
      if (!c.isPrimary) {
        stakeholdersList.push({
          id: c.id,
          isNew: false,
          name: c.fullName || `${c.firstName || ""} ${c.lastName || ""}`.trim(),
          email: c.email || "",
          phoneCountryCode: c.phoneCountryCode || "+91",
          phone: (c.phone || "").replace(/\D/g, ""),
          designation: c.designation || "",
          description: c.notes || "",
        });
      }
    }
  }

  const assignedToId = typeof lead.assignedTo === "object" && lead.assignedTo !== null
    ? (lead.assignedTo._id || "")
    : (lead.assignedTo || "");

  return {
    title: lead.title || (companyName ? `${companyName} Lead` : ""),
    description: lead.description || "",
    discoverySource: (lead.discoverySource || lead.source || "website") as LeadSource,
    leadType: lead.leadType || "inbound",
    stage: getLeadStage(lead),

    companyMode: companyId ? "existing" : "new",
    companyId,
    companyName,
    region: (comp?.region || lead.region || "India") as LeadRegion,
    country: comp?.country || lead.country || "",
    industrySelect,
    industryOther,
    employeeStrength: comp?.employeeStrength || lead.employeeStrength || "",
    companyDescription: comp?.description || "",

    contactMode: primaryContactId ? "existing" : "new",
    primaryContactId,
    contactName,
    contactEmail,
    contactPhoneCountryCode: primary?.phoneCountryCode || lead.phoneCountryCode || "+91",
    contactPhone: (primary?.phone || lead.phone || "").replace(/\D/g, ""),
    contactDesignation: primary?.designation || lead.designation || "",
    contactDescription: primary?.description || "",

    stakeholders: stakeholdersList,
    assignedTo: assignedToId,

    outcome: getLeadOutcome(lead),
    lostReason: lead.lostReason || "",
    latestRemark: "",
    closingDate: lead.closingDate || 0,
    dealValue: lead.dealValue || 0,
  };
}

export function formToApiPayload(form: LeadForm): LeadPayload {
  const industry =
    form.industrySelect === INDUSTRY_OTHER
      ? form.industryOther.trim()
      : form.industrySelect.trim();

  const companyPayload = form.companyMode === "new"
    ? {
        name: form.companyName.trim(),
        region: form.region || undefined,
        country: form.country.trim() || undefined,
        industry: industry || undefined,
        employeeStrength: form.employeeStrength || undefined,
        description: form.companyDescription.trim() || undefined,
      }
    : undefined;

  const primaryContactPayload = form.contactMode === "new"
    ? {
        name: form.contactName.trim(),
        email: form.contactEmail.trim().toLowerCase(),
        phoneCountryCode: form.contactPhoneCountryCode.trim() || undefined,
        phone: form.contactPhone.replace(/\D/g, "") || undefined,
        designation: form.contactDesignation.trim() || undefined,
        description: form.contactDescription.trim() || undefined,
      }
    : undefined;

  const stakeholderIds: string[] = [];
  const newStakeholders: Array<{
    name: string;
    email: string;
    phoneCountryCode?: string;
    phone?: string;
    designation?: string;
    description?: string;
  }> = [];

  for (const s of form.stakeholders) {
    if (s.isNew) {
      if (s.name.trim() && s.email.trim()) {
        newStakeholders.push({
          name: s.name.trim(),
          email: s.email.trim().toLowerCase(),
          phoneCountryCode: s.phoneCountryCode.trim() || undefined,
          phone: s.phone.replace(/\D/g, "") || undefined,
          designation: s.designation.trim() || undefined,
          description: s.description.trim() || undefined,
        });
      }
    } else if (s.id) {
      stakeholderIds.push(s.id);
    }
  }

  const payload: LeadPayload = {
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    discoverySource: form.discoverySource,
    source: form.discoverySource,
    leadType: form.leadType,
    stage: form.stage,
    status: form.stage,
    companyId: form.companyMode === "existing" && form.companyId ? form.companyId : undefined,
    company: companyPayload,
    primaryContactId: form.contactMode === "existing" && form.primaryContactId ? form.primaryContactId : undefined,
    primaryContact: primaryContactPayload,
    stakeholderIds: stakeholderIds.length ? stakeholderIds : undefined,
    stakeholders: newStakeholders.length ? newStakeholders : undefined,
    assignedTo: form.assignedTo ? form.assignedTo.trim() : undefined,
    outcome: form.outcome,
    lostReason: form.outcome === "lost" ? form.lostReason.trim() || undefined : undefined,
    dealValue: form.dealValue || undefined,
    closingDate: form.closingDate || undefined,
    latestRemark: form.latestRemark.trim() || undefined,

    // Compat flat fields
    firstName: form.contactName.trim().split(" ")[0] || "",
    lastName: form.contactName.trim().split(" ").slice(1).join(" ") || "",
    email: form.contactEmail.trim().toLowerCase(),
    phone: form.contactPhone.replace(/\D/g, "") || undefined,
    phoneCountryCode: form.contactPhoneCountryCode.trim() || undefined,
    designation: form.contactDesignation.trim() || undefined,
    region: form.region || undefined,
    country: form.country.trim() || undefined,
    industry: industry || undefined,
    employeeStrength: form.employeeStrength || undefined,
  };

  return payload;
}

// ── Lead Modal Component ─────────────────────────────────────────────────────

export function LeadModal({
  initial,
  onSave,
  onClose,
  isSaving,
}: {
  initial: LeadForm;
  onSave: (d: LeadForm) => void;
  onClose: () => void;
  isSaving: boolean;
}) {
  const { user: currentUser } = useAuth();
  const isAdminOrManager = currentUser?.role === "admin" || currentUser?.role === "manager";
  const { data: usersData } = useAdminUsers({ enabled: isAdminOrManager });
  const assignableUsers = (usersData?.data ?? []).filter((u: any) => u.isActive);

  // Load existing companies & contacts for dropdown selectors
  const { data: companiesData, isLoading: loadingCompanies } = useCompaniesList();
  const existingCompanies = companiesData?.data ?? [];

  const [form, setForm] = useState<LeadForm>(() => {
    // If current user is sales_rep, auto-assign
    if (currentUser?.role === "sales_rep" && !initial.assignedTo) {
      return { ...initial, assignedTo: currentUser._id || currentUser.id || "" };
    }
    return initial;
  });

  // Only allow picking pre-existing contacts when companyMode is "existing" and a company is actively selected
  const canPickExistingContact = form.companyMode === "existing" && Boolean(form.companyId);

  const { data: contactsData, isLoading: loadingContacts } = useContactsList({
    companyId: canPickExistingContact ? form.companyId : undefined,
    enabled: canPickExistingContact,
  });
  const existingContacts = canPickExistingContact ? (contactsData?.data ?? []) : [];

  const [formError, setFormError] = useState<string | null>(null);

  const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-2xs placeholder:text-slate-400 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
  const labelCls = "text-xs font-semibold text-slate-700 mb-1.5 block";

  // Section styling
  const sectionCls = "rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4";
  const sectionTitleCls = "text-sm font-bold text-slate-900 flex items-center gap-2";

  // Helper to cleanly reset all contact and stakeholder data whenever company context changes
  const resetContactFields = () => ({
    contactMode: "new" as const,
    primaryContactId: "",
    contactName: "",
    contactEmail: "",
    contactPhoneCountryCode: "+91",
    contactPhone: "",
    contactDesignation: "",
    contactDescription: "",
    stakeholders: [] as StakeholderForm[],
  });

  const switchCompanyMode = (mode: "new" | "existing") => {
    if (form.companyMode === mode) return;
    setForm((f) => ({
      ...f,
      companyMode: mode,
      companyId: "",
      companyName: "",
      region: "India",
      country: "",
      industrySelect: "",
      industryOther: "",
      employeeStrength: "",
      companyDescription: "",
      // Auto-clear contacts & stakeholders to ensure data isolation
      ...resetContactFields(),
    }));
  };

  const handleCompanySelect = (compId: string) => {
    if (compId === form.companyId) return;

    const selected = existingCompanies.find((c) => c._id === compId);
    if (selected) {
      setForm((f) => ({
        ...f,
        companyId: selected._id,
        companyName: selected.name,
        region: (selected.region || f.region || "India") as LeadRegion,
        country: selected.country || "",
        industrySelect: selected.industry || "",
        industryOther: "",
        employeeStrength: selected.employeeStrength || "",
        companyDescription: selected.description || "",
        // Clear contact information & stakeholders when switching to another company
        ...resetContactFields(),
      }));
    } else {
      setForm((f) => ({
        ...f,
        companyId: "",
        companyName: "",
        region: "India",
        country: "",
        industrySelect: "",
        industryOther: "",
        employeeStrength: "",
        companyDescription: "",
        ...resetContactFields(),
      }));
    }
  };

  const handlePrimaryContactSelect = (contactId: string) => {
    const selected = existingContacts.find((c) => c._id === contactId);
    if (selected) {
      setForm((f) => ({
        ...f,
        primaryContactId: selected._id,
        contactName: selected.name,
        contactEmail: selected.email,
        contactPhoneCountryCode: selected.phoneCountryCode || "+91",
        contactPhone: (selected.phone || "").replace(/\D/g, ""),
        contactDesignation: selected.designation || "",
        contactDescription: selected.description || "",
      }));
    } else {
      setForm((f) => ({ ...f, primaryContactId: contactId }));
    }
  };

  const addStakeholder = () => {
    setForm((f) => ({
      ...f,
      stakeholders: [...f.stakeholders, { ...emptyStakeholder(), isNew: true }],
    }));
  };

  const removeStakeholder = (index: number) => {
    setForm((f) => ({
      ...f,
      stakeholders: f.stakeholders.filter((_, i) => i !== index),
    }));
  };

  const updateStakeholder = (index: number, patch: Partial<StakeholderForm>) => {
    setForm((f) => ({
      ...f,
      stakeholders: f.stakeholders.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  };

  const handleStakeholderContactSelect = (index: number, contactId: string) => {
    const selected = existingContacts.find((c) => c._id === contactId);
    if (selected) {
      updateStakeholder(index, {
        id: selected._id,
        name: selected.name,
        email: selected.email,
        phoneCountryCode: selected.phoneCountryCode || "+91",
        phone: (selected.phone || "").replace(/\D/g, ""),
        designation: selected.designation || "",
        description: selected.description || "",
      });
    } else {
      updateStakeholder(index, { id: contactId });
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    if (!form.title.trim()) {
      setFormError("Please enter a lead title.");
      return;
    }

    if (form.companyMode === "existing" && !form.companyId) {
      setFormError("Please select an existing company from the dropdown.");
      return;
    }
    if (form.companyMode === "new" && !form.companyName.trim()) {
      setFormError("Company name is required.");
      return;
    }

    if (form.contactMode === "existing") {
      if (form.companyMode !== "existing" || !form.companyId) {
        setFormError("Pre-existing contacts can only be selected when an existing company is selected.");
        return;
      }
      if (!form.primaryContactId) {
        setFormError("Please select an existing primary contact.");
        return;
      }
    }
    if (form.contactMode === "new") {
      if (!form.contactName.trim()) {
        setFormError("Primary contact name is required.");
        return;
      }
      if (!form.contactEmail.trim()) {
        setFormError("Primary contact email is required.");
        return;
      }
    }

    // Safety check: stakeholders cannot be pre-existing if company is new or unselected
    if (form.companyMode === "new" || !form.companyId) {
      const hasExistingStakeholder = form.stakeholders.some((s) => !s.isNew || s.id);
      if (hasExistingStakeholder) {
        setFormError("Pre-existing contacts cannot be chosen as stakeholders for a new company.");
        return;
      }
    }

    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-50 border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initial.title ? "Edit Lead" : "Create New Lead"}
              </h2>
              <p className="text-xs text-slate-500">
                Configure lead details, company, primary contact, stakeholders & assignment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {/* 1. TOP SECTION: LEAD DETAILS */}
          <div className={sectionCls}>
            <div className={sectionTitleCls}>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">1</span>
              <span>Lead Details</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  Lead Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Corp Enterprise Security Evaluation"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelCls}>Lead Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief summary or context regarding this sales opportunity..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Discovery Source</label>
                <select
                  value={form.discoverySource}
                  onChange={(e) => setForm((f) => ({ ...f, discoverySource: e.target.value as LeadSource }))}
                  className={inputCls}
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Lead Type</label>
                <div className="flex rounded-lg border border-slate-300 p-0.5 bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, leadType: "inbound" }))}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                      form.leadType === "inbound"
                        ? "bg-white text-primary shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Inbound
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, leadType: "outbound" }))}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                      form.leadType === "outbound"
                        ? "bg-white text-primary shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Outbound
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className={labelCls}>Pipeline Stage</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value as PipelineLeadStatus }))}
                  className={inputCls}
                >
                  {PIPELINE_LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. COMPANY SECTION */}
          <div className={sectionCls}>
            <div className="flex items-center justify-between">
              <div className={sectionTitleCls}>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold">2</span>
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>Company</span>
              </div>
              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => switchCompanyMode("existing")}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    form.companyMode === "existing"
                      ? "bg-white text-indigo-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Pick Existing
                </button>
                <button
                  type="button"
                  onClick={() => switchCompanyMode("new")}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    form.companyMode === "new"
                      ? "bg-white text-indigo-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  + Create New
                </button>
              </div>
            </div>

            {form.companyMode === "existing" ? (
              <div className="space-y-3">
                <label className={labelCls}>Select Existing Company</label>
                {loadingCompanies ? (
                  <p className="text-xs text-slate-500">Loading companies...</p>
                ) : (
                  <select
                    value={form.companyId}
                    onChange={(e) => handleCompanySelect(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">-- Choose a company --</option>
                    {existingCompanies.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} {c.country ? `(${c.country})` : ""}
                      </option>
                    ))}
                  </select>
                )}

                {form.companyId && (
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1 text-slate-600">
                    <p><strong className="text-slate-800">Company:</strong> {form.companyName}</p>
                    <p><strong className="text-slate-800">Region / Country:</strong> {form.region || "—"} / {form.country || "—"}</p>
                    <p><strong className="text-slate-800">Industry:</strong> {form.industrySelect || "—"}</p>
                    <p><strong className="text-slate-800">Strength:</strong> {form.employeeStrength || "—"}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required={form.companyMode === "new"}
                    placeholder="Acme International Ltd."
                    value={form.companyName}
                    onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Region</label>
                  <select
                    value={form.region}
                    onChange={(e) => setForm((f) => ({ ...f, region: e.target.value as LeadRegion }))}
                    className={inputCls}
                  >
                    {LEAD_REGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Country</label>
                  <input
                    type="text"
                    placeholder="e.g. India, United States"
                    value={form.country}
                    onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Industry</label>
                  <select
                    value={form.industrySelect}
                    onChange={(e) => setForm((f) => ({ ...f, industrySelect: e.target.value }))}
                    className={inputCls}
                  >
                    <option value="">-- Select Industry --</option>
                    {LEAD_INDUSTRY_PRESETS.map((ind) => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                    <option value={INDUSTRY_OTHER}>Other (Custom)</option>
                  </select>
                  {form.industrySelect === INDUSTRY_OTHER && (
                    <input
                      type="text"
                      placeholder="Specify custom industry"
                      value={form.industryOther}
                      onChange={(e) => setForm((f) => ({ ...f, industryOther: e.target.value }))}
                      className={`${inputCls} mt-2`}
                    />
                  )}
                </div>

                <div>
                  <label className={labelCls}>Employee Strength</label>
                  <select
                    value={form.employeeStrength}
                    onChange={(e) => setForm((f) => ({ ...f, employeeStrength: e.target.value }))}
                    className={inputCls}
                  >
                    <option value="">-- Select Strength --</option>
                    {EMPLOYEE_STRENGTHS.map((str) => (
                      <option key={str} value={str}>{str} employees</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Company Description</label>
                  <textarea
                    rows={2}
                    placeholder="Overview of company operations, business vertical..."
                    value={form.companyDescription}
                    onChange={(e) => setForm((f) => ({ ...f, companyDescription: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. PRIMARY CONTACT SECTION */}
          <div className={sectionCls}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold">3</span>
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">Primary Contact</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Primary Contact Flag
                </span>
              </div>
              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  disabled={!canPickExistingContact}
                  title={
                    !canPickExistingContact
                      ? form.companyMode === "new"
                        ? "Pre-existing contacts cannot be chosen for a new company"
                        : "Please select an existing company first"
                      : undefined
                  }
                  onClick={() => {
                    if (canPickExistingContact) {
                      setForm((f) => ({ ...f, contactMode: "existing" }));
                    }
                  }}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    !canPickExistingContact
                      ? "opacity-40 cursor-not-allowed text-slate-400"
                      : form.contactMode === "existing"
                      ? "bg-white text-emerald-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Pick Existing
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, contactMode: "new", primaryContactId: "" }))}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    form.contactMode === "new"
                      ? "bg-white text-emerald-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  + Create New
                </button>
              </div>
            </div>

            {/* Informative Guidance Banners */}
            {form.companyMode === "new" && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-50 border border-sky-100 text-xs text-sky-700">
                <Info className="w-4 h-4 shrink-0 text-sky-500" />
                <span>
                  For a new company, primary contact and stakeholders will be created as new contacts and linked to this company. Pre-existing contact selection is disabled.
                </span>
              </div>
            )}

            {form.companyMode === "existing" && !form.companyId && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200/70 text-xs text-amber-800">
                <Info className="w-4 h-4 shrink-0 text-amber-500" />
                <span>
                  Please select an existing company in Section 2 above to view and select from its pre-existing contacts.
                </span>
              </div>
            )}

            {form.contactMode === "existing" ? (
              <div className="space-y-3">
                <label className={labelCls}>Select Existing Contact</label>
                {loadingContacts ? (
                  <p className="text-xs text-slate-500">Loading contacts...</p>
                ) : (
                  <select
                    value={form.primaryContactId}
                    onChange={(e) => handlePrimaryContactSelect(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">-- Choose a contact --</option>
                    {existingContacts.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.email}) {c.designation ? `— ${c.designation}` : ""}
                      </option>
                    ))}
                  </select>
                )}

                {form.primaryContactId && (
                  <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100 text-xs space-y-1 text-slate-700">
                    <p><strong className="text-slate-900">Name:</strong> {form.contactName}</p>
                    <p><strong className="text-slate-900">Email:</strong> {form.contactEmail}</p>
                    <p><strong className="text-slate-900">Phone:</strong> {form.contactPhoneCountryCode} {form.contactPhone}</p>
                    <p><strong className="text-slate-900">Designation:</strong> {form.contactDesignation || "—"}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>
                    Contact Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required={form.contactMode === "new"}
                    placeholder="Jane Doe"
                    value={form.contactName}
                    onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    Contact Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required={form.contactMode === "new"}
                    placeholder="jane@company.com"
                    value={form.contactEmail}
                    onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Calling Code & Phone</label>
                  <div className="flex gap-2">
                    <select
                      value={form.contactPhoneCountryCode}
                      onChange={(e) => setForm((f) => ({ ...f, contactPhoneCountryCode: e.target.value }))}
                      className="w-32 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-800 shadow-2xs focus:border-primary focus:outline-none"
                    >
                      {PHONE_DIAL_OPTIONS.map((opt) => (
                        <option key={opt.dial} value={opt.dial}>{opt.dial}</option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      placeholder="9876543210"
                      value={form.contactPhone}
                      onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Designation / Role</label>
                  <input
                    type="text"
                    placeholder="e.g. Chief Information Security Officer"
                    value={form.contactDesignation}
                    onChange={(e) => setForm((f) => ({ ...f, contactDesignation: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Contact Description / Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Specific notes about this primary contact person..."
                    value={form.contactDescription}
                    onChange={(e) => setForm((f) => ({ ...f, contactDescription: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 4. STAKEHOLDERS SECTION */}
          <div className={sectionCls}>
            <div className="flex items-center justify-between">
              <div className={sectionTitleCls}>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-amber-600 text-xs font-bold">4</span>
                <Users className="w-4 h-4 text-amber-600" />
                <span>Stakeholders</span>
              </div>
              <button
                type="button"
                onClick={addStakeholder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Stakeholder
              </button>
            </div>

            {!canPickExistingContact && form.stakeholders.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600">
                <Info className="w-4 h-4 shrink-0 text-slate-400" />
                <span>
                  {form.companyMode === "new"
                    ? "Stakeholders for a new company will be created as new contacts."
                    : "Select an existing company above to enable picking pre-existing contacts for stakeholders."}
                </span>
              </div>
            )}

            {form.stakeholders.length === 0 ? (
              <div className="py-6 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-xs text-slate-500">No additional stakeholders added yet.</p>
                <button
                  type="button"
                  onClick={addStakeholder}
                  className="mt-2 text-xs font-semibold text-primary hover:underline"
                >
                  + Add a stakeholder
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {form.stakeholders.map((stk, idx) => (
                  <div key={idx} className="relative p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-700">Stakeholder #{idx + 1}</span>
                        <div className="flex gap-1 text-[11px] bg-white p-0.5 rounded-md border border-slate-200">
                          <button
                            type="button"
                            onClick={() => updateStakeholder(idx, { isNew: true, id: undefined })}
                            className={`px-2 py-0.5 rounded transition ${
                              stk.isNew ? "bg-amber-100 text-amber-800 font-semibold" : "text-slate-500"
                            }`}
                          >
                            New
                          </button>
                          <button
                            type="button"
                            disabled={!canPickExistingContact}
                            title={
                              !canPickExistingContact
                                ? form.companyMode === "new"
                                  ? "Pre-existing contacts cannot be chosen for a new company"
                                  : "Select an existing company above first"
                                : undefined
                            }
                            onClick={() => {
                              if (canPickExistingContact) {
                                updateStakeholder(idx, { isNew: false });
                              }
                            }}
                            className={`px-2 py-0.5 rounded transition ${
                              !canPickExistingContact
                                ? "opacity-40 cursor-not-allowed text-slate-300"
                                : !stk.isNew
                                ? "bg-amber-100 text-amber-800 font-semibold"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            Existing
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeStakeholder(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition"
                        title="Remove Stakeholder"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {!stk.isNew ? (
                      <div>
                        <label className={labelCls}>Pick Existing Contact</label>
                        <select
                          value={stk.id || ""}
                          onChange={(e) => handleStakeholderContactSelect(idx, e.target.value)}
                          className={inputCls}
                        >
                          <option value="">-- Choose contact --</option>
                          {existingContacts
                            .filter((c) => c._id !== form.primaryContactId)
                            .map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.name} ({c.email}) {c.designation ? `— ${c.designation}` : ""}
                              </option>
                            ))}
                        </select>
                        {stk.name && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Selected: {stk.name} ({stk.email})
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelCls}>Name</label>
                          <input
                            type="text"
                            placeholder="John Smith"
                            value={stk.name}
                            onChange={(e) => updateStakeholder(idx, { name: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Email</label>
                          <input
                            type="email"
                            placeholder="john@company.com"
                            value={stk.email}
                            onChange={(e) => updateStakeholder(idx, { email: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Calling Code & Phone</label>
                          <div className="flex gap-2">
                            <select
                              value={stk.phoneCountryCode}
                              onChange={(e) => updateStakeholder(idx, { phoneCountryCode: e.target.value })}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800"
                            >
                              {PHONE_DIAL_OPTIONS.map((opt) => (
                                <option key={opt.dial} value={opt.dial}>{opt.dial}</option>
                              ))}
                            </select>
                            <input
                              type="tel"
                              placeholder="Phone number"
                              value={stk.phone}
                              onChange={(e) => updateStakeholder(idx, { phone: e.target.value })}
                              className={inputCls}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>Designation</label>
                          <input
                            type="text"
                            placeholder="VP of Engineering"
                            value={stk.designation}
                            onChange={(e) => updateStakeholder(idx, { designation: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Description / Notes</label>
                          <input
                            type="text"
                            placeholder="Role in decision making, technical evaluation..."
                            value={stk.description}
                            onChange={(e) => updateStakeholder(idx, { description: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. ASSIGNMENT SECTION */}
          <div className={sectionCls}>
            <div className={sectionTitleCls}>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">5</span>
              <UserPlus2 className="w-4 h-4 text-blue-600" />
              <span>Assignment</span>
            </div>

            {isAdminOrManager ? (
              <div>
                <label className={labelCls}>Assign Lead To Representative</label>
                <select
                  value={form.assignedTo}
                  onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
                  className={inputCls}
                >
                  <option value="">-- Assign to Me ({currentUser?.name}) --</option>
                  {assignableUsers.map((u: any) => (
                    <option key={u._id || u.id} value={u._id || u.id}>
                      {u.name} ({u.email}) — {u.role === "sales_rep" ? "Sales Rep" : u.role}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  As an Admin or Manager, you can delegate this lead to any active sales rep or manage it yourself.
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3.5 bg-blue-50/60 rounded-xl border border-blue-100">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Automatically Assigned to You ({currentUser?.name})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Leads created by sales representatives are assigned to you automatically.
                  </p>
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg shadow-sm transition disabled:opacity-50"
          >
            {isSaving ? (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving...
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {initial.title ? "Save Changes" : "Create Lead"}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
