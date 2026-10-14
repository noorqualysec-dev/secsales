"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Globe2,
  Network,
  Search,
  Users,
} from "lucide-react";
import { useCompanies } from "@/app/hooks/useLeads";
import type { CompanySummary } from "@/app/types";

type CompanyDirectoryProps = {
  detailBasePath: string;
  eyebrow: string;
  title: string;
  description: string;
  globalScope?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

function formatDate(value?: number) {
  if (!value) return "No recent activity";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function sortCompanies(companies: CompanySummary[], sortBy: string) {
  const list = [...companies];

  switch (sortBy) {
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case "members":
      return list.sort((a, b) => b.memberCount - a.memberCount || a.name.localeCompare(b.name));
    case "open":
      return list.sort((a, b) => b.openOpportunities - a.openOpportunities || a.name.localeCompare(b.name));
    case "leads":
      return list.sort((a, b) => b.leadCount - a.leadCount || a.name.localeCompare(b.name));
    case "updated":
    default:
      return list.sort((a, b) => b.lastUpdatedAt - a.lastUpdatedAt || a.name.localeCompare(b.name));
  }
}

export function CompanyDirectory({
  detailBasePath,
  eyebrow,
  title,
  description,
  globalScope = false,
  emptyTitle = "No companies captured yet",
  emptyDescription = "Add leads with a company name and they will appear here automatically.",
}: CompanyDirectoryProps) {
  const { data, isLoading, error } = useCompanies({ globalScope });
  const companies = data?.data ?? [];

  const [query, setQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updated");

  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const industries = Array.from(new Set(companies.map((company) => company.industry).filter(Boolean))).sort();
  const countries = Array.from(new Set(companies.map((company) => company.country).filter(Boolean))).sort();
  const owners = Array.from(
    new Set(companies.flatMap((company) => company.owners.map((owner) => owner.name)).filter(Boolean)),
  ).sort();

  const filteredCompanies = sortCompanies(
    companies.filter((company) => {
      const matchesQuery =
        !deferredQuery ||
        company.name.toLowerCase().includes(deferredQuery) ||
        (company.industry || "").toLowerCase().includes(deferredQuery) ||
        (company.country || "").toLowerCase().includes(deferredQuery) ||
        company.owners.some((owner) => owner.name.toLowerCase().includes(deferredQuery));

      const matchesIndustry = industryFilter === "all" || (company.industry || "Not set") === industryFilter;
      const matchesCountry = countryFilter === "all" || (company.country || "Not set") === countryFilter;
      const matchesOwner = ownerFilter === "all" || company.owners.some((owner) => owner.name === ownerFilter);

      return matchesQuery && matchesIndustry && matchesCountry && matchesOwner;
    }),
    sortBy,
  );

  const totalMembers = companies.reduce((sum, company) => sum + company.memberCount, 0);
  const totalOpenOpportunities = companies.reduce((sum, company) => sum + company.openOpportunities, 0);

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Unable to load company accounts right now.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              <Network size={13} /> {eyebrow}
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
            <p className="mt-1.5 text-sm leading-5 text-slate-600">{description}</p>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50">
            <div className="min-w-0 px-4 py-3">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Companies</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{companies.length}</dd>
            </div>
            <div className="min-w-0 px-4 py-3">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Members</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{totalMembers}</dd>
            </div>
            <div className="min-w-0 px-4 py-3">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Open leads</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{totalOpenOpportunities}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Company directory</h2>
            <p className="mt-1 text-xs text-slate-500">Search accounts, narrow the list, and open a company record.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,2fr)_repeat(4,minmax(135px,1fr))]">
            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Search</span>
              <span className="flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 shadow-sm transition focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                <Search size={15} className="shrink-0 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Company, owner, industry, country"
                  className="min-w-0 w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
                />
              </span>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Industry</span>
              <select
                value={industryFilter}
                onChange={(event) => setIndustryFilter(event.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All industries</option>
                <option value="Not set">Not set</option>
                {industries.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Country</span>
              <select
                value={countryFilter}
                onChange={(event) => setCountryFilter(event.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All countries</option>
                <option value="Not set">Not set</option>
                {countries.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Owner / rep</span>
              <select
                value={ownerFilter}
                onChange={(event) => setOwnerFilter(event.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All reps</option>
                {owners.map((owner) => <option key={owner} value={owner}>{owner}</option>)}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Sort by</span>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="updated">Recent activity</option>
                <option value="name">Company name</option>
                <option value="members">Members</option>
                <option value="open">Open opportunities</option>
                <option value="leads">Lead count</option>
              </select>
            </label>
          </div>
        </div>

        {isLoading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-20 animate-pulse bg-white px-5 py-4">
                <div className="h-full rounded-md bg-slate-100" />
              </div>
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <Building2 size={21} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-800">{emptyTitle}</p>
            <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-2.5 text-xs text-slate-500 sm:px-6">
              <span><span className="font-semibold text-slate-800">{filteredCompanies.length}</span> {filteredCompanies.length === 1 ? "company" : "companies"}</span>
              {filteredCompanies.length !== companies.length && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setIndustryFilter("all");
                    setCountryFilter("all");
                    setOwnerFilter("all");
                  }}
                  className="font-medium text-indigo-700 hover:text-indigo-800"
                >
                  Clear filters
                </button>
              )}
            </div>

            {filteredCompanies.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium text-slate-800">No companies match these filters</p>
                <p className="mt-1 text-xs text-slate-500">Adjust your search or clear filters to see more accounts.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredCompanies.map((company) => (
                  <Link
                    key={company.key}
                    href={`${detailBasePath}/${company.key}`}
                    className="group grid items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1.2fr)_minmax(150px,0.8fr)_auto]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors group-hover:border-indigo-200 group-hover:text-indigo-700">
                          <Building2 size={18} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">{company.name}</p>
                            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                              {company.industry || "Not set"}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Globe2 size={13} />
                              {company.country || "Country not set"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users size={13} />
                              {company.owners.map((owner) => owner.name).join(", ") || "Owner not assigned"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-md border border-slate-200 bg-white">
                      <div className="px-3 py-2">
                        <p className="text-[10px] font-medium text-slate-500">Leads</p>
                        <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{company.leadCount}</p>
                      </div>
                      <div className="px-3 py-2">
                        <p className="text-[10px] font-medium text-slate-500">Members</p>
                        <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{company.memberCount}</p>
                      </div>
                      <div className="px-3 py-2">
                        <p className="text-[10px] font-medium text-slate-500">Open</p>
                        <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{company.openOpportunities}</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-center gap-1 text-xs">
                      <p className="text-[10px] font-medium text-slate-500">Latest activity</p>
                      <p className="font-medium text-slate-800">{formatDate(company.lastUpdatedAt)}</p>
                      <div className="inline-flex items-center gap-1.5 text-slate-500">
                        <Briefcase size={13} />
                        <span>{company.employeeStrength || "Strength not set"}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-indigo-700">
                        View account <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
