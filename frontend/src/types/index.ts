export type Role = "STUDENT" | "ADVISOR" | "ADMIN";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
export interface BoardColumn {
  id: string;
  title: string;
  status: TaskStatus;
  position: number;
}
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type HealthStatus = "NORMAL" | "AT_RISK" | "DELAYED";
export type PhaseType =
  | "REQUIREMENT"
  | "DESIGN"
  | "IMPLEMENTATION"
  | "TESTING"
  | "DEPLOYMENT";
export type PhaseStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface User {
  id: string;
  email: string;
  name: string;
  studentId?: string | null;
  role: Role | null;
  approvalStatus: ApprovalStatus;
}

export interface ProjectMember {
  id: string;
  user: Pick<User, "id" | "name" | "email" | "studentId">;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string | null;
  columnId?: string | null;
  assignee?: { id: string; name: string } | null;
  _count?: { comments: number };
}

export interface ProjectPhase {
  id: string;
  phase: PhaseType;
  title?: string | null;
  sortOrder?: number | null;
  status: PhaseStatus;
  completedAt?: string | null;
}

export type MilestoneStatus = "PENDING" | "SUBMITTED" | "REVISION_REQUIRED" | "APPROVED";
export type MilestoneDecision = "APPROVED" | "REVISION_REQUIRED";
export interface Milestone {
  id: string; title: string; description?: string | null; dueDate: string; status: MilestoneStatus;
  submissions: { id: string; submissionUrl: string; version: string; note?: string | null; submittedAt: string }[];
  feedback: { id: string; content: string; decision: MilestoneDecision; createdAt: string; advisor: { id: string; name: string } }[];
}

export interface Project {
  id: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  progress: number;
  health: HealthStatus;
  creator: Pick<User, "id" | "name" | "email">;
  advisors: Pick<User, "id" | "name" | "email">[];
  /** @deprecated Use advisors; kept while older project views are migrated. */
  advisor?: Pick<User, "id" | "name" | "email"> | null;
  members: ProjectMember[];
  tasks: Task[];
  phases?: ProjectPhase[];
  _count?: { tasks: number };
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface Notification {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
  project?: { id: string; title: string } | null;
  task?: { id: string; title: string } | null;
}

export const PHASE_LABELS: Record<PhaseType, string> = {
  REQUIREMENT: "Requirement",
  DESIGN: "Design",
  IMPLEMENTATION: "Implementation",
  TESTING: "Testing",
  DEPLOYMENT: "Deployment",
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "รอดำเนินการ",
  IN_PROGRESS: "กำลังทำ",
  REVIEW: "ตรวจสอบ",
  DONE: "เสร็จแล้ว",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: "ต่ำ",
  MEDIUM: "ปานกลาง",
  HIGH: "สูง",
  URGENT: "เร่งด่วน",
};

export const HEALTH_LABELS: Record<HealthStatus, string> = {
  NORMAL: "ปกติ",
  AT_RISK: "เสี่ยง",
  DELAYED: "ล่าช้า",
};
