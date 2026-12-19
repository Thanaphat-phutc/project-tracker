import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useState } from "react";
import { AlertTriangle, Search, SlidersHorizontal } from "lucide-react";
import type { BoardColumn, Task, TaskStatus } from "../types";
import { STATUS_LABELS, PRIORITY_LABELS } from "../types";
import KanbanColumn from "./KanbanColumn";
import TaskCard from "./TaskCard";

const COLUMNS: TaskStatus[] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];
type SortOption = "UPDATED" | "DUE_DATE" | "PRIORITY";

interface Props {
  tasks: Task[];
  projectKey: string;
  columns?: BoardColumn[];
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onTaskClick: (task: Task) => void;
  onAddTask: (status: TaskStatus, columnId?: string) => void;
  onColumnChange?: (taskId: string, columnId: string, status: TaskStatus) => void;
  onDeleteTask?: (taskId: string) => void;
}

export default function KanbanBoard({ tasks, projectKey, columns, onStatusChange, onTaskClick, onAddTask, onColumnChange, onDeleteTask }: Props) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("ALL");
  const [assignee, setAssignee] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("UPDATED");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const boardColumns = columns || COLUMNS.map((status, position) => ({ id: status, title: STATUS_LABELS[status], status, position }));
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const assignees = Array.from(
    new Map(tasks.filter((task) => task.assignee).map((task) => [task.assignee!.id, task.assignee!.name])).entries()
  );
  const priorityRank: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  const normalizedSearch = search.trim().toLowerCase();
  const filteredTasks = tasks
    .filter((task) => {
      const matchesSearch = !normalizedSearch || `${task.title} ${task.description ?? ""}`.toLowerCase().includes(normalizedSearch);
      const matchesPriority = priority === "ALL" || task.priority === priority;
      const matchesAssignee = assignee === "ALL" || task.assignee?.id === assignee;
      const isOverdue = Boolean(task.dueDate && new Date(task.dueDate).getTime() < Date.now() && task.status !== "DONE");
      return matchesSearch && matchesPriority && matchesAssignee && (!overdueOnly || isOverdue);
    })
    .sort((first, second) => {
      if (sortBy === "PRIORITY") return priorityRank[first.priority] - priorityRank[second.priority];
      if (sortBy === "DUE_DATE") {
        return (first.dueDate ? new Date(first.dueDate).getTime() : Number.MAX_SAFE_INTEGER) -
          (second.dueDate ? new Date(second.dueDate).getTime() : Number.MAX_SAFE_INTEGER);
      }
      return 0;
    });

  const grouped = boardColumns.reduce(
    (acc, column) => {
      acc[column.id] = filteredTasks.filter((task) => task.columnId === column.id || (!task.columnId && task.status === column.status));
      return acc;
    },
    {} as Record<string, Task[]>
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    let newStatus: TaskStatus | undefined;
    const overColumn = boardColumns.find((column) => column.id === overId);
    if (overColumn) {
      newStatus = overColumn.status;
      const task = tasks.find((item) => item.id === taskId);
      if (task && onColumnChange) onColumnChange(taskId, overColumn.id, overColumn.status);
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (overTask) newStatus = overTask.status;
    }

    if (newStatus) {
      const task = tasks.find((t) => t.id === taskId);
      if (task && task.status !== newStatus) {
        onStatusChange(taskId, newStatus);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="mb-5 space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">งานทั้งหมด</p>
            <p className="mt-1 text-xl font-extrabold text-slate-800">{tasks.length}</p>
          </div>
          <div className="rounded-xl border border-accent-500/20 bg-accent-500/5 px-4 py-3 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-accent-700">กำลังดำเนินการ</p>
            <p className="mt-1 text-xl font-extrabold text-slate-800">{tasks.filter((task) => task.status === "IN_PROGRESS").length}</p>
          </div>
          <div className="rounded-xl border border-stamp-amber/20 bg-stamp-amber/5 px-4 py-3 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stamp-amber">งานเร่งด่วน</p>
            <p className="mt-1 text-xl font-extrabold text-slate-800">{tasks.filter((task) => task.priority === "URGENT" && task.status !== "DONE").length}</p>
          </div>
          <div className="rounded-xl border border-stamp-red/20 bg-stamp-red/5 px-4 py-3 shadow-2xs">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-stamp-red"><AlertTriangle className="h-3 w-3" />เลยกำหนด</p>
            <p className="mt-1 text-xl font-extrabold text-slate-800">{tasks.filter((task) => task.dueDate && new Date(task.dueDate).getTime() < Date.now() && task.status !== "DONE").length}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ค้นหาชื่องานหรือรายละเอียด..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs text-slate-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/15"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <select value={priority} onChange={(event) => setPriority(event.target.value)} className="bg-transparent py-2 font-medium text-slate-700 outline-none">
                <option value="ALL">ทุกระดับ</option>
                {Object.entries(PRIORITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <select value={assignee} onChange={(event) => setAssignee(event.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-accent-500">
              <option value="ALL">ทุกคน</option>
              {assignees.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOption)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-accent-500">
              <option value="UPDATED">เรียงตามค่าเริ่มต้น</option>
              <option value="DUE_DATE">กำหนดส่งใกล้สุด</option>
              <option value="PRIORITY">ความสำคัญสูงสุด</option>
            </select>
            <button type="button" onClick={() => setOverdueOnly((current) => !current)} className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${overdueOnly ? "border-stamp-red bg-stamp-red/10 text-stamp-red" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              เลยกำหนดเท่านั้น
            </button>
          </div>
        </div>
        {(search || priority !== "ALL" || assignee !== "ALL" || overdueOnly) && (
          <p className="text-xs font-medium text-slate-500">แสดง {filteredTasks.length} จาก {tasks.length} งาน</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {boardColumns.map((column) => (
          <KanbanColumn
            key={column.id}
            id={column.id}
            status={column.status}
            title={column.title}
            projectKey={projectKey}
            tasks={grouped[column.id]}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onDeleteTask={onDeleteTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <TaskCard task={activeTask} projectKey={projectKey} isDragging onClick={() => {}} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

export { PRIORITY_LABELS };
