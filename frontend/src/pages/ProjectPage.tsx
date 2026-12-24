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
      }
      if (requestSequence !== fetchSequence.current) return;
      setBoardColumns((columnsData || []).map((column: any) => ({
        id: column.id,
        title: column.title,
        status: column.status as TaskStatus,
        position: column.position,
      })));

      const progress = calculateProgress(data.tasks || []);
      const health = calculateHealth(data.start_date, data.end_date, data.tasks || []);

      const formattedTasks = (data.tasks || []).map((t: any) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        status: t.status,
        priority: t.priority,
        dueDate: t.due_date,
        columnId: t.column_id,
        assignee: Array.isArray(t.assignee) ? t.assignee[0] : t.assignee,
        _count: { comments: t.comments?.length || 0 }
      }));

      const formattedPhases = (data.phases || []).map((p: any) => ({
        id: p.id,
        phase: p.phase,
        title: p.title,
        sortOrder: p.sort_order,
        status: p.status,
        completedAt: p.completed_at
      })).sort((a: any, b: any) => {
        if (a.sortOrder != null || b.sortOrder != null) return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        const order = ["REQUIREMENT", "DESIGN", "IMPLEMENTATION", "TESTING", "DEPLOYMENT"];
        return order.indexOf(a.phase) - order.indexOf(b.phase);
      });

      const creatorObj = Array.isArray(data.creator) ? data.creator[0] : data.creator;
      const advisors = (data.project_advisors || []).map((item: any) =>
        Array.isArray(item.advisor) ? item.advisor[0] : item.advisor
      ).filter(Boolean);
      const formattedMembers = (data.members || []).map((m: any) => {
        const u = Array.isArray(m.user) ? m.user[0] : m.user;
        return {
          id: m.id,
          user: u ? {
            id: u.id,
            name: u.name,
            email: u.email,
            studentId: u.student_id
          } : null
        };
      });

      if (requestSequence !== fetchSequence.current) return;
      setProject({
        id: data.id,
        title: data.title,
        description: data.description,
        startDate: data.start_date,
        endDate: data.end_date,
        progress,
        health,
        creator: creatorObj,
        advisors,
        advisor: advisors[0] ?? null,
        members: formattedMembers as any,
        tasks: formattedTasks,
        phases: formattedPhases
      });
      const { data: activityData } = await supabase
        .from("project_activity")
        .select("id,action,detail,created_at,actor:profiles(name)")
        .eq("project_id", id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (requestSequence === fetchSequence.current) {
        setActivity((activityData || []).map((item: any) => ({ id: item.id, action: item.action, detail: item.detail, createdAt: item.created_at, actor: Array.isArray(item.actor) ? item.actor[0] : item.actor })));
      }
      try {
        const { data: milestoneData, error: milestoneError } = await supabase
          .from("project_milestones")
          .select("id,title,description,due_date,status,submissions:milestone_submissions(id,submission_url,version,note,submitted_at),feedback:milestone_feedback(id,content,decision,created_at,advisor:profiles(id,name))")
          .eq("project_id", id).order("due_date");
        if (!milestoneError) {
          if (requestSequence !== fetchSequence.current) return;
          setMilestones((milestoneData || []).map((m: any) => {
            const submissions = (m.submissions || []).map((s: any) => ({ id: s.id, submissionUrl: s.submission_url, version: s.version || "v1.0", note: s.note, submittedAt: s.submitted_at }));
            const feedback = (m.feedback || []).map((f: any) => ({ id: f.id, content: f.content, decision: f.decision, createdAt: f.created_at, advisor: Array.isArray(f.advisor) ? f.advisor[0] : f.advisor }));
            const latestSubmission = submissions.reduce((latest: any, submission: any) => !latest || new Date(submission.submittedAt) > new Date(latest.submittedAt) ? submission : latest, null as any);
            const latestFeedback = feedback.reduce((latest: any, item: any) => !latest || new Date(item.createdAt) > new Date(latest.createdAt) ? item : latest, null as any);
            const status = latestSubmission && latestFeedback && new Date(latestSubmission.submittedAt) > new Date(latestFeedback.createdAt)
              ? "SUBMITTED"
              : latestFeedback?.decision || m.status;
            return { id: m.id, title: m.title, description: m.description, dueDate: m.due_date, status, submissions, feedback };
          }));
        } else {
          console.error("Error fetching milestones:", milestoneError);
          if (requestSequence === fetchSequence.current) setMilestones([]);
        }
      } catch (mErr) {
        console.error("Error fetching milestones:", mErr);
        if (requestSequence === fetchSequence.current) setMilestones([]);
      }
    } catch (err) {
      console.error("Error fetching project:", err);
    }
  };

  const [realtimeConnected, setRealtimeConnected] = useState(false);

  useEffect(() => {
    if (!id) return;

    fetchProject();

    const channel = supabase
      .channel(`project-${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
          filter: `project_id=eq.${id}`,
        },
        () => {
          fetchProject();
        }
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "project_board_columns", filter: `project_id=eq.${id}` }, fetchProject)
      .on("postgres_changes", { event: "*", schema: "public", table: "project_milestones", filter: `project_id=eq.${id}` }, fetchProject)
      .on("postgres_changes", { event: "*", schema: "public", table: "milestone_submissions" }, fetchProject)
      .on("postgres_changes", { event: "*", schema: "public", table: "milestone_feedback" }, fetchProject)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_phases",
          filter: `project_id=eq.${id}`,
        },
        () => {
          fetchProject();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_members",
          filter: `project_id=eq.${id}`,
        },
        () => {
          fetchProject();
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  useEffect(() => {
    if (tab === "milestones") fetchProject();
  }, [tab]);

  useEffect(() => {
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") fetchProject();
    };
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [id]);

  useEffect(() => {
    if (tab !== "milestones") return;
    const interval = window.setInterval(() => fetchProject(), 5000);
    return () => window.clearInterval(interval);
  }, [id, tab]);

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      const { error } = await supabase
        .from("tasks")
        .update({ status })
        .eq("id", taskId);
      if (error) throw error;
      await logActivity("status", `เปลี่ยนสถานะงานเป็น ${status}`, "task", taskId);
      fetchProject();
    } catch (err) {
      console.error(err);
    }
  };

  const logActivity = async (action: string, detail: string, entityType?: string, entityId?: string) => {
    if (!id || !user) return;
    await supabase.from("project_activity").insert({ project_id: id, actor_id: user.id, action, detail, entity_type: entityType, entity_id: entityId || null });
  };

  const saveBoardColumns = async (columns: BoardColumn[]) => {
    setBoardColumns(columns);
    if (!id) return;
    const updates = columns.map((column) => ({ id: column.id, project_id: id, title: column.title, status: column.status, position: column.position }));
    const { error } = await supabase.from("project_board_columns").upsert(updates);
    if (error) throw error;
  };

  const handleBoardColumnChange = async (taskId: string, columnId: string) => {
    const { error } = await supabase.from("tasks").update({ column_id: columnId }).eq("id", taskId);
    if (error) console.error(error);
    else fetchProject();
  };

  const addBoardColumn = () => {
    setColumnDraft("");
    setColumnDialog({ mode: "add" });
  };

  const openColumnDialog = (mode: "rename" | "delete") => {
    const column = boardColumns[0];
    if (!column) return;
    setColumnDraft(column.title);
    setColumnDialog({ mode, columnId: column.id });
  };

  const saveColumnDialog = async () => {
    if (!columnDialog) return;
    const column = boardColumns.find((item) => item.id === columnDialog.columnId);
    if (columnDialog.mode === "add") {
      if (!columnDraft.trim()) return;
      await saveBoardColumns([...boardColumns, { id: crypto.randomUUID(), title: columnDraft.trim(), status: "TODO", position: boardColumns.length }]);
    } else if (columnDialog.mode === "rename" && column && columnDraft.trim()) {
      await saveBoardColumns(boardColumns.map((item) => item.id === column.id ? { ...item, title: columnDraft.trim() } : item));
    } else if (columnDialog.mode === "delete" && column) {
      await deleteBoardColumn(column);
    }
    setColumnDialog(null);
  };

  const deleteBoardColumn = async (column: BoardColumn) => {
    if (boardColumns.length <= 1 || !window.confirm(`ลบคอลัมน์ “${column.title}” ใช่ไหม?`)) return;
    if (!id) return;
    const fallbackColumn = boardColumns.find((item) => item.id !== column.id);
    if (!fallbackColumn) return;
    const { error: taskError } = await supabase.from("tasks").update({ column_id: fallbackColumn.id, status: fallbackColumn.status }).eq("column_id", column.id);
    if (taskError) { console.error(taskError); return; }
    const { error: columnError } = await supabase.from("project_board_columns").delete().eq("id", column.id);
    if (columnError) { console.error(columnError); return; }
    const nextColumns = boardColumns.filter((item) => item.id !== column.id).map((item, position) => ({ ...item, position }));
    await saveBoardColumns(nextColumns);
    await fetchProject();
  };

  const handlePhaseUpdate = async (phaseId: string, status: PhaseStatus) => {
    try {
      const { data: updated, error } = await supabase
        .from("project_phases")
        .update({
          status,
          completed_at: status === "COMPLETED" ? new Date().toISOString() : null
        })
        .eq("id", phaseId)
        .select("id")
        .single();
      if (error || !updated) throw error || new Error("ไม่มีสิทธิ์แก้ไขสถานะ Timeline");
      fetchProject();
    } catch (err: any) {
      console.error(err);
      alert(`เปลี่ยนสถานะ Timeline ไม่สำเร็จ: ${err?.message || "ไม่ทราบสาเหตุ"}`);
    }
  };

  const createMilestone = async (data: { title: string; description: string; dueDate: string }) => {
    if (!id || !user) return;
    const { error } = await supabase.from("project_milestones").insert({ project_id: id, created_by: user.id, title: data.title, description: data.description || null, due_date: data.dueDate });
    if (error) {
      const newM: Milestone = {
        id: `local-m-${Date.now()}`,
        title: data.title,
        description: data.description || null,
        dueDate: data.dueDate,
        status: "PENDING",
        submissions: [],
        feedback: [],
      };
      const updated = [...milestones, newM];
      setMilestones(updated);
      saveStoredMilestones(id, updated);
      return;
    }
    await fetchProject();
  };

  const submitMilestone = async (milestone: Milestone, submissionUrl: string, note: string, version: string) => {
    if (!user || !id) return;
    const { error } = await supabase.from("milestone_submissions").insert({ milestone_id: milestone.id, submitted_by: user.id, submission_url: submissionUrl, version, note: note || null });
    if (error) {
      const newSub = {
        id: `sub-${Date.now()}`,
        submissionUrl,
        version,
        note: note || null,
        submittedAt: new Date().toISOString(),
      };
      const updated = milestones.map((m) =>
        m.id === milestone.id
          ? { ...m, status: "SUBMITTED" as const, submissions: [...m.submissions, newSub] }
          : m
      );
      setMilestones(updated);
      saveStoredMilestones(id, updated);
      return;
    }
    await supabase.from("project_milestones").update({ status: "SUBMITTED" }).eq("id", milestone.id);
    await logActivity("submission", `ส่งงาน ${milestone.title} (${version})`, "milestone", milestone.id);
    await fetchProject();
  };

  const giveFeedback = async (milestone: Milestone, decision: MilestoneDecision, content: string) => {
    if (!user || !id) return;
    const { error } = await supabase.from("milestone_feedback").insert({ milestone_id: milestone.id, advisor_id: user.id, decision, content });
    if (error) {
      console.error("Error saving milestone feedback:", error);
      alert(`บันทึกผลตรวจไม่สำเร็จ: ${error.message}`);
      return;
    }
    const { error: statusError } = await supabase.from("project_milestones").update({ status: decision }).eq("id", milestone.id);
    if (statusError) {
      console.error("Error updating milestone status:", statusError);
      alert(`อัปเดตสถานะหมุดหมายไม่สำเร็จ: ${statusError.message}`);
      return;
    }
    const recipients = project?.members.map(member => member.user.id).filter(memberId => memberId !== user.id) || [];
    if (recipients.length) await supabase.from("notifications").insert(recipients.map(user_id => ({ user_id, project_id: id, message: `อาจารย์ให้ผลตรวจหมุดหมาย: ${milestone.title}` })));
    await logActivity(decision === "APPROVED" ? "complete" : "feedback", `${decision === "APPROVED" ? "อนุมัติ" : "ขอแก้ไข"} ${milestone.title}`, "milestone", milestone.id);
    fetchProject();
  };

  const addPhase = async (title: string, status: PhaseStatus) => {
    if (!id) return;
    try {
      const nextOrder = Math.max(-1, ...(project?.phases || []).map(phase => phase.sortOrder ?? -1)) + 1;
      const { error } = await supabase.from("project_phases").insert({
        project_id: id,
        // The existing database enum requires a phase value; the editable title is shown to users.
        phase: "REQUIREMENT",
        title,
        sort_order: nextOrder,
        status,
        completed_at: status === "COMPLETED" ? new Date().toISOString() : null,
      });
      if (error) throw error;
      fetchProject();
    } catch (err: any) {
      console.error("Error adding timeline item:", err);
      alert(`เพิ่มรายการ Timeline ไม่สำเร็จ: ${err?.message || "ไม่ทราบสาเหตุ"}`);
    }
  };

  const renamePhase = async (phaseId: string, title: string) => {
    try {
      const { data: updated, error } = await supabase.from("project_phases").update({ title }).eq("id", phaseId).select("id").single();
      if (error || !updated) throw error || new Error("ไม่มีสิทธิ์แก้ไขรายการ Timeline");
      fetchProject();
    } catch (err: any) {
      console.error("Error renaming timeline item:", err);
      alert(`แก้ไขรายการ Timeline ไม่สำเร็จ: ${err?.message || "ไม่ทราบสาเหตุ"}`);
    }
  };

  const deletePhase = async (phaseId: string) => {
    if (!confirm("ต้องการลบรายการนี้ออกจาก Timeline ใช่ไหม?")) return;
    try {
      const { data: deleted, error } = await supabase.from("project_phases").delete().eq("id", phaseId).select("id").single();
      if (error || !deleted) throw error || new Error("ไม่มีสิทธิ์ลบรายการ Timeline");
      fetchProject();
    } catch (err: any) {
      console.error("Error deleting timeline item:", err);
      alert(`ลบรายการ Timeline ไม่สำเร็จ: ${err?.message || "ไม่ทราบสาเหตุ"}`);
    }
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = memberEmail.trim();
    if (!id || !email) return;
    setAddingMember(true);
    setMemberFeedback(null);
    try {
      const { data: addedRows, error } = await supabase.rpc("add_project_member_by_email", {
        target_project_id: id,
        member_email: email,
      });

      if (error) {
        setMemberFeedback({ type: "error", text: error.message || "ไม่สามารถเพิ่มสมาชิกได้" });
        return;
      }

      const added = Array.isArray(addedRows) ? addedRows[0] : addedRows;
      setMemberEmail("");
      setMemberFeedback({
        type: "success",
        text: `เพิ่มสมาชิก ${added?.name || email} เรียบร้อยแล้ว`,
      });
      await logActivity("member", `เพิ่มสมาชิก ${added?.name || email} เข้าโครงงาน`, "project", id);
      await fetchProject();
    } catch (err: any) {
      console.error(err);
      setMemberFeedback({ type: "error", text: err?.message || "เกิดข้อผิดพลาดในการเพิ่มสมาชิก" });
    } finally {
      setAddingMember(false);
    }
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const { data: task, error: taskError } = await supabase
        .from("tasks")
        .insert({
          title: newTask.title,
          description: newTask.description || null,
          priority: newTask.priority,
          due_date: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null,
          assignee_id: newTask.assigneeId || null,
          project_id: id,
          status: newTask.status
        })
        .select()
        .single();
      if (taskError) throw taskError;

      if (newTask.assigneeId) {
        await supabase.from("notifications").insert({
          user_id: newTask.assigneeId,
          message: `คุณได้รับมอบหมายงาน: ${newTask.title}`,
          project_id: id,
          task_id: task.id
        });
      }

      setShowNewTask(false);
      if (newTask.columnId && newTask.columnId !== "TODO" && task) {
        handleBoardColumnChange(task.id, newTask.columnId);
      }
      setNewTask({ title: "", description: "", priority: "MEDIUM", dueDate: "", assigneeId: "", status: "TODO", columnId: null });
      fetchProject();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTask = async (taskId: string): Promise<boolean> => {
    if (!confirm("ต้องการลบงานนี้ใช่ไหม? ไม่สามารถกู้คืนได้")) return false;
    try {
      await supabase.from("comments").delete().eq("task_id", taskId);
      await supabase.from("notifications").delete().eq("task_id", taskId);
      const { data: deleted, error } = await supabase.from("tasks").delete().eq("id", taskId).select("id").single();
      if (error || !deleted) throw error || new Error("ไม่มีสิทธิ์ลบงานนี้");
      if (selectedTask?.id === taskId) setSelectedTask(null);
      fetchProject();
      return true;
    } catch (err: any) {
      console.error(err);
      alert(`ลบงานไม่สำเร็จ: ${err?.message || "เกิดข้อผิดพลาด"}`);
      return false;
    }
  };

  const handleEditProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const { error } = await supabase
        .from("projects")
        .update({
          title: editProject.title,
          description: editProject.description,
          end_date: new Date(editProject.endDate).toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
      setShowEditProject(false);
      fetchProject();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteProject = async () => {
    if (!id || !project) return;
    if (!confirm(`ต้องการลบโครงงาน “${project.title}” ใช่ไหม?\nงาน Timeline ความคิดเห็น สมาชิก และข้อมูลที่เกี่ยวข้องจะถูกลบถาวร`)) return;
    try {
      const { data: tasks, error: tasksError } = await supabase.from("tasks").select("id").eq("project_id", id);
      if (tasksError) throw tasksError;
      const taskIds = (tasks || []).map(task => task.id);
      if (taskIds.length) {
        const { error } = await supabase.from("comments").delete().in("task_id", taskIds);
        if (error) throw error;
        const { error: notificationError } = await supabase.from("notifications").delete().in("task_id", taskIds);
        if (notificationError) throw notificationError;
      }
      const results = await Promise.all([
        supabase.from("notifications").delete().eq("project_id", id),
        supabase.from("tasks").delete().eq("project_id", id),
        supabase.from("project_phases").delete().eq("project_id", id),
        supabase.from("project_members").delete().eq("project_id", id),
        supabase.from("project_advisors").delete().eq("project_id", id),
      ]);
      const failed = results.find(result => result.error);
      if (failed?.error) throw failed.error;
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
      navigate("/", { replace: true });
    } catch (err: any) {
      console.error("Error deleting project:", err);
      alert(`ลบโครงงานไม่สำเร็จ: ${err?.message || "ไม่ทราบสาเหตุ"}`);
    }
  };

  if (!project) {
    return (
      <Layout>
        <div className="py-20 text-center text-slate-400 text-sm">กำลังโหลด...</div>
      </Layout>
    );
  }

  const memberMap = new Map<string, { id: string; name: string; email?: string; studentId?: string | null }>();
  if (project.creator?.id) {
    memberMap.set(project.creator.id, {
      id: project.creator.id,
      name: project.creator.name,
      email: project.creator.email,
    });
  }
  for (const m of project.members) {
    if (m.user?.id) {
      memberMap.set(m.user.id, m.user);
    }
  }
  const members = Array.from(memberMap.values());
  const activeSelectedTask = selectedTask
    ? project.tasks.find((t) => t.id === selectedTask.id) ?? selectedTask
    : null;
  const isAdvisor = user?.role === "ADVISOR";
  const canDeleteProject = user?.role === "ADMIN" || user?.id === project.creator?.id;
  return (
    <Layout>
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-accent-500 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับ
        </Link>
        {realtimeConnected && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stamp-green/10 px-3 py-1 text-xs font-medium text-stamp-green">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-stamp-green opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-stamp-green" />
            </span>
            Live
          </span>
        )}
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(240px,300px)_220px] lg:items-start">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900">{project.title}</h1>
            <HealthBadge health={project.health} />
            {!isAdvisor && <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditProject({
                    title: project.title,
                    description: project.description || "",
                    endDate: project.endDate.split("T")[0],
                  });
                  setShowEditProject(true);
                }}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                title="แก้ไขโครงงาน"
              >
                <Pencil className="h-4 w-4" />
              </button>
              {canDeleteProject && <button type="button" onClick={deleteProject} className="rounded-xl p-1.5 text-slate-400 hover:bg-stamp-red/10 hover:text-stamp-red transition" title="ลบโครงงาน"><Trash2 className="h-4 w-4" /></button>}
            </div>}
          </div>
          {project.description && (
            <p className="text-xs leading-relaxed text-slate-500">{project.description}</p>
          )}
          {project.advisor && project.advisors.length > 0 && (
            <p className="mt-1 text-xs font-medium text-slate-400">
              อาจารย์ที่ปรึกษา: <span className="text-slate-700 font-semibold">{project.advisor.name}</span>
            </p>
          )}
        </div>

        {!isAdvisor && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">เพิ่มสมาชิกในโครงงาน</p>
            <form onSubmit={addMember} className="flex gap-2">
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="อีเมลสมาชิก"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
              />
              <button
                type="submit"
                disabled={addingMember}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-accent-600 disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {addingMember ? "กำลังเพิ่ม..." : "เพิ่มสมาชิก"}
              </button>
            </form>
            {memberFeedback && (
              <p
                className={`mt-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                  memberFeedback.type === "success"
                    ? "bg-stamp-green/10 text-stamp-green"
                    : "bg-stamp-red/10 text-stamp-red"
                }`}
              >
                {memberFeedback.text}
              </p>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 min-w-[220px] shadow-xs">
          <div className="mb-2 flex justify-between text-xs font-semibold">
            <span className="text-slate-500 uppercase tracking-wider">ความก้าวหน้า</span>
            <span className="font-extrabold text-accent-500">{project.progress}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/50">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                project.health === "DELAYED"
                  ? "bg-stamp-red"
                  : project.health === "AT_RISK"
                  ? "bg-stamp-amber"
                  : "bg-stamp-green"
              }`}
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            กำหนดเสร็จ: {new Date(project.endDate).toLocaleDateString("th-TH", { day: 'numeric', month: 'short', year: '2-digit' })}
          </p>
        </div>
      </div>

      {(() => {
        const overdueTasks = project.tasks.filter(task => task.status !== "DONE" && task.dueDate && new Date(task.dueDate).getTime() < Date.now()).length;
        const overdueMilestones = milestones.filter(milestone => milestone.status !== "APPROVED" && new Date(`${milestone.dueDate}T23:59:59`).getTime() < Date.now()).length;
        const reviewWaiting = milestones.filter(milestone => milestone.status === "SUBMITTED").length;
        return <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-stamp-red/20 bg-stamp-red/5 p-4"><p className="text-xs font-bold text-stamp-red">งานเลยกำหนด</p><p className="mt-1 text-2xl font-extrabold text-slate-800">{overdueTasks + overdueMilestones}</p><p className="text-xs text-slate-500">งาน {overdueTasks} · หมุดหมาย {overdueMilestones}</p></div>
          <div className="rounded-2xl border border-stamp-amber/20 bg-stamp-amber/5 p-4"><p className="text-xs font-bold text-stamp-amber">รอตรวจจากอาจารย์</p><p className="mt-1 text-2xl font-extrabold text-slate-800">{reviewWaiting}</p><p className="text-xs text-slate-500">รายการที่นักศึกษาส่งแล้ว</p></div>
          <div className="rounded-2xl border border-stamp-green/20 bg-stamp-green/5 p-4"><p className="text-xs font-bold text-stamp-green">หมุดหมายผ่านแล้ว</p><p className="mt-1 text-2xl font-extrabold text-slate-800">{milestones.filter(m => m.status === "APPROVED").length}/{milestones.length}</p><p className="text-xs text-slate-500">ความก้าวหน้าตามแผน</p></div>
        </div>;
      })()}

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200/80 pb-4">
        {/* Advisor sees only the Milestone/Feedback tab */}
        {isAdvisor ? (
          <>
            <button type="button" onClick={() => setTab("calendar")} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === "calendar" ? "bg-accent-500 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>ปฏิทิน</button>
            <button type="button" onClick={() => setTab("milestones")} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === "milestones" ? "bg-accent-500 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>ส่งงาน &amp; Feedback</button>
            <button type="button" onClick={() => setTab("activity")} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === "activity" ? "bg-accent-500 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>ประวัติการทำงาน</button>
          </>
        ) : (
          ([
            { key: "kanban", label: "Kanban Board" },
            { key: "calendar", label: "ปฏิทิน" },
            { key: "timeline", label: "Timeline" },
            { key: "milestones", label: "ส่งงาน & Feedback" },
            { key: "tasks", label: "รายการงาน" },
            { key: "activity", label: "ประวัติการทำงาน" },
          ] as { key: Tab; label: string }[]).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                tab === key
                  ? "bg-accent-500 text-white shadow-xs"
                  : "bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))
        )}

      </div>

      {tab === "kanban" && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-sm font-bold text-slate-800">กระดานงาน</p><p className="text-xs text-slate-500">จัดการ workflow และย้ายงานระหว่างคอลัมน์</p></div>
            <div className="flex gap-2"><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={addBoardColumn} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-accent-500 hover:text-accent-600">+ เพิ่มคอลัมน์</button><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => openColumnDialog("rename")} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-accent-500 hover:text-accent-600">แก้ไขชื่อคอลัมน์</button><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => openColumnDialog("delete")} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-stamp-red hover:bg-stamp-red/5">ลบคอลัมน์</button></div>
          </div>
          <KanbanBoard
            tasks={project.tasks}
            columns={boardColumns}
            projectKey={getProjectKey(project.title)}
            onStatusChange={handleStatusChange}
            onColumnChange={(taskId, columnId) => handleBoardColumnChange(taskId, columnId)}
            onTaskClick={setSelectedTask}
            onAddTask={(status, columnId) => { setNewTask((current) => ({ ...current, status, columnId: columnId || null })); setShowNewTask(true); }}
            onDeleteTask={!isAdvisor ? deleteTask : undefined}
          />
        </>
      )}

      {columnDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {columnDialog.mode === "add" ? "เพิ่มคอลัมน์" : columnDialog.mode === "rename" ? "แก้ไขชื่อคอลัมน์" : "ลบคอลัมน์"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">จัดการ workflow ของ Kanban Board นี้</p>
              </div>
              <button type="button" onClick={() => setColumnDialog(null)}><span className="text-xl text-slate-400">×</span></button>
            </div>
            {columnDialog.mode !== "add" && (
              <select
                value={columnDialog.columnId}
                onChange={(event) => {
                  const selected = boardColumns.find((column) => column.id === event.target.value);
                  setColumnDialog({ ...columnDialog, columnId: event.target.value });
                  if (selected) setColumnDraft(selected.title);
                }}
                className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-accent-500"
              >
                {boardColumns.map((column) => <option key={column.id} value={column.id}>{column.title}</option>)}
              </select>
            )}
            {columnDialog.mode !== "delete" ? (
              <input autoFocus value={columnDraft} onChange={(event) => setColumnDraft(event.target.value)} placeholder="ชื่อคอลัมน์" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-accent-500" />
            ) : <p className="rounded-xl bg-stamp-red/5 p-3 text-sm text-slate-600">การ์ดในคอลัมน์นี้จะถูกย้ายกลับไปที่คอลัมน์แรก</p>}
            <div className="mt-5 flex gap-2"><button type="button" onClick={() => setColumnDialog(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600">ยกเลิก</button><button type="button" onClick={saveColumnDialog} className={`flex-1 rounded-xl py-2.5 text-sm font-bold text-white ${columnDialog.mode === "delete" ? "bg-stamp-red" : "bg-accent-500"}`}>{columnDialog.mode === "delete" ? "ยืนยันการลบ" : "บันทึก"}</button></div>
          </div>
        </div>
      )}

      {tab === "calendar" && (
        <CalendarView
          tasks={project.tasks}
          milestones={milestones}
          onTaskClick={setSelectedTask}
          onAddTask={(dateStr) => {
            setNewTask((cur) => ({ ...cur, dueDate: dateStr, status: "TODO", columnId: null }));
            setShowNewTask(true);
          }}
          readOnly={isAdvisor}
        />
      )}

      {tab === "timeline" && project.phases && (
        <Timeline
          phases={project.phases}
          onPhaseUpdate={handlePhaseUpdate}
          onAddPhase={addPhase}
          onRenamePhase={renamePhase}
          onDeletePhase={deletePhase}
          readOnly={isAdvisor}
        />
      )}

      {tab === "milestones" && <Milestones milestones={milestones} isAdvisor={isAdvisor} canManage={!isAdvisor} onCreate={createMilestone} onSubmit={submitMilestone} onFeedback={giveFeedback} />}

      {tab === "activity" && <ProjectActivity items={activity} />}

      {tab === "tasks" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              สมาชิกในโครงงาน ({members.length} คน)
            </p>
            <div className="flex flex-wrap gap-2">
              {members.map((member) => (
                <span
                  key={member.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  <span className="font-bold text-slate-900">{member.name}</span>
                  {member.email && <span className="text-slate-400">({member.email})</span>}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
            <table className="w-full text-xs">
              <thead className="bg-slate-50/80 text-left border-b border-slate-200/60">
                <tr>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-slate-600">งาน</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-slate-600">สถานะ</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-slate-600">ความสำคัญ</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-slate-600">ผู้รับผิดชอบ</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-slate-600">กำหนดส่ง</th>
                  {!isAdvisor && <th className="px-4 py-3 font-semibold"></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {project.tasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className="cursor-pointer transition hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-800">{task.title}</td>
                    <td className="px-4 py-3 font-medium text-slate-600">{task.status}</td>
                    <td className="px-4 py-3">{PRIORITY_LABELS[task.priority]}</td>
                    <td className="px-4 py-3 text-slate-600">{task.assignee?.name ?? "-"}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString("th-TH", { day: 'numeric', month: 'short' })
                        : "-"}
                    </td>
                    {!isAdvisor && (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-stamp-red/10 hover:text-stamp-red transition"
                          title="ลบงาน"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSelectedTask && (
        <IssueDetailPanel
          task={activeSelectedTask}
          projectKey={getProjectKey(project.title)}
          projectId={id!}
          members={members}
          onClose={() => setSelectedTask(null)}
          onUpdate={fetchProject}
          onDelete={!isAdvisor ? deleteTask : undefined}
        />
      )}

      {showNewTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
          <form
            onSubmit={createTask}
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          >
            <h2 className="mb-1 text-lg font-bold text-slate-900">เพิ่มงานใหม่</h2>
            <p className="mb-4 text-xs text-slate-400">ระบุรายละเอียดของงานและมอบหมายให้สมาชิก</p>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">ชื่องาน <span className="text-red-500">*</span></label>
                <input
                  placeholder="เช่น ออกแบบหน้า Login, เขียน API สมัครสมาชิก"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">รายละเอียดงาน</label>
                <textarea
                  placeholder="รายละเอียดสังเขป (ไม่บังคับ)"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm resize-none focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">ระดับความสำคัญ</label>
                <select
                  value={newTask.priority}
                  onChange={(e) =>
                    setNewTask({ ...newTask, priority: e.target.value as typeof newTask.priority })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 bg-white"
                >
                  {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">วันกำหนดส่ง (Deadline)</label>
                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2 text-xs focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">ผู้รับผิดชอบ</label>
                <select
                  value={newTask.assigneeId}
                  onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 bg-white"
                >
                  <option value="">ไม่ระบุผู้รับผิดชอบ</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowNewTask(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                ยกเลิก
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-accent-500 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-accent-600 transition">
                เพิ่มงาน
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
          <form
            onSubmit={handleEditProject}
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl"
          >
            <h2 className="mb-1 text-lg font-bold text-slate-900">แก้ไขโครงงาน</h2>
            <p className="mb-4 text-xs text-slate-400">แก้ไขข้อมูลพื้นฐานของโครงงาน</p>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">ชื่อโครงงาน <span className="text-red-500">*</span></label>
                <input
                  value={editProject.title}
                  onChange={(e) => setEditProject({ ...editProject, title: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">รายละเอียดโครงงาน</label>
                <textarea
                  value={editProject.description}
                  onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm resize-none focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">วันกำหนดส่งโครงงาน</label>
                <p className="mb-1.5 text-xs text-slate-400">วันที่คาดว่าโครงงานทั้งหมดจะแล้วเสร็จ</p>
                <input
                  type="date"
                  value={editProject.endDate}
                  onChange={(e) => setEditProject({ ...editProject, endDate: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-accent-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowEditProject(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                ยกเลิก
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-accent-500 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-accent-600 transition">
                บันทึก
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
