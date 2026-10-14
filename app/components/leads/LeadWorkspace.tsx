"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  StickyNote,
  Target,
  UserRound,
  Video,
  X,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { useGoogleIntegration } from "@/app/hooks/useGoogleIntegration";
import { useUpdateLead } from "@/app/hooks/useLeads";
import { useUpdateLeadStatus } from "@/app/hooks/useAdmin";
import {
  useCreateTask,
  useMeetings,
  useScheduleMeeting,
  useTasks,
} from "@/app/hooks/useProductivity";
import { useProposals } from "@/app/hooks/useProposals";
import { ProposalStageModal } from "@/app/components/kanban/ProposalStageModal";
import { LeadModal, leadToFormInitial, formToApiPayload } from "@/app/components/leads/LeadModal";
import { ProposalDecisionModal, type ProposalActionType } from "@/app/components/proposals/ProposalDecisionModal";
import { ProposalStageWorkflow } from "@/app/components/proposals/ProposalStageWorkflow";
import {
  getLeadBoardColumn,
  getLeadOutcome,
  getLeadStage,
  PIPELINE_LEAD_STATUSES,
  type PipelineLeadStatus,
} from "@/app/lib/leadStatus";
import type {
  Lead,
  Meeting,
  MeetingStatus,
  Proposal,
  ProposalNegotiationEvent,
  ProposalRevision,
  Task,
  TaskStatus,
  TimelineEvent,
  User,
} from "@/app/types";

type WorkspaceAction = "note" | "task" | "meeting" | "call";
type ActivityTab = "meetings" | "calls" | "tasks" | "notes";
type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  date: number;
  actor?: string;
  kind: "lead" | "stage" | "proposal" | "task" | "meeting" | "call" | "note";
  href?: string;
  meetLink?: string;
};

const EMPTY_PROPOSALS: Proposal[] = [];
const EMPTY_REVISIONS: ProposalRevision[] = [];
const EMPTY_PROPOSAL_EVENTS: ProposalNegotiationEvent[] = [];
const EMPTY_TASKS: Task[] = [];
const EMPTY_MEETINGS: Meeting[] = [];
const BUTTON_CLASS = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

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

function timestamp(value: number | string | Date | undefined): number {
  if (value === undefined) return 0;
  const result = typeof value === "number" ? value : new Date(value).getTime();
  return Number.isFinite(result) ? result : 0;
}

