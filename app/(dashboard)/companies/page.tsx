"use client";

import React, { useState } from "react";
import {
  Building2,
  Plus,
  Search,
  Pencil,
  Trash2,
  Globe2,
  Briefcase,
  Users,
  X,
  FileText,
  StickyNote,
} from "lucide-react";
import {
  useCompaniesList,
  useCreateCompany,
  useUpdateCompany,
  useDeleteCompany,
} from "@/app/hooks/useCompanies";
import { Button } from "@/app/components/ui";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { COUNTRIES } from "@/app/lib/geoData";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Company } from "@/app/types";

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

interface CompanyFormData {
  Name: string;
  Reagion: string;
  Country: string;
  Industry: string;
  EmployeeStrength: string;
  Description: string;
}

const emptyCompanyForm: CompanyFormData = {
  Name: "",
  Reagion: "North America",
  Country: "",
  Industry: "",
  EmployeeStrength: "11-50",
  Description: "",
};

export default function CompaniesPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [formData, setFormData] = useState<CompanyFormData>(emptyCompanyForm);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notesTarget, setNotesTarget] = useState<Company | null>(null);

  const { data: companiesData, isLoading } = useCompaniesList(search);
  const createMutation = useCreateCompany();
  const updateMutation = useUpdateCompany();
  const deleteMutation = useDeleteCompany();

  const companies = companiesData?.data || [];

  const handleOpenCreate = () => {
    setEditingCompany(null);
    setFormData(emptyCompanyForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (comp: Company) => {
    setEditingCompany(comp);
    setFormData({
      Name: comp.Name || comp.name || "",
      Reagion: comp.Reagion || comp.region || "North America",
      Country: comp.Country || comp.country || "",
      Industry: comp.Industry || comp.industry || "",
      EmployeeStrength: comp.EmployeeStrength || comp.employeeStrength || "11-50",
      Description: comp.Description || comp.description || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.Name.trim()) return;

    if (editingCompany) {
      await updateMutation.mutateAsync({
        id: editingCompany._id,
        data: formData,
      });
    } else {
      await createMutation.mutateAsync(formData);
    }
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setDeleteConfirmId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Company Accounts</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track organizations, regional domains, employee count, and industry vertical.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={handleOpenCreate} className="gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Add Company
        </Button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by company name, country, industry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* Companies Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : companies.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-800">No companies found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search ? "No companies match your search." : "Add companies to organize your client accounts and relationships."}
          </p>
          {!search && (
            <Button variant="outline" size="sm" onClick={handleOpenCreate} className="gap-1.5 mt-2">
              <Plus className="w-4 h-4" /> Add Company
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Region & Country</th>
                  <th className="py-3 px-4">Industry</th>
                  <th className="py-3 px-4">Strength</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((comp) => (
                  <tr key={comp._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                        {comp.Name || comp.name}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Globe2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{comp.Reagion || comp.region || "—"}</span>
                        {(comp.Country || comp.country) && (
                          <span className="text-slate-400">({comp.Country || comp.country})</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {comp.Industry || comp.industry || "—"}
                    </td>
                    <td className="py-3 px-4">
                      {comp.EmployeeStrength || comp.employeeStrength ? (
                        <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-700">
                          {comp.EmployeeStrength || comp.employeeStrength} emp
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                      {comp.Description || comp.description || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNotesTarget(comp)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                          title="Attach or View Company Notes"
                        >
                          <StickyNote className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(comp)}
                          className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          title="Edit Company"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(comp._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Delete Company"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <UniversalModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        size="xl"
        icon={<Building2 size={18} />}
        title={editingCompany ? "Edit Company Record" : "Add New Company"}
        subtitle="Configure company details, operating region, industry vertical, and workforce size."
        footer={
          <>
            <button
              type="button"
              disabled={createMutation.isPending || updateMutation.isPending}
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="company-modal-form"
              disabled={createMutation.isPending || updateMutation.isPending || !formData.Name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving..."
                : editingCompany
                ? "Save Changes"
                : "Create Company"}
            </button>
          </>
        }
      >
        <form id="company-modal-form" onSubmit={handleSubmit} className="space-y-4">
          <UniversalModalGrid cols={2} gap="gap-5">
            {/* Name */}
            <UniversalModalField label="Company Name" required colSpan="full">
              <input
                type="text"
                required
                placeholder="e.g. Acme Innovations Inc."
                value={formData.Name}
                onChange={(e) => setFormData({ ...formData, Name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Region */}
            <UniversalModalField label="Region" colSpan={1}>
              <select
                value={formData.Reagion}
                onChange={(e) => setFormData({ ...formData, Reagion: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </UniversalModalField>

            {/* Country */}
            <UniversalModalField label="Country" colSpan={1}>
              <select
                value={formData.Country}
                onChange={(e) => setFormData({ ...formData, Country: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none cursor-pointer"
              >
                <option value="">Select Country...</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </UniversalModalField>

            {/* Industry */}
            <UniversalModalField label="Industry Vertical" colSpan={1}>
              <input
                type="text"
                placeholder="e.g. Fintech, Healthcare, SaaS"
                value={formData.Industry}
                onChange={(e) => setFormData({ ...formData, Industry: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Employee Strength */}
            <UniversalModalField label="Employee Strength" colSpan={1}>
              <select
                value={formData.EmployeeStrength}
                onChange={(e) => setFormData({ ...formData, EmployeeStrength: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                {EMPLOYEE_STRENGTHS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </UniversalModalField>

            {/* Description */}
            <UniversalModalField label="Description & Notes" colSpan="full">
              <textarea
                rows={4}
                placeholder="Company background, services, notes, strategic partnerships..."
                value={formData.Description}
                onChange={(e) => setFormData({ ...formData, Description: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
              />
            </UniversalModalField>
          </UniversalModalGrid>
        </form>
      </UniversalModal>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-2xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-semibold text-slate-900">Delete Company?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete this company? The record will be soft-deleted.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDeleteConfirmId(null)}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={() => handleDelete(deleteConfirmId)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Company Notes Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="company"
          entityId={notesTarget._id}
          entityTitle={notesTarget.Name || notesTarget.name || "Company"}
        />
      )}
    </div>
  );
}
