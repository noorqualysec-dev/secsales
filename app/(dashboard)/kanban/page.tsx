"use client";

import {
  DndContext,
  DragOverlay,
  type CollisionDetection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  defaultDropAnimationSideEffects,
  DragStartEvent,
  DragEndEvent,
  DropAnimation,
  pointerWithin,
  closestCenter,
} from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { snapCenterToCursor } from "@dnd-kit/modifiers";
import { useLeads, useUpdateLead } from "@/app/hooks/useLeads";
import { useCreateTask, useScheduleMeeting } from "@/app/hooks/useProductivity";
import { useProposals } from "@/app/hooks/useProposals";
import { ProposalStageModal } from "@/app/components/kanban/ProposalStageModal";
import { NegotiationStageModal } from "@/app/components/kanban/NegotiationStageModal";
import { QuickNoteModal } from "@/app/components/kanban/QuickNoteModal";
import type { Lead, LeadOutcome, Proposal, TaskPriority } from "@/app/types";
import {
  PIPELINE_LEAD_STATUSES,
  getLeadBoardColumn,
  getLeadOutcome,
  getLeadStage,
  type PipelineLeadStatus,
} from "@/app/lib/leadStatus";
import { useState, useMemo, memo } from "react";
import {
  LayoutDashboard,
  Search,
  Mail,
  Calendar,
  Eye,
  Phone,
  UserRound,
  ClipboardList,
  FileText,
  CalendarPlus,
  StickyNote,
  X,
} from "lucide-react";
import Link from "next/link";

const BOARD_COLUMNS = [...PIPELINE_LEAD_STATUSES, "Won", "Lost"] as const;
type BoardColumn = (typeof BOARD_COLUMNS)[number];
type MeetingForm = { title: string; from: string; to: string };
type QuickTaskForm = { subject: string; dueDate: string; priority: TaskPriority };
const EMPTY_LEADS: Lead[] = [];
const EMPTY_PROPOSALS: Proposal[] = [];

type StageAction = {
  lead: Lead;
  stage: PipelineLeadStatus;
  action: "meeting" | "task";
};

function getProposalLeadId(proposal: Proposal): string {
  const lead = proposal.leadId ?? proposal.lead;
  return typeof lead === "string" ? lead : lead?._id ?? "";
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: unknown }).response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = (response as { data?: unknown }).data;
      if (typeof data === "object" && data !== null) {
        if ("message" in data && typeof (data as { message?: unknown }).message === "string") {
          return (data as { message: string }).message;
        }
        if ("error" in data && typeof (data as { error?: unknown }).error === "string") {
          return (data as { error: string }).error;
        }
      }
    }
  }
  return error instanceof Error ? error.message : "The action could not be completed.";
}

const STAGE_COLORS: Record<string, string> = {
  "Lead Captured": "bg-slate-500",
  "Discovery Call Scheduled": "bg-blue-500",
  "Requirement Gathering": "bg-indigo-500",
  "Proposal Sent": "bg-amber-500",
  "Negotiation": "bg-orange-500",
  "Won": "bg-emerald-500",
  "Lost": "bg-rose-500"
};

function applyBoardColumn(lead: Lead, column: BoardColumn): Lead {
  if (column === "Won") {
    return { ...lead, outcome: "won" };
  }
  if (column === "Lost") {
    return { ...lead, outcome: "lost" };
  }
  return { ...lead, status: column as PipelineLeadStatus, outcome: "open" };
}

const dropAnimation: DropAnimation = {
  duration: 180,
  easing: "ease",
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: "0.5",
      },
    },
  }),
};

const kanbanCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args);
};

// --- Sub-components (Memoized for Performance) ---

