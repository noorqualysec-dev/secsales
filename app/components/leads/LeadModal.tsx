"use client";

import { useEffect, useRef, useState } from "react";
import type { Lead, LeadContact, LeadOutcome, LeadRegion, LeadSource } from "@/app/types";
import { PIPELINE_LEAD_STATUSES, getLeadOutcome, getLeadStage, type PipelineLeadStatus } from "@/app/lib/leadStatus";
import type { LeadPayload } from "@/app/hooks/useLeads";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Plus,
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

export const LEAD_FORM_SECTIONS = [
  { id: "lead-contact", label: "1. Contact" },
  { id: "lead-company", label: "2. Company" },
  { id: "lead-qualification", label: "3. Qualification" },
  { id: "lead-members", label: "4. Stakeholders" },
];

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

export function splitLegacyPhone(full: string): { phoneCountryCode: string; phone: string } {
  const t = full.trim();
  if (!t) return { phoneCountryCode: "", phone: "" };
  if (!t.startsWith("+")) {
    return { phoneCountryCode: "", phone: t.replace(/\D/g, "") };
  }
  const sorted = [...PHONE_COUNTRY_OPTIONS].sort((a, b) => b.dial.length - a.dial.length);
  for (const o of sorted) {
    if (t.startsWith(o.dial)) {
      const national = t.slice(o.dial.length).replace(/\D/g, "");
      return { phoneCountryCode: o.dial, phone: national };
    }
  }
  return { phoneCountryCode: "", phone: t };
}

// ── Types & Forms ────────────────────────────────────────────────────────────

export type CompanyContactForm = {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  designation: string;
  department: string;
  source: string;
  notes: string;
  phoneCountryCode: string;
  phone: string;
  employmentStage: "" | "current" | "joining_soon" | "newly_joined";
};

export const emptyCompanyContact = (): CompanyContactForm => ({
  firstName: "",
  lastName: "",
  email: "",
  designation: "",
  department: "",
  source: "",
  notes: "",
  phoneCountryCode: "",
  phone: "",
  employmentStage: "",
});

export const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phoneCountryCode: "",
  phone: "",
  company: "",
  country: "",
  region: "" as LeadRegion | "",
  industrySelect: "",
  industryOther: "",
  designation: "",
  employeeStrength: "",
  status: "Lead Captured" as PipelineLeadStatus,
  outcome: "open" as LeadOutcome,
  lostReason: "",
  source: "" as LeadSource,
  latestRemark: "",
  closingDate: 0,
  dealValue: 0,
  contacts: [] as CompanyContactForm[],
  companyInsights: {
    hiringSignal: "",
    recentTrigger: "",
    nextOpportunity: "",
    accountNotes: "",
  },
};

export type LeadForm = typeof emptyForm;

export function leadContactToForm(contact: LeadContact): CompanyContactForm {
  return {
    id: contact.id,
    firstName: contact.firstName ?? "",
    lastName: contact.lastName ?? "",
    email: contact.email ?? "",
    designation: contact.designation ?? "",
    department: contact.department ?? "",
    source: contact.source ?? "",
    notes: contact.notes ?? "",
    phoneCountryCode: contact.phoneCountryCode ?? "",
    phone: (contact.phone ?? "").replace(/\D/g, ""),
    employmentStage: contact.employmentStage ?? "",
  };
}

