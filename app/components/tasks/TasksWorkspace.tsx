"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserSquare2,
  X,
} from "lucide-react";
import { useAdminUsers } from "@/app/hooks/useAdmin";
import { useLeads } from "@/app/hooks/useLeads";
import {
  useCreateTask,
  useDeleteTask,
  useTasks,
  useUpdateTask,
} from "@/app/hooks/useProductivity";
import { canAccessAdminPortal } from "@/app/utils/permissions";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import type { Lead, Task, TaskPriority, TaskStatus, User } from "@/app/types";

const TASK_STATUSES: TaskStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "Waiting on someone",
  "On Hold",
  "Cancelled",
  "Deferred",
];

const TASK_PRIORITIES: TaskPriority[] = ["Low", "Medium", "High"];

const statusClasses: Record<TaskStatus, string> = {
  Pending: "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-blue-50 text-blue-700 border-blue-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Waiting on someone": "bg-amber-50 text-amber-700 border-amber-200",
  "On Hold": "bg-yellow-50 text-yellow-800 border-yellow-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  Deferred: "bg-rose-50 text-rose-700 border-rose-200",
};

const priorityClasses: Record<TaskPriority, string> = {
  Low: "bg-slate-100 text-slate-600",
  Medium: "bg-primary-light text-primary border border-primary/20",
  High: "bg-orange-50 text-orange-700",
};

const normalizeTaskAssigneeIds = (assignedTo: unknown): string[] => {
  const rawAssignees = Array.isArray(assignedTo) ? assignedTo : [assignedTo];
  const uniqueAssignees: string[] = [];

  for (const assignee of rawAssignees) {
    const assigneeId = String(assignee || "").trim();
    if (!assigneeId || uniqueAssignees.includes(assigneeId)) continue;
    uniqueAssignees.push(assigneeId);
  }

  return uniqueAssignees;
};

