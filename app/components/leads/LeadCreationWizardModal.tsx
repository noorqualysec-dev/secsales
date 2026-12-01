"use client";

import React, { useState, useEffect } from "react";
import {
  Database,
  Building2,
  User,
  Users,
  Check,
  ChevronRight,
  ChevronLeft,
  Plus,
  Search,
  Sparkles,
  Phone,
  Mail,
  Briefcase,
  Globe2,
  X,
  UserPlus,
} from "lucide-react";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { useCreateLead, useUpdateLead } from "@/app/hooks/useLeads";
import { useCompaniesList, useCreateCompany } from "@/app/hooks/useCompanies";
import { useContactsList, useCreateContact } from "@/app/hooks/useContacts";
import { COUNTRIES, CALLING_CODES } from "@/app/lib/geoData";
import type { Lead, LeadType, Company, Contact } from "@/app/types";

const STAGE_OPTIONS = [
  "New",
  "Discovery Call Scheduled",
  "Requirement Gathering",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const DISCOVERY_SOURCES = [
  "Website",
  "LinkedIn",
  "Referral",
  "Cold Email",
  "Inbound Inquiry",
  "Event / Conference",
  "Partnership",
  "Other",
];

const REGIONS = [
  "North America",
  "Europe",
  "Asia Pacific",
  "Middle East",
  "Latin America",
  "Africa",
  "South Asia",
  "Global",
];

const EMPLOYEE_STRENGTHS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

interface WizardStep {
  number: number;
  id: "details" | "company" | "primaryContact" | "stakeholders";
  title: string;
  subtitle: string;
  icon: typeof Database;
}

const WIZARD_STEPS: WizardStep[] = [
  {
    number: 1,
    id: "details",
    title: "Lead Details",
    subtitle: "Title, classification, pipeline stage & source",
    icon: Database,
  },
  {
    number: 2,
    id: "company",
    title: "Company Info",
    subtitle: "Map or provision associated enterprise",
    icon: Building2,
  },
  {
    number: 3,
    id: "primaryContact",
    title: "Lead Contact",
    subtitle: "Designate main client point of contact",
    icon: User,
  },
  {
    number: 4,
    id: "stakeholders",
    title: "Stakeholders",
    subtitle: "Associated stakeholder contacts & review",
    icon: Users,
  },
];

interface LeadCreationWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
  initialStage?: string;
  onSuccess?: (lead: Lead) => void;
}