export function leadToFormInitial(lead: Lead): LeadForm {
  let phoneCountryCode = lead.phoneCountryCode?.trim() ?? "";
  let phone = (lead.phone ?? "").trim();
  if (!phoneCountryCode && phone.startsWith("+")) {
    const parsed = splitLegacyPhone(phone);
    phoneCountryCode = parsed.phoneCountryCode;
    phone = parsed.phone;
  } else {
    phone = phone.replace(/\D/g, "");
  }

  const ind = lead.industry ?? "";
  const presetList = LEAD_INDUSTRY_PRESETS as readonly string[];
  const industrySelect = ind && presetList.includes(ind) ? ind : ind ? INDUSTRY_OTHER : "";
  const industryOther = industrySelect === INDUSTRY_OTHER ? ind : "";

  return {
    firstName: lead.firstName,
    lastName: lead.lastName ?? "",
    email: lead.email,
    phoneCountryCode,
    phone,
    company: lead.company ?? "",
    country: lead.country ?? "",
    region: lead.region ?? "",
    industrySelect,
    industryOther,
    status: getLeadStage(lead),
    outcome: getLeadOutcome(lead),
    lostReason: lead.lostReason ?? "",
    source: lead.source,
    designation: lead.designation ?? "",
    employeeStrength: lead.employeeStrength ?? "",
    latestRemark: "",
    closingDate: lead.closingDate || 0,
    dealValue: lead.dealValue || 0,
    contacts: (lead.contacts ?? []).map(leadContactToForm),
    companyInsights: {
      hiringSignal: lead.companyInsights?.hiringSignal ?? "",
      recentTrigger: lead.companyInsights?.recentTrigger ?? "",
      nextOpportunity: lead.companyInsights?.nextOpportunity ?? "",
      accountNotes: lead.companyInsights?.accountNotes ?? "",
    },
  };
}

