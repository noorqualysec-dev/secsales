"use client";

import { useState, type FormEvent } from "react";
import { StickyNote } from "lucide-react";
import {
  UniversalModal,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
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

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all outline-none resize-y min-h-32";

  return (
    <UniversalModal
      isOpen={true}
      onClose={onClose}
      size="md"
      isSubmitting={isSaving}
      icon={<StickyNote size={18} />}
      title="Add Note"
      subtitle={`For ${lead.firstName} ${lead.lastName || ""}${lead.company ? ` · ${lead.company}` : ""}`}
      footer={
        <>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="quick-note-form"
            disabled={isSaving || !note.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50 shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            {isSaving ? "Saving..." : "Save Note"}
          </button>
        </>
      }
    >
      <form id="quick-note-form" onSubmit={submit} className="space-y-4">
        <UniversalModalField
          label="Internal Note"
          required
          caption="Saved to lead activity timeline"
          error={validationError}
        >
          <textarea
            autoFocus
            required
            maxLength={5000}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setValidationError("");
            }}
            placeholder="Record a customer interaction, key discussion points, or next steps."
            className={inputClass}
          />
        </UniversalModalField>
      </form>
    </UniversalModal>
  );
}