const KanbanCardContent = memo(({
  lead,
  isOverlay,
  isDragging = false,
  onScheduleMeeting,
  onCreateTask,
  onCreateNote,
}: {
  lead: Lead;
  isOverlay?: boolean;
  isDragging?: boolean;
  onScheduleMeeting?: (lead: Lead) => void;
  onCreateTask?: (lead: Lead) => void;
  onCreateNote?: (lead: Lead) => void;
}) => {
  const column = getLeadBoardColumn(lead) as BoardColumn;
  const leadName = `${lead.firstName} ${lead.lastName ?? ""}`.trim();
  const ownerName = typeof lead.assignedTo === "object" && lead.assignedTo ? lead.assignedTo.name : "Unassigned";
  const isProposalStage = ["Proposal Preparation", "Proposal Sent", "Negotiation"].includes(column);

  const cardContent = (
    <article
      role="group"
      aria-label={`Lead card: ${leadName}, ${column}`}
      className={`group relative w-full rounded-lg border bg-white p-4 shadow-sm transition-[border-color,box-shadow] ${
        isDragging ? "border-indigo-300 opacity-30" : "border-slate-200 hover:border-indigo-200 hover:shadow-md"
      } ${isOverlay ? "w-[300px] border-indigo-400 shadow-xl ring-2 ring-indigo-200" : ""}`}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <Link
          href={`/leads/${lead._id}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="flex min-w-0 items-center gap-2.5"
          aria-label={`Open ${leadName} lead details`}
        >
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold text-white ${STAGE_COLORS[column]}`}>
            {lead.firstName?.[0] || "L"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">{leadName || "Unnamed lead"}</span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">{lead.company || "Company not set"}</span>
          </span>
        </Link>
        {!isOverlay && (
          <Link
            href={`/leads/${lead._id}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            aria-label={`View ${leadName} details`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Eye size={15} />
          </Link>
        )}
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">{column}</span>
          {lead.dealValue !== undefined && lead.dealValue > 0 && (
            <span className="truncate text-xs font-semibold tabular-nums text-slate-800">₹{lead.dealValue.toLocaleString("en-IN")}</span>
          )}
        </div>
        <div className="space-y-1.5 text-xs text-slate-600">
          <p className="flex min-w-0 items-center gap-2"><Mail size={13} className="shrink-0 text-slate-400" /><span className="truncate">{lead.email}</span></p>
          {lead.phone && <p className="flex min-w-0 items-center gap-2"><Phone size={13} className="shrink-0 text-slate-400" /><span className="truncate">{lead.phoneCountryCode ? `${lead.phoneCountryCode} ` : ""}{lead.phone}</span></p>}
          <p className="flex min-w-0 items-center gap-2"><UserRound size={13} className="shrink-0 text-slate-400" /><span className="truncate">{ownerName}</span></p>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Calendar size={12} />{new Date(lead.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
          <span className="truncate capitalize">{lead.source.replaceAll("_", " ")}</span>
        </div>
        {!isOverlay && (
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); onScheduleMeeting?.(lead); }}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            ><CalendarPlus size={13} /> Meeting</button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); onCreateTask?.(lead); }}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            ><ClipboardList size={13} /> Task</button>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); onCreateNote?.(lead); }}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            ><StickyNote size={13} /> Note</button>
            {isProposalStage && (
              <Link
                href={`/leads/${lead._id}#proposal-history`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
              ><FileText size={13} /> Proposal</Link>
            )}
          </div>
        )}
      </div>
    </article>
  );

  return cardContent;
});
KanbanCardContent.displayName = "KanbanCardContent";

const KanbanCard = memo(({
  lead,
  onScheduleMeeting,
  onCreateTask,
  onCreateNote,
}: {
  lead: Lead;
  onScheduleMeeting: (lead: Lead) => void;
  onCreateTask: (lead: Lead) => void;
  onCreateNote: (lead: Lead) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead._id,
    data: { type: "Lead", lead },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: isDragging ? undefined : CSS.Translate.toString(transform) }}
      {...attributes}
      {...listeners}
      className="touch-none cursor-grab active:cursor-grabbing"
    >
      <KanbanCardContent lead={lead} isDragging={isDragging} onScheduleMeeting={onScheduleMeeting} onCreateTask={onCreateTask} onCreateNote={onCreateNote} />
    </div>
  );
});
KanbanCard.displayName = "KanbanCard";

