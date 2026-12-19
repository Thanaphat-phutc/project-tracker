import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MessageSquare, Calendar, CircleAlert, UserRound, Trash2 } from "lucide-react";
import type { Task } from "../types";
import { PRIORITY_LABELS } from "../types";
import { getIssueKey } from "../lib/issueKey";

const priorityColors: Record<string, string> = {
  LOW: "bg-emerald-100 text-emerald-800 border border-emerald-300/80 font-bold",
  MEDIUM: "bg-amber-100 text-amber-900 border border-amber-300/80 font-bold",
  HIGH: "bg-orange-100 text-orange-900 border border-orange-300/80 font-extrabold",
  URGENT: "bg-red-100 text-red-900 border border-red-300/80 font-extrabold",
};

interface Props {
  task: Task;
  projectKey: string;
  onClick: () => void;
  isDragging?: boolean;
  onDelete?: () => void;
}

export default function TaskCard({ task, projectKey, onClick, isDragging, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const isOverdue =
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "DONE";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md"
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400">{getIssueKey(projectKey, task.id)}</p>
          <p className="text-xs font-bold text-slate-800 leading-snug group-hover:text-accent-500 transition-colors">{task.title}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] uppercase tracking-wider shadow-2xs ${priorityColors[task.priority]}`}
          >
            {PRIORITY_LABELS[task.priority]}
          </span>
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-stamp-red/10 hover:text-stamp-red transition"
              title="ลบงานนี้"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {task.description && (
        <p className="mb-2 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{task.description}</p>
      )}

      <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2">
        <div className="flex items-center gap-2">
          {task.assignee && (
            <span className="flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md text-[10px]">
              <UserRound className="h-3 w-3 text-slate-400" />
              <span className="max-w-20 truncate">{task.assignee.name}</span>
            </span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-1 ${isOverdue ? "text-stamp-red font-semibold" : ""}`}>
              {isOverdue ? <CircleAlert className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
              {new Date(task.dueDate).toLocaleDateString("th-TH", { day: 'numeric', month: 'short' })}
            </span>
          )}
        </div>

        {task._count && task._count.comments > 0 && (
          <span className="flex items-center gap-1 font-medium text-slate-500">
            <MessageSquare className="h-3 w-3" />
            {task._count.comments}
          </span>
        )}
      </div>
    </div>
  );
}
