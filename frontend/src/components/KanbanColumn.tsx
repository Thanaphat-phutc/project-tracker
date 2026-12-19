import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { Task, TaskStatus } from "../types";
import TaskCard from "./TaskCard";

interface Props {
  id: string;
  status: TaskStatus;
  title: string;
  projectKey: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: TaskStatus, columnId: string) => void;
  onDeleteTask?: (taskId: string) => void;
}

const columnAccents: Record<TaskStatus, { dot: string; border: string; bg: string; badge: string }> = {
  TODO: {
    dot: "bg-slate-500",
    border: "border-slate-300/80",
    bg: "bg-slate-100/90",
    badge: "bg-slate-200 text-slate-700",
  },
  IN_PROGRESS: {
    dot: "bg-accent-500",
    border: "border-accent-500/40",
    bg: "bg-blue-50/80",
    badge: "bg-accent-500/15 text-accent-700 font-extrabold",
  },
  REVIEW: {
    dot: "bg-stamp-amber",
    border: "border-stamp-amber/40",
    bg: "bg-amber-50/80",
    badge: "bg-stamp-amber/20 text-stamp-amber font-extrabold",
  },
  DONE: {
    dot: "bg-stamp-green",
    border: "border-stamp-green/40",
    bg: "bg-emerald-50/80",
    badge: "bg-stamp-green/20 text-stamp-green font-extrabold",
  },
};

export default function KanbanColumn({ id, status, title, projectKey, tasks, onTaskClick, onAddTask, onDeleteTask }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const accent = columnAccents[status];

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl border ${accent.bg} ${accent.border} p-3.5 shadow-2xs transition-all ${
        isOver ? "ring-2 ring-accent-500 bg-white shadow-md" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${accent.dot}`} />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">{title}</h3>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs ${accent.badge}`}>
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[140px] flex-col gap-2.5">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projectKey={projectKey}
              onClick={() => onTaskClick(task)}
              onDelete={onDeleteTask ? () => onDeleteTask(task.id) : undefined}
            />
          ))}
          <button
            type="button"
            onClick={() => onAddTask(status, id)}
            onPointerDown={(event) => event.stopPropagation()}
            className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-500 transition hover:border-accent-500 hover:bg-white hover:text-accent-600"
          >
            <Plus className="h-3.5 w-3.5" />
            เพิ่มงานในคอลัมน์นี้
          </button>
        </div>
      </SortableContext>
    </div>
  );
}