const KanbanColumn = memo(({ 
  stage, 
  leads, 
  onScheduleMeeting,
  onCreateTask,
  onCreateNote,
}: { 
  stage: BoardColumn; 
  leads: Lead[]; 
  onScheduleMeeting: (lead: Lead) => void;
  onCreateTask: (lead: Lead) => void;
  onCreateNote: (lead: Lead) => void;
}) => {
  const isOutcomeColumn = stage === "Won" || stage === "Lost";
  const { setNodeRef } = useDroppable({ id: stage });

  return (
    <section ref={setNodeRef} className="flex max-h-[calc(100vh-260px)] min-h-[480px] w-[320px] shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100/70">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${STAGE_COLORS[stage]}`} />
          <h2 className="truncate text-xs font-semibold text-slate-800">{stage}</h2>
        </div>
        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">
          {leads.length}
        </span>
      </div>

      <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 transition-colors ${isOutcomeColumn ? "bg-slate-100/50" : ""}`}>
          <div className="min-h-[450px] space-y-2.5">
            {leads.map((lead) => (
              <KanbanCard key={lead._id} lead={lead} onScheduleMeeting={onScheduleMeeting} onCreateTask={onCreateTask} onCreateNote={onCreateNote} />
            ))}
            {leads.length === 0 && <p className="rounded-md border border-dashed border-slate-300 bg-white/60 px-3 py-5 text-center text-xs text-slate-500">Drop a lead here</p>}
          </div>
      </div>
    </section>
  );
});
KanbanColumn.displayName = "KanbanColumn";


function MeetingModal({ lead, onSave, onClose, isSaving, stageTransition, onSkip, errorMessage }: {
  lead: Lead; 
  onSave: (data: MeetingForm) => void; 
  onClose: () => void; 
  isSaving: boolean;
  stageTransition?: PipelineLeadStatus;
  onSkip?: () => void;
  errorMessage?: string;
}) {
  const [form, setForm] = useState(() => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
    const fromStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const toDate = new Date(now.getTime() + 30 * 60000);
    const toStr = new Date(toDate.getTime() - toDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    return {
      title: `Discovery Call w/ ${lead.firstName} ${lead.lastName ?? ""}`.trim(),
      from: fromStr,
      to: toStr,
    };
  });
  const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all outline-none";

  return (
    <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-[120] flex items-center justify-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving) onClose(); }}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md animate-scale-in p-6 sm:p-7 border border-slate-100">
        <div className="border-b border-slate-100 pb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">SCHEDULE INTERACTION</h3>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {stageTransition ? `Suggested meeting for moving lead to ${stageTransition} (not mandatory).` : `For ${lead.firstName} ${lead.lastName ?? ""}`.trim()}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={isSaving} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-700 transition"><X size={18} /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="space-y-4 pt-5">
           <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">INTERACTION TITLE *</label>
              <input className={inputCls} value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
           </div>
           <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">STARTS AT</label>
                <input className={inputCls} type="datetime-local" value={form.from} onChange={e => setForm({...form, from: e.target.value})} required />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">ENDS AT</label>
                <input className={inputCls} type="datetime-local" min={form.from || undefined} value={form.to} onChange={e => setForm({...form, to: e.target.value})} required />
              </div>
           </div>
           {errorMessage && (
             <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
               {errorMessage}
             </p>
           )}
           <div className="space-y-2 pt-2">
             <button type="submit" disabled={isSaving} className="w-full py-3.5 bg-emerald-600 hover:bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-500/10 disabled:opacity-50 flex items-center justify-center gap-1.5">
                {isSaving ? "Locking Schedule..." : stageTransition ? "SCHEDULE AND MOVE STAGE" : "CONFIRM SCHEDULE"}
             </button>
             {onSkip && (
               <button type="button" onClick={onSkip} disabled={isSaving} className="w-full py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center">
                  SKIP & MOVE STAGE ONLY
               </button>
             )}
           </div>
        </form>
      </div>
    </div>
  );
}

