import type { TaskStatus, Priority } from "../types";
import { STATUS_LABELS, PRIORITY_LABELS } from "../types";

const statusStyles: Record<TaskStatus, string> = {
  TODO: "bg-slate-100 text-slate-700 border border-slate-300/80",
  IN_PROGRESS: "bg-blue-100 text-blue-800 border border-blue-300/80",
  REVIEW: "bg-amber-100 text-amber-900 border border-amber-300/80",
  DONE: "bg-emerald-100 text-emerald-800 border border-emerald-300/80",
};

const priorityStyles: Record<Priority, string> = {
  LOW: "bg-emerald-100 text-emerald-800 border border-emerald-300/80",
  MEDIUM: "bg-amber-100 text-amber-900 border border-amber-300/80",
  HIGH: "bg-orange-100 text-orange-900 border border-orange-300/80",
  URGENT: "bg-red-100 text-red-900 border border-red-300/80",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow-xs ${statusStyles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shadow-xs ${priorityStyles[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
