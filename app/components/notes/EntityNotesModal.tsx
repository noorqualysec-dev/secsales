"use client";

import React, { useState } from "react";
import { useNotes, useCreateNote, useDeleteNote } from "@/app/hooks/useNotes";
import { StickyNote, Plus, Trash2, Calendar, User, Clock, AlertCircle } from "lucide-react";
import { UniversalModal } from "@/app/core/modal/UniversalModal";
import type { Note } from "@/app/types";

interface EntityNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: "tasks" | "calls" | "meetings" | "company" | "leads" | "contacts" | "proposal";
  entityId: string;
  entityTitle: string;
}

export function EntityNotesModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityTitle,
}: EntityNotesModalProps) {
  const { data, isLoading } = useNotes({ type: entityType, id: entityId, enabled: isOpen });
  const createNote = useCreateNote();
  const deleteNote = useDeleteNote();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");

  const notes: Note[] = data?.data ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !description.trim()) return;
    setError("");

    try {
      await createNote.mutateAsync({
        Title: title.trim() || "Quick Note",
        Description: description.trim(),
        Type: entityType,
        Id: entityId,
      });
      setTitle("");
      setDescription("");
      setIsAdding(false);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to create note");
    }
  };

  const handleDelete = async (noteId: string) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      await deleteNote.mutateAsync(noteId);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete note");
    }
  };

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      icon={<StickyNote size={18} />}
      title={`Notes · ${entityTitle}`}
      subtitle={`Manage attached notes for this ${
        entityType === "company"
          ? "company"
          : entityType === "leads"
          ? "lead"
          : entityType === "contacts"
          ? "contact"
          : entityType === "tasks"
          ? "task"
          : entityType === "calls"
          ? "call"
          : entityType === "meetings"
          ? "meeting"
          : "proposal"
      }`}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4">
        {/* Add Note Button / Form Toggle */}
        {!isAdding ? (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 transition-colors text-xs font-bold cursor-pointer"
          >
            <Plus size={15} /> Add New Note
          </button>
        ) : (
          <form onSubmit={handleCreate} className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                <StickyNote size={13} /> New Note Entry
              </span>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <input
              type="text"
              placeholder="Note Title (e.g., Client Follow-up Summary)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />

            <textarea
              required
              rows={3}
              placeholder="Note details, observations, action items..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />

            {error && (
              <p className="text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle size={12} /> {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createNote.isPending || !description.trim()}
                className="px-4 py-1.5 rounded-lg bg-primary text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition cursor-pointer shadow-2xs"
              >
                {createNote.isPending ? "Saving..." : "Save Note"}
              </button>
            </div>
          </form>
        )}

        {/* Existing Notes List */}
        <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading attached notes...</div>
          ) : notes.length === 0 ? (
            <div className="py-8 text-center rounded-xl border border-slate-100 bg-slate-50/50">
              <StickyNote size={24} className="mx-auto text-slate-300 mb-1" />
              <p className="text-xs font-semibold text-slate-600">No notes attached yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Click &quot;Add New Note&quot; above to record observations</p>
            </div>
          ) : (
            notes.map((note) => {
              const creator = typeof note.createdBy === "object" ? note.createdBy?.name : "User";
              return (
                <div
                  key={note._id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:border-slate-300 transition-all group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 leading-snug">
                      {note.Title || note.title || "Untitled Note"}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleDelete(note._id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity p-1 cursor-pointer"
                      title="Delete note"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 mt-1 whitespace-pre-wrap leading-relaxed">
                    {note.Description || note.description}
                  </p>
                  <div className="flex items-center gap-3 mt-2.5 text-[10px] text-slate-400 border-t border-slate-100 pt-2">
                    <span className="flex items-center gap-1">
                      <User size={11} /> {creator}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {new Date(note.createdAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </UniversalModal>
  );
}