function TaskEditor({
  task,
  leads,
  users,
  canAssign,
  onClose,
  onSave,
  isSaving,
}: {
  task?: Task | null;
  leads: Lead[];
  users: User[];
  canAssign: boolean;
  onClose: () => void;
  onSave: (data: {
    subject: string;
    description?: string;
    dueDate: number;
    status: TaskStatus;
    priority: TaskPriority;
    leadId?: string | null;
    assignedTo?: string[];
  }) => void;
  isSaving: boolean;
}) {
  const defaultAssignees = useMemo(() => {
    const taskAssignees = normalizeTaskAssigneeIds(task?.assignedTo);
    if (taskAssignees.length) return taskAssignees;
    return users[0]?._id ? [users[0]._id] : [];
  }, [task?.assignedTo, users]);

  const [form, setForm] = useState({
    subject: task?.subject || "",
    description: task?.description || "",
    dueDate: task?.dueDate
      ? new Date(task.dueDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    status: (task?.status || "Pending") as TaskStatus,
    priority: (task?.priority || "Medium") as TaskPriority,
    leadId: task?.leadId || "",
    assignedTo: defaultAssignees,
  });
  const [assigneeError, setAssigneeError] = useState("");

  const inputCls =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-labelledby="task-editor-title" className="max-h-[min(90vh,800px)] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="task-editor-title" className="text-base font-semibold text-slate-900">
              {task ? "Edit Task" : "Create Task"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {canAssign ? "Assign work to sales reps and track progress." : "Manage your task details and progress."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task editor"
            className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.subject.trim()) {
              setAssigneeError("Task title/subject is required.");
              return;
            }
            if (!form.description.trim()) {
              setAssigneeError("Task description is required.");
              return;
            }
            if (!form.priority) {
              setAssigneeError("Task priority is required.");
              return;
            }
            if (!form.status) {
              setAssigneeError("Task status is required.");
              return;
            }
            const normalizedAssignees = normalizeTaskAssigneeIds(form.assignedTo);
            if (canAssign && users.length > 0 && normalizedAssignees.length === 0) {
              setAssigneeError("Select at least one assignee.");
              return;
            }
            let parsedDueDate = form.dueDate ? new Date(`${form.dueDate}T00:00:00`).getTime() : NaN;
            if (!Number.isFinite(parsedDueDate)) {
              const d = new Date();
              d.setHours(23, 59, 59, 999);
              parsedDueDate = d.getTime();
            }
            onSave({
              subject: form.subject.trim(),
              description: form.description.trim(),
              dueDate: parsedDueDate,
              status: form.status,
              priority: form.priority,
              leadId: form.leadId || null,
              assignedTo: canAssign && normalizedAssignees.length > 0 ? normalizedAssignees : undefined,
            });
          }}
          className="space-y-5 p-5 sm:p-6"
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Subject *
              </label>
              <input
                required
                className={inputCls}
                value={form.subject}
                onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="Prepare follow-up proposal notes"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Description *
              </label>
              <textarea
                required
                rows={4}
                className={`${inputCls} resize-none`}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Add the context the sales rep should see."
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Due Date
              </label>
              <input
                required
                type="date"
                className={inputCls}
                value={form.dueDate}
                onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Priority
              </label>
              <select
                className={inputCls}
                value={form.priority}
                onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value as TaskPriority }))}
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
                className={inputCls}
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as TaskStatus }))}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Linked Lead
              </label>
              <select
                className={inputCls}
                value={form.leadId}
                onChange={(e) => setForm((prev) => ({ ...prev, leadId: e.target.value }))}
              >
                <option value="">No linked lead</option>
                {leads.map((lead) => (
                  <option key={lead._id} value={lead._id}>
                    {lead.firstName} {lead.lastName} {lead.company ? `(${lead.company})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {canAssign && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Assign To
                </label>
                <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-md border border-slate-200 bg-slate-50 p-2">
                  {users.map((user) => {
                    const checked = form.assignedTo.includes(user._id);
                    return (
                      <label
                        key={user._id}
                        className="flex cursor-pointer items-center justify-between rounded-md border border-transparent bg-white px-3 py-2 text-sm text-slate-700 transition hover:border-primary/30"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{user.name}</p>
                          <p className="text-xs text-slate-500">{user.role}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setAssigneeError("");
                            setForm((prev) => ({
                              ...prev,
                              assignedTo: e.target.checked
                                ? [...prev.assignedTo, user._id]
                                : prev.assignedTo.filter((id) => id !== user._id),
                            }));
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                        />
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {form.assignedTo.length} assignee{form.assignedTo.length === 1 ? "" : "s"} selected
                </p>
                {assigneeError && (
                  <p className="mt-1 text-xs font-semibold text-rose-600">{assigneeError}</p>
                )}
              </div>
            )}
          </div>

          <div className="sticky bottom-0 -mx-5 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-hover shadow-sm shadow-primary/20 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : task ? "Update Task" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TasksWorkspace({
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
    () => allUsers.filter((user) => user.role === "sales_rep" || user.role === "manager" || user.role === "admin"),
    [allUsers]
  );
  const [editorTask, setEditorTask] = useState<Task | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const { data: leadsData } = useLeads({ enabled: editorOpen });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [assignedTo, setAssignedTo] = useState("");
  const taskFilters = useMemo(
    () => ({
      search: search.trim(),
      status,
      priority,
      assignedTo: canAssign ? assignedTo : undefined,
    }),
    [search, status, priority, assignedTo, canAssign]
  );

  const { data: tasksData, isLoading } = useTasks(taskFilters);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const leads = useMemo(() => leadsData?.data ?? [], [leadsData?.data]);
  const tasks = useMemo(() => tasksData?.data ?? [], [tasksData?.data]);

  const summary = useMemo(() => {
    const open = tasks.filter((task) => task.status !== "Completed").length;
    const completed = tasks.filter((task) => task.status === "Completed").length;
    const overdue = tasks.filter(
      (task) => task.status !== "Completed" && Number(task.dueDate) < new Date().setHours(0, 0, 0, 0)
    ).length;

    return { total: tasks.length, open, completed, overdue };
  }, [tasks]);

  const canDeleteTask = (task: Task) =>
    canAssign || task.createdBy === currentUser?._id;

  const saveTask = (payload: {
    subject: string;
    description?: string;
    dueDate: number;
    status: TaskStatus;
    priority: TaskPriority;
    leadId?: string | null;
    assignedTo?: string[];
  }) => {
    if (editorTask) {
      updateTask.mutate(
        { id: editorTask.id, data: payload },
        { onSuccess: () => {
          setEditorOpen(false);
          setEditorTask(null);
        } }
      );
      return;
    }

    createTask.mutate(payload, {
      onSuccess: () => {
        setEditorOpen(false);
        setEditorTask(null);
      },
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
      {editorOpen && (
        <TaskEditor
          task={editorTask}
          leads={leads}
          users={assignableUsers}
          canAssign={canAssign}
          isSaving={createTask.isPending || updateTask.isPending}
          onClose={() => {
            setEditorOpen(false);
            setEditorTask(null);
          }}
          onSave={saveTask}
        />
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-slate-900">
            <ClipboardList className="text-primary" size={20} />
            Tasks
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {canAssign
              ? "Create, assign, and monitor task execution across the team."
              : "Track your workload, update status, and finish assigned tasks."}
          </p>
        </div>

        <button
          onClick={() => {
            setEditorTask(null);
            setEditorOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-md bg-primary px-3 py-2 text-xs font-medium text-white transition hover:bg-primary-hover shadow-sm shadow-primary/20"
        >
          <Plus size={16} />
          New Task
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-md bg-primary-light p-2 text-primary">
              <ClipboardList size={17} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total tasks</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900">{summary.total}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-md bg-blue-50 p-2 text-blue-600">
              <CircleDashed size={17} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Open tasks</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900">{summary.open}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-md bg-rose-50 p-2 text-rose-600">
              <CalendarDays size={17} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Overdue</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900">{summary.overdue}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              className="h-9 w-full rounded-md border border-slate-300 bg-white py-2 pl-10 pr-3 text-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Search by task, lead, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus | "")}
          >
            <option value="">All statuses</option>
            {TASK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          <select
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority | "")}
          >
            <option value="">All priorities</option>
            {TASK_PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>

          {canAssign ? (
            <select
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              <option value="">All assignees</option>
              {assignableUsers.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
              <Filter size={16} />
              Your assigned tasks
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
            <CheckCircle2 className="mx-auto mb-3 text-slate-400" size={24} />
            <h3 className="text-sm font-semibold text-slate-800">No tasks found</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting the filters or create the first task for this view.
            </p>
          </div>
        ) : (
          tasks.map((task) => {
            const dueDate = new Date(task.dueDate);
            const isOverdue =
              task.status !== "Completed" && dueDate.getTime() < new Date().setHours(0, 0, 0, 0);

            return (
              <div
                key={task.id}
                className="rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50/30"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-sm font-semibold text-slate-900">{task.subject}</h2>
                      <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusClasses[task.status]}`}>
                        {task.status}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${priorityClasses[task.priority]}`}>
                        {task.priority}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {task.source === "admin" ? "Assigned" : "Self"}
                      </span>
                      {isOverdue && (
                        <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                          Overdue
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="max-w-3xl text-xs leading-5 text-slate-600">{task.description}</p>
                    )}

                    <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                      <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5">
                        <CalendarDays size={15} />
                        Due {dueDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </div>
                      {task.leadName && (
                        <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5">
                          <ClipboardList size={15} />
                          {task.leadName}
                          {task.company ? ` · ${task.company}` : ""}
                        </div>
                      )}
                      {(canAssign || adminView) && (task.assignedToNames?.length || task.assignedToName) && (
                        <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5">
                          <UserSquare2 size={15} />
                          {(task.assignedToNames && task.assignedToNames.length > 0)
                            ? task.assignedToNames.join(", ")
                            : task.assignedToName}
                        </div>
                      )}
                      {!canAssign && task.source === "admin" && task.assignedByName && (
                        <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5">
                          <UserSquare2 size={15} />
                          Assigned by {task.assignedByName}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 lg:min-w-[240px]">
                    <select
                      className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                      value={task.status}
                      onChange={(e) =>
                        updateTask.mutate({
                          id: task.id,
                          data: { status: e.target.value as TaskStatus },
                        })
                      }
                    >
                      {TASK_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditorTask(task);
                          setEditorOpen(true);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>
                      {canDeleteTask(task) && (
                        <button
                          onClick={() => {
                            if (confirm("Delete this task?")) {
                              deleteTask.mutate(task.id);
                            }
                          }}
                          className="inline-flex items-center justify-center rounded-md border border-rose-200 px-3 py-2 text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
