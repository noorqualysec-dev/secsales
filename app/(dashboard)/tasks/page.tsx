"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Layers,
  Edit2,
  Trash2,
  StickyNote,
  AlertCircle,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
} from "lucide-react";
import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
} from "@/app/hooks/useProductivity";
import { useActiveUsers } from "@/app/hooks/useAdmin";
import { useLeads } from "@/app/hooks/useLeads";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
import { EntityNotesModal } from "@/app/components/notes/EntityNotesModal";
import type { Task, Lead, User as UserType } from "@/app/types";

export default function TasksPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const { data: tasksData, isLoading } = useTasks({
    status: statusFilter !== "all" ? statusFilter : undefined,
    priority: priorityFilter !== "all" ? priorityFilter : undefined,
    search: search.trim() || undefined,
  });

  const { data: usersData } = useActiveUsers();
  const { data: leadsData } = useLeads();

  const users: UserType[] = usersData?.data ?? [];
  const leads: Lead[] = leadsData?.data ?? [];
  const tasks: Task[] = tasksData?.data ?? [];

  // Mutations
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [notesTarget, setNotesTarget] = useState<Task | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    Title: "",
    Description: "",
    AssignedTo: "",
    AssociatedLeads: "",
    Priority: "Medium" as "Low" | "Medium" | "High",
    Status: "Pending" as "Pending" | "In Progress" | "Completed" | "Cancelled",
    DueDate: "",
  });
  const [formError, setFormError] = useState("");

  // Stats calculation
  const stats = useMemo(() => {
    return {
      total: tasks.length,
      pending: tasks.filter((t) => (t.Status || t.status) === "Pending").length,
      inProgress: tasks.filter((t) => (t.Status || t.status) === "In Progress").length,
      completed: tasks.filter((t) => (t.Status || t.status) === "Completed").length,
    };
  }, [tasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormData({
      Title: "",
      Description: "",
      AssignedTo: users[0]?._id || "",
      AssociatedLeads: "",
      Priority: "Medium",
      Status: "Pending",
      DueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (t: Task) => {
    setEditingTask(t);
    const assignedId = typeof t.AssignedTo === "object" ? t.AssignedTo?._id : t.AssignedTo;
    const leadId = typeof t.AssociatedLeads === "object" ? t.AssociatedLeads?._id : t.AssociatedLeads;

    setFormData({
      Title: t.Title || t.title || "",
      Description: t.Description || t.description || "",
      AssignedTo: assignedId || "",
      AssociatedLeads: leadId || "",
      Priority: (t.Priority || t.priority || "Medium") as any,
      Status: (t.Status || t.status || "Pending") as any,
      DueDate: t.DueDate ? new Date(t.DueDate).toISOString().slice(0, 10) : "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.Title.trim()) {
      setFormError("Title is required");
      return;
    }
    setFormError("");

    const payload = {
      Title: formData.Title.trim(),
      Description: formData.Description.trim(),
      AssignedTo: formData.AssignedTo || undefined,
      AssociatedLeads: formData.AssociatedLeads || undefined,
      Priority: formData.Priority,
      Status: formData.Status,
      DueDate: formData.DueDate ? new Date(formData.DueDate).toISOString() : undefined,
    };

    try {
      if (editingTask) {
        await updateTask.mutateAsync({ id: editingTask._id, data: payload });
      } else {
        await createTask.mutateAsync(payload);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err?.response?.data?.message || "Failed to save task");
    }
  };

  const handleQuickStatusChange = async (task: Task, newStatus: string) => {
    try {
      await updateTask.mutateAsync({
        id: task._id,
        data: { Status: newStatus as any },
      });
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Are you sure you want to delete task "${task.Title || task.title}"?`)) return;
    try {
      await deleteTask.mutateAsync(task._id);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to delete task");
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority) {
      case "High":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">High</span>;
      case "Medium":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">Medium</span>;
      case "Low":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">Low</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">{priority || "Normal"}</span>;
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "Completed":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={11} /> Completed</span>;
      case "In Progress":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200"><Clock size={11} /> In Progress</span>;
      case "Pending":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><HelpCircle size={11} /> Pending</span>;
      case "Cancelled":
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200"><XCircle size={11} /> Cancelled</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">{status}</span>;
    }
  };

  return (
    <div className="space-y-5 animate-fade-in pb-12">
      {/* Top Banner */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <CheckSquare size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Productivity & Execution
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Tasks Management</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Assigned sales tasks, lead actions, and due dates directly stored in database.
            </p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors shadow-2xs cursor-pointer"
          >
            <Plus size={15} /> Create Task
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-500">Total Tasks</span>
          <p className="text-xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-amber-600">Pending</span>
          <p className="text-xl font-bold text-amber-700 mt-0.5">{stats.pending}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-blue-600">In Progress</span>
          <p className="text-xl font-bold text-blue-700 mt-0.5">{stats.inProgress}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-emerald-600">Completed</span>
          <p className="text-xl font-bold text-emerald-700 mt-0.5">{stats.completed}</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        {/* Search */}
        <div className="md:col-span-6 relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks by title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-slate-900 placeholder:text-slate-400"
          />
        </div>

        {/* Status Filter */}
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter tasks by status"
            className="w-full py-2 px-3 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Priority Filter */}
        <div className="md:col-span-3">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter tasks by priority"
            className="w-full py-2 px-3 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading database tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center">
            <CheckSquare size={32} className="mx-auto text-slate-300 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">No Tasks Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              No tasks currently match your filter criteria. Create your first task to get started.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-primary text-white hover:bg-primary-hover shadow-2xs"
            >
              <Plus size={13} /> Create Task
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Task Title & Details</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Associated Lead</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {tasks.map((task) => {
                  const assigned = typeof task.AssignedTo === "object" ? task.AssignedTo : users.find((u) => u._id === task.AssignedTo);
                  const lead = typeof task.AssociatedLeads === "object" ? task.AssociatedLeads : leads.find((l) => l._id === task.AssociatedLeads);
                  const currentStatus = task.Status || task.status || "Pending";
                  const currentPriority = task.Priority || task.priority || "Medium";

                  return (
                    <tr key={task._id} className="hover:bg-slate-50/70 transition-colors group">
                      {/* Title & Description */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 text-xs">
                          {task.Title || task.title}
                        </div>
                        {(task.Description || task.description) && (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {task.Description || task.description}
                          </p>
                        )}
                      </td>

                      {/* Priority */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getPriorityBadge(currentPriority)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="relative inline-block">
                          <select
                            value={currentStatus}
                            onChange={(e) => handleQuickStatusChange(task, e.target.value)}
                            aria-label="Change task status"
                            className="bg-transparent text-xs font-semibold rounded px-2 py-0.5 border border-slate-200 hover:border-slate-300 focus:outline-hidden cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      </td>

                      {/* Assigned To */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {assigned ? (
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                              {assigned.name?.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-medium text-slate-800">{assigned.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Associated Lead */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {lead ? (
                          <Link
                            href={`/leads/${lead._id}`}
                            className="font-medium text-primary hover:underline bg-primary/5 hover:bg-primary/10 px-2 py-0.5 rounded border border-primary/20 transition-colors inline-block"
                            title="View Lead Details"
                          >
                            {lead.Title || lead.title}
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* Due Date */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {task.DueDate ? (
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <Calendar size={12} className="text-slate-400" />
                            <span>
                              {new Date(task.DueDate).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No deadline</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setNotesTarget(task)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Attach or View Notes"
                        >
                          <StickyNote size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit Task"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(task)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Task"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Create / Edit Modal */}
      <UniversalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        size="xl"
        icon={<CheckSquare size={18} />}
        title={editingTask ? "Edit Task" : "Create New Task"}
        subtitle="Manage task assignment, lead association, priority, and timeline."
        footer={
          <>
            <button
              type="button"
              disabled={createTask.isPending || updateTask.isPending}
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="task-modal-form"
              disabled={createTask.isPending || updateTask.isPending || !formData.Title.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50 transition shadow-md shadow-primary/20 cursor-pointer"
            >
              {createTask.isPending || updateTask.isPending ? "Saving..." : editingTask ? "Update Task" : "Create Task"}
            </button>
          </>
        }
      >
        <form id="task-modal-form" onSubmit={handleSubmit} className="space-y-4">
          <UniversalModalGrid cols={2} gap="gap-4">
            {/* Title */}
            <UniversalModalField label="Task Title" required colSpan="full">
              <input
                required
                type="text"
                value={formData.Title}
                onChange={(e) => setFormData({ ...formData, Title: e.target.value })}
                placeholder="e.g., Follow up on technical proposal review"
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </UniversalModalField>

            {/* Description */}
            <UniversalModalField label="Description" colSpan="full">
              <textarea
                rows={3}
                value={formData.Description}
                onChange={(e) => setFormData({ ...formData, Description: e.target.value })}
                placeholder="Details, key agenda items, or outcomes expected..."
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
              />
            </UniversalModalField>

            {/* Assigned To */}
            <UniversalModalField label="Assigned Team Member" colSpan={1}>
              <select
                value={formData.AssignedTo}
                onChange={(e) => setFormData({ ...formData, AssignedTo: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Associated Lead */}
            <UniversalModalField label="Associated Lead" colSpan={1}>
              <select
                value={formData.AssociatedLeads}
                onChange={(e) => setFormData({ ...formData, AssociatedLeads: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="">None (Independent Task)</option>
                {leads.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.Title || l.title}
                  </option>
                ))}
              </select>
            </UniversalModalField>

            {/* Priority */}
            <UniversalModalField label="Priority Level" required colSpan={1}>
              <select
                value={formData.Priority}
                onChange={(e) => setFormData({ ...formData, Priority: e.target.value as any })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </UniversalModalField>

            {/* Status */}
            <UniversalModalField label="Current Status" required colSpan={1}>
              <select
                value={formData.Status}
                onChange={(e) => setFormData({ ...formData, Status: e.target.value as any })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </UniversalModalField>

            {/* Due Date */}
            <UniversalModalField label="Due Date" colSpan="full">
              <input
                type="date"
                value={formData.DueDate}
                onChange={(e) => setFormData({ ...formData, DueDate: e.target.value })}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              >
              </input>
            </UniversalModalField>

            {/* Form Error */}
            {formError && (
              <div className="col-span-full p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
          </UniversalModalGrid>
        </form>
      </UniversalModal>

      {/* Notes Attachment Modal */}
      {notesTarget && (
        <EntityNotesModal
          isOpen={Boolean(notesTarget)}
          onClose={() => setNotesTarget(null)}
          entityType="tasks"
          entityId={notesTarget._id}
          entityTitle={notesTarget.Title || notesTarget.title || "Task"}
        />
      )}
    </div>
  );
}