function QuickTaskModal({
  lead,
  onSave,
  onClose,
  isSaving,
  stageTransition,
  onSkip,
  errorMessage,
}: {
  lead: Lead;
  onSave: (form: QuickTaskForm) => void;
  onClose: () => void;
  isSaving: boolean;
  stageTransition?: PipelineLeadStatus;
  onSkip?: () => void;
  errorMessage?: string;
}) {
  const [subject, setSubject] = useState(`Follow up with ${lead.firstName} ${lead.lastName ?? ""}`.trim());
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all outline-none";

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="quick-task-title" className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white p-6 sm:p-7 shadow-2xl animate-scale-in">
        <header className="border-b border-slate-100 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="quick-task-title" className="text-sm font-black uppercase tracking-wider text-slate-900">CREATE TASK</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">{stageTransition ? `Suggested task for moving lead to ${stageTransition} (not mandatory).` : `For ${lead.firstName} ${lead.lastName ?? ""}`.trim()}</p>
            </div>
            <button type="button" onClick={onClose} disabled={isSaving} aria-label="Close task dialog" className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition"><X size={18} /></button>
          </div>
        </header>
        <form className="space-y-4 pt-5" onSubmit={(event) => { event.preventDefault(); onSave({ subject, dueDate, priority }); }}>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">TASK TITLE *</label>
            <input className={inputCls} required value={subject} onChange={(event) => setSubject(event.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">DUE DATE *</label>
              <input className={inputCls} type="date" required value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">PRIORITY</label>
              <select className={inputCls} value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
            </div>
          </div>
          {errorMessage && (
            <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
              {errorMessage}
            </p>
          )}
          <div className="space-y-2 pt-2">
            <button type="submit" disabled={isSaving} className="w-full py-3.5 bg-emerald-600 hover:bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-500/10 disabled:opacity-50 flex items-center justify-center gap-1.5">
              {isSaving ? "Adding task..." : stageTransition ? "CREATE TASK AND MOVE STAGE" : "CREATE TASK"}
            </button>
            {onSkip && (
              <button type="button" onClick={onSkip} disabled={isSaving} className="w-full py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center">
                SKIP & MOVE STAGE ONLY
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function OutcomeModal({
  lead,
  onSave,
  onClose,
  isSaving,
}: {
  lead: Lead;
  onSave: (payload: { status: PipelineLeadStatus; outcome: LeadOutcome; lostReason?: string; latestRemark?: string }) => void;
  onClose: () => void;
  isSaving: boolean;
}) {
  const [status, setStatus] = useState<PipelineLeadStatus>(getLeadStage(lead));
  const [outcome, setOutcome] = useState<LeadOutcome>(getLeadOutcome(lead));
  const [latestRemark, setLatestRemark] = useState("");
  const [lostReason, setLostReason] = useState(lead.lostReason ?? "");
  const [error, setError] = useState("");
  const inputCls = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all";

  const submit = () => {
    setError("");
    if (outcome === "won" && !["Proposal Sent", "Negotiation"].includes(status)) {
      setError("A lead cannot be marked as Won unless it is in the Proposal Sent or Negotiation stage.");
      return;
    }
    if (outcome === "lost" && !lostReason.trim()) {
      setError("Please add a loss note before marking this lead as lost.");
      return;
    }
    onSave({
      status,
      outcome,
      lostReason: outcome === "lost" ? lostReason.trim() : undefined,
      latestRemark: latestRemark.trim() || (outcome === "lost" ? lostReason.trim() : undefined),
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg animate-scale-in">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Quick Lead Update</h3>
            <p className="mt-1 text-xs font-bold text-slate-400">{lead.firstName} {lead.lastName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl transition"><X size={18} /></button>
        </div>
        <div className="p-8 space-y-5">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Pipeline Stage</label>
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PipelineLeadStatus)}>
              {PIPELINE_LEAD_STATUSES.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Outcome</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "open", label: "Open", cls: "border-indigo-500 bg-indigo-50 text-indigo-700" },
                { key: "won", label: "Won", cls: "border-emerald-500 bg-emerald-50 text-emerald-700" },
                { key: "lost", label: "Lost", cls: "border-rose-500 bg-rose-50 text-rose-700" },
              ].map((item) => {
                const isWonDisabled = item.key === "won" && !["Proposal Sent", "Negotiation"].includes(status);
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={isWonDisabled}
                    title={isWonDisabled ? "A lead cannot be marked as Won unless it is in Proposal Sent or Negotiation stage." : undefined}
                    onClick={() => setOutcome(item.key as LeadOutcome)}
                    className={`rounded-2xl border px-3 py-3 text-[11px] font-black uppercase tracking-widest transition ${
                      outcome === item.key ? item.cls : "border-slate-200 text-slate-500 hover:border-slate-300"
                    } ${isWonDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {!["Proposal Sent", "Negotiation"].includes(status) && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                A lead can only be marked as Won if in Proposal Sent or Negotiation stage.
              </p>
            )}
          </div>
          {outcome === "lost" && (
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Loss Note *</label>
              <textarea
                className={`${inputCls} min-h-28 resize-none border-rose-200 bg-rose-50/40 focus:ring-rose-50 focus:border-rose-500`}
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Why did this lead get lost?"
              />
            </div>
          )}
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Update Note</label>
            <textarea
              className={`${inputCls} min-h-24 resize-none`}
              value={latestRemark}
              onChange={(e) => setLatestRemark(e.target.value)}
              placeholder="Optional note for the timeline."
            />
          </div>
          {error && <p className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-600">{error}</p>}
          <button type="button" onClick={submit} disabled={isSaving} className="w-full py-4 bg-indigo-600 hover:bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-500/10 disabled:opacity-50">
            {isSaving ? "Saving..." : "Save Update"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Main Page Component ---

export default function KanbanPage() {
  const { data: leadsData, isLoading } = useLeads();
  const { data: proposalsData, isLoading: isProposalsLoading, error: proposalsError } = useProposals();
  const updateLead = useUpdateLead();
  const scheduleMeeting = useScheduleMeeting();
  const createTask = useCreateTask();

  const [search, setSearch] = useState("");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [schedulingLead, setSchedulingLead] = useState<Lead | null>(null);
  const [taskLead, setTaskLead] = useState<Lead | null>(null);
  const [noteLead, setNoteLead] = useState<Lead | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [stageAction, setStageAction] = useState<StageAction | null>(null);
  const [proposalLead, setProposalLead] = useState<Lead | null>(null);
  const [negotiation, setNegotiation] = useState<{ lead: Lead; proposal: Proposal } | null>(null);
  const [stageActionError, setStageActionError] = useState("");

  // Local state for immediate UI feedback during drag
  const [localLeads, setLocalLeads] = useState<Lead[] | null>(null);
  const boardLeads = localLeads ?? leadsData?.data ?? EMPTY_LEADS;
  const proposals = proposalsData?.data ?? EMPTY_PROPOSALS;

  const moveLeadToStage = (lead: Lead, stage: PipelineLeadStatus) => {
    setLocalLeads((leadsData?.data ?? EMPTY_LEADS).map((item) =>
      item._id === lead._id ? applyBoardColumn(item, stage) : item
    ));
    updateLead.mutate(
      { id: lead._id, data: { status: stage, outcome: "open" } },
      { onSettled: () => setLocalLeads(null) }
    );
  };

  const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
      useSensor(KeyboardSensor)
  );

  const columns = useMemo(() => {
    const cols: Record<string, Lead[]> = {};
    BOARD_COLUMNS.forEach(s => cols[s] = []);
    
    boardLeads.filter(l => 
      `${l.firstName} ${l.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      l.company?.toLowerCase().includes(search.toLowerCase())
    ).forEach(l => {
      const column = getLeadBoardColumn(l) as BoardColumn;
      if (cols[column]) cols[column].push(l);
    });
    
    return cols;
  }, [boardLeads, search]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const lead = boardLeads.find(l => l._id === active.id);
    if (lead) setActiveLead(lead);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveLead(null);
    const { active, over } = event;
    const originalLead = boardLeads.find((lead) => lead._id === active.id);
    if (!over || !originalLead) {
      setLocalLeads(null);
      return;
    }

    let finalColumn: BoardColumn | undefined;
    if (over.data.current?.type === "Lead") {
      const overLead = boardLeads.find((lead) => lead._id === over.id);
      if (overLead) finalColumn = getLeadBoardColumn(overLead) as BoardColumn;
    } else {
      const overId = String(over.id);
      if (BOARD_COLUMNS.includes(overId as BoardColumn)) finalColumn = overId as BoardColumn;
    }

    if (!finalColumn) {
      setLocalLeads(null);
      return;
    }

    const originalColumn = getLeadBoardColumn(originalLead) as BoardColumn;
    if (finalColumn === "Won") {
      setLocalLeads(null);
      const stage = getLeadStage(originalLead);
      if (stage !== "Proposal Sent" && stage !== "Negotiation") {
        setStageActionError("A lead cannot be marked as Won unless it is in the Proposal Sent or Negotiation stage.");
        return;
      }
      setEditingLead(originalLead);
      return;
    }
    if (finalColumn === "Lost") {
      setLocalLeads(null);
      setEditingLead(originalLead);
      return;
    }

    if (originalColumn === finalColumn) {
      setLocalLeads(null);
      return;
    }

    setStageActionError("");
    if ((finalColumn === "Proposal Sent" || finalColumn === "Negotiation") && proposalsError) {
      setStageActionError(proposalsError instanceof Error ? `Unable to verify the lead's proposal: ${proposalsError.message}` : "Unable to verify the lead's proposal. Please try again.");
      setLocalLeads(null);
      return;
    }
    if (finalColumn === "Discovery Call Scheduled") {
      setStageAction({ lead: originalLead, stage: finalColumn, action: "meeting" });
      return;
    }
    if (finalColumn === "Requirement Gathering") {
      setStageAction({ lead: originalLead, stage: finalColumn, action: "task" });
      return;
    }
    const proposal = proposals.find((item) => getProposalLeadId(item) === originalLead._id);
    if (finalColumn === "Proposal Sent") {
      if (isProposalsLoading) {
        setStageActionError("Proposal history is still loading. Please try moving the lead again.");
        setLocalLeads(null);
        return;
      }
      if (!proposal) {
        setProposalLead(originalLead);
        return;
      }
      if (proposal.status === "Won" || (proposal.status as string) === "Accepted") {
        setStageActionError("This proposal has already been accepted and cannot be sent again.");
        return;
      }
      moveLeadToStage(originalLead, finalColumn);
      return;
    }
    if (finalColumn === "Negotiation") {
      if (isProposalsLoading) {
        setStageActionError("Proposal history is still loading. Please try moving the lead again.");
        setLocalLeads(null);
        return;
      }
      if (!proposal) {
        setStageActionError("A proposal is required before moving a lead into Negotiation.");
        setLocalLeads(null);
        return;
      }
      setNegotiation({ lead: originalLead, proposal });
      return;
    }
    moveLeadToStage(originalLead, finalColumn);
  };

  const handleDragCancel = () => {
    setActiveLead(null);
    setLocalLeads(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-[10px] font-black text-slate-400 tracking-[0.2em] animate-pulse uppercase">Activating Performance Engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col gap-4 overflow-hidden p-4 animate-fade-in-up sm:p-5">
      {schedulingLead && (
        <MeetingModal
          lead={schedulingLead}
          isSaving={scheduleMeeting.isPending}
          errorMessage={stageActionError}
          onClose={() => { setSchedulingLead(null); setStageActionError(""); }}
          onSave={(form) => {
            const startTime = new Date(form.from).getTime();
            const endTime = new Date(form.to).getTime();
            if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) return;
            setStageActionError("");
            scheduleMeeting.mutate(
              { leadId: schedulingLead._id, subject: form.title, startTime, endTime },
              {
                onSuccess: () => { setSchedulingLead(null); setStageActionError(""); },
                onError: (err) => setStageActionError(getErrorMessage(err)),
              }
            );
          }}
        />
      )}
      {taskLead && (
        <QuickTaskModal
          lead={taskLead}
          isSaving={createTask.isPending}
          errorMessage={stageActionError}
          onClose={() => { setTaskLead(null); setStageActionError(""); }}
          onSave={(form) => {
            let dueDate = form.dueDate ? new Date(`${form.dueDate}T00:00:00`).getTime() : NaN;
            if (!Number.isFinite(dueDate)) {
              const d = new Date();
              d.setHours(23, 59, 59, 999);
              dueDate = d.getTime();
            }
            setStageActionError("");
            createTask.mutate(
              { leadId: taskLead._id, subject: form.subject.trim(), dueDate, priority: form.priority },
              {
                onSuccess: () => { setTaskLead(null); setStageActionError(""); },
                onError: (err) => setStageActionError(getErrorMessage(err)),
              }
            );
          }}
        />
      )}
      {noteLead && (
        <QuickNoteModal
          lead={noteLead}
          isSaving={updateLead.isPending}
          onClose={() => setNoteLead(null)}
          onSave={(note) => updateLead.mutate(
            { id: noteLead._id, data: { latestRemark: note } },
            { onSuccess: () => setNoteLead(null) }
          )}
        />
      )}
      {stageAction?.action === "meeting" && (
        <MeetingModal
          lead={stageAction.lead}
          stageTransition={stageAction.stage}
          isSaving={scheduleMeeting.isPending}
          errorMessage={stageActionError}
          onClose={() => { setStageAction(null); setStageActionError(""); }}
          onSkip={() => {
            moveLeadToStage(stageAction.lead, stageAction.stage);
            setStageAction(null);
            setStageActionError("");
          }}
          onSave={(form) => {
            const startTime = new Date(form.from).getTime();
            const endTime = new Date(form.to).getTime();
            if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) return;
            setStageActionError("");
            scheduleMeeting.mutate(
              { leadId: stageAction.lead._id, subject: form.title, startTime, endTime },
              {
                onSuccess: () => {
                  moveLeadToStage(stageAction.lead, stageAction.stage);
                  setStageAction(null);
                  setStageActionError("");
                },
                onError: (err) => setStageActionError(getErrorMessage(err)),
              }
            );
          }}
        />
      )}
      {stageAction?.action === "task" && (
        <QuickTaskModal
          lead={stageAction.lead}
          stageTransition={stageAction.stage}
          isSaving={createTask.isPending}
          errorMessage={stageActionError}
          onClose={() => { setStageAction(null); setStageActionError(""); }}
          onSkip={() => {
            moveLeadToStage(stageAction.lead, stageAction.stage);
            setStageAction(null);
            setStageActionError("");
          }}
          onSave={(form) => {
            let dueDate = form.dueDate ? new Date(`${form.dueDate}T00:00:00`).getTime() : NaN;
            if (!Number.isFinite(dueDate)) {
              const d = new Date();
              d.setHours(23, 59, 59, 999);
              dueDate = d.getTime();
            }
            setStageActionError("");
            createTask.mutate(
              { leadId: stageAction.lead._id, subject: form.subject.trim(), dueDate, priority: form.priority },
              {
                onSuccess: () => {
                  moveLeadToStage(stageAction.lead, stageAction.stage);
                  setStageAction(null);
                  setStageActionError("");
                },
                onError: (err) => setStageActionError(getErrorMessage(err)),
              }
            );
          }}
        />
      )}
      {proposalLead && (
        <ProposalStageModal
          lead={proposalLead}
          existingProposal={proposals.find((proposal) => getProposalLeadId(proposal) === proposalLead._id)}
          onClose={() => setProposalLead(null)}
          onSent={() => {
            setProposalLead(null);
            setLocalLeads(null);
          }}
        />
      )}
      {negotiation && (
        <NegotiationStageModal
          lead={negotiation.lead}
          proposal={negotiation.proposal}
          onClose={() => setNegotiation(null)}
          onSkip={() => {
            moveLeadToStage(negotiation.lead, "Negotiation");
            setNegotiation(null);
          }}
          onComplete={() => {
            setNegotiation(null);
            setLocalLeads(null);
          }}
        />
      )}
      {editingLead && (
        <OutcomeModal
          lead={editingLead}
          isSaving={updateLead.isPending}
          onClose={() => setEditingLead(null)}
          onSave={(payload) => {
            updateLead.mutate(
              { id: editingLead._id, data: payload },
              {
                onSuccess: () => {
                  setEditingLead(null);
                  setLocalLeads(null);
                },
              }
            );
          }}
        />
      )}
      {/* Kanban Header */}
      <header className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600"><LayoutDashboard size={13} /> Sales workspace</p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Lead pipeline</h1>
          <p className="mt-1 text-xs text-slate-500">Drag cards between stages. Use the quick actions to follow up with each lead.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input 
              type="text"
              aria-label="Search leads"
              placeholder="Search leads"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-64"
            />
          </div>
        </div>
      </header>

      {(stageActionError || scheduleMeeting.error || createTask.error || updateLead.error || proposalsError) && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {stageActionError || (scheduleMeeting.error instanceof Error ? scheduleMeeting.error.message : createTask.error instanceof Error ? createTask.error.message : updateLead.error instanceof Error ? updateLead.error.message : proposalsError instanceof Error ? proposalsError.message : "An action could not be completed. Please try again.")}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-x-auto overscroll-contain pb-3 custom-scrollbar">
        <DndContext
          sensors={sensors}
          collisionDetection={kanbanCollisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="flex h-full min-w-max items-start gap-3 px-1">
            {BOARD_COLUMNS.map((stage) => (
              <KanbanColumn 
                key={stage} 
                stage={stage} 
                leads={columns[stage]}
                onScheduleMeeting={setSchedulingLead}
                onCreateTask={setTaskLead}
                onCreateNote={setNoteLead}
              />
            ))}
          </div>

          <DragOverlay modifiers={[snapCenterToCursor]} dropAnimation={dropAnimation}>
            {activeLead ? <KanbanCardContent lead={activeLead} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
