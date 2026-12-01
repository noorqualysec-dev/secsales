"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileCheck,
  Building2,
  DollarSign,
  FileText,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  StickyNote,
  Trash2,
  Edit2,
  Sparkles,
} from "lucide-react";
import {
  useProposal,
  useUpdateProposal,
  useDeleteProposal,
} from "@/app/hooks/useProposals";
import { useLeads } from "@/app/hooks/useLeads";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Proposal, ProposalScope, ProposalStatus } from "@/app/types";

export default function ProposalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const proposalId = params.id;

  const { data: proposalData, isLoading, error } = useProposal(proposalId);
  const updateProposal = useUpdateProposal();
  const deleteProposal = useDeleteProposal();
  const { data: leadsData } = useLeads();

  const [notesOpen, setNotesOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const proposal: Proposal | undefined = proposalData?.data;
  const leads = leadsData?.data ?? [];

  const [editForm, setEditForm] = useState({
    Value: 0,
    Curency: "USD",
    Scope: "Open" as ProposalScope,
    "Terms&Conditions": "",
    Status: "Active" as ProposalStatus,
  });

  const startEdit = () => {
    if (!proposal) return;
    setEditForm({
      Value: proposal.Value || proposal.value || 0,
      Curency: proposal.Curency || proposal.currency || "USD",
      Scope: (proposal.Scope || proposal.scope || "Open") as any,
      "Terms&Conditions": proposal["Terms&Conditions"] || proposal.termsAndConditions || "",
      Status: (proposal.Status || proposal.status || "Active") as any,
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal) return;
    try {
      await updateProposal.mutateAsync({
        id: proposal._id,
        data: editForm,
      });
      setIsEditing(false);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update proposal");
    }
  };

  const handleDelete = async () => {
    if (!proposal) return;
    if (!window.confirm("Are you sure you want to delete this proposal?")) return;
    try {
      await deleteProposal.mutateAsync(proposal._id);
      router.push("/proposals");
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete proposal");
    }
  };

  const handleScopeChange = async (newScope: string) => {
    if (!proposal) return;
    try {
      await updateProposal.mutateAsync({
        id: proposal._id,
        data: { Scope: newScope as any },
      });
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update scope");
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!proposal) return;
    try {
      await updateProposal.mutateAsync({
        id: proposal._id,
        data: { Status: newStatus as any },
      });
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-5 pb-10">
        <div className="h-12 w-80 rounded-xl bg-slate-200" />
        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <div className="h-96 rounded-xl bg-slate-100" />
          <div className="h-96 rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !proposal) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <FileText size={22} />
        </span>
        <h1 className="mt-4 text-base font-semibold text-slate-900">
          {error ? "Could not load proposal" : "Proposal not found"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          This record may have been soft-deleted or you do not have permission.
        </p>
        <Link
          href="/proposals"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={13} /> Return to proposals list
        </Link>
      </div>
    );
  }

  const rawLead = proposal.AssociatedLeads;
  const lead = typeof rawLead === "object" ? rawLead : leads.find((l) => l._id === rawLead);
  const currentScope = proposal.Scope || proposal.scope || "Open";
  const currentStatus = proposal.Status || proposal.status || "Active";
  const currency = proposal.Curency || proposal.currency || "USD";
  const val = proposal.Value || proposal.value || 0;
  const terms = proposal["Terms&Conditions"] || proposal.termsAndConditions || "";

  return (
    <div className="space-y-5 animate-fade-in pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/proposals"
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-2xs"
            title="Back to proposals"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Commercial Proposal
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  currentScope === "Won"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : currentScope === "Lost"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                Scope: {currentScope}
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">
              {currency} {Number(val).toLocaleString()}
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
              Cancel Edit
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="p-2 text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition cursor-pointer"
            title="Delete Proposal"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Commercial Contract Terms */}
        <div className="lg:col-span-8 space-y-4">
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="p-5 rounded-xl border border-primary/20 bg-white shadow-2xs space-y-4">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                Edit Proposal Terms
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Value</label>
                  <input
                    type="number"
                    value={editForm.Value}
                    onChange={(e) => setEditForm({ ...editForm, Value: Number(e.target.value) })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Currency</label>
                  <input
                    type="text"
                    value={editForm.Curency}
                    onChange={(e) => setEditForm({ ...editForm, Curency: e.target.value })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Scope</label>
                  <select
                    value={editForm.Scope}
                    onChange={(e) => setEditForm({ ...editForm, Scope: e.target.value as any })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="Won">Won</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Status</label>
                  <select
                    value={editForm.Status}
                    onChange={(e) => setEditForm({ ...editForm, Status: e.target.value as any })}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    <option value="Active">Active</option>
                    <option value="Negotiated">Negotiated</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Terms &amp; Conditions</label>
                <textarea
                  rows={6}
                  value={editForm["Terms&Conditions"]}
                  onChange={(e) => setEditForm({ ...editForm, "Terms&Conditions": e.target.value })}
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
                  disabled={updateProposal.isPending}
                  className="px-5 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-2xs"
                >
                  {updateProposal.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} className="text-primary" /> Contractual Terms &amp; Scope
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  Status: <strong className="text-slate-800">{currentStatus}</strong>
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Terms &amp; Conditions
                </span>
                <div className="mt-2 p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                  {terms || "No custom terms or conditions specified for this proposal."}
                </div>
              </div>

              {/* Scope & Status Direct Controls */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Update Scope
                  </span>
                  <select
                    value={currentScope}
                    onChange={(e) => handleScopeChange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="Open">Open</option>
                    <option value="Won">Won</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Update Status
                  </span>
                  <select
                    value={currentStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="Active">Active</option>
                    <option value="Negotiated">Negotiated</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Associated Lead & Audit Info */}
        <div className="lg:col-span-4 space-y-4">
          {/* Associated Lead Card */}
          <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Building2 size={14} className="text-primary" /> Associated Lead
            </h3>

            {lead ? (
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-slate-900">{lead.Title || lead.title}</h4>
                <p className="text-[11px] text-slate-500 line-clamp-2">
                  {lead.Description || lead.description || "No description."}
                </p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Stage: <strong className="text-slate-700">{lead.Stage || lead.stage}</strong>
                  </span>
                  <Link
                    href={`/leads/${lead._id}`}
                    className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-0.5"
                  >
                    Lead View &rarr;
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-slate-400">
                No lead linked to this proposal.
              </div>
            )}
          </div>

          {/* Audit Metadata */}
          <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2 text-xs">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Clock size={14} className="text-primary" /> Audit Record
            </h3>

            <div className="space-y-1.5 text-slate-600 text-[11px] pt-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Created:</span>
                <span className="font-medium text-slate-800">
                  {new Date(proposal.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Updated:</span>
                <span className="font-medium text-slate-800">
                  {new Date(proposal.updatedAt).toLocaleString()}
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
        entityType="proposal"
        entityId={proposal._id}
        entityTitle={`Proposal (${currency} ${Number(val).toLocaleString()})`}
      />
    </div>
  );
}