export function LeadCreationWizardModal({
  isOpen,
  onClose,
  editingLead,
  initialStage,
  onSuccess,
}: LeadCreationWizardModalProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Lead Details
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [leadType, setLeadType] = useState<LeadType>("InBound");
  const [stage, setStage] = useState("New");
  const [discoverySource, setDiscoverySource] = useState("Website");

  // Step 2: Company Information
  const [companyMode, setCompanyMode] = useState<"existing" | "new">("existing");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyRegion, setNewCompanyRegion] = useState("North America");
  const [newCompanyCountry, setNewCompanyCountry] = useState("");
  const [newCompanyIndustry, setNewCompanyIndustry] = useState("");
  const [newCompanyStrength, setNewCompanyStrength] = useState("11-50");
  const [newCompanyDescription, setNewCompanyDescription] = useState("");

  // Step 3: Primary Contact
  const [contactMode, setContactMode] = useState<"existing" | "new">("existing");
  const [selectedContactId, setSelectedContactId] = useState("");
  const [newContactName, setNewContactName] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactCallingCode, setNewContactCallingCode] = useState("+1");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [newContactDesignation, setNewContactDesignation] = useState("");
  const [newContactDescription, setNewContactDescription] = useState("");

  // Step 4: Associated Stakeholders (Multiple Contact IDs)
  const [selectedStakeholderIds, setSelectedStakeholderIds] = useState<string[]>([]);
  const [stakeholderSearch, setStakeholderSearch] = useState("");
  const [isAddingStakeholder, setIsAddingStakeholder] = useState(false);
  const [newStakeholderName, setNewStakeholderName] = useState("");
  const [newStakeholderEmail, setNewStakeholderEmail] = useState("");
  const [newStakeholderCallingCode, setNewStakeholderCallingCode] = useState("+1");
  const [newStakeholderPhone, setNewStakeholderPhone] = useState("");
  const [newStakeholderDesignation, setNewStakeholderDesignation] = useState("");
  const [newStakeholderDescription, setNewStakeholderDescription] = useState("");
  const [stakeholderNotice, setStakeholderNotice] = useState("");

  // Queries & Mutations
  const { data: companiesData } = useCompaniesList();
  const { data: contactsData } = useContactsList();
  const createLeadMutation = useCreateLead();
  const updateLeadMutation = useUpdateLead();
  const createCompanyMutation = useCreateCompany();
  const createContactMutation = useCreateContact();

  const companies: Company[] = companiesData?.data || [];
  const contacts: Contact[] = contactsData?.data || [];

  // Reset or initialize state when modal opens
  useEffect(() => {
    if (!isOpen) return;

    if (editingLead) {
      setCurrentStep(1);
      setTitle(editingLead.Title || editingLead.title || "");
      setDescription(editingLead.Description || editingLead.description || "");
      setLeadType((editingLead.LeadType || editingLead.leadType || "InBound") as LeadType);
      setStage(editingLead.Stage || editingLead.stage || "New");
      setDiscoverySource(editingLead.DsicoverySource || editingLead.discoverySource || "Website");

      const compId =
        typeof editingLead.LeadCompany === "object" && editingLead.LeadCompany
          ? (editingLead.LeadCompany as Company)._id
          : String(editingLead.LeadCompany || "");
      setSelectedCompanyId(compId);
      setCompanyMode("existing");

      const contactId =
        typeof editingLead.LeadContact === "object" && editingLead.LeadContact
          ? (editingLead.LeadContact as Contact)._id
          : String(editingLead.LeadContact || "");
      setSelectedContactId(contactId);
      setContactMode("existing");

      const stakeholders = Array.isArray(editingLead.AssociatedContacts)
        ? editingLead.AssociatedContacts.map((c) => (typeof c === "object" && c ? (c as Contact)._id : String(c)))
        : [];
      setSelectedStakeholderIds(stakeholders);
      setIsAddingStakeholder(false);
      setStakeholderNotice("");
    } else {
      setCurrentStep(1);
      setTitle("");
      setDescription("");
      setLeadType("InBound");
      setStage(initialStage || "New");
      setDiscoverySource("Website");

      setSelectedCompanyId("");
      setCompanyMode("existing");
      setNewCompanyName("");
      setNewCompanyRegion("North America");
      setNewCompanyCountry("");
      setNewCompanyIndustry("");
      setNewCompanyStrength("11-50");
      setNewCompanyDescription("");

      setSelectedContactId("");
      setContactMode("existing");
      setNewContactName("");
      setNewContactEmail("");
      setNewContactCallingCode("+1");
      setNewContactPhone("");
      setNewContactDesignation("");
      setNewContactDescription("");

      setSelectedStakeholderIds([]);
      setStakeholderSearch("");
      setIsAddingStakeholder(false);
      setNewStakeholderName("");
      setNewStakeholderEmail("");
      setNewStakeholderCallingCode("+1");
      setNewStakeholderPhone("");
      setNewStakeholderDesignation("");
      setNewStakeholderDescription("");
      setStakeholderNotice("");
    }
  }, [isOpen, editingLead]);

  const selectedCompany = companies.find((c) => c._id === selectedCompanyId);
  const selectedPrimaryContact = contacts.find((c) => c._id === selectedContactId);

  // Filter contacts by selected company if applicable
  const companyContacts = selectedCompanyId
    ? contacts.filter((c) => {
        const cCompId =
          typeof c.AssociatedCompany === "object" && c.AssociatedCompany
            ? (c.AssociatedCompany as Company)._id
            : String(c.AssociatedCompany || "");
        return cCompId === selectedCompanyId;
      })
    : [];

  const handleToggleStakeholder = (id: string) => {
    setSelectedStakeholderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateAndAttachStakeholder = async () => {
    if (!newStakeholderName.trim()) return;
    try {
      const res = await createContactMutation.mutateAsync({
        name: newStakeholderName.trim(),
        email: newStakeholderEmail.trim(),
        callingCode: newStakeholderCallingCode.trim(),
        PhoneNumber: newStakeholderPhone.trim(),
        Designation: newStakeholderDesignation.trim(),
        Description: newStakeholderDescription.trim(),
        AssociatedCompany: selectedCompanyId || undefined,
      });

      const created = (res as any)?.data;
      if (created?._id) {
        setSelectedStakeholderIds((prev) => Array.from(new Set([...prev, created._id])));
        setStakeholderNotice(`Successfully added "${created.name}" and linked as stakeholder!`);
        setTimeout(() => setStakeholderNotice(""), 4000);

        setNewStakeholderName("");
        setNewStakeholderEmail("");
        setNewStakeholderCallingCode("+1");
        setNewStakeholderPhone("");
        setNewStakeholderDesignation("");
        setNewStakeholderDescription("");
        setIsAddingStakeholder(false);
      }
    } catch (err: any) {
      console.error("Failed to create stakeholder contact:", err);
    }
  };

  // Step 1 Validation
  const canGoNextFromStep1 = Boolean(title.trim());

  // Step 2 Proceed
  const handleProceedFromStep2 = async () => {
    if (companyMode === "new") {
      if (!newCompanyName.trim()) return;
      const res = await createCompanyMutation.mutateAsync({
        Name: newCompanyName.trim(),
        Reagion: newCompanyRegion,
        Country: newCompanyCountry.trim(),
        Industry: newCompanyIndustry.trim(),
        EmployeeStrength: newCompanyStrength,
        Description: newCompanyDescription.trim(),
      });
      const createdComp = (res as any)?.data;
      if (createdComp?._id) {
        setSelectedCompanyId(createdComp._id);
        setCompanyMode("existing");
      }
    }
    setCurrentStep(3);
  };

  // Step 3 Proceed
  const handleProceedFromStep3 = async () => {
    if (contactMode === "new") {
      if (!newContactName.trim()) return;
      const res = await createContactMutation.mutateAsync({
        name: newContactName.trim(),
        email: newContactEmail.trim(),
        callingCode: newContactCallingCode.trim(),
        PhoneNumber: newContactPhone.trim(),
        Designation: newContactDesignation.trim(),
        Description: newContactDescription.trim(),
        AssociatedCompany: selectedCompanyId || undefined,
      });
      const createdContact = (res as any)?.data;
      if (createdContact?._id) {
        setSelectedContactId(createdContact._id);
        setContactMode("existing");
      }
    }
    setCurrentStep(4);
  };

  // Final Submission
  const handleFinalSubmit = async () => {
    if (!title.trim()) return;

    let finalCompanyId = selectedCompanyId || null;
    let finalContactId = selectedContactId || null;

    // In case user is on step 2 or 3 and hits submit
    if (companyMode === "new" && newCompanyName.trim() && !finalCompanyId) {
      const resComp = await createCompanyMutation.mutateAsync({
        Name: newCompanyName.trim(),
        Reagion: newCompanyRegion,
        Country: newCompanyCountry.trim(),
        Industry: newCompanyIndustry.trim(),
        EmployeeStrength: newCompanyStrength,
        Description: newCompanyDescription.trim(),
      });
      finalCompanyId = (resComp as any)?.data?._id || null;
    }

    if (contactMode === "new" && newContactName.trim() && !finalContactId) {
      const resContact = await createContactMutation.mutateAsync({
        name: newContactName.trim(),
        email: newContactEmail.trim(),
        callingCode: newContactCallingCode.trim(),
        PhoneNumber: newContactPhone.trim(),
        Designation: newContactDesignation.trim(),
        Description: newContactDescription.trim(),
        AssociatedCompany: finalCompanyId || undefined,
      });
      finalContactId = (resContact as any)?.data?._id || null;
    }

    const payload = {
      Title: title.trim(),
      Description: description.trim(),
      LeadType: leadType,
      Stage: stage,
      DsicoverySource: discoverySource,
      LeadCompany: finalCompanyId,
      LeadContact: finalContactId,
      AssociatedContacts: selectedStakeholderIds,
    };

    if (editingLead) {
      const res = await updateLeadMutation.mutateAsync({
        id: editingLead._id,
        data: payload as any,
      });
      if (onSuccess) onSuccess((res as any)?.data);
    } else {
      const res = await createLeadMutation.mutateAsync(payload as any);
      if (onSuccess) onSuccess((res as any)?.data);
    }

    onClose();
  };

  const isSaving =
    createLeadMutation.isPending ||
    updateLeadMutation.isPending ||
    createCompanyMutation.isPending ||
    createContactMutation.isPending;

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      icon={<Database size={18} />}
      title={editingLead ? "Edit Lead & Stakeholders" : "New Lead Creation Workflow"}
      subtitle="4-Step enterprise pipeline onboarding: Lead Details → Company → Primary Contact → Stakeholders"
      footer={
        <div className="flex items-center justify-between w-full">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {currentStep > 1 && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
              >
                <ChevronLeft size={14} /> Back
              </button>
            )}

            {currentStep < 4 ? (
              <button
                type="button"
                disabled={
                  isSaving ||
                  (currentStep === 1 && !canGoNextFromStep1) ||
                  (currentStep === 2 && companyMode === "new" && !newCompanyName.trim()) ||
                  (currentStep === 3 && contactMode === "new" && !newContactName.trim())
                }
                onClick={() => {
                  if (currentStep === 1) setCurrentStep(2);
                  else if (currentStep === 2) handleProceedFromStep2();
                  else if (currentStep === 3) handleProceedFromStep3();
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
              >
                Continue to Step {currentStep + 1} <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving || !title.trim()}
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-7 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
              >
                <Check size={14} />
                {isSaving ? "Saving..." : editingLead ? "Save Changes" : "Complete & Create Lead"}
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Step Progress Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          {WIZARD_STEPS.map((s) => {
            const isActive = currentStep === s.number;
            const isCompleted = currentStep > s.number;
            const StepIcon = s.icon;

            return (
              <button
                key={s.id}
                type="button"
                disabled={isSaving || (s.number > currentStep && !canGoNextFromStep1)}
                onClick={() => setCurrentStep(s.number)}
                className={`flex items-center gap-3 p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                  isActive
                    ? "bg-primary text-white shadow-xs font-bold"
                    : isCompleted
                    ? "bg-primary-light/60 text-primary hover:bg-primary-light font-semibold"
                    : "text-slate-500 hover:bg-slate-50 font-medium"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : isCompleted
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isCompleted ? <Check size={14} /> : s.number}
                </div>
                <div className="min-w-0">
                  <div className="text-xs leading-tight truncate">{s.title}</div>
                  <div
                    className={`text-[10px] leading-tight truncate ${
                      isActive ? "text-white/80" : "text-slate-400"
                    }`}
                  >
                    {s.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* STEP 1: LEAD DETAILS */}
        {currentStep === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-200 pb-3">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Database size={16} className="text-primary" /> Step 1: Lead Details & Pipeline Stage
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Define the high-level opportunity, classification, stage, and acquisition channel.
              </p>
            </div>

            <UniversalModalGrid cols={2} gap="gap-5">
              <UniversalModalField label="Lead Title / Subject" required colSpan="full">
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Acme Corp Cybersecurity Audit & Infrastructure Assessment"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
              </UniversalModalField>

              <UniversalModalField label="Lead Type" required colSpan={1}>
                <select
                  value={leadType}
                  onChange={(e) => setLeadType(e.target.value as LeadType)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                  <option value="InBound">InBound (Inquiry / Web / Referral)</option>
                  <option value="OutBound">OutBound (Prospecting / Cold Outreach)</option>
                </select>
              </UniversalModalField>

              <UniversalModalField label="Pipeline Stage" required colSpan={1}>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                  {STAGE_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </UniversalModalField>

              <UniversalModalField label="Discovery Source" colSpan="full">
                <select
                  value={discoverySource}
                  onChange={(e) => setDiscoverySource(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                  {DISCOVERY_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </UniversalModalField>

              <UniversalModalField label="Description & Key Requirements" colSpan="full">
                <textarea
                  rows={4}
                  placeholder="Client background, key pain points, project timeline, budget expectations..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
                />
              </UniversalModalField>
            </UniversalModalGrid>
          </div>
        )}

        {/* STEP 2: COMPANY INFORMATION */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 size={16} className="text-primary" /> Step 2: Company Information
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Link this lead to an existing organization or onboard a new enterprise profile.
                </p>
              </div>

              {/* Toggle mode */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setCompanyMode("existing")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    companyMode === "existing"
                      ? "bg-white text-slate-800 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Select Existing
                </button>
                <button
                  type="button"
                  onClick={() => setCompanyMode("new")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    companyMode === "new"
                      ? "bg-white text-slate-800 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Plus size={12} className="inline mr-1" /> Create New
                </button>
              </div>
            </div>

            {companyMode === "existing" ? (
              <div className="space-y-4">
                <UniversalModalField label="Select Associated Company" caption="Choose from registered companies">
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  >
                    <option value="">-- No Company Selected --</option>
                    {companies.map((comp) => (
                      <option key={comp._id} value={comp._id}>
                        {comp.Name} {comp.Country ? `(${comp.Country})` : ""} {comp.Industry ? `• ${comp.Industry}` : ""}
                      </option>
                    ))}
                  </select>
                </UniversalModalField>

                {selectedCompany && (
                  <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                        <Building2 size={14} /> {selectedCompany.Name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {selectedCompany.EmployeeStrength || selectedCompany.employeeStrength || "—"} employees
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 pt-1">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Region</span>
                        <span className="font-semibold">{selectedCompany.Reagion || selectedCompany.region || "—"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Country</span>
                        <span className="font-semibold">{selectedCompany.Country || selectedCompany.country || "—"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Industry</span>
                        <span className="font-semibold">{selectedCompany.Industry || selectedCompany.industry || "—"}</span>
                      </div>
                    </div>
                    {(selectedCompany.Description || selectedCompany.description) && (
                      <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60 line-clamp-2">
                        {selectedCompany.Description || selectedCompany.description}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <UniversalModalGrid cols={2} gap="gap-5">
                <UniversalModalField label="Company Name" required colSpan="full">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Stripe Inc."
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Region" colSpan={1}>
                  <select
                    value={newCompanyRegion}
                    onChange={(e) => setNewCompanyRegion(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </UniversalModalField>

                <UniversalModalField label="Country" colSpan={1}>
                  <select
                    value={newCompanyCountry}
                    onChange={(e) => setNewCompanyCountry(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
                  >
                    <option value="">Select Country...</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </UniversalModalField>

                <UniversalModalField label="Industry Vertical" colSpan={1}>
                  <input
                    type="text"
                    placeholder="e.g. SaaS / Cybersecurity"
                    value={newCompanyIndustry}
                    onChange={(e) => setNewCompanyIndustry(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Employee Strength" colSpan={1}>
                  <select
                    value={newCompanyStrength}
                    onChange={(e) => setNewCompanyStrength(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    {EMPLOYEE_STRENGTHS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </UniversalModalField>

                <UniversalModalField label="Company Description & Overview" colSpan="full">
                  <textarea
                    rows={3}
                    placeholder="Corporate background, key products, enterprise operations..."
                    value={newCompanyDescription}
                    onChange={(e) => setNewCompanyDescription(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                  />
                </UniversalModalField>
              </UniversalModalGrid>
            )}
          </div>
        )}

        {/* STEP 3: LEAD CONTACT (PRIMARY) */}
        {currentStep === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <User size={16} className="text-primary" /> Step 3: Primary Lead Contact Person
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select or create the primary contact representative handling this account.
                </p>
              </div>

              {/* Toggle mode */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setContactMode("existing")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    contactMode === "existing"
                      ? "bg-white text-slate-800 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Select Existing
                </button>
                <button
                  type="button"
                  onClick={() => setContactMode("new")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    contactMode === "new"
                      ? "bg-white text-slate-800 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Plus size={12} className="inline mr-1" /> Add New Contact
                </button>
              </div>
            </div>

            {contactMode === "existing" ? (
              <div className="space-y-4">
                <UniversalModalField label="Primary Contact Person" caption="Linked directly as LeadContact">
                  <select
                    value={selectedContactId}
                    onChange={(e) => setSelectedContactId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  >
                    <option value="">-- No Primary Contact Selected --</option>
                    {/* Show company contacts first if company is selected */}
                    {companyContacts.length > 0 && (
                      <optgroup label={`Contacts at ${selectedCompany?.Name || "Selected Company"}`}>
                        {companyContacts.map((c) => (
                          <option key={c._id} value={c._id}>
                            ★ {c.name} {c.Designation ? `(${c.Designation})` : ""} {c.email ? `• ${c.email}` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="All Contacts">
                      {contacts.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} {c.Designation ? `(${c.Designation})` : ""} {c.email ? `• ${c.email}` : ""}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </UniversalModalField>

                {selectedPrimaryContact && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                        <User size={15} className="text-primary" /> {selectedPrimaryContact.name}
                      </div>
                      {selectedPrimaryContact.Designation && (
                        <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          {selectedPrimaryContact.Designation}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">{selectedPrimaryContact.email || "No email"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone size={13} className="text-slate-400 shrink-0" />
                        <span>
                          {selectedPrimaryContact.callingCode && `${selectedPrimaryContact.callingCode} `}
                          {selectedPrimaryContact.PhoneNumber || selectedPrimaryContact.phone || "No phone"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <UniversalModalGrid cols={2} gap="gap-5">
                <UniversalModalField label="Contact Full Name" required colSpan={1}>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Email Address" colSpan={1}>
                  <input
                    type="email"
                    placeholder="sarah.jenkins@company.com"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Calling Code" colSpan={1}>
                  <select
                    value={newContactCallingCode}
                    onChange={(e) => setNewContactCallingCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
                  >
                    {CALLING_CODES.map((item) => (
                      <option key={`${item.code}-${item.country}`} value={item.code}>
                        {item.flag} {item.code} ({item.country})
                      </option>
                    ))}
                  </select>
                </UniversalModalField>

                <UniversalModalField label="Phone Number" colSpan={1}>
                  <input
                    type="text"
                    placeholder="4155552671"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Designation / Job Title" colSpan="full">
                  <input
                    type="text"
                    placeholder="e.g. Chief Information Security Officer (CISO)"
                    value={newContactDesignation}
                    onChange={(e) => setNewContactDesignation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 outline-none"
                  />
                </UniversalModalField>

                <UniversalModalField label="Notes & Preferences" colSpan="full">
                  <textarea
                    rows={2}
                    placeholder="Preferred contact method, executive availability..."
                    value={newContactDescription}
                    onChange={(e) => setNewContactDescription(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 outline-none resize-none"
                  />
                </UniversalModalField>
              </UniversalModalGrid>
            )}
          </div>
        )}

        {/* STEP 4: ASSOCIATED STAKEHOLDER CONTACTS & REVIEW */}
        {currentStep === 4 && (
          <div className="space-y-5 animate-fade-in">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users size={16} className="text-primary" /> Step 4: Associated Stakeholder Contacts & Deal Summary
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attach secondary stakeholders, decision makers, and technical evaluators involved in this lead.
                </p>
              </div>

              {/* Action Buttons: Toggle Add New Contact + Select All from Company */}
              <div className="flex items-center gap-2 flex-wrap">
                {companyContacts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const companyContactIds = companyContacts
                        .filter((c) => c._id !== selectedContactId)
                        .map((c) => c._id);
                      setSelectedStakeholderIds((prev) => Array.from(new Set([...prev, ...companyContactIds])));
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold text-primary bg-primary-light hover:bg-primary/20 rounded-lg transition"
                  >
                    + Select All ({companyContacts.length}) from Company
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAddingStakeholder(!isAddingStakeholder)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs ${
                    isAddingStakeholder
                      ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
                      : "bg-primary text-white hover:bg-primary-hover"
                  }`}
                >
                  {isAddingStakeholder ? (
                    <>
                      <X size={13} /> Cancel New Contact
                    </>
                  ) : (
                    <>
                      <UserPlus size={13} /> Add New Contact
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Success Notice if contact added */}
            {stakeholderNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-200/90 text-emerald-800 text-xs rounded-xl font-medium flex items-center gap-2 animate-fade-in">
                <Check size={14} className="text-emerald-600 shrink-0" />
                {stakeholderNotice}
              </div>
            )}

            {/* Quick-Add New Contact Subform */}
            {isAddingStakeholder && (
              <div className="p-4 bg-slate-50/90 border border-primary/20 rounded-2xl shadow-xs space-y-3.5 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <UserPlus size={15} className="text-primary" />
                    <span className="text-xs font-bold text-slate-800">Add New Contact as Stakeholder</span>
                  </div>
                  {selectedCompany && (
                    <span className="text-[10px] font-bold text-primary bg-primary-light px-2 py-0.5 rounded-md border border-primary/20">
                      Linking to: {selectedCompany.Name}
                    </span>
                  )}
                </div>

                <UniversalModalGrid cols={2} gap="gap-3">
                  <UniversalModalField label="Contact Full Name" required colSpan={1}>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Morgan"
                      value={newStakeholderName}
                      onChange={(e) => setNewStakeholderName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                  </UniversalModalField>

                  <UniversalModalField label="Email Address" colSpan={1}>
                    <input
                      type="email"
                      placeholder="alex.morgan@company.com"
                      value={newStakeholderEmail}
                      onChange={(e) => setNewStakeholderEmail(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                  </UniversalModalField>

                  <UniversalModalField label="Calling Code" colSpan={1}>
                    <select
                      value={newStakeholderCallingCode}
                      onChange={(e) => setNewStakeholderCallingCode(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
                    >
                      {CALLING_CODES.map((item) => (
                        <option key={`stakeholder-${item.code}-${item.country}`} value={item.code}>
                          {item.flag} {item.code} ({item.country})
                        </option>
                      ))}
                    </select>
                  </UniversalModalField>

                  <UniversalModalField label="Phone Number" colSpan={1}>
                    <input
                      type="text"
                      placeholder="4155551234"
                      value={newStakeholderPhone}
                      onChange={(e) => setNewStakeholderPhone(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 outline-none"
                    />
                  </UniversalModalField>

                  <UniversalModalField label="Designation / Role" colSpan={1}>
                    <input
                      type="text"
                      placeholder="e.g. VP of Infrastructure / Legal Counsel"
                      value={newStakeholderDesignation}
                      onChange={(e) => setNewStakeholderDesignation(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 outline-none"
                    />
                  </UniversalModalField>

                  <UniversalModalField label="Notes & Background" colSpan={1}>
                    <input
                      type="text"
                      placeholder="Key decision maker, technical evaluator..."
                      value={newStakeholderDescription}
                      onChange={(e) => setNewStakeholderDescription(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 outline-none"
                    />
                  </UniversalModalField>
                </UniversalModalGrid>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setIsAddingStakeholder(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!newStakeholderName.trim() || createContactMutation.isPending}
                    onClick={handleCreateAndAttachStakeholder}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-2xs flex items-center gap-1.5 transition"
                  >
                    {createContactMutation.isPending ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Plus size={13} />
                    )}
                    Save & Attach Stakeholder
                  </button>
                </div>
              </div>
            )}

            {/* Selected Stakeholders Chip Tags */}
            {selectedStakeholderIds.length > 0 && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Attached Stakeholders ({selectedStakeholderIds.length}):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedStakeholderIds.map((id) => {
                    const c = contacts.find((item) => item._id === id);
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-2xs text-xs font-medium text-slate-800"
                      >
                        <User size={11} className="text-primary" />
                        <span className="font-bold">{c?.name || "Contact"}</span>
                        {c?.Designation && (
                          <span className="text-[10px] text-slate-400 font-normal">({c.Designation})</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleStakeholder(id)}
                          className="hover:text-rose-500 transition ml-0.5"
                          title="Remove stakeholder"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stakeholder Multi-select picker list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Select Associated Stakeholders ({selectedStakeholderIds.length} selected)
                </label>
                <div className="relative w-56">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search contacts..."
                    value={stakeholderSearch}
                    onChange={(e) => setStakeholderSearch(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50/50 custom-scrollbar">
                {contacts
                  .filter((c) => {
                    if (c._id === selectedContactId) return false; // Exclude primary contact
                    if (!stakeholderSearch.trim()) return true;
                    const q = stakeholderSearch.toLowerCase();
                    return (
                      c.name.toLowerCase().includes(q) ||
                      c.email?.toLowerCase().includes(q) ||
                      c.Designation?.toLowerCase().includes(q)
                    );
                  })
                  .map((c) => {
                    const isSelected = selectedStakeholderIds.includes(c._id);
                    const cCompId =
                      typeof c.AssociatedCompany === "object" && c.AssociatedCompany
                        ? (c.AssociatedCompany as Company)._id
                        : String(c.AssociatedCompany || "");
                    const isCompanyContact = selectedCompanyId && cCompId === selectedCompanyId;

                    return (
                      <label
                        key={c._id}
                        className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-primary-light border-primary/30 text-primary"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleStakeholder(c._id)}
                          className="rounded text-primary focus:ring-primary cursor-pointer"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate flex items-center gap-1.5">
                            <span>{c.name}</span>
                            {isCompanyContact && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                ★ Company
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {c.Designation || c.email || "Stakeholder"}
                          </div>
                        </div>
                      </label>
                    );
                  })}
              </div>
            </div>

            {/* Comprehensive Deal Summary Review Card */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-500" /> Pipeline Onboarding Summary
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-light text-primary">
                  {leadType} • {stage}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">Lead Title</span>
                  <span className="font-bold text-slate-800 block truncate">{title || "Untitled Deal"}</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">Company</span>
                  <span className="font-bold text-slate-800 block truncate">
                    {companyMode === "new"
                      ? newCompanyName || "New Enterprise"
                      : selectedCompany?.Name || "Unassigned"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">Primary Contact</span>
                  <span className="font-bold text-slate-800 block truncate">
                    {contactMode === "new"
                      ? newContactName || "New Contact"
                      : selectedPrimaryContact?.name || "Unassigned"}
                  </span>
                </div>
              </div>

              {selectedStakeholderIds.length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Stakeholders:</span>
                  {selectedStakeholderIds.map((id) => {
                    const c = contacts.find((item) => item._id === id);
                    return (
                      <span
                        key={id}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold border border-slate-200"
                      >
                        {c?.name || "Contact"}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </UniversalModal>
  );
}
