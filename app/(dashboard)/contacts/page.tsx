"use client";

import React, { useState } from "react";
import {
  Users2,
  Plus,
  Search,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Briefcase,
  Building2,
  X,
  FileText,
  StickyNote,
} from "lucide-react";
import {
  useContactsList,
  useCreateContact,
  useUpdateContact,
  useDeleteContact,
} from "@/app/hooks/useContacts";
import { useCompaniesList } from "@/app/hooks/useCompanies";
import { Button, Badge } from "@/app/components/ui";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { CALLING_CODES } from "@/app/lib/geoData";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Contact, Company } from "@/app/types";

interface ContactFormData {
  name: string;
  email: string;
  callingCode: string;
  PhoneNumber: string;
  Designation: string;
  Description: string;
  AssociatedCompany: string;
}

const emptyContactForm: ContactFormData = {
  name: "",
  email: "",
  callingCode: "+1",
  PhoneNumber: "",
  Designation: "",
  Description: "",
  AssociatedCompany: "",
};

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [formData, setFormData] = useState<ContactFormData>(emptyContactForm);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notesTarget, setNotesTarget] = useState<Contact | null>(null);

  const { data: contactsData, isLoading } = useContactsList({ search });
  const { data: companiesData } = useCompaniesList();
  const createMutation = useCreateContact();
  const updateMutation = useUpdateContact();
  const deleteMutation = useDeleteContact();

  const contacts = contactsData?.data || [];
  const companies = companiesData?.data || [];

  const handleOpenCreate = () => {
    setEditingContact(null);
    setFormData(emptyContactForm);
    setModalOpen(true);
  };

  const handleOpenEdit = (contact: Contact) => {
    setEditingContact(contact);
    const compId =
      typeof contact.AssociatedCompany === "object" && contact.AssociatedCompany
        ? (contact.AssociatedCompany as Company)._id
        : String(contact.AssociatedCompany || "");

    setFormData({
      name: contact.name || "",
      email: contact.email || "",
      callingCode: contact.callingCode || "+1",
      PhoneNumber: contact.PhoneNumber || contact.phone || "",
      Designation: contact.Designation || contact.designation || "",
      Description: contact.Description || contact.description || "",
      AssociatedCompany: compId,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingContact) {
      await updateMutation.mutateAsync({
        id: editingContact._id,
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
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Contacts Directory</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage your client contacts, phone numbers, and company designations.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={handleOpenCreate} className="gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Add Contact
        </Button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone, designation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* Contacts List / Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : contacts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <Users2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-800">No contacts found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search ? "No contacts match your query." : "Start building your contacts directory to associate with leads."}
          </p>
          {!search && (
            <Button variant="outline" size="sm" onClick={handleOpenCreate} className="gap-1.5 mt-2">
              <Plus className="w-4 h-4" /> Add First Contact
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Name & Designation</th>
                  <th className="py-3 px-4">Associated Company</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contacts.map((contact) => (
                  <tr key={contact._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{contact.name}</div>
                      {(contact.Designation || contact.designation) && (
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Briefcase className="w-3 h-3" /> {contact.Designation || contact.designation}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {contact.AssociatedCompany ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {typeof contact.AssociatedCompany === "object"
                            ? (contact.AssociatedCompany as Company).Name
                            : "Linked"}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {contact.email ? (
                        <a href={`mailto:${contact.email}`} className="text-primary hover:underline flex items-center gap-1.5 text-xs">
                          <Mail className="w-3.5 h-3.5" /> {contact.email}
                        </a>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {contact.PhoneNumber || contact.phone ? (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {contact.callingCode && `${contact.callingCode} `}
                            {contact.PhoneNumber || contact.phone}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                      {contact.Description || contact.description || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNotesTarget(contact)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                          title="Attach or View Contact Notes"
                        >
                          <StickyNote className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(contact)}
                          className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          title="Edit Contact"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(contact._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Delete Contact"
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
        icon={<Users2 size={18} />}
        title={editingContact ? "Edit Contact" : "Add New Contact"}
        subtitle="Manage contact coordinates, company designation, and background notes."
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
              form="contact-modal-form"
              disabled={createMutation.isPending || updateMutation.isPending || !formData.name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
            >
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingContact ? "Save Changes" : "Create Contact"}
            </button>
          </>
        }
      >
        <form id="contact-modal-form" onSubmit={handleSubmit} className="space-y-4">
          <UniversalModalGrid cols={2} gap="gap-5">
            {/* Full Name */}
            <UniversalModalField label="Full Name" required colSpan={1}>
              <input
                type="text"
                required
                placeholder="e.g. John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Email Address */}
            <UniversalModalField label="Email Address" colSpan={1}>
              <input
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Calling Code & Phone Number */}
            <UniversalModalField label="Calling Code" colSpan={1}>
              <select
                value={formData.callingCode}
                onChange={(e) => setFormData({ ...formData, callingCode: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none cursor-pointer"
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
                placeholder="9876543210"
                value={formData.PhoneNumber}
                onChange={(e) => setFormData({ ...formData, PhoneNumber: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Designation */}
            <UniversalModalField label="Designation / Title" colSpan={1}>
              <input
                type="text"
                placeholder="e.g. Chief Technology Officer / VP of Sales"
                value={formData.Designation}
                onChange={(e) => setFormData({ ...formData, Designation: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Associated Company */}
            <UniversalModalField label="Associated Company" caption="Linked organization" colSpan={1}>
              <select
                value={formData.AssociatedCompany}
                onChange={(e) => setFormData({ ...formData, AssociatedCompany: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">No Company Linked</option>
                {companies.map((comp) => (
                  <option key={comp._id} value={comp._id}>
                    {comp.Name} {comp.Country ? `(${comp.Country})` : ""}
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Description */}
            <UniversalModalField label="Description & Notes" colSpan="full">
              <textarea
                rows={3}
                placeholder="Additional contact details, preferences, communication channels..."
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
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-2xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-semibold text-slate-900">Delete Contact?</h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to remove this contact? This will soft-delete the record according to system audit policy.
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
      {/* Contact Notes Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="contacts"
          entityId={notesTarget._id}
          entityTitle={notesTarget.name || "Contact"}
        />
      )}
    </div>
  );
}
