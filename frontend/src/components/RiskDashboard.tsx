import { Link } from "react-router-dom";
import { AlertTriangle, Clock, FileCheck, CheckCircle2, ArrowRight } from "lucide-react";
import HealthBadge from "./HealthBadge";
import type { Project, Milestone } from "../types";

interface Props {
  projects: Project[];
  allMilestones?: { project: Project; milestone: Milestone }[];
}

export default function RiskDashboard({ projects }: Props) {
  const now = new Date();

  // Extract all overdue tasks across all projects
  const overdueTasks: { project: Project; task: Project["tasks"][0]; daysOverdue: number }[] = [];
  projects.forEach((project) => {
    project.tasks?.forEach((task) => {
      if (task.status !== "DONE" && task.dueDate) {
        const due = new Date(task.dueDate);
        if (due < now) {
          const diffDays = Math.ceil((now.getTime() - due.getTime()) / (1000 * 3600 * 24));
          overdueTasks.push({ project, task, daysOverdue: diffDays });
        }
      }
    });
  });

  // Sort overdue tasks by most overdue first
  overdueTasks.sort((a, b) => b.daysOverdue - a.daysOverdue);

  // Filter projects by health
  const normalProjects = projects.filter((p) => p.health === "NORMAL");
  const atRiskProjects = projects.filter((p) => p.health === "AT_RISK");
  const delayedProjects = projects.filter((p) => p.health === "DELAYED");

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-stamp-red/10 px-3 py-1 text-xs font-bold text-stamp-red mb-2">
              <AlertTriangle className="h-3.5 w-3.5" />
              Risk Analysis & Monitoring System
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">แดชบอร์ดวิเคราะห์ความเสี่ยงโครงงาน</h2>
            <p className="text-xs text-slate-400 mt-1">
              ระบบตรวจสอบและแจ้งเตือนอัตโนมัติสำหรับงานที่เลยกำหนด และโครงงานที่มีความเสี่ยงล่าช้า
            </p>
          </div>
        </div>
      </div>

      {/* Summary KPI Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>โครงงานทั้งหมด</span>
            <FileCheck className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{projects.length}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            ปกติ {normalProjects.length} · เสี่ยง {atRiskProjects.length} · ล่าช้า {delayedProjects.length}
          </div>
        </div>

        <div className="rounded-2xl border border-stamp-red/30 bg-stamp-red/5 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-stamp-red uppercase tracking-wider">
            <span>งานที่เลยกำหนดส่ง</span>
            <AlertTriangle className="h-4 w-4 text-stamp-red" />
          </div>
          <div className="mt-2 text-3xl font-black text-stamp-red">{overdueTasks.length}</div>
          <div className="mt-1 text-[11px] text-stamp-red/80 font-medium">
            {overdueTasks.length > 0 ? "ต้องดำเนินการแก้ไขด่วน" : "ไม่มีงานเลยกำหนด 🎉"}
          </div>
        </div>

        <div className="rounded-2xl border border-stamp-amber/30 bg-stamp-amber/5 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-stamp-amber uppercase tracking-wider">
            <span>โครงงานในกลุ่มเสี่ยง</span>
            <Clock className="h-4 w-4 text-stamp-amber" />
          </div>
          <div className="mt-2 text-3xl font-black text-stamp-amber">{atRiskProjects.length}</div>
          <div className="mt-1 text-[11px] text-stamp-amber/80 font-medium">
            ความก้าวหน้าตามหลังเป้าหมาย
          </div>
        </div>

        <div className="rounded-2xl border border-stamp-green/30 bg-stamp-green/5 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-stamp-green uppercase tracking-wider">
            <span>โครงงานปกติ</span>
            <CheckCircle2 className="h-4 w-4 text-stamp-green" />
          </div>
          <div className="mt-2 text-3xl font-black text-stamp-green">{normalProjects.length}</div>
          <div className="mt-1 text-[11px] text-stamp-green/80 font-medium">
            ดำเนินงานได้ตามแผนงาน
          </div>
        </div>
      </div>

      {/* Main Grid: Overdue Tasks & High-Risk Projects */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue Tasks List */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-stamp-red/10 text-stamp-red">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-800">งานที่เกินกำหนดส่ง (Overdue Tasks)</h3>
                <p className="text-[11px] text-slate-400">รายการงานทั้งหมดในระบบที่เกินกำหนดเวลา</p>
              </div>
            </div>
            <span className="rounded-full bg-stamp-red/10 px-2.5 py-0.5 text-xs font-bold text-stamp-red">
              {overdueTasks.length} รายการ
            </span>
          </div>

          {overdueTasks.length === 0 ? (
            <div className="my-auto py-12 text-center text-xs text-slate-400">
              <CheckCircle2 className="mx-auto h-8 w-8 text-stamp-green mb-2" />
              ดีมาก! ไม่มีงานที่เลยกำหนดในระบบ
            </div>
          ) : (
            <div className="max-h-[380px] overflow-y-auto space-y-2.5 pr-1">
              {overdueTasks.map(({ project, task, daysOverdue }) => (
                <div
                  key={task.id}
                  className="group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition hover:bg-white hover:border-slate-300 hover:shadow-xs"
                >
                  <div className="min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-accent-600 truncate">
                        {project.title}
                      </span>
                      <span className="shrink-0 rounded-md bg-stamp-red/10 px-2 py-0.5 text-[10px] font-extrabold text-stamp-red">
                        เลยกำหนด {daysOverdue} วัน
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate">{task.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      ผู้รับผิดชอบ: {task.assignee?.name || "ไม่ระบุ"} · กำหนดส่ง:{" "}
                      {new Date(task.dueDate!).toLocaleDateString("th-TH")}
                    </p>
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    className="shrink-0 flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition group-hover:bg-accent-500 group-hover:text-white"
                  >
                    ดูโครงงาน
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* High-Risk Projects List */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-stamp-amber/10 text-stamp-amber">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-800">วิเคราะห์สถานะความก้าวหน้า</h3>
                <p className="text-[11px] text-slate-400">สรุปภาพรวมความเสี่ยงของทุกโครงงาน</p>
              </div>
            </div>
          </div>

          <div className="max-h-[380px] overflow-y-auto space-y-3 pr-1">
            {projects.map((project) => {
              const projectOverdueCount = project.tasks?.filter(
                (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < now
              ).length || 0;

              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="group block rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:bg-white hover:border-slate-300 hover:shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-accent-500 transition-colors">
                        {project.title}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        ผู้สร้าง: {project.creator?.name} · {project.members?.length || 0} สมาชิก
                      </p>
                    </div>
                    <HealthBadge health={project.health} />
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-500">ความก้าวหน้างาน</span>
                      <span className="font-extrabold text-slate-800">{project.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          project.health === "DELAYED"
                            ? "bg-stamp-red"
                            : project.health === "AT_RISK"
                            ? "bg-stamp-amber"
                            : "bg-stamp-green"
                        }`}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Warning footer if overdue tasks exist */}
                  {projectOverdueCount > 0 && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-stamp-red">
                      <AlertTriangle className="h-3 w-3" />
                      มีงานเลยกำหนด {projectOverdueCount} งาน
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
