"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Lead } from "@/app/types";

export function QuickNoteModal({
  lead,
  isSaving,
  onClose,
  onSave,
}: {
  lead: Lead;
  isSaving: boolean;
  onClose: () => void;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const [validationError, setValidationError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedNote = note.trim();
    if (!trimmedNote) {
      setValidationError("Enter a note before saving.");
      return;
    }
    onSave(trimmedNote);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="kanban-note-title" className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="kanban-note-title" className="text-sm font-semibold text-slate-900">Add a note</h2>
            <p className="mt-1 text-xs text-slate-500">For {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ""}</p>
          </div>
          <button type="button" disabled={isSaving} onClick={onClose} aria-label="Close note dialog" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X size={16} /></button>
        </header>
        <form className="space-y-4 p-5" onSubmit={submit}>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Note</span>
            <textarea autoFocus required maxLength={5000} value={note} onChange={(event) => { setNote(event.target.value); setValidationError(""); }} placeholder="Record a customer interaction or useful update." className="min-h-32 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          </label>
          {validationError && <p role="alert" className="text-xs text-rose-700">{validationError}</p>}
          <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" disabled={isSaving} onClick={onClose} className="min-h-9 rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={isSaving} className="min-h-9 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50">{isSaving ? "Saving..." : "Save note"}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
