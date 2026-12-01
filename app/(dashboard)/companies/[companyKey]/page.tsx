"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Globe2,
  Briefcase,
  Users,
  Calendar,
  Clock,
  StickyNote,
  Trash2,
  Edit2,
  FileText,
} from "lucide-react";
import { useCompanyById, useUpdateCompany, useDeleteCompany } from "@/app/hooks/useCompanies";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Company } from "@/app/types";

export default function CompanyDetailPage() {
  const params = useParams<{ companyKey: string }>();
  const router = useRouter();
  const companyId = params.companyKey;

  const { data: companyData, isLoading, error } = useCompanyById(companyId);
  const updateCompany = useUpdateCompany();
  const deleteCompany = useDeleteCompany();

  const [notesOpen, setNotesOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const company: Company | undefined = companyData?.data;

  const [editForm, setEditForm] = useState({
    Name: "",
    Reagion: "",
    Country: "",
    Industry: "",
    EmployeeStrength: "",
    Description: "",
  });

  const startEdit = () => {
    if (!company) return;
    setEditForm({
      Name: company.Name || company.name || "",
      Reagion: company.Reagion || company.region || "",
      Country: company.Country || company.country || "",
      Industry: company.Industry || company.industry || "",
      EmployeeStrength: company.EmployeeStrength || company.employeeStrength || "",
      Description: company.Description || company.description || "",
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    try {
      await updateCompany.mutateAsync({
        id: company._id,
        data: editForm,
      });
      setIsEditing(false);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update company");
    }
  };

  const handleDelete = async () => {
    if (!company) return;
    if (!window.confirm(`Delete company "${company.Name || company.name}"?`)) return;
    try {
      await deleteCompany.mutateAsync(company._id);
      router.push("/companies");
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete company");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-5 pb-10">
        <div className="h-12 w-80 rounded-xl bg-slate-200" />
        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <div className="h-80 rounded-xl bg-slate-100" />
          <div className="h-80 rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Building2 size={22} />
        </span>
        <h1 className="mt-4 text-base font-semibold text-slate-900">
          {error ? "Could not load company" : "Company not found"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          This record may have been soft-deleted or you do not have permission.
        </p>
        <Link
          href="/companies"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={13} /> Return to companies list
        </Link>
      </div>
    );
  }

  const name = company.Name || company.name;
  const region = company.Reagion || company.region;
  const country = company.Country || company.country;
  const industry = company.Industry || company.industry;
  const strength = company.EmployeeStrength || company.employeeStrength;
  const description = company.Description || company.description;

  return (
    <div className="space-y-5 animate-fade-in pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/companies"
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-2xs"
            title="Back to companies"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Company Profile
              </span>
              {industry && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {industry}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">
              {name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotesOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <StickyNote size={14} className="text-primary" /> Notes
          </button>
          {!isEditing ? (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-primary text-white hover:bg-primary-hover transition shadow-2xs cursor-pointer"
            >
              <Edit2 size={13} /> Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="p-2 text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition cursor-pointer"
            title="Delete Company"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Organization Details */}
        <div className="lg:col-span-8 space-y-4">
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="p-5 rounded-xl border border-primary/20 bg-white shadow-2xs space-y-4">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                Edit Company Profile
              </h3>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Company Name</label>
                <input
                  type="text"
                  required
                  value={editForm.Name}
                  onChange={(e) => setEditForm({ ...editForm, Name: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Region</label>
                  <input
                    type="text"
                    value={editForm.Reagion}
                    onChange={(e) => setEditForm({ ...editForm, Reagion: e.target.value })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Country</label>
                  <input
                    type="text"
                    value={editForm.Country}
                    onChange={(e) => setEditForm({ ...editForm, Country: e.target.value })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Industry</label>
                  <input
                    type="text"
                    value={editForm.Industry}
                    onChange={(e) => setEditForm({ ...editForm, Industry: e.target.value })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Employee Strength</label>
                  <input
                    type="text"
                    value={editForm.EmployeeStrength}
                    onChange={(e) => setEditForm({ ...editForm, EmployeeStrength: e.target.value })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Description</label>
                <textarea
                  rows={4}
                  value={editForm.Description}
                  onChange={(e) => setEditForm({ ...editForm, Description: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateCompany.isPending}
                  className="px-5 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-2xs"
                >
                  {updateCompany.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 size={14} className="text-primary" /> Organization Overview
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Description &amp; Background
                  </span>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed font-medium">
                    {description || "No description recorded for this enterprise."}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                  <div className="p-3 rounded-lg bg-slate-50/70 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Region</span>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{region || "—"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50/70 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Country</span>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{country || "—"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50/70 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Industry</span>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{industry || "—"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50/70 border border-slate-200/80">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Employees</span>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{strength || "—"}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Audit Metadata */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2 text-xs">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Clock size={14} className="text-primary" /> Audit Record
            </h3>

            <div className="space-y-1.5 text-slate-600 text-[11px] pt-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Created:</span>
                <span className="font-medium text-slate-800">
                  {new Date(company.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Updated:</span>
                <span className="font-medium text-slate-800">
                  {new Date(company.updatedAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className="font-medium text-emerald-700">Active Record</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notes Modal */}
      <EntityNotesModal
        isOpen={notesOpen}
        onClose={() => setNotesOpen(false)}
        entityType="company"
        entityId={company._id}
        entityTitle={name || "Company"}
      />
    </div>
  );
}
