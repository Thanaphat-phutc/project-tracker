import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, Pencil, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import HealthBadge from "../components/HealthBadge";
import KanbanBoard from "../components/KanbanBoard";
import Timeline from "../components/Timeline";
import Milestones from "../components/Milestones";
import IssueDetailPanel from "../components/IssueDetailPanel";
import ProjectActivity, { type ActivityItem } from "../components/ProjectActivity";
import CalendarView from "../components/CalendarView";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { calculateHealth, calculateProgress } from "../lib/projectUtils";
import type { BoardColumn, Project, Task, TaskStatus, PhaseStatus, Milestone, MilestoneDecision } from "../types";
import { PRIORITY_LABELS } from "../types";
import { getProjectKey } from "../lib/issueKey";

type Tab = "kanban" | "calendar" | "timeline" | "milestones" | "tasks" | "activity";
const defaultBoardColumns: BoardColumn[] = [
  { id: "TODO", title: "รอดำเนินการ", status: "TODO", position: 0 },
  { id: "IN_PROGRESS", title: "กำลังทำ", status: "IN_PROGRESS", position: 1 },
  { id: "REVIEW", title: "ตรวจสอบ", status: "REVIEW", position: 2 },
  { id: "DONE", title: "เสร็จแล้ว", status: "DONE", position: 3 },
];

const saveStoredMilestones = (projectId: string, list: Milestone[]) => {
  try {
    localStorage.setItem(`project_milestones_${projectId}`, JSON.stringify(list));
  } catch (e) {
    console.error(e);
  }
};

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const initialTab: Tab = user?.role === "ADVISOR" ? "milestones" : "kanban";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [project, setProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [memberFeedback, setMemberFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "MEDIUM" as const,
    dueDate: "",
    assigneeId: "",
    status: "TODO" as TaskStatus,
    columnId: null as string | null,
  });
  const [showEditProject, setShowEditProject] = useState(false);
  const [editProject, setEditProject] = useState({ title: "", description: "", endDate: "" });
  const [boardColumns, setBoardColumns] = useState<BoardColumn[]>(defaultBoardColumns);
  const [columnDialog, setColumnDialog] = useState<{ mode: "add" | "rename" | "delete"; columnId?: string } | null>(null);
  const [columnDraft, setColumnDraft] = useState("");
  const fetchSequence = useRef(0);

  const fetchProject = async () => {
    if (!id) return;
    const requestSequence = ++fetchSequence.current;
    try {
      const { data, error } = await supabase
        .from("projects")
        .select(`
          id, title, description, start_date, end_date, creator_id,
          creator:profiles!projects_creator_id_fkey(id, name, email),
          project_advisors(advisor:profiles(id, name, email)),
          members:project_members(id, user:profiles(id, name, email, student_id)),
          tasks(
            id, title, description, status, priority, due_date, assignee_id, column_id,
            assignee:profiles(id, name),
            comments(id)
          ),
          phases:project_phases(id, phase, title, sort_order, status, completed_at)
        `)
        .eq("id", id)
        .single();
      
      if (error) throw error;
      if (!data) return;

      let { data: columnsData, error: columnsError } = await supabase
        .from("project_board_columns")
        .select("id,title,status,position")
        .eq("project_id", id)
        .order("position");
      if (columnsError) throw columnsError;
      if (!columnsData?.length) {
        const defaults = defaultBoardColumns.map(({ title, status, position }) => ({ project_id: id, title, status, position }));
        const created = await supabase.from("project_board_columns").insert(defaults).select("id,title,status,position");
        if (created.error) throw created.error;
        columnsData = created.data;
      }... (เหลืออีก 6 KB)
