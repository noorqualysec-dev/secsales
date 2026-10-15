"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  Mail,
  Phone,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { useCompanyDetails } from "@/app/hooks/useLeads";

type CompanyDetailViewProps = {
  companyKey: string;
  backHref: string;
  backLabel: string;
  leadBasePath?: string;
  globalScope?: boolean;
};

function formatDate(value?: number) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPhone(phone?: string, code?: string) {
  return [code, phone].filter(Boolean).join(" ").trim();
}

export function CompanyDetailView({
  companyKey,
  backHref,
  backLabel,
  leadBasePath = "/leads",
  globalScope = false,
}: CompanyDetailViewProps) {
  const { data, isLoading, error } = useCompanyDetails(companyKey, { globalScope });
  const company = data?.data;

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Unable to load this company right now.
      </div>
    );
  }

  if (isLoading || !company) {
    return (
      <div className="space-y-5">
        <div className="h-9 w-44 animate-pulse rounded-md bg-slate-100" />
        <div className="h-56 animate-pulse rounded-xl bg-slate-100" />
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary"
      >
        <ArrowLeft size={16} /> {backLabel}
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-light px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-primary">
              <Building2 size={14} /> Company Intelligence
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{company.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Use this account view to see every member captured for the company and coordinate follow-ups from one place.
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Leads</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{company.leads.length}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Members</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{company.members.length}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Industry</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{company.industry || "Not set"}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Follow-up signals</p>
            <div className="mt-3 space-y-2">
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Hiring signal</p>
                <p className="mt-1 text-xs text-slate-700">{company.companyInsights?.hiringSignal || "No hiring signal captured yet"}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Recent trigger</p>
                <p className="mt-1 text-xs text-slate-700">{company.companyInsights?.recentTrigger || "No recent trigger added"}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Next opportunity</p>
                <p className="mt-1 text-xs text-slate-700">{company.companyInsights?.nextOpportunity || "Opportunity note not added"}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Company members</h2>
              <p className="mt-1 text-xs text-slate-500">Primary leads and additional contacts known for this company.</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              {company.members.length} members
            </div>
          </div>

          <div className="grid gap-3">
            {company.members.map((member) => (
              <div key={member.contactId} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{member.fullName}</p>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                          member.type === "lead" ? "border-primary/20 bg-primary-light text-primary" : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {member.type === "lead" ? "Primary Lead" : "Company Member"}
                      </span>
                      {member.employmentStage && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                          {member.employmentStage.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {member.designation || "Role not set"} {member.department ? ` · ${member.department}` : ""}
                    </p>
                  </div>

                  <Link
                    href={`${leadBasePath}/${member.leadId}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/30 hover:text-primary"
                  >
                    Open Lead <ArrowLeft className="rotate-180" size={14} />
                  </Link>
                </div>

                <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      <Mail size={12} /> Email
                    </p>
                    <p className="mt-1.5 break-all text-xs text-slate-700">{member.email}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      <Phone size={12} /> Phone
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700">{formatPhone(member.phone, member.phoneCountryCode) || "Not added"}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      <BadgeCheck size={12} /> Source
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700">{member.source || "Not specified"}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      <Calendar size={12} /> Last updated
                    </p>
                    <p className="mt-1.5 text-xs text-slate-700">{formatDate(member.updatedAt)}</p>
                  </div>
                </div>

                {member.notes && (
                  <div className="mt-3 rounded-md border border-amber-200 bg-amber-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-amber-700">
                      <Sparkles size={12} /> Follow-up note
                    </p>
                    <p className="mt-1.5 text-xs leading-5 text-amber-950">{member.notes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-light text-primary">
                <Users size={17} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Opportunities</h2>
                <p className="text-xs text-slate-500">Open a lead to review details and activity.</p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {company.leads.map((lead) => (
                <Link
                  key={lead._id}
                  href={`${leadBasePath}/${lead._id}`}
                  className="block rounded-lg border border-slate-200 p-3 transition hover:border-primary/30 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {lead.firstName} {lead.lastName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{lead.designation || lead.email}</p>
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {lead.status}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-md bg-slate-50 p-2.5">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Owner</p>
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        {typeof lead.assignedTo === "string" ? lead.assignedTo : lead.assignedTo?.name || "Not assigned"}
                      </p>
                    </div>
                    <div className="rounded-md bg-slate-50 p-2.5">
                      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Members on lead</p>
                      <p className="mt-1 text-xs font-medium text-slate-700">{1 + (lead.contacts?.length || 0)}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Account notes</h2>
            <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs leading-5 text-slate-600">
              {company.companyInsights?.accountNotes || "No account notes yet. Edit a lead from this company to capture shared follow-up context."}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-md bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  <UserRound size={12} /> Country
                </p>
                <p className="mt-1.5 text-xs text-slate-700">{company.country || "Not set"}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  <Users size={12} /> Employee strength
                </p>
                <p className="mt-1.5 text-xs text-slate-700">{company.employeeStrength || "Not set"}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