export function formToApiPayload(form: LeadForm): LeadPayload {
  const { industrySelect, industryOther, contacts, companyInsights, lostReason, ...rest } = form;
  const industry =
    industrySelect === INDUSTRY_OTHER
      ? industryOther.trim()
      : industrySelect.trim();
  const normalizedLostReason = lostReason.trim();
  return {
    ...rest,
    country: rest.country.trim() || undefined,
    region: rest.region || undefined,
    lostReason: rest.outcome === "lost" ? normalizedLostReason : undefined,
    industry: industry || undefined,
    contacts: contacts
      .map((contact) => ({
        ...contact,
        phone: contact.phone.replace(/\D/g, ""),
        phoneCountryCode: contact.phoneCountryCode.trim(),
        employmentStage: contact.employmentStage || undefined,
      }))
      .filter((contact) => contact.firstName.trim() && contact.email.trim()),
    companyInsights: Object.values(companyInsights).some((value) => value.trim())
      ? {
          hiringSignal: companyInsights.hiringSignal.trim(),
          recentTrigger: companyInsights.recentTrigger.trim(),
          nextOpportunity: companyInsights.nextOpportunity.trim(),
          accountNotes: companyInsights.accountNotes.trim(),
        }
      : undefined,
  };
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
  const [form, setForm] = useState(initial);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("lead-contact");
  const formRef = useRef<HTMLFormElement>(null);
  const isEditing = Boolean(initial.firstName);
  const set = (k: keyof LeadForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const formElement = formRef.current;
    if (!formElement) return;

    const updateActiveSection = () => {
      const navHeight = formElement.querySelector("nav")?.getBoundingClientRect().height ?? 0;
      const activationLine = formElement.getBoundingClientRect().top + navHeight + 16;
      const visibleSections = LEAD_FORM_SECTIONS
        .map((section) => document.getElementById(section.id))
        .filter((section): section is HTMLElement => section !== null);
      const currentSection = visibleSections
        .filter((section) => section.getBoundingClientRect().top <= activationLine)
        .at(-1);

      setActiveSection(currentSection?.id ?? LEAD_FORM_SECTIONS[0].id);
    };

    formElement.addEventListener("scroll", updateActiveSection, { passive: true });
    updateActiveSection();
    return () => formElement.removeEventListener("scroll", updateActiveSection);
  }, []);

  const sectionLabelCls = "text-sm font-semibold text-slate-900 flex items-center gap-2";
  const sectionCardCls = "scroll-mt-20 rounded-xl border border-slate-200 bg-white shadow-sm";
  const sectionHeaderCls = "mb-5 flex items-start gap-3 border-b border-slate-100 px-5 pb-4 pt-5 sm:px-6";
  const sectionBodyCls = "px-5 pb-5 sm:px-6 sm:pb-6";
  const inputCls =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-sm placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";
  const labelCls = "text-xs font-medium text-slate-700 mb-1.5 block";
  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const updateContact = (index: number, field: keyof CompanyContactForm, value: string) => {
    setForm((current) => ({
      ...current,
      contacts: current.contacts.map((contact, contactIndex) =>
        contactIndex === index ? { ...contact, [field]: value } : contact
      ),
    }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const dial = form.phoneCountryCode.trim();
    const digits = form.phone.replace(/\D/g, "");
    const hasDial = dial.length > 0;
    const hasDigits = digits.length > 0;
    if (hasDial !== hasDigits) {
      setFormError("Select a country / code and enter the national number, or leave both empty.");
      return;
    }
    if (hasDigits) {
      if (!/^\+\d{1,4}$/.test(dial)) {
        setFormError("Invalid country calling code.");
        return;
      }
      if (digits.length < 4 || digits.length > 15) {
        setFormError("Phone must be between 4 and 15 digits.");
        return;
      }
    }
    if (form.industrySelect === INDUSTRY_OTHER && !form.industryOther.trim()) {
      setFormError("Please specify the industry when you select Other.");
      return;
    }
    for (const contact of form.contacts) {
      const hasAnyValue = Object.values(contact).some((value) => String(value ?? "").trim());
      if (!hasAnyValue) continue;
      if (!contact.firstName.trim() || !contact.email.trim()) {
        setFormError("Each added company member needs at least a first name and email.");
        return;
      }
      const contactHasDial = contact.phoneCountryCode.trim().length > 0;
      const contactDigits = contact.phone.replace(/\D/g, "");
      const contactHasDigits = contactDigits.length > 0;
      if (contactHasDial !== contactHasDigits) {
        setFormError(`Complete both phone fields for ${contact.firstName.trim()} or leave both empty.`);
        return;
      }
      if (contactHasDigits) {
        if (!/^\+\d{1,4}$/.test(contact.phoneCountryCode.trim())) {
          setFormError(`Invalid country calling code for ${contact.firstName.trim()}.`);
          return;
        }
        if (contactDigits.length < 4 || contactDigits.length > 15) {
          setFormError(`Phone must be between 4 and 15 digits for ${contact.firstName.trim()}.`);
          return;
        }
      }
    }
    if (form.outcome === "won" && !["Proposal Sent", "Negotiation"].includes(form.status)) {
      setFormError("A lead cannot be marked as Won unless it is in the Proposal Sent or Negotiation stage.");
      return;
    }
    if (form.outcome === "lost" && !form.lostReason.trim()) {
      setFormError("Please add a loss note before marking this lead as lost.");
      return;
    }
    onSave({
      ...form,
      phone: digits,
      phoneCountryCode: dial,
      latestRemark:
        form.outcome === "lost" && !form.latestRemark.trim()
          ? form.lostReason.trim()
          : form.latestRemark,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-form-title"
      className="fixed inset-0 z-[100] animate-fade-in bg-white"
    >
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              <Users size={14} /> Lead workspace
            </div>
            <h2
              id="lead-form-title"
              className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
            >
              {isEditing ? "Edit lead" : "Create a lead"}
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {isEditing
                ? "Update the lead record and keep its pipeline history accurate."
                : "Start with the person and account. Add qualification details as you learn more."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close lead form"
            className="rounded-lg p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>
        <form ref={formRef} onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
          <nav
            aria-label="Lead form sections"
            className="sticky top-0 z-20 overflow-x-auto border-b border-slate-200 bg-white/95 px-5 py-2.5 backdrop-blur sm:px-8"
          >
            <ol className="mx-auto flex w-max min-w-full items-center justify-start gap-2 sm:min-w-0 sm:justify-center">
              {LEAD_FORM_SECTIONS.map((section, index) => (
                <li key={section.id} className="list-none">
                  <button
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    aria-current={activeSection === section.id ? "location" : undefined}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      activeSection === section.id
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : "border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-800"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                        activeSection === section.id
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-300 bg-white text-slate-500"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span>{section.label.replace(/^\d+\.\s*/, "")}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6 sm:px-8 sm:py-8">
            <div id="lead-contact" className={`order-1 ${sectionCardCls}`}>
              <div className={sectionHeaderCls}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <Users size={16} />
                </span>
                <div>
                  <h3 className={sectionLabelCls}>
                    Contact details <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    The primary person you are engaging. Name and email are required.
                  </p>
                </div>
              </div>
              <div className={`${sectionBodyCls} grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5`}>
                <div>
                  <label className={labelCls}>First Name *</label>
                  <input
                    className={inputCls}
                    value={form.firstName}
                    onChange={set("firstName")}
                    required
                    placeholder="John"
                  />
                </div>
                <div>
                  <label className={labelCls}>Last Name (optional)</label>
                  <input
                    className={inputCls}
                    value={form.lastName}
                    onChange={set("lastName")}
                    placeholder="Doe"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Primary Email *</label>
                  <input
                    className={inputCls}
                    type="email"
                    value={form.email}
                    onChange={set("email")}
                    required
                    placeholder="example@corporate.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>Designation</label>
                  <input
                    className={inputCls}
                    value={form.designation}
                    onChange={set("designation")}
                    placeholder="C-Level, VP, etc."
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Calling code</label>
                    <select
                      className={inputCls}
                      value={form.phoneCountryCode}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, phoneCountryCode: e.target.value }));
                      }}
                    >
                      <option value="">Select calling code (optional)</option>
                      {PHONE_DIAL_OPTIONS.map((o) => (
                        <option key={o.dial} value={o.dial}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Phone (digits only)</label>
                    <input
                      className={inputCls}
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        setForm((f) => ({ ...f, phone: digits }));
                      }}
                      placeholder="9876543210"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div id="lead-company" className={`order-2 ${sectionCardCls}`}>
              <div className={sectionHeaderCls}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                  <Building2 size={16} />
                </span>
                <div>
                  <h3 className={sectionLabelCls}>Company profile</h3>
                  <p className="text-xs text-slate-500">
                    Connect this person to an organization and enrich the account when known.
                  </p>
                </div>
              </div>
              <div className={`${sectionBodyCls} grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5`}>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Company Legal Name</label>
                  <input
                    className={inputCls}
                    value={form.company}
                    onChange={set("company")}
                    placeholder="Global Tech Corp"
                  />
                </div>
                <div>
                  <label className={labelCls}>Country</label>
                  <input
                    className={inputCls}
                    value={form.country}
                    onChange={set("country")}
                    placeholder="India, United States, etc."
                  />
                </div>
                <div>
                  <label className={labelCls}>Employee Strength</label>
                  <select
                    className={inputCls}
                    value={form.employeeStrength}
                    onChange={set("employeeStrength")}
                  >
                    <option value="">Select Scale</option>
                    {EMPLOYEE_STRENGTHS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Region</label>
                  <select className={inputCls} value={form.region} onChange={set("region")}>
                    <option value="">Select region</option>
                    {LEAD_REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Industry Sector</label>
                  <select
                    className={inputCls}
                    value={form.industrySelect}
                    onChange={set("industrySelect")}
                  >
                    <option value="">Select sector (optional)</option>
                    {LEAD_INDUSTRY_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                    <option value={INDUSTRY_OTHER}>Other</option>
                  </select>
                </div>
                {form.industrySelect === INDUSTRY_OTHER && (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Specify industry</label>
                    <input
                      className={inputCls}
                      value={form.industryOther}
                      onChange={set("industryOther")}
                      placeholder="Fintech, Education, etc."
                    />
                  </div>
                )}
                {isEditing && (
                  <>
                    <div>
                      <label className={labelCls}>Hiring / expansion signal</label>
                      <input
                        className={inputCls}
                        value={form.companyInsights.hiringSignal}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            companyInsights: {
                              ...f.companyInsights,
                              hiringSignal: e.target.value,
                            },
                          }))
                        }
                        placeholder="Hiring security team, new compliance push, new product line..."
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Recent trigger event</label>
                      <input
                        className={inputCls}
                        value={form.companyInsights.recentTrigger}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            companyInsights: {
                              ...f.companyInsights,
                              recentTrigger: e.target.value,
                            },
                          }))
                        }
                        placeholder="Funding round, audit deadline, product launch..."
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Next account opportunity</label>
                      <input
                        className={inputCls}
                        value={form.companyInsights.nextOpportunity}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            companyInsights: {
                              ...f.companyInsights,
                              nextOpportunity: e.target.value,
                            },
                          }))
                        }
                        placeholder="Intro to infra lead, renewal in June, cross-sell testing..."
                      />
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className={labelCls}>Shared account notes</label>
                  <textarea
                    className={`${inputCls} h-28 resize-none pt-4`}
                    value={form.companyInsights.accountNotes}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        companyInsights: { ...f.companyInsights, accountNotes: e.target.value },
                      }))
                    }
                    placeholder="Context that should stay visible across everyone from this company."
                  />
                </div>
              </div>
            </div>

            <div id="lead-qualification" className={`order-3 ${sectionCardCls}`}>
              <div className={sectionHeaderCls}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Briefcase size={16} />
                </span>
                <div>
                  <h3 className={sectionLabelCls}>Lead qualification</h3>
                  <p className="text-xs text-slate-500">
                    Capture source and potential deal context. New leads start open at Lead Captured.
                  </p>
                </div>
              </div>
              <div className={`${sectionBodyCls} grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5`}>
                <div>
                  <label className={labelCls}>
                    Discovery Source <span className="text-rose-500">*</span>
                  </label>
                  <select className={inputCls} value={form.source} onChange={set("source")} required>
                    <option value="">Choose a source</option>
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, " ").toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Pipeline State</label>
                  {isEditing ? (
                    <select className={inputCls} value={form.status} onChange={set("status")}>
                      {PIPELINE_LEAD_STATUSES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex h-[42px] items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-indigo-500" />
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        Lead Captured
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Lead Outcome</label>
                  {isEditing ? (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, outcome: "open", lostReason: "" }))}
                        className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          form.outcome === "open"
                            ? "border-indigo-300 bg-indigo-50 text-indigo-700 shadow-sm"
                            : "border-slate-300 bg-white text-slate-600 hover:border-indigo-300 hover:bg-slate-50"
                        }`}
                      >
                        Keep Open
                      </button>
                      <button
                        type="button"
                        disabled={!["Proposal Sent", "Negotiation"].includes(form.status)}
                        title={!["Proposal Sent", "Negotiation"].includes(form.status) ? "A lead cannot be marked as Won unless it is in Proposal Sent or Negotiation stage." : undefined}
                        onClick={() => setForm((f) => ({ ...f, outcome: "won", lostReason: "" }))}
                        className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          form.outcome === "won"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm"
                            : "border-slate-300 bg-white text-slate-600 hover:border-emerald-300 hover:bg-slate-50"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        Mark Won
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, outcome: "lost" }))}
                        className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          form.outcome === "lost"
                            ? "border-rose-300 bg-rose-50 text-rose-700 shadow-sm"
                            : "border-slate-300 bg-white text-slate-600 hover:border-rose-300 hover:bg-slate-50"
                        }`}
                      >
                        Mark Lost
                      </button>
                    </div>
                  ) : (
                    <div className="flex h-[42px] items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700">
                      <CheckCircle2 size={15} className="text-emerald-600" />
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Open
                      </span>
                    </div>
                  )}
                  {isEditing && (
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      {!["Proposal Sent", "Negotiation"].includes(form.status)
                        ? "Marking Won requires the lead to be in Proposal Sent or Negotiation stage. Any stage can be marked Lost."
                        : "Marking Won closes the deal as won. Marking Lost closes the deal as lost."}
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Estimated Closing Date</label>
                  <input
                    className={inputCls}
                    type="date"
                    value={
                      form.closingDate
                        ? new Date(form.closingDate).toISOString().split("T")[0]
                        : ""
                    }
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        closingDate: e.target.value ? new Date(e.target.value).getTime() : 0,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Estimated Deal Value (INR)</label>
                  <input
                    className={inputCls}
                    type="number"
                    value={form.dealValue || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, dealValue: Number(e.target.value) || 0 }))
                    }
                    placeholder="50000"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    {initial.firstName ? "Current Remarks / Updates" : "Initial Remarks"}
                  </label>
                  <textarea
                    className={`${inputCls} h-32 resize-none pt-4`}
                    value={form.latestRemark}
                    onChange={set("latestRemark")}
                    placeholder="Enter strategic notes about this state change..."
                  />
                </div>
                {form.outcome === "lost" && (
                  <div className="col-span-2">
                    <label className={labelCls}>Loss Note *</label>
                    <textarea
                      className={`${inputCls} h-28 resize-none pt-4 border-rose-200 bg-rose-50/40 focus:ring-rose-50 focus:border-rose-500`}
                      value={form.lostReason}
                      onChange={set("lostReason")}
                      placeholder="Why is this lead being marked lost? Add the reason so admin analytics can report it clearly."
                    />
                  </div>
                )}
              </div>
            </div>

            <div id="lead-members" className={`order-4 ${sectionCardCls}`}>
              <div className={`${sectionHeaderCls} flex-col sm:flex-row sm:items-center sm:justify-between`}>
                <div>
                  <h3 className={sectionLabelCls}>
                    <UserPlus2 size={15} className="text-indigo-600" /> Company stakeholders
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Add relevant contacts at this account for future follow-up.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, contacts: [...f.contacts, emptyCompanyContact()] }))
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-indigo-200 bg-white px-3 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50"
                >
                  <Plus size={14} /> Add stakeholder
                </button>
              </div>

              <div className={sectionBodyCls}>
                {form.contacts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-6 py-8 text-center">
                    <Users size={20} className="mx-auto text-slate-400" />
                    <p className="mt-3 text-xs font-medium text-slate-700">No stakeholders added</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Add other relevant contacts linked to this account.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {form.contacts.map((contact, index) => (
                      <div
                        key={contact.id || index}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 sm:p-5"
                      >
                        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                          <p className="text-xs font-semibold text-slate-700">Stakeholder {index + 1}</p>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                contacts: f.contacts.filter(
                                  (_, currentIndex) => currentIndex !== index
                                ),
                              }))
                            }
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <label className={labelCls}>First Name *</label>
                            <input
                              className={inputCls}
                              value={contact.firstName}
                              onChange={(e) => updateContact(index, "firstName", e.target.value)}
                              placeholder="Ananya"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Last Name</label>
                            <input
                              className={inputCls}
                              value={contact.lastName}
                              onChange={(e) => updateContact(index, "lastName", e.target.value)}
                              placeholder="Sharma"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelCls}>Work Email *</label>
                            <input
                              className={inputCls}
                              type="email"
                              value={contact.email}
                              onChange={(e) => updateContact(index, "email", e.target.value)}
                              placeholder="name@company.com"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Designation</label>
                            <input
                              className={inputCls}
                              value={contact.designation}
                              onChange={(e) => updateContact(index, "designation", e.target.value)}
                              placeholder="Security Manager"
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Department</label>
                            <input
                              className={inputCls}
                              value={contact.department}
                              onChange={(e) => updateContact(index, "department", e.target.value)}
                              placeholder="IT, Engineering, Procurement..."
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Member source</label>
                            <input
                              className={inputCls}
                              value={contact.source}
                              onChange={(e) => updateContact(index, "source", e.target.value)}
                              placeholder="Referral, LinkedIn, website, internal intro..."
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Employment stage</label>
                            <select
                              className={inputCls}
                              value={contact.employmentStage}
                              onChange={(e) =>
                                updateContact(index, "employmentStage", e.target.value)
                              }
                            >
                              <option value="">Select stage</option>
                              <option value="current">Current employee</option>
                              <option value="joining_soon">Joining soon</option>
                              <option value="newly_joined">Newly joined</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Calling code</label>
                            <select
                              className={inputCls}
                              value={contact.phoneCountryCode}
                              onChange={(e) =>
                                updateContact(index, "phoneCountryCode", e.target.value)
                              }
                            >
                              <option value="">Select calling code (optional)</option>
                              {PHONE_DIAL_OPTIONS.map((o) => (
                                <option key={o.dial} value={o.dial}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Phone (digits only)</label>
                            <input
                              className={inputCls}
                              inputMode="numeric"
                              value={contact.phone}
                              onChange={(e) =>
                                updateContact(index, "phone", e.target.value.replace(/\D/g, ""))
                              }
                              placeholder="9876543210"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelCls}>Notes for follow-up</label>
                            <textarea
                              className={`${inputCls} h-24 resize-none pt-4`}
                              value={contact.notes}
                              onChange={(e) => updateContact(index, "notes", e.target.value)}
                              placeholder="Why this person matters, when they are joining, or what to mention in follow-up."
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          {formError && (
            <div className="mx-auto max-w-5xl px-5 sm:px-8 pb-4">
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {formError}
              </p>
            </div>
          )}
          <div className="sticky bottom-0 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
            <div className="mx-auto flex max-w-5xl justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : isEditing ? "Save changes" : "Create lead"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
