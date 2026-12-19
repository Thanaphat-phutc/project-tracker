import type { HealthStatus } from "../types";

export function calculateProgress(tasks: { status: string }[]): number {
  if (!tasks || tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.status === "DONE").length;
  return Math.round((done / tasks.length) * 100);
}

export function calculateHealth(startDateStr: string, endDateStr: string, tasks: { status: string }[]): HealthStatus {
  const now = Date.now();
  const start = new Date(startDateStr).getTime();
  const end = new Date(endDateStr).getTime();
  const totalDuration = end - start;

  if (totalDuration <= 0) return "NORMAL";

  const timeProgress = Math.min(1, Math.max(0, (now - start) / totalDuration));
  const taskProgress = calculateProgress(tasks) / 100;
  const gap = taskProgress - timeProgress;

  if (gap >= -0.1) return "NORMAL";
  if (gap >= -0.25) return "AT_RISK";
  return "DELAYED";
}
