"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Clock,
  ExternalLink,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  Video,
  X,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { useAdminUsers } from "@/app/hooks/useAdmin";
import { useGoogleIntegration } from "@/app/hooks/useGoogleIntegration";
import { useLeads } from "@/app/hooks/useLeads";
import {
  useCreateTask,
  useDeleteMeeting,
  useDeleteTask,
  useMeetings,
  useScheduleMeeting,
  useTasks,
  useUpdateMeeting,
  useUpdateTask,
} from "@/app/hooks/useProductivity";
import { canAccessAdminPortal } from "@/app/utils/permissions";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import type {
  Lead,
  Meeting,
  MeetingStatus,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from "@/app/types";

function extractErrorMessage(error: unknown): string {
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
  return error instanceof Error ? error.message : "The activity could not be saved.";
}

export type ActivityKind = "task" | "call" | "meeting";

export interface UnifiedActivity {
  id: string;
  kind: ActivityKind;
  title: string;
  description?: string;
  dateTime: number;
  endDateTime?: number;
  status: string;
  priority?: TaskPriority;
  leadId?: string;
  leadName?: string;
  company?: string;
  meetLink?: string;
  assignedTo?: string[];
  rawTask?: Task;
  rawMeeting?: Meeting;
}

const TASK_STATUSES: TaskStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "Waiting on someone",
  "On Hold",
  "Cancelled",
];

const CALL_STATUSES: MeetingStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "On Hold",
  "Cancelled",
];

const MEETING_STATUSES: MeetingStatus[] = [
  "Scheduled",
  "Pending",
  "In Progress",
  "Completed",
  "On Hold",
  "Cancelled",
];

const TASK_PRIORITIES: TaskPriority[] = ["Low", "Medium", "High"];

const statusColorClasses: Record<string, string> = {
  Pending: "bg-slate-100 text-slate-700 border-slate-200",
  Scheduled: "bg-blue-50 text-blue-700 border-blue-200",
  "In Progress": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Waiting on someone": "bg-amber-50 text-amber-700 border-amber-200",
  "On Hold": "bg-yellow-50 text-yellow-800 border-yellow-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  Deferred: "bg-rose-50 text-rose-700 border-rose-200",
  Overdue: "bg-rose-100 text-rose-800 border-rose-300",
};

const normalizeAssignees = (assignedTo: unknown): string[] => {
  const raw = Array.isArray(assignedTo) ? assignedTo : [assignedTo];
  const unique: string[] = [];
  for (const item of raw) {
    const id = String(item || "").trim();
    if (id && !unique.includes(id)) unique.push(id);
  }
  return unique;
};

