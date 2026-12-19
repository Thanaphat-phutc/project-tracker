import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Milestone, Task } from "../types";
import { PRIORITY_LABELS, STATUS_LABELS } from "../types";

interface CalendarViewProps {
  tasks: Task[];
  milestones?: Milestone[];
  onTaskClick: (task: Task) => void;
  onAddTask?: (dateStr: string) => void;
  readOnly?: boolean;
}

const MONTH_NAMES = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

const WEEKDAYS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

function toDateKey(value: Date | string) {
  if (typeof value === "string") {
    const dateOnly = value.split("T")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return dateOnly;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return dateOnly;
    return localKey(parsed);
  }
  return localKey(value);
}

function localKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function priorityDot(priority: Task["priority"]) {
  if (priority === "URGENT") return "bg-stamp-red";
  if (priority === "HIGH") return "bg-stamp-amber";
  if (priority === "MEDIUM") return "bg-accent-500";
  return "bg-slate-400";
}

export default function CalendarView({
  tasks,
  milestones = [],
  onTaskClick,
  onAddTask,
  readOnly,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const todayKey = localKey(new Date());

  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const days: { dayNum: number; isCurrentMonth: boolean; dateKey: string }[] = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      days.push({
        dayNum,
        isCurrentMonth: false,
        dateKey: localKey(new Date(year, month - 1, dayNum)),
      });
    }

    for (let day = 1; day <= daysInCurrentMonth; day++) {
      days.push({
        dayNum: day,
        isCurrentMonth: true,
        dateKey: localKey(new Date(year, month, day)),
      });
    }

    const remaining = (7 - (days.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      days.push({
        dayNum: day,
        isCurrentMonth: false,
        dateKey: localKey(new Date(year, month + 1, day)),
      });
    }

    return days;
  }, [year, month]);

  const itemsByDate = useMemo(() => {
    const map: Record<string, { tasks: Task[]; milestones: Milestone[] }> = {};
    const ensure = (key: string) => {
      if (!map[key]) map[key] = { tasks: [], milestones: [] };
      return map[key];
    };

    tasks.forEach((task) => {
      if (!task.dueDate) return;
      ensure(toDateKey(task.dueDate)).tasks.push(task);
    });
    milestones.forEach((milestone) => {
      if (!milestone.dueDate) return;
      ensure(toDateKey(milestone.dueDate)).milestones.push(milestone);
    });
    return map;
  }, [tasks, milestones]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {MONTH_NAMES[month]} {year + 543}
          </h2>
          <p className="text-xs text-slate-500">งานและหมุดหมายตามวันกำหนดส่ง</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            title="เดือนก่อนหน้า"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date())}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-accent-600 hover:bg-slate-50"
          >
            วันนี้
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            title="เดือนถัดไป"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-2.5">{day}</div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarDays.map((cell) => {
            const dayItems = itemsByDate[cell.dateKey];
            const dayTasks = dayItems?.tasks ?? [];
            const dayMilestones = dayItems?.milestones ?? [];
            const isToday = cell.dateKey === todayKey;

            return (
              <div
                key={cell.dateKey + (cell.isCurrentMonth ? "-current" : "-other")}
                className={`group min-h-[108px] border-b border-r border-slate-100 p-2 ${
                  cell.isCurrentMonth ? "bg-white" : "bg-slate-50/70"
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? "bg-accent-500 text-white"
                        : cell.isCurrentMonth
                          ? "text-slate-800"
                          : "text-slate-400"
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {!readOnly && onAddTask && cell.isCurrentMonth && (
                    <button
                      type="button"
                      onClick={() => onAddTask(cell.dateKey)}
                      className="rounded-md p-1 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-slate-100 hover:text-accent-600"
                      title="เพิ่มงานในวันนี้"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {dayMilestones.map((milestone) => (
                    <div
                      key={milestone.id}
                      className="rounded-md bg-accent-500/10 px-1.5 py-1 text-[11px] font-semibold text-accent-700"
                      title={`หมุดหมาย: ${milestone.title}`}
                    >
                      {milestone.title}
                    </div>
                  ))}
                  {dayTasks.slice(0, dayMilestones.length ? 2 : 3).map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onTaskClick(task)}
                      className="flex w-full items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-left hover:border-accent-500"
                      title={`${task.title} · ${STATUS_LABELS[task.status]} · ${PRIORITY_LABELS[task.priority]}`}
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${priorityDot(task.priority)}`} />
                      <span className="truncate text-[11px] font-medium text-slate-800">{task.title}</span>
                    </button>
                  ))}
                  {dayTasks.length > (dayMilestones.length ? 2 : 3) && (
                    <p className="text-right text-[10px] font-semibold text-slate-400">
                      +{dayTasks.length - (dayMilestones.length ? 2 : 3)} งาน
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-stamp-red" /> เร่งด่วน</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-stamp-amber" /> สำคัญสูง</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent-500" /> ปานกลาง</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-400" /> ต่ำ</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-accent-500/30" /> หมุดหมาย</span>
      </div>
    </div>
  );
}