function formatDate(value: number | string | Date | undefined, includeTime = false): string {
  const date = new Date(timestamp(value));
  if (!timestamp(value)) return "Date unavailable";
  return date.toLocaleString("en-IN", includeTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}

function formatCurrency(value?: number | string, currency = "INR"): string {
  if (value === undefined || value === null || value === "") return "Amount not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Amount unavailable";
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function getActorName(actor?: string | { name?: string }): string {
  return typeof actor === "object" && actor !== null ? actor.name ?? "CRM user" : "CRM user";
}

function getEventRevisionId(event: ProposalNegotiationEvent): string {
  return typeof event.revisionId === "object" && event.revisionId ? event.revisionId._id : event.revisionId ?? "";
}

function getEventRevisionNumber(event: ProposalNegotiationEvent): number | undefined {
  return event.revisionNumber ??
    (typeof event.revisionId === "object" && event.revisionId ? event.revisionId.revisionNumber : undefined);
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</section>;
}

function SectionHeading({ icon, title, caption, action }: {
  icon: ReactNode;
  title: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">{icon}</span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {caption && <p className="mt-1 text-xs text-slate-500">{caption}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function ActionDialog({
  type,
  lead,
  isSaving,
  pendingStage,
  onClose,
  onSkip,
  onSubmit,
}: {
  type: WorkspaceAction;
  lead: Lead;
  isSaving: boolean;
  pendingStage?: PipelineLeadStatus | null;
  onClose: () => void;
  onSkip?: () => void;
  onSubmit: (data: {
    note?: string;
    title?: string;
    subject?: string;
    description?: string;
    dueDate?: number;
    priority?: Task["priority"];
    startTime?: number;
    endTime?: number;
    status?: string;
    createGoogleMeeting?: boolean;
  }) => Promise<void> | void;
}) {
  const [noteTitle, setNoteTitle] = useState("");
  const [noteDescription, setNoteDescription] = useState("");
  const [subject, setSubject] = useState(
    type === "task"
      ? `Follow up with ${lead.firstName} ${lead.lastName ?? ""}`.trim()
      : type === "call"
      ? `Call with ${lead.firstName} ${lead.lastName ?? ""}`.trim()
      : `Discovery Call w/ ${lead.firstName} ${lead.lastName ?? ""}`.trim()
  );
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState(() => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [end, setEnd] = useState(() => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15 + 30, 0, 0);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [priority, setPriority] = useState<Task["priority"]>("Medium");
  const [status, setStatus] = useState<string>(
    type === "task" ? "Pending" : type === "call" ? "Pending" : "Scheduled"
  );
  const [createGoogleMeet, setCreateGoogleMeet] = useState(false);

  const {
    connected: googleConnected,
    loading: googleLoading,
    isConnecting: isConnectingGoogle,
    connect: connectGoogle,
    refetch: refetchGoogle,
  } = useGoogleIntegration();

  const [validationError, setValidationError] = useState("");
  const [apiError, setApiError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError("");
    setApiError("");
    if (type === "note") {
      if (!noteTitle.trim()) {
        setValidationError("Enter a note title before saving.");
        return;
      }
      if (!noteDescription.trim()) {
        setValidationError("Enter a note description before saving.");
        return;
      }
      try {
        await onSubmit({
          title: noteTitle.trim(),
          description: noteDescription.trim(),
          note: `${noteTitle.trim()}: ${noteDescription.trim()}`,
        });
      } catch (err: unknown) {
        setApiError(getErrorMessage(err));
      }
      return;
    }
    if (type === "task") {
      if (!subject.trim()) {
        setValidationError("Enter a task title.");
        return;
      }
      let dueDate = date ? new Date(`${date}T00:00:00`).getTime() : NaN;
      if (!Number.isFinite(dueDate)) {
        const d = new Date();
        d.setHours(23, 59, 59, 999);
        dueDate = d.getTime();
      }
      try {
        await onSubmit({
          subject: subject.trim(),
          description: description.trim(),
          dueDate,
          priority,
          status,
        });
      } catch (err: unknown) {
        setApiError(getErrorMessage(err));
      }
      return;
    }
    if (!subject.trim()) {
      setValidationError(`Enter a ${type === "call" ? "call" : "meeting"} title.`);
      return;
    }
    const startTime = start ? new Date(start).getTime() : NaN;
    const endTime = end ? new Date(end).getTime() : NaN;
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
      setValidationError("Choose an end time after the start time.");
      return;
    }
    try {
      await onSubmit({
        subject: subject.trim(),
        description: description.trim(),
        startTime,
        endTime,
        status,
        createGoogleMeeting: type === "meeting" ? createGoogleMeet : false,
      });
    } catch (err: unknown) {
      setApiError(getErrorMessage(err));
    }
  }

  const modalInputClass = "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all outline-none";

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="lead-action-title" className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl p-6 sm:p-7 animate-scale-in">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="lead-action-title" className="text-sm font-black uppercase tracking-wider text-slate-900">
              {type === "meeting" ? "SCHEDULE MEETING" : type === "call" ? "SCHEDULE CALL" : type === "task" ? "CREATE TASK" : "RECORD NOTE"}
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {pendingStage
                ? `Suggested ${type === "meeting" ? "meeting" : type === "call" ? "call" : type === "task" ? "task" : "note"} for moving lead to ${pendingStage} (not mandatory).`
                : `For ${lead.firstName} ${lead.lastName}${lead.company ? ` (${lead.company})` : ""}.`}
            </p>
          </div>
          <button type="button" disabled={isSaving} onClick={onClose} aria-label="Close dialog" className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition">
            <X size={18} />
          </button>
        </div>

        <form className="space-y-4 pt-5" onSubmit={submit}>
          {type === "note" ? (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                  NOTE TITLE *
                </label>
                <input
                  autoFocus
                  className={modalInputClass}
                  required
                  maxLength={160}
                  value={noteTitle}
                  onChange={(event) => setNoteTitle(event.target.value)}
                  placeholder="e.g. Budget & Timeline Discussion"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                  NOTE DESCRIPTION *
                </label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all min-h-24 resize-y outline-none"
                  required
                  maxLength={5000}
                  value={noteDescription}
                  onChange={(event) => setNoteDescription(event.target.value)}
                  placeholder="Record useful details, updates, or customer interaction points."
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                  {type === "task" ? "TASK TITLE *" : type === "call" ? "CALL TITLE *" : "MEETING TITLE *"}
                </label>
                <input
                  autoFocus
                  className={modalInputClass}
                  required
                  maxLength={160}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder={type === "task" ? "Follow up with client" : type === "call" ? `Call with ${lead.firstName}` : `Discovery Call w/ ${lead.firstName}`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                  DESCRIPTION
                </label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 transition-all min-h-20 resize-y outline-none"
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Details, key points, agenda, or background..."
                />
              </div>

              {type === "task" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                        DUE DATE *
                      </label>
                      <input
                        className={modalInputClass}
                        type="date"
                        required
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                        PRIORITY
                      </label>
                      <select
                        className={modalInputClass}
                        value={priority}
                        onChange={(event) => setPriority(event.target.value as Task["priority"])}
                      >
                        <option>Low</option>
                        <option>Medium</option>
                        <option>High</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                      STATUS
                    </label>
                    <select
                      className={modalInputClass}
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Waiting on someone">Waiting on someone</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                        STARTS AT *
                      </label>
                      <input
                        className={modalInputClass}
                        type="datetime-local"
                        required
                        value={start}
                        onChange={(event) => setStart(event.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                        ENDS AT *
                      </label>
                      <input
                        className={modalInputClass}
                        type="datetime-local"
                        min={start || undefined}
                        required
                        value={end}
                        onChange={(event) => setEnd(event.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
                      STATUS
                    </label>
                    <select
                      className={modalInputClass}
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                    >
                      {type === "call" ? (
                        <>
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Cancelled">Cancelled</option>
                        </>
                      ) : (
                        <>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Cancelled">Cancelled</option>
                        </>
                      )}
                    </select>
                  </div>
                  {type === "meeting" && (
                    <div
                      className={`rounded-2xl border p-3.5 transition-all ${
                        createGoogleMeet
                          ? googleConnected
                            ? "border-emerald-200 bg-emerald-50/30"
                            : "border-amber-200 bg-amber-50/40"
                          : "border-indigo-100 bg-indigo-50/50"
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={createGoogleMeet}
                          onChange={(e) => setCreateGoogleMeet(e.target.checked)}
                        />
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Create Google Meeting (generates Meet link)
                            </span>
                            {createGoogleMeet && (
                              googleConnected ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                                  <CheckCircle2 size={10} /> Connected
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                  <AlertCircle size={10} /> Not Connected
                                </span>
                              )
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Automatically creates a video conference link accessible via &quot;Join Google Meet&quot;.
                          </p>
                        </div>
                      </label>

                      {/* Connect Google Callout if not connected */}
                      {createGoogleMeet && !googleConnected && (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-white p-3 shadow-xs">
                          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-2 min-w-0">
                              <AlertCircle size={15} className="mt-0.5 text-amber-600 shrink-0" />
                              <div>
                                <p className="text-xs font-bold text-slate-900">
                                  Google is not connected
                                </p>
                                <p className="text-[11px] text-slate-500 leading-tight">
                                  Connect your Google account to sync meetings and generate Google Meet video conference links.
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                              <button
                                type="button"
                                onClick={() => connectGoogle(true)}
                                disabled={isConnectingGoogle || googleLoading}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition disabled:opacity-50"
                              >
                                <Video size={13} />
                                {isConnectingGoogle ? "Opening Google..." : "Connect Google"}
                              </button>
                              <button
                                type="button"
                                onClick={() => refetchGoogle()}
                                title="Check connection status"
                                className="rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-slate-100 transition"
                              >
                                <RefreshCw size={13} className={googleLoading ? "animate-spin" : ""} />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* If connected, show confirmation */}
                      {createGoogleMeet && googleConnected && (
                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 pl-6.5">
                          <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                          <span>Google account connected. Real-time calendar invite &amp; Meet link will sync.</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {(validationError || apiError) && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
              <span className="flex-1 leading-snug">{validationError || apiError}</span>
            </div>
          )}

          <div className="space-y-2 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3.5 bg-emerald-600 hover:bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-500/10 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isSaving
                ? "Saving..."
                : pendingStage
                ? type === "task"
                  ? "CREATE TASK AND MOVE STAGE"
                  : type === "note"
                  ? "RECORD NOTE AND MOVE STAGE"
                  : "SCHEDULE AND MOVE STAGE"
                : type === "task"
                ? "CREATE TASK"
                : type === "note"
                ? "SAVE NOTE"
                : "CONFIRM SCHEDULE"}
            </button>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                disabled={isSaving}
                className="w-full py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center"
              >
                SKIP & MOVE STAGE ONLY
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

export function LeadWorkspace({
  lead,
  assignedUser,
  isAdmin = false,
}: {
  lead: Lead;
  assignedUser: Pick<User, "_id" | "name" | "email" | "role"> | null;
  isAdmin?: boolean;
}) {
  const queryClient = useQueryClient();
  const updateLead = useUpdateLead();
  const updateAdminLead = useUpdateLeadStatus();
  const createTask = useCreateTask();
  const scheduleMeeting = useScheduleMeeting();
  const { data: proposalResponse, isLoading: proposalsLoading, error: proposalsError } = useProposals();
  const { data: taskResponse, isLoading: tasksLoading, error: tasksError } = useTasks({ leadId: lead._id });
  const { data: meetingResponse, isLoading: meetingsLoading, error: meetingsError } = useMeetings({ leadId: lead._id });
  const [action, setAction] = useState<WorkspaceAction | null>(null);
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [proposalDialog, setProposalDialog] = useState(false);
  const [proposalAction, setProposalAction] = useState<ProposalActionType | null>(null);
  const [selectedStage, setSelectedStage] = useState<PipelineLeadStatus>(getLeadStage(lead));
  const [activityTab, setActivityTab] = useState<ActivityTab>("meetings");
  const [pendingStage, setPendingStage] = useState<PipelineLeadStatus | null>(null);
  const [completedStageAction, setCompletedStageAction] = useState<PipelineLeadStatus | null>(null);
  const [error, setError] = useState("");
  const proposals = proposalResponse?.data ?? EMPTY_PROPOSALS;
  const tasks = taskResponse?.data ?? EMPTY_TASKS;
  const meetings = meetingResponse?.data ?? EMPTY_MEETINGS;
  const proposal = proposals.find((item) => getProposalLeadId(item) === lead._id);
  const outcome = getLeadOutcome(lead);
  const isOpen = outcome === "open";
  const isBusy = updateLead.isPending || updateAdminLead.isPending || createTask.isPending || scheduleMeeting.isPending;
  const revisions = proposal?.revisions ?? EMPTY_REVISIONS;
  const proposalEvents = proposal?.negotiationEvents ?? EMPTY_PROPOSAL_EVENTS;
  const currentStage = getLeadStage(lead);
  const normalizedStatus = getLeadBoardColumn(lead);
  const proposalWorkspaceHref = proposal
    ? (isAdmin ? `/admin/proposals/${proposal._id}` : `/proposals/${proposal._id}`)
    : (isAdmin ? "/admin/proposals" : "/proposals");
  const leadsHref = isAdmin ? "/admin/leads" : "/leads";

  const activity = useMemo(() => {
    const items: ActivityItem[] = [];

    (lead.timeline ?? []).forEach((event: TimelineEvent, index) => {
      if (event.event === "Status Changed") {
        const from = event.previousStatus;
        const to = event.status;
        const title = from && to ? `Stage Changed: ${from} → ${to}` : `Stage Changed to ${to || "new stage"}`;
        const detail = event.remark || (from && to ? `Lead progressed from "${from}" to "${to}"` : `Lead status updated to "${to}"`);
        items.push({
          id: `timeline-stage-${index}-${timestamp(event.timestamp)}`,
          title,
          detail,
          date: timestamp(event.timestamp),
          actor: getActorName(event.performedBy),
          kind: "stage",
        });
        return;
      }

      if (event.event === "Creation") {
        items.push({
          id: `timeline-creation-${index}-${timestamp(event.timestamp)}`,
          title: "Lead Created",
          detail: event.remark || "Lead captured in the pipeline",
          date: timestamp(event.timestamp),
          actor: getActorName(event.performedBy),
          kind: "lead",
        });
        return;
      }

      if (event.event === "Won" || event.event === "Lost" || event.event === "Cancelled") {
        items.push({
          id: `timeline-outcome-${index}-${timestamp(event.timestamp)}`,
          title: `Lead Marked as ${event.event}`,
          detail: [event.status && `At stage: ${event.status}`, event.reason && `Reason: ${event.reason}`, event.remark].filter(Boolean).join(" · "),
          date: timestamp(event.timestamp),
          actor: getActorName(event.performedBy),
          kind: "lead",
        });
        return;
      }

      if (event.event === "Reopened") {
        items.push({
          id: `timeline-reopened-${index}-${timestamp(event.timestamp)}`,
          title: "Lead Reopened",
          detail: event.remark || `Lead reopened at stage ${event.status}`,
          date: timestamp(event.timestamp),
          actor: getActorName(event.performedBy),
          kind: "lead",
        });
        return;
      }

      if (event.event === "Remark Added") {
        items.push({
          id: `timeline-note-${index}-${timestamp(event.timestamp)}`,
          title: "Note Added",
          detail: event.remark || "Internal note recorded",
          date: timestamp(event.timestamp),
          actor: getActorName(event.performedBy),
          kind: "note",
        });
        return;
      }

      items.push({
        id: `timeline-other-${index}-${timestamp(event.timestamp)}`,
        title: event.event,
        detail: event.remark || [event.previousStatus && `From ${event.previousStatus}`, event.status && `To ${event.status}`, event.reason].filter(Boolean).join(" · "),
        date: timestamp(event.timestamp),
        actor: getActorName(event.performedBy),
        kind: "lead",
      });
    });

    if (lead.latestRemark && !items.some((item) => item.kind === "note" && item.detail === lead.latestRemark)) {
      items.push({
        id: "lead-latest-note",
        title: "Latest Note",
        detail: lead.latestRemark,
        date: timestamp(lead.updatedAt ?? lead.createdAt),
        kind: "note",
      });
    }

    revisions.forEach((revision: ProposalRevision) => {
      items.push({
        id: `proposal-revision-${revision._id}`,
        title: `Proposal revision ${revision.revisionNumber} saved`,
        detail: `${formatCurrency(revision.value, revision.currency)} · ${(revision.scope ?? revision.testingScope ?? []).join(", ") || "Scope not set"} · Status at creation: ${revision.statusAtCreation}`,
        date: timestamp(revision.preparedAt),
        actor: getActorName(revision.preparedBy),
        kind: "proposal",
        href: proposalWorkspaceHref,
      });
    });

    proposalEvents.forEach((event: ProposalNegotiationEvent) => {
      const revisionNumber = getEventRevisionNumber(event);
      items.push({
        id: `proposal-event-${event._id}`,
        title: `${event.fromStatus ? `${event.fromStatus} → ` : ""}${event.toStatus}`,
        detail: [revisionNumber && `Revision ${revisionNumber}`, event.customerMessage && `Customer: ${event.customerMessage}`, event.note].filter(Boolean).join(" · "),
        date: timestamp(event.occurredAt),
        actor: getActorName(event.actorId),
        kind: "proposal",
        href: proposalWorkspaceHref,
      });
    });

    tasks.forEach((task) => {
      items.push({
        id: `task-${task.id}`,
        title: `Task: ${task.subject}`,
        detail: `${task.status} · ${task.priority} priority · Due ${formatDate(task.dueDate)}`,
        date: timestamp(task.createdAt),
        actor: task.createdByName ?? task.assignedByName,
        kind: "task",
      });
    });

    meetings.forEach((meeting, index) => {
      const meetingId = meeting.id ?? meeting._id ?? String(index);
      const isPhoneCall = meeting.meetingMode === "phone";
      const meetLink = meeting.meetLink || meeting.googleEventLink;
      items.push({
        id: `meeting-${meetingId}`,
        title: `${isPhoneCall ? "Call" : "Meeting"}: ${meeting.subject ?? meeting.title ?? (isPhoneCall ? "Phone call" : "Scheduled meeting")}`,
        detail: `${isPhoneCall ? "Phone" : meeting.status ?? "Scheduled"} · ${formatDate(meeting.startTime ?? meeting.from, true)}${meeting.description ? ` · ${meeting.description}` : ""}`,
        date: timestamp(meeting.startTime ?? meeting.from),
        kind: isPhoneCall ? "call" : "meeting",
        meetLink: meetLink || undefined,
      });
    });

    return items.filter((item) => item.date > 0).sort((a, b) => b.date - a.date);
  }, [lead.createdAt, lead.latestRemark, lead.timeline, lead.updatedAt, meetings, proposalEvents, proposalWorkspaceHref, revisions, tasks]);

  const activityTabItems: Record<ActivityTab, ActivityItem[]> = {
    meetings: activity.filter((item) => item.kind === "meeting"),
    calls: activity.filter((item) => item.kind === "call"),
    tasks: activity.filter((item) => item.kind === "task"),
    notes: activity.filter((item) => item.kind === "note"),
  };

  async function persistStage(stage: PipelineLeadStatus) {
    if (isAdmin) {
      await updateAdminLead.mutateAsync({ leadId: lead._id, status: stage, outcome: "open" });
    } else {
      await updateLead.mutateAsync({ id: lead._id, data: { status: stage, outcome: "open" } });
    }
    await queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] });
    setSelectedStage(stage);
    setCompletedStageAction(null);
  }

  async function saveStage(stage = selectedStage) {
    setError("");
    if (!isOpen) {
      setError("Reopen this lead through the authorized lead workflow before changing its pipeline stage.");
      return;
    }
    if (stage === "Discovery Call Scheduled" && completedStageAction !== stage) {
      setPendingStage(stage);
      setAction("meeting");
      return;
    }
    if (stage === "Requirement Gathering" && completedStageAction !== stage) {
      setPendingStage(stage);
      setAction("task");
      return;
    }
    if (stage === "Proposal Sent") {
      if (proposalsError) {
        setError(`Unable to verify proposal history: ${getErrorMessage(proposalsError)}`);
        return;
      }
      if (proposalsLoading) {
        setError("Proposal history is still loading. Please try again.");
        return;
      }
      if (proposal?.status === "Won") {
        setError("This proposal has already been won. Its lifecycle is complete.");
        return;
      }
      if (!proposal) {
        setProposalDialog(true);
        return;
      }
    }
    if (stage === "Negotiation") {
      if (!proposal) {
        setError("A proposal is required before moving this lead into Negotiation.");
        return;
      }
      if (completedStageAction !== stage) {
        setPendingStage(stage);
        setAction("note");
        return;
      }
    }
    try {
      await persistStage(stage);
    } catch (stageError) {
      setError(getErrorMessage(stageError));
    }
  }

  async function submitAction(data: {
    note?: string;
    title?: string;
    subject?: string;
    description?: string;
    dueDate?: number;
    priority?: Task["priority"];
    startTime?: number;
    endTime?: number;
    status?: string;
    createGoogleMeeting?: boolean;
  }) {
    setError("");
    try {
      if (action === "note" && (data.note || data.title)) {
        const noteContent = data.title
          ? `${data.title}: ${data.description || ""}`.trim()
          : (data.note || data.description || "");
        await updateLead.mutateAsync({ id: lead._id, data: { latestRemark: noteContent } });
      } else if (action === "task" && (data.subject || data.title)) {
        const dueDate = data.dueDate && Number.isFinite(data.dueDate) ? data.dueDate : Date.now() + 86400000;
        await createTask.mutateAsync({
          leadId: lead._id,
          subject: (data.subject || data.title)!.trim(),
          description: data.description,
          dueDate,
          priority: data.priority || "Medium",
          status: (data.status as TaskStatus) || "Pending",
        });
      } else if (action === "call" && (data.subject || data.title)) {
        const startTime = data.startTime && Number.isFinite(data.startTime) ? data.startTime : Date.now();
        const endTime = data.endTime && Number.isFinite(data.endTime) ? data.endTime : startTime + 1800000;
        await scheduleMeeting.mutateAsync({
          leadId: lead._id,
          subject: (data.subject || data.title)!.trim(),
          description: data.description,
          startTime,
          endTime,
          meetingMode: "phone",
          status: (data.status as MeetingStatus) || "Pending",
        });
      } else if (action === "meeting" && (data.subject || data.title)) {
        const startTime = data.startTime && Number.isFinite(data.startTime) ? data.startTime : Date.now();
        const endTime = data.endTime && Number.isFinite(data.endTime) ? data.endTime : startTime + 1800000;
        await scheduleMeeting.mutateAsync({
          leadId: lead._id,
          subject: (data.subject || data.title)!.trim(),
          description: data.description,
          startTime,
          endTime,
          meetingMode: data.createGoogleMeeting ? "google_meet" : "in_person",
          createGoogleMeeting: data.createGoogleMeeting,
          status: (data.status as MeetingStatus) || "Scheduled",
        });
      }
      setAction(null);
      const nextStage = pendingStage;
      setPendingStage(null);
      if (nextStage) {
        setCompletedStageAction(nextStage);
        try {
          await persistStage(nextStage);
        } catch (stageError) {
          setError(`The ${action === "task" ? "task" : "meeting"} was saved, but the stage could not be updated: ${getErrorMessage(stageError)} Choose the same destination again to retry the stage update without creating another activity.`);
        }
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] }),
        queryClient.invalidateQueries({ queryKey: ["productivity", "tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["productivity", "meetings"] }),
      ]);
    } catch (actionError) {
      setError(getErrorMessage(actionError));
      throw actionError;
    }
  }

  const activityIcon = (kind: ActivityItem["kind"]) => {
    if (kind === "stage") return <Target size={14} className="text-indigo-600" />;
    if (kind === "proposal") return <FileText size={14} />;
    if (kind === "task") return <Check size={14} />;
    if (kind === "meeting") return <CalendarDays size={14} />;
    if (kind === "call") return <Phone size={14} />;
    if (kind === "note") return <StickyNote size={14} />;
    return <History size={14} />;
  };

  return (
    <main className="mx-auto max-w-[1440px] space-y-5 pb-10">
      {action && (
        <ActionDialog
          type={action}
          lead={lead}
          isSaving={isBusy}
          pendingStage={pendingStage}
          onSkip={
            pendingStage
              ? () => {
                  const target = pendingStage;
                  setAction(null);
                  setPendingStage(null);
                  void persistStage(target);
                }
              : undefined
          }
          onClose={() => {
            setAction(null);
            setPendingStage(null);
          }}
          onSubmit={submitAction}
        />
      )}
      {editDetailsOpen && (
        <LeadModal
          initial={leadToFormInitial(lead)}
          isSaving={updateLead.isPending}
          onClose={() => setEditDetailsOpen(false)}
          onSave={async (formData) => {
            const payload = formToApiPayload(formData);
            await updateLead.mutateAsync({ id: lead._id, data: payload });
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] }),
              queryClient.invalidateQueries({ queryKey: ["leads"] }),
            ]);
            setEditDetailsOpen(false);
          }}
        />
      )}
      {proposalDialog && (
        <ProposalStageModal
          lead={lead}
          existingProposal={proposal}
          onClose={() => setProposalDialog(false)}
          onSaved={() => {
            setProposalDialog(false);
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] }),
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
            ]);
          }}
          onSent={() => {
            setProposalDialog(false);
            setSelectedStage("Proposal Sent");
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] }),
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
            ]);
          }}
        />
      )}
      {proposalAction && proposal && (
        <ProposalDecisionModal
          proposal={proposal}
          actionType={proposalAction}
          onClose={() => setProposalAction(null)}
          onSuccess={() => {
            setProposalAction(null);
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["leads", lead._id, "journey"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "lead", lead._id] }),
              queryClient.invalidateQueries({ queryKey: ["proposals"] }),
              queryClient.invalidateQueries({ queryKey: ["admin", "proposals"] }),
            ]);
          }}
        />
      )}

      <div className="sticky top-0 z-40 -mx-4 border-b border-slate-200 bg-slate-50 px-4 pb-3 pt-1 shadow-md sm:-mx-5 sm:px-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={leadsHref} aria-label="Back to leads" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700">
              <ArrowLeft size={16} />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">Lead workspace</p>
              <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">{lead.firstName} {lead.lastName}</h1>
              <p className="mt-0.5 truncate text-xs text-slate-500">{lead.company || "Company not set"}{lead.industry ? ` · ${lead.industry}` : ""}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-8 items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-800">{currentStage}</span>
            <span className={`inline-flex min-h-8 items-center rounded-md px-2.5 text-[11px] font-semibold ${isOpen ? "bg-emerald-50 text-emerald-700" : outcome === "won" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{outcome === "open" ? "Open" : outcome[0].toUpperCase() + outcome.slice(1)}</span>
            {lead.dealValue !== undefined && <span className="hidden min-h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-semibold tabular-nums text-slate-700 md:inline-flex">{formatCurrency(lead.dealValue)}</span>}
          </div>
        </header>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Lead sections" className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
          {[["details", "Details"], ["activities", "Activities"], ["stage", "Stage"], ["proposal-history", "Proposal"], ["timeline", "Timeline"]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">{label}</a>
          ))}
          </nav>
          <div className="flex shrink-0 flex-wrap gap-1.5">
            <button type="button" className={BUTTON_CLASS} onClick={() => setAction("call")}><Phone size={13} /> Call</button>
            <button type="button" className={BUTTON_CLASS} onClick={() => setAction("meeting")}><CalendarDays size={13} /> Meeting</button>
            <button type="button" className={BUTTON_CLASS} onClick={() => setAction("note")}><StickyNote size={13} /> Note</button>
            <button type="button" className={BUTTON_CLASS} onClick={() => setAction("task")}><Plus size={13} /> Task</button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error" className="ml-auto rounded p-0.5 hover:bg-rose-100"><X size={14} /></button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
        <div className="space-y-5">
          <Panel>
            <SectionHeading
              icon={<UserRound size={16} />}
              title="Lead details"
              caption="Contact, company, and ownership information"
              action={<button type="button" className={BUTTON_CLASS} onClick={() => setEditDetailsOpen(true)}><Pencil size={13} /> Edit details</button>}
            />
            <div id="details" className="scroll-mt-36 grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              <Detail label="Email" value={lead.email} icon={<Mail size={14} />} href={lead.email ? `mailto:${lead.email}` : undefined} />
              <Detail label="Phone" value={`${lead.phoneCountryCode ?? ""} ${lead.phone ?? ""}`.trim() || "Not provided"} icon={<Phone size={14} />} href={lead.phone ? `tel:${lead.phoneCountryCode ?? ""}${lead.phone}` : undefined} />
              <Detail label="Company" value={lead.company || "Not provided"} icon={<Building2 size={14} />} />
              <Detail label="Industry" value={lead.industry || "Not provided"} icon={<Target size={14} />} />
              <Detail label="Location" value={[lead.country, lead.region].filter(Boolean).join(" · ") || "Not provided"} icon={<MapPin size={14} />} />
              <Detail label="Owner" value={assignedUser?.name || "Unassigned"} icon={<ShieldCheck size={14} />} />
              <Detail label="Lead source" value={lead.source?.replaceAll("_", " ") || "Not recorded"} icon={<ChevronRight size={14} />} />
              <Detail label="Created" value={formatDate(lead.createdAt)} icon={<CalendarDays size={14} />} />
              {lead.designation && <Detail label="Designation" value={lead.designation} icon={<UserRound size={14} />} />}
              {lead.employeeStrength && <Detail label="Company size" value={lead.employeeStrength} icon={<Building2 size={14} />} />}
              {lead.dealValue !== undefined && <Detail label="Estimated value" value={formatCurrency(lead.dealValue)} icon={<Target size={14} />} />}
              {lead.contacts?.map((contact) => (
                <Detail key={contact.id} label={contact.isPrimary ? `Primary contact · ${contact.designation ?? "Contact"}` : `Contact · ${contact.designation ?? "Contact"}`} value={`${contact.fullName || `${contact.firstName} ${contact.lastName ?? ""}`.trim()} · ${contact.email}`} icon={<UserRound size={14} />} />
              ))}
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              icon={<Target size={16} />}
              title="Stage & next step"
              caption="Update the sales stage using its required workflow."
              action={<span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${isOpen ? "bg-emerald-50 text-emerald-700" : outcome === "won" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{outcome === "open" ? "Open" : outcome[0].toUpperCase() + outcome.slice(1)}</span>}
            />
            <div id="stage" className="scroll-mt-36 space-y-5 p-5">
              <ol aria-label={`Current stage: ${normalizedStatus}`} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                {PIPELINE_LEAD_STATUSES.map((stage, index) => {
                  const activeIndex = PIPELINE_LEAD_STATUSES.indexOf(currentStage);
                  const done = index < activeIndex;
                  const active = index === activeIndex;
                  const selected = stage === selectedStage;
                  return (
                    <li key={stage}>
                      <button
                        type="button"
                        disabled={!isOpen || isBusy}
                        aria-pressed={selected}
                        onClick={() => { setSelectedStage(stage); setError(""); }}
                        className={`flex min-h-14 w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-xs transition ${selected ? "border-indigo-400 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-100" : active ? "border-indigo-200 bg-white text-indigo-800" : done ? "border-emerald-100 bg-emerald-50/60 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-500"} ${isOpen ? "hover:border-indigo-300 hover:bg-indigo-50/70" : "cursor-default"} disabled:opacity-75`}
                      >
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${active ? "bg-indigo-600 text-white" : done ? "bg-emerald-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>{done ? <Check size={12} /> : index + 1}</span>
                        <span className="min-w-0 leading-tight">{stage}{active && <span className="mt-0.5 block text-[10px] font-medium opacity-75">Current</span>}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {isOpen && (
                <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {selectedStage === currentStage
                    ? <>Current stage: <strong className="font-semibold text-slate-800">{currentStage}</strong>. Select a stage above to choose the next step.</>
                    : <>Selected destination: <strong className="font-semibold text-slate-800">{selectedStage}</strong>. Confirm below to continue through its workflow.</>}
                </p>
              )}
              {outcome !== "open" ? (
                <p className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">This lead is {outcome}. Its previous pipeline stage remains available for reference. Reopening requires the authorized lead workflow.</p>
              ) : (
                <div className="flex flex-col gap-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600">Next step: <strong className="font-semibold text-slate-800">{selectedStage === "Discovery Call Scheduled" ? "Schedule a discovery meeting" : selectedStage === "Requirement Gathering" ? "Create a follow-up task" : selectedStage === "Proposal Sent" ? "Prepare and send a proposal" : selectedStage === "Negotiation" ? "Record the customer response" : "Return to lead capture"}</strong></p>
                  <button type="button" disabled={isBusy || selectedStage === currentStage} onClick={() => void saveStage()} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                    <ChevronRight size={14} /> {selectedStage === "Proposal Sent" ? "Open proposal workflow" : selectedStage === "Negotiation" ? "Record negotiation" : `Continue to ${selectedStage}`}
                  </button>
                </div>
              )}
              {currentStage === "Proposal Sent" && proposal && (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-100 bg-amber-50/60 p-3 text-xs text-amber-900">
                  Proposal is <strong>{proposal.status}</strong>. Negotiation history is recorded on the proposal.
                  <button type="button" onClick={() => setProposalAction("negotiate")} disabled={!["Proposal Sent", "Negotiation"].includes(proposal.status)} className="ml-auto rounded-md border border-amber-200 bg-white px-2.5 py-1.5 font-medium hover:bg-amber-50 disabled:opacity-50">Record customer response</button>
                </div>
              )}
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              icon={<Check size={16} />}
              title="Lead activities"
              caption="Review meetings, calls, tasks, and notes for this lead."
              action={
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" className={BUTTON_CLASS} onClick={() => setAction("call")}><Phone size={13} /> Call</button>
                  <button type="button" className={BUTTON_CLASS} onClick={() => setAction("meeting")}><CalendarDays size={13} /> Meeting</button>
                  <button type="button" className={BUTTON_CLASS} onClick={() => setAction("task")}><Check size={13} /> Task</button>
                  <button type="button" className={BUTTON_CLASS} onClick={() => setAction("note")}><StickyNote size={13} /> Note</button>
                </div>
              }
            />
            <div id="activities" className="scroll-mt-36">
              <div role="tablist" aria-label="Filter lead activities" className="flex gap-1 overflow-x-auto border-b border-slate-100 px-4 pt-3">
                {([
                  ["meetings", "Meetings"],
                  ["calls", "Calls"],
                  ["tasks", "Tasks"],
                  ["notes", "Notes"],
                ] as const).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activityTab === tab}
                    onClick={() => setActivityTab(tab)}
                    className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-xs font-medium transition ${activityTab === tab ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
                  >
                    {label}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activityTab === tab ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>{activityTabItems[tab].length}</span>
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="max-h-[360px] overflow-y-auto p-4">
                {activityTab === "meetings" && (meetingsLoading ? <p className="py-8 text-center text-xs text-slate-500">Loading meetings…</p> : meetingsError ? <p role="alert" className="py-8 text-center text-xs text-rose-700">Meetings could not be loaded: {getErrorMessage(meetingsError)}</p> : null)}
                {activityTab === "tasks" && (tasksLoading ? <p className="py-8 text-center text-xs text-slate-500">Loading tasks…</p> : tasksError ? <p role="alert" className="py-8 text-center text-xs text-rose-700">Tasks could not be loaded: {getErrorMessage(tasksError)}</p> : null)}
                {activityTabItems[activityTab].length === 0 && !((activityTab === "meetings" && (meetingsLoading || meetingsError)) || (activityTab === "tasks" && (tasksLoading || tasksError))) ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    <p>
                      {activityTab === "calls"
                        ? "No call activity has been recorded."
                        : activityTab === "meetings"
                        ? "No meetings have been scheduled."
                        : activityTab === "tasks"
                        ? "No tasks have been created."
                        : "No notes have been recorded for this lead."}
                    </p>
                    {activityTab === "calls" && (
                      <button type="button" onClick={() => setAction("call")} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <Phone size={13} /> Schedule a call now
                      </button>
                    )}
                    {activityTab === "meetings" && (
                      <button type="button" onClick={() => setAction("meeting")} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <CalendarDays size={13} /> Schedule a meeting now
                      </button>
                    )}
                    {activityTab === "tasks" && (
                      <button type="button" onClick={() => setAction("task")} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <Check size={13} /> Create a task now
                      </button>
                    )}
                    {activityTab === "notes" && (
                      <button type="button" onClick={() => setAction("note")} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <StickyNote size={13} /> Add a note now
                      </button>
                    )}
                  </div>
                ) : (
                  <ol className="divide-y divide-slate-100">
                    {activityTabItems[activityTab].map((item) => (
                      <li key={item.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${item.kind === "task" ? "bg-emerald-50 text-emerald-700" : item.kind === "meeting" ? "bg-blue-50 text-blue-700" : item.kind === "call" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}>{activityIcon(item.kind)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                            <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                            <time className="text-[10px] text-slate-500">{formatDate(item.date, true)}</time>
                          </div>
                          {item.detail && <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{item.detail}</p>}
                          {item.meetLink && (
                            <div className="mt-2">
                              <a
                                href={item.meetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                              >
                                <Video size={13} /> Join Google Meet
                              </a>
                            </div>
                          )}
                          {item.actor && <p className="mt-1.5 text-[10px] text-slate-500">By {item.actor}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </Panel>

          <Panel>
            <SectionHeading
              icon={<FileText size={16} />}
              title="Proposal & revision history"
              caption="One canonical proposal with a preserved revision and customer-decision history."
              action={proposal ? <Link href={proposalWorkspaceHref} className={BUTTON_CLASS}>Open proposal page <ChevronRight size={13} /></Link> : null}
            />
            <div id="proposal-history" className="scroll-mt-36 p-5">
              {proposalsLoading ? (
                <p className="text-xs text-slate-500">Loading proposal history…</p>
              ) : proposalsError ? (
                <p role="alert" className="text-xs text-rose-700">Proposal history could not be loaded: {getErrorMessage(proposalsError)}</p>
              ) : !proposal ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center">
                  <FileText size={22} className="mx-auto text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-800">No proposal yet</p>
                  <p className="mt-1 text-xs text-slate-500">Create the lead’s canonical proposal draft here or move the lead into Proposal Sent to start the required workflow.</p>
                  <button type="button" disabled={!isOpen} onClick={() => setProposalDialog(true)} className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"><Plus size={14} /> Create proposal draft</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <ProposalStageWorkflow
                    proposal={proposal}
                    lead={lead}
                    isOpen={isOpen}
                    onOpenEditRevision={() => setProposalDialog(true)}
                    onOpenAction={(type) => setProposalAction(type)}
                  />

                  <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Current canonical proposal</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{formatCurrency(proposal.currentRevision?.value ?? proposal.value, proposal.currentRevision?.currency ?? proposal.currency)}</p>
                      <p className="mt-1 text-xs text-slate-600">{(proposal.currentRevision?.scope ?? proposal.currentRevision?.testingScope ?? proposal.testingScope ?? []).join(", ") || "Scope not set"}</p>
                      <p className="mt-1 text-[11px] text-slate-500">Updated {formatDate(proposal.updatedAt)}</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${proposalStatusClass(proposal.status)}`}>{formatProposalStage(proposal.status)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={proposalWorkspaceHref} className={BUTTON_CLASS}><FileText size={14} /> View full proposal page</Link>
                    {proposal.status === "Draft" && isOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!["Proposal Sent", "Negotiation"].includes(lead.status)) {
                            setError("The lead must be in the 'Proposal Sent' or 'Negotiation' stage to send a proposal. Move the lead stage first or keep as draft.");
                            return;
                          }
                          setProposalAction("send");
                        }}
                        className={BUTTON_CLASS}
                      >
                        <Send size={14} /> Review and send draft
                      </button>
                    )}
                    {["Proposal Sent", "Negotiation"].includes(proposal.status) && isOpen && <button type="button" onClick={() => setProposalAction("negotiate")} className={BUTTON_CLASS}><MessageSquare size={14} /> Record negotiation</button>}
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <section>
                      <h3 className="mb-2 text-xs font-semibold text-slate-800">Saved revisions <span className="font-normal text-slate-500">({revisions.length})</span></h3>
                      {revisions.length === 0 ? <p className="text-xs text-slate-500">No revision details were returned.</p> : (
                        <ol className="space-y-2">
                          {[...revisions].sort((a, b) => a.revisionNumber - b.revisionNumber).map((revision) => {
                            const revisionEvents = proposalEvents.filter((event) => getEventRevisionId(event) === revision._id || getEventRevisionNumber(event) === revision.revisionNumber);
                            return (
                              <li key={revision._id} className="rounded-lg border border-slate-200 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-800">Revision {revision.revisionNumber}</p>
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">Status at creation: {revision.statusAtCreation}</span>
                                </div>
                                <p className="mt-1 text-xs font-medium text-slate-800">{formatCurrency(revision.value, revision.currency)}</p>
                                <p className="mt-1 text-[11px] text-slate-500">{(revision.scope ?? revision.testingScope ?? []).join(", ") || "No scope recorded"}</p>
                                {revision.reason && <p className="mt-1 text-[11px] text-slate-500">Revision reason: {revision.reason}</p>}
                                <p className="mt-2 text-[10px] text-slate-500">Prepared {formatDate(revision.preparedAt)}</p>
                                <div className="mt-2 border-t border-slate-100 pt-2">
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Progression</p>
                                  {revisionEvents.length === 0 ? <p className="mt-1 text-[11px] text-slate-500">No send or customer-decision event linked to this revision yet.</p> : (
                                    <ul className="mt-1 space-y-1">
                                      {revisionEvents.map((event) => (
                                        <li key={event._id} className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-slate-600">
                                          <span>{event.fromStatus ? `${event.fromStatus} → ` : ""}{event.toStatus}</span>
                                          <time>{formatDate(event.occurredAt, true)}</time>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </section>
                    <section>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-800">Proposal progression <span className="font-normal text-slate-500">({proposalEvents.length})</span></h3>
                        <Link href={proposalWorkspaceHref} className="text-[11px] font-medium text-indigo-700 hover:underline">All proposal actions</Link>
                      </div>
                      {proposalEvents.length === 0 ? <p className="text-xs text-slate-500">No send or customer-decision activity recorded yet.</p> : (
                        <ol className="space-y-2">
                          {[...proposalEvents].sort((a, b) => timestamp(b.occurredAt) - timestamp(a.occurredAt)).map((event) => (
                            <li key={event._id} className="rounded-lg border border-slate-200 bg-white p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-medium text-slate-800">{event.fromStatus ? `${event.fromStatus} → ` : ""}{event.toStatus}</span>
                                <time className="text-[10px] text-slate-500">{formatDate(event.occurredAt, true)}</time>
                              </div>
                              {getEventRevisionNumber(event) && <p className="mt-1 text-[10px] text-slate-500">Revision {getEventRevisionNumber(event)}</p>}
                              {event.customerMessage && <p className="mt-1 text-xs text-slate-700">Customer: {event.customerMessage}</p>}
                              {event.note && <p className="mt-1 text-xs text-slate-500">{event.note}</p>}
                              <p className="mt-1 text-[10px] text-slate-500">Recorded by {getActorName(event.actorId as unknown as User | string)}</p>
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>

        <aside className="space-y-5">
          <Panel>
            <SectionHeading icon={<History size={16} />} title="Timeline" caption="Complete lead and proposal history in chronological order." />
            <div id="timeline" className="scroll-mt-36 p-5">
              {activity.length === 0 ? (
                <div className="py-8 text-center">
                  <Clock3 size={20} className="mx-auto text-slate-400" />
                  <p className="mt-2 text-xs text-slate-500">No activity has been recorded yet.</p>
                </div>
              ) : (
                <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-px before:bg-slate-200">
                  {activity.map((item) => (
                    <li key={item.id} className="relative pl-8">
                      <span className={`absolute left-0 top-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border bg-white ${item.kind === "stage" ? "border-indigo-300 text-indigo-700 bg-indigo-50/50" : item.kind === "proposal" ? "border-indigo-200 text-indigo-700" : item.kind === "task" ? "border-emerald-200 text-emerald-700" : item.kind === "meeting" ? "border-blue-200 text-blue-700" : item.kind === "call" ? "border-violet-200 text-violet-700" : item.kind === "note" ? "border-amber-200 text-amber-700" : "border-slate-200 text-slate-500"}`}>{activityIcon(item.kind)}</span>
                      <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                          <time className="text-[10px] text-slate-500">{formatDate(item.date, true)}</time>
                        </div>
                        {item.detail && <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{item.detail}</p>}
                        {item.actor && <p className="mt-2 text-[10px] text-slate-500">By {item.actor}</p>}
                        {item.href && <Link href={item.href} className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline">Open proposal records <ChevronRight size={12} /></Link>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </main>
  );
}

function Detail({ label, value, icon, href }: { label: string; value: string; icon: ReactNode; href?: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {href ? <a href={href} className="mt-0.5 block truncate text-xs font-medium text-indigo-700 hover:underline">{value}</a> : <p className="mt-0.5 truncate text-xs font-medium text-slate-800">{value}</p>}
      </div>
    </div>
  );
}

function formatProposalStage(status: Proposal["status"] | string): string {
  if (status === "Draft") return "Draft";
  if (status === "Proposal Sent" || status === "Sent") return "Proposal Sent";
  if (status === "Negotiation" || status === "In Negotiation" || status === "Revision") return "Negotiation";
  if (status === "Won" || status === "Accepted") return "Won";
  if (status === "Lost" || status === "Rejected" || status === "Declined") return "Lost";
  return status;
}

function proposalStatusClass(status: Proposal["status"] | string): string {
  if (status === "Won" || status === "Accepted") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "Lost" || status === "Rejected" || status === "Declined") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "Proposal Sent" || status === "Sent") return "border-blue-200 bg-blue-50 text-blue-700";
  if (status === "Negotiation" || status === "In Negotiation" || status === "Revision") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-50 text-slate-700";
}