// Activity Creation / Edit Modal
function ActivityModal({
  activity,
  defaultKind = "task",
  leads,
  users,
  canAssign,
  onClose,
  isSaving,
  serverError,
  onClearError,
  onSaveTask,
  onSaveCall,
  onSaveMeeting,
}: {
  activity?: UnifiedActivity | null;
  defaultKind?: ActivityKind;
  leads: Lead[];
  users: User[];
  canAssign: boolean;
  onClose: () => void;
  isSaving: boolean;
  serverError?: string;
  onClearError?: () => void;
  onSaveTask: (data: {
    id?: string;
    subject: string;
    description?: string;
    dueDate: number;
    status: TaskStatus;
    priority: TaskPriority;
    leadId?: string | null;
    assignedTo?: string[];
  }) => void;
  onSaveCall: (data: {
    id?: string;
    subject: string;
    description?: string;
    startTime: number;
    endTime: number;
    status: MeetingStatus;
    leadId?: string;
    assignedTo?: string;
  }) => void;
  onSaveMeeting: (data: {
    id?: string;
    subject: string;
    description?: string;
    startTime: number;
    endTime: number;
    status: MeetingStatus;
    leadId?: string;
    createGoogleMeeting?: boolean;
    assignedTo?: string;
  }) => void;
}) {
  const [kind, setKind] = useState<ActivityKind>(activity?.kind ?? defaultKind);
  const [subject, setSubject] = useState(activity?.title ?? "");
  const [description, setDescription] = useState(activity?.description ?? "");
  const [leadId, setLeadId] = useState(activity?.leadId ?? "");

  // Task fields
  const [dueDate, setDueDate] = useState(() => {
    if (activity?.rawTask?.dueDate) {
      return new Date(activity.rawTask.dueDate).toISOString().slice(0, 10);
    }
    return new Date().toISOString().slice(0, 10);
  });
  const [priority, setPriority] = useState<TaskPriority>(activity?.priority ?? "Medium");
  const [taskStatus, setTaskStatus] = useState<TaskStatus>(
    (activity?.status as TaskStatus) ?? "Pending"
  );
  const [assignedTo, setAssignedTo] = useState<string[]>(() => {
    const defaultIds = normalizeAssignees(
      activity?.assignedTo ?? (activity?.rawMeeting as any)?.assignedTo
    );
    if (defaultIds.length) return defaultIds;
    return [];
  });

  // Call / Meeting fields
  const [startDateTime, setStartDateTime] = useState(() => {
    if (activity?.dateTime) {
      const d = new Date(activity.dateTime);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    const d = new Date();
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [endDateTime, setEndDateTime] = useState(() => {
    if (activity?.endDateTime) {
      const d = new Date(activity.endDateTime);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
    const d = new Date();
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15 + 30, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [callStatus, setCallStatus] = useState<MeetingStatus>(
    (activity?.status as MeetingStatus) ?? "Pending"
  );
  const [meetingStatus, setMeetingStatus] = useState<MeetingStatus>(
    (activity?.status as MeetingStatus) ?? "Scheduled"
  );
  const [createGoogleMeet, setCreateGoogleMeet] = useState(
    Boolean(activity?.meetLink || activity?.rawMeeting?.meetingMode === "google_meet")
  );

  const {
    connected: googleConnected,
    loading: googleLoading,
    isConnecting: isConnectingGoogle,
    connect: connectGoogle,
    refetch: refetchGoogle,
  } = useGoogleIntegration();

  const [validationError, setValidationError] = useState("");

  const clearErrors = () => {
    if (validationError) setValidationError("");
    if (serverError && onClearError) onClearError();
  };

  const inputClass =
    "w-full bg-slate-50/70 border border-slate-200/90 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    clearErrors();

    if (!subject.trim()) {
      setValidationError("Activity title is required.");
      return;
    }

    if (kind === "task") {
      let parsedDueDate = dueDate ? new Date(`${dueDate}T00:00:00`).getTime() : NaN;
      if (!Number.isFinite(parsedDueDate)) {
        const d = new Date();
        d.setHours(23, 59, 59, 999);
        parsedDueDate = d.getTime();
      }
      onSaveTask({
        id: activity?.rawTask?.id,
        subject: subject.trim(),
        description: description.trim(),
        dueDate: parsedDueDate,
        priority,
        status: taskStatus,
        leadId: leadId || null,
        assignedTo: canAssign && assignedTo.length > 0 ? assignedTo : undefined,
      });
      return;
    }

    const start = startDateTime ? new Date(startDateTime).getTime() : NaN;
    const end = endDateTime ? new Date(endDateTime).getTime() : NaN;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      setValidationError("End time must be after the start time.");
      return;
    }

    if (kind === "call") {
      onSaveCall({
        id: activity?.rawMeeting?.id ?? activity?.rawMeeting?._id,
        subject: subject.trim(),
        description: description.trim(),
        startTime: start,
        endTime: end,
        status: callStatus,
        leadId: leadId || undefined,
        assignedTo: canAssign && assignedTo.length > 0 ? assignedTo[0] : undefined,
      });
      return;
    }

    onSaveMeeting({
      id: activity?.rawMeeting?.id ?? activity?.rawMeeting?._id,
      subject: subject.trim(),
      description: description.trim(),
      startTime: start,
      endTime: end,
      status: meetingStatus,
      leadId: leadId || undefined,
      createGoogleMeeting: createGoogleMeet,
      assignedTo: canAssign && assignedTo.length > 0 ? assignedTo[0] : undefined,
    });
  }

  return (
    <UniversalModal
      isOpen={true}
      onClose={onClose}
      size="2xl"
      isSubmitting={isSaving}
      icon={
        kind === "task" ? (
          <ClipboardList size={18} />
        ) : kind === "call" ? (
          <Phone size={18} />
        ) : (
          <CalendarDays size={18} />
        )
      }
      title={activity ? `Edit ${activity.kind.toUpperCase()}` : "New Activity"}
      subtitle="Tasks, calls, and meetings scheduled with clients."
      footer={
        <>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="activity-modal-form"
            disabled={isSaving || !subject.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 shadow-md shadow-indigo-600/20 hover:shadow-lg hover:shadow-indigo-600/30 cursor-pointer"
          >
            {isSaving
              ? "Saving..."
              : activity
              ? `Update ${activity.kind}`
              : `Create ${kind}`}
          </button>
        </>
      }
    >
      <form id="activity-modal-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Kind Selector (only if creating new) */}
        {!activity && (
          <div className="flex rounded-xl bg-slate-100 p-1 mb-2">
            {(
              [
                { type: "task", label: "Task", icon: ClipboardList },
                { type: "call", label: "Call", icon: Phone },
                { type: "meeting", label: "Meeting", icon: CalendarDays },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = kind === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setKind(item.type)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon size={14} />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 2 to 3 Grid Controls */}
        <UniversalModalGrid cols={3} gap="gap-4">
          {/* Row 1: Title (2 cols) & Associated Lead (1 col) */}
          <UniversalModalField
            label={kind === "task" ? "Task Title" : kind === "call" ? "Call Title" : "Meeting Title"}
            required
            colSpan={2}
          >
            <input
              autoFocus
              className={inputClass}
              required
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                kind === "task"
                  ? "Follow up with lead on requirements"
                  : kind === "call"
                  ? "Discovery call with prospect"
                  : "Product demo & walkthrough"
              }
            />
          </UniversalModalField>

          <UniversalModalField label="Associated Lead" colSpan={1}>
            <select
              className={inputClass}
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
            >
              <option value="">No Lead / Internal</option>
              {leads.map((lead) => (
                <option key={lead._id} value={lead._id}>
                  {lead.firstName} {lead.lastName} {lead.company ? `(${lead.company})` : ""}
                </option>
              ))}
            </select>
          </UniversalModalField>

          {/* Row 2: Depending on kind, 3 columns! */}
          {kind === "task" ? (
            <>
              <UniversalModalField label="Due Date" required colSpan={1}>
                <input
                  className={inputClass}
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </UniversalModalField>

              <UniversalModalField label="Priority" colSpan={1}>
                <select
                  className={inputClass}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </UniversalModalField>

              <UniversalModalField label="Status" colSpan={1}>
                <select
                  className={inputClass}
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </UniversalModalField>
            </>
          ) : (
            <>
              <UniversalModalField label="Starts At" required colSpan={1}>
                <input
                  className={inputClass}
                  type="datetime-local"
                  required
                  value={startDateTime}
                  onChange={(e) => setStartDateTime(e.target.value)}
                />
              </UniversalModalField>

              <UniversalModalField label="Ends At" required colSpan={1}>
                <input
                  className={inputClass}
                  type="datetime-local"
                  min={startDateTime || undefined}
                  required
                  value={endDateTime}
                  onChange={(e) => setEndDateTime(e.target.value)}
                />
              </UniversalModalField>

              <UniversalModalField label="Status" colSpan={1}>
                <select
                  className={inputClass}
                  value={kind === "call" ? callStatus : meetingStatus}
                  onChange={(e) => {
                    if (kind === "call") {
                      setCallStatus(e.target.value as MeetingStatus);
                    } else {
                      setMeetingStatus(e.target.value as MeetingStatus);
                    }
                  }}
                >
                  {(kind === "call" ? CALL_STATUSES : MEETING_STATUSES).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </UniversalModalField>
            </>
          )}

          {/* Row 3: Assign To & Google Meet */}
          {canAssign && users.length > 0 && (
            <UniversalModalField label="Assign To" colSpan={kind === "meeting" ? 1 : 3}>
              <select
                className={inputClass}
                value={assignedTo[0] ?? ""}
                onChange={(e) => setAssignedTo(e.target.value ? [e.target.value] : [])}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </UniversalModalField>
          )}

          {kind === "meeting" && (
            <div
              className={`${
                canAssign && users.length > 0 ? "col-span-1 md:col-span-2" : "col-span-full"
              } flex flex-col justify-center`}
            >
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
                      Generates a Google Meet video conference link for direct access.
                    </p>
                  </div>
                </label>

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
                            Connect your Google account to automatically sync this meeting and generate a verified Google Meet conference link.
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

                {createGoogleMeet && googleConnected && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 pl-6.5">
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                    <span>Google account connected. Real-time calendar invite &amp; Meet link will sync.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full-width Description */}
          <UniversalModalField label="Description" caption="optional" colSpan="full">
            <textarea
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all min-h-20 resize-y outline-none"
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key notes, agenda items, or deliverables..."
            />
          </UniversalModalField>

          {/* Validation or Server Error */}
          {(validationError || serverError) && (
            <div
              role="alert"
              className="col-span-full flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 animate-fade-in"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
              <span>{validationError || serverError}</span>
            </div>
          )}
        </UniversalModalGrid>
      </form>
    </UniversalModal>
  );
}

// ── Main Activities Workspace Component ──────────────────────────────────────

export function ActivitiesWorkspace({
  currentUser,
  users = [],
  adminView = false,
}: {
  currentUser: User | null;
  users?: User[];
  adminView?: boolean;
}) {
  const { hasPermission } = useRBAC();
  const canAssign = adminView || hasPermission("activities:manage") || canAccessAdminPortal(currentUser?.role);
  const { data: adminUsersData } = useAdminUsers({ enabled: canAssign && users.length === 0 });
  const allUsers = useMemo(() => {
    if (users.length > 0) return users;
    return adminUsersData?.data ?? [];
  }, [users, adminUsersData?.data]);

  const assignableUsers = useMemo(
    () => allUsers.filter((u) => u.role === "sales_rep" || u.role === "manager" || u.role === "admin"),
    [allUsers]
  );

  const [activeTab, setActiveTab] = useState<"all" | ActivityKind>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState("");
  const [editingActivity, setEditingActivity] = useState<UnifiedActivity | null>(null);

  const userMap = useMemo(() => {
    const map = new Map<string, User>();
    for (const u of allUsers) {
      if (u._id) map.set(u._id, u);
    }
    return map;
  }, [allUsers]);

  // Queries
  const { data: leadsData } = useLeads({ enabled: modalOpen });
  const { data: tasksData, isLoading: tasksLoading } = useTasks({});
  const { data: meetingsData, isLoading: meetingsLoading } = useMeetings({});

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const scheduleMeeting = useScheduleMeeting();
  const updateMeeting = useUpdateMeeting();
  const deleteMeeting = useDeleteMeeting();

  const leads = useMemo(() => leadsData?.data ?? [], [leadsData?.data]);
  const tasks = useMemo(() => tasksData?.data ?? [], [tasksData?.data]);
  const meetings = useMemo(() => meetingsData?.data ?? [], [meetingsData?.data]);

  // Transform Tasks and Meetings (Calls + Meetings) into unified activities
  const allActivities = useMemo<UnifiedActivity[]>(() => {
    const list: UnifiedActivity[] = [];

    // Add Tasks
    tasks.forEach((t) => {
      list.push({
        id: `task-${t.id}`,
        kind: "task",
        title: t.subject,
        description: t.description,
        dateTime: Number(t.dueDate) || 0,
        status: t.status,
        priority: t.priority,
        leadId: t.leadId ?? undefined,
        leadName: t.leadName,
        company: t.company,
        assignedTo: normalizeAssignees(t.assignedTo),
        rawTask: t,
      });
    });

    // Add Meetings & Calls (no notes)
    meetings.forEach((m, idx) => {
      const isCall = m.meetingMode === "phone";
      const meetId = m.id ?? m._id ?? String(idx);
      const meetLink = m.meetLink || m.googleEventLink;
      list.push({
        id: `meeting-${meetId}`,
        kind: isCall ? "call" : "meeting",
        title: m.subject || m.title || (isCall ? "Phone call" : "Scheduled meeting"),
        description: m.description,
        dateTime: Number(m.startTime ?? m.from ?? 0),
        endDateTime: m.endTime != null || m.to != null ? Number(m.endTime ?? m.to) : undefined,
        status: m.status ?? (isCall ? "Pending" : "Scheduled"),
        leadId: m.leadId,
        leadName: m.leadName,
        company: m.company,
        meetLink: meetLink || undefined,
        assignedTo: m.assignedTo ? [String(m.assignedTo)] : [],
        rawMeeting: m,
      });
    });

    // Sort by dateTime descending (most recent / upcoming first)
    return list.sort((a, b) => b.dateTime - a.dateTime);
  }, [tasks, meetings]);

  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  // Filtered Activities
  const filteredActivities = useMemo(() => {
    return allActivities.filter((item) => {
      if (activeTab !== "all" && item.kind !== activeTab) return false;
      if (selectedUserId !== "all") {
        const matchesAssignee = item.assignedTo?.includes(selectedUserId);
        const matchesCreatedBy =
          (item.rawTask as any)?.createdBy === selectedUserId ||
          (item.rawMeeting as any)?.createdBy === selectedUserId;
        if (!matchesAssignee && !matchesCreatedBy) return false;
      }
      if (statusFilter === "Overdue") {
        if (item.status === "Completed" || item.status === "Cancelled" || item.dateTime >= todayStart) {
          return false;
        }
      } else if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesDesc = item.description?.toLowerCase().includes(query);
        const matchesLead = item.leadName?.toLowerCase().includes(query);
        const matchesCompany = item.company?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesLead && !matchesCompany) {
          return false;
        }
      }
      return true;
    });
  }, [allActivities, activeTab, selectedUserId, statusFilter, search, todayStart]);

  // Metric counts
  const metrics = useMemo(() => {
    const total = allActivities.length;
    const taskCount = allActivities.filter((a) => a.kind === "task").length;
    const callCount = allActivities.filter((a) => a.kind === "call").length;
    const meetingCount = allActivities.filter((a) => a.kind === "meeting").length;
    const completedCount = allActivities.filter((a) => a.status === "Completed").length;
    const overdueCount = allActivities.filter(
      (a) => a.status !== "Completed" && a.status !== "Cancelled" && a.dateTime < todayStart
    ).length;

    return { total, taskCount, callCount, meetingCount, completedCount, overdueCount };
  }, [allActivities, todayStart]);

  const isSaving =
    createTask.isPending ||
    updateTask.isPending ||
    scheduleMeeting.isPending ||
    updateMeeting.isPending;

  const isLoading = tasksLoading || meetingsLoading;

  // Handlers
  const handleSaveTask = async (data: {
    id?: string;
    subject: string;
    description?: string;
    dueDate: number;
    status: TaskStatus;
    priority: TaskPriority;
    leadId?: string | null;
    assignedTo?: string[];
  }) => {
    setModalError("");
    try {
      if (data.id) {
        await updateTask.mutateAsync({ id: data.id, data });
      } else {
        await createTask.mutateAsync(data);
      }
      setModalOpen(false);
      setEditingActivity(null);
    } catch (err) {
      setModalError(extractErrorMessage(err));
    }
  };

  const handleSaveCall = async (data: {
    id?: string;
    subject: string;
    description?: string;
    startTime: number;
    endTime: number;
    status: MeetingStatus;
    leadId?: string;
    assignedTo?: string;
  }) => {
    setModalError("");
    try {
      if (data.id) {
        await updateMeeting.mutateAsync({
          id: data.id,
          data: {
            subject: data.subject,
            description: data.description,
            startTime: data.startTime,
            endTime: data.endTime,
            meetingMode: "phone",
            status: data.status,
            leadId: data.leadId,
            assignedTo: data.assignedTo,
          },
        });
      } else {
        await scheduleMeeting.mutateAsync({
          subject: data.subject,
          description: data.description,
          startTime: data.startTime,
          endTime: data.endTime,
          meetingMode: "phone",
          status: data.status,
          leadId: data.leadId || "",
          assignedTo: data.assignedTo,
        });
      }
      setModalOpen(false);
      setEditingActivity(null);
    } catch (err) {
      setModalError(extractErrorMessage(err));
    }
  };

  const handleSaveMeeting = async (data: {
    id?: string;
    subject: string;
    description?: string;
    startTime: number;
    endTime: number;
    status: MeetingStatus;
    leadId?: string;
    createGoogleMeeting?: boolean;
    assignedTo?: string;
  }) => {
    setModalError("");
    try {
      if (data.id) {
        await updateMeeting.mutateAsync({
          id: data.id,
          data: {
            subject: data.subject,
            description: data.description,
            startTime: data.startTime,
            endTime: data.endTime,
            meetingMode: data.createGoogleMeeting ? "google_meet" : "in_person",
            status: data.status,
            leadId: data.leadId,
            createGoogleMeeting: data.createGoogleMeeting,
            assignedTo: data.assignedTo,
          },
        });
      } else {
        await scheduleMeeting.mutateAsync({
          subject: data.subject,
          description: data.description,
          startTime: data.startTime,
          endTime: data.endTime,
          meetingMode: data.createGoogleMeeting ? "google_meet" : "in_person",
          createGoogleMeeting: data.createGoogleMeeting,
          status: data.status,
          leadId: data.leadId || "",
          assignedTo: data.assignedTo,
        });
      }
      setModalOpen(false);
      setEditingActivity(null);
    } catch (err) {
      setModalError(extractErrorMessage(err));
    }
  };

  const handleDelete = (activity: UnifiedActivity) => {
    if (!confirm(`Delete this ${activity.kind}?`)) return;
    if (activity.kind === "task" && activity.rawTask) {
      deleteTask.mutate(activity.rawTask.id);
    } else if (activity.rawMeeting) {
      const id = activity.rawMeeting.id ?? activity.rawMeeting._id;
      if (id) deleteMeeting.mutate(id);
    }
  };

  const handleToggleComplete = (activity: UnifiedActivity) => {
    const isCompleted = activity.status === "Completed";
    const nextStatus = isCompleted ? "Pending" : "Completed";

    if (activity.kind === "task" && activity.rawTask) {
      updateTask.mutate({
        id: activity.rawTask.id,
        data: { status: nextStatus as TaskStatus },
      });
    } else if (activity.rawMeeting) {
      const id = activity.rawMeeting.id ?? activity.rawMeeting._id;
      if (id) {
        updateMeeting.mutate({
          id,
          data: { status: nextStatus as MeetingStatus },
        });
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8 animate-fade-in">
      {modalOpen && (
        <ActivityModal
          activity={editingActivity}
          defaultKind={activeTab === "all" ? "task" : activeTab}
          leads={leads}
          users={assignableUsers}
          canAssign={canAssign}
          isSaving={isSaving}
          serverError={modalError}
          onClearError={() => setModalError("")}
          onClose={() => {
            setModalOpen(false);
            setEditingActivity(null);
            setModalError("");
          }}
          onSaveTask={handleSaveTask}
          onSaveCall={handleSaveCall}
          onSaveMeeting={handleSaveMeeting}
        />
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-slate-900">
            <ClipboardList className="text-indigo-600" size={22} />
            Activities
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            All your scheduled tasks, calls, and meetings in one centralized workspace.
          </p>
        </div>

        <button
          onClick={() => {
            setModalError("");
            setEditingActivity(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 shadow-sm"
        >
          <Plus size={16} />
          Create Activity
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <ClipboardList size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Total</p>
              <p className="text-xl font-bold tabular-nums text-slate-900">{metrics.total}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Tasks</p>
              <p className="text-xl font-bold tabular-nums text-slate-900">{metrics.taskCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Phone size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Calls</p>
              <p className="text-xl font-bold tabular-nums text-slate-900">{metrics.callCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <CalendarDays size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Meetings</p>
              <p className="text-xl font-bold tabular-nums text-slate-900">{metrics.meetingCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-600">
              <Check size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Completed</p>
              <p className="text-xl font-bold tabular-nums text-slate-900">{metrics.completedCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-rose-50/30 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-rose-100 p-2.5 text-rose-600">
              <AlertCircle size={18} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-rose-500">Overdue</p>
              <p className="text-xl font-bold tabular-nums text-rose-700">{metrics.overdueCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Tab Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        {/* Type Tabs */}
        <div className="flex rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: "all", label: "All Activities" },
              { id: "task", label: "Tasks" },
              { id: "call", label: "Calls" },
              { id: "meeting", label: "Meetings" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Search activities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 sm:w-56"
            />
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none focus:bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="Overdue">Overdue ({metrics.overdueCount})</option>
            <option value="Pending">Pending</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Waiting on someone">Waiting on someone</option>
            <option value="On Hold">On Hold</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {canAssign && assignableUsers.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none focus:bg-white"
            >
              <option value="all">All Team Members</option>
              {assignableUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Activity List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">
            <CircleDashed className="mx-auto mb-2 animate-spin text-indigo-600" size={24} />
            Loading activities...
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <ClipboardList className="mx-auto mb-3 opacity-30 text-slate-400" size={36} />
            <p className="text-sm font-bold text-slate-800">No activities found</p>
            <p className="mt-1 text-xs text-slate-500">
              Create a task, call, or meeting to get started.
            </p>
            <button
              onClick={() => {
                setModalError("");
                setEditingActivity(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
            >
              <Plus size={14} /> Create Activity
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredActivities.map((act) => {
              const isCompleted = act.status === "Completed";
              const isOverdue =
                !isCompleted &&
                act.status !== "Cancelled" &&
                act.dateTime < todayStart;
              const dateObj = new Date(act.dateTime);
              const formattedDate = dateObj.toLocaleDateString([], {
                month: "short",
                day: "numeric",
                year: "numeric",
              });
              const formattedTime =
                act.kind !== "task"
                  ? dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "";

              const leadLink = act.leadId
                ? `/leads/${act.leadId}`
                : null;

              const assigneeName =
                (act.assignedTo && act.assignedTo.length > 0 && userMap.get(act.assignedTo[0])?.name) ||
                (act.rawTask as any)?.assignedToName ||
                (act.rawMeeting as any)?.assignedToName ||
                null;

              return (
                <div
                  key={act.id}
                  className={`flex flex-col gap-3 p-4 transition sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 ${
                    isCompleted
                      ? "bg-slate-50/40 opacity-75"
                      : isOverdue
                      ? "bg-rose-50/20 border-l-4 border-l-rose-500"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Toggle button */}
                    <button
                      onClick={() => handleToggleComplete(act)}
                      title={isCompleted ? "Mark incomplete" : "Mark completed"}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition ${
                        isCompleted
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : isOverdue
                          ? "border-rose-300 hover:border-emerald-600 text-transparent hover:text-emerald-600"
                          : "border-slate-300 hover:border-emerald-600 text-transparent hover:text-emerald-600"
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </button>

                    {/* Kind Icon Badge */}
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        act.kind === "task"
                          ? "bg-emerald-50 text-emerald-700"
                          : act.kind === "call"
                          ? "bg-violet-50 text-violet-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {act.kind === "task" ? (
                        <ClipboardList size={16} />
                      ) : act.kind === "call" ? (
                        <Phone size={16} />
                      ) : (
                        <CalendarDays size={16} />
                      )}
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider rounded-md px-1.5 py-0.5 ${
                            act.kind === "task"
                              ? "bg-emerald-100/70 text-emerald-800"
                              : act.kind === "call"
                              ? "bg-violet-100/70 text-violet-800"
                              : "bg-blue-100/70 text-blue-800"
                          }`}
                        >
                          {act.kind}
                        </span>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-rose-700">
                            <AlertCircle size={10} />
                            Overdue
                          </span>
                        )}
                        <h3
                          className={`text-xs font-bold leading-snug truncate ${
                            isCompleted ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {act.title}
                        </h3>
                      </div>

                      {act.description && (
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                          {act.description}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-medium">
                        <span className="flex items-center gap-1 text-slate-600 font-semibold">
                          <Clock size={12} className="text-slate-400" />
                          {formattedDate} {formattedTime && `at ${formattedTime}`}
                        </span>

                        {leadLink && act.leadName && (
                          <Link
                            href={leadLink}
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline"
                          >
                            <span>Lead: {act.leadName}</span>
                            {act.company && <span className="text-slate-400">({act.company})</span>}
                            <ExternalLink size={10} />
                          </Link>
                        )}

                        {act.priority && (
                          <span className="text-[10px] font-bold text-slate-500">
                            Priority: {act.priority}
                          </span>
                        )}

                        {assigneeName && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            <Users size={10} />
                            {assigneeName}
                          </span>
                        )}
                      </div>

                      {/* Google Meet Link Button */}
                      {act.meetLink && (
                        <div className="mt-2.5">
                          <a
                            href={act.meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-xs"
                          >
                            <Video size={13} />
                            Join Google Meet
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Badge & Actions */}
                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        statusColorClasses[act.status] ?? "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {act.status}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setModalError("");
                        setEditingActivity(act);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                      title="Edit activity"
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(act)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Delete activity"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
