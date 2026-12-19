import { useEffect, useState } from "react";
import { X, Send, ChevronRight, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Task, Comment, Priority } from "../types";
import { PRIORITY_LABELS, STATUS_LABELS } from "../types";
import { getIssueKey } from "../lib/issueKey";
import { StatusBadge, PriorityBadge } from "./StatusBadge";

interface Props {
  task: Task;
  projectKey: string;
  projectId: string;
  members: { id: string; name: string }[];
  onClose: () => void;
  onUpdate: () => void;
  onDelete?: (taskId: string) => void;
}

export default function IssueDetailPanel({
  task,
  projectKey,
  projectId: _projectId,
  members,
  onClose,
  onUpdate,
  onDelete,
}: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);

  const issueKey = getIssueKey(projectKey, task.id);

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from("comments")
      .select(`id, content, created_at, user:profiles(id, name)`)
      .eq("task_id", task.id)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setComments(
        data.map((c: Record<string, unknown>) => ({
          id: c.id as string,
          content: c.content as string,
          createdAt: c.created_at as string,
          user: (Array.isArray(c.user) ? c.user[0] : c.user) as Comment["user"],
        }))
      );
    }
  };

  useEffect(() => {
    fetchComments();
  }, [task.id]);

  const updateTask = async (data: Partial<Task> & { assigneeId?: string | null }) => {
    const payload: Record<string, unknown> = {};
    if (data.status !== undefined) payload.status = data.status;
    if (data.priority !== undefined) payload.priority = data.priority;
    if (data.assigneeId !== undefined) payload.assignee_id = data.assigneeId;
    if (data.dueDate !== undefined) payload.due_date = data.dueDate ? new Date(data.dueDate).toISOString() : null;

    const { error } = await supabase.from("tasks").update(payload).eq("id", task.id);
    if (!error) onUpdate();
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("comments")
        .insert({ task_id: task.id, user_id: user.id, content: newComment })
        .select(`id, content, created_at, user:profiles(id, name)`)
        .single();
      if (error) throw error;

      setComments((prev) => [
        ...prev,
        {
          id: data.id,
          content: data.content,
          createdAt: data.created_at,
          user: (Array.isArray(data.user) ? data.user[0] : data.user) as Comment["user"],
        },
      ]);
      setNewComment("");
      onUpdate();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 animate-fade-in"
        onClick={onClose}
      />

      {/* Slide-in panel from right - Jira issue view */}
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[680px] flex-col bg-white shadow-2xl animate-slide-in-right">
        {/* Panel header */}
        <div className="flex items-center justify-between border-b border-jira-border px-5 py-3 bg-jira-bg">
          <div className="flex items-center gap-1 text-sm text-jira-text-sub">
            <span className="font-medium text-jira-blue hover:underline cursor-pointer">
              {projectKey}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-jira-blue">{issueKey}</span>
          </div>
          <div className="flex items-center gap-1">
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
                className="rounded p-1.5 text-jira-text-muted hover:bg-stamp-red/10 hover:text-stamp-red transition"
                title="ลบงานนี้"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1.5 text-jira-text-muted hover:bg-jira-column hover:text-jira-text transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Panel body */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-0">
            {/* Main content */}
            <div className="p-6 border-r border-jira-border">
              <h1 className="text-xl font-normal text-jira-text mb-4 leading-snug">
                {task.title}
              </h1>

              <div className="flex flex-wrap gap-2 mb-6">
                <StatusBadge status={task.status} />
                <PriorityBadge priority={task.priority} />
              </div>

              <h3 className="text-xs font-semibold uppercase text-jira-text-sub mb-2">
                รายละเอียด
              </h3>
              <div className="rounded border border-jira-border bg-jira-bg p-4 mb-6 min-h-[80px]">
                {task.description ? (
                  <p className="text-sm text-jira-text leading-relaxed whitespace-pre-wrap">
                    {task.description}
                  </p>
                ) : (
                  <p className="text-sm text-jira-text-muted italic">ไม่มีรายละเอียด</p>
                )}
              </div>

              {/* Activity / Comments */}
              <h3 className="text-xs font-semibold uppercase text-jira-text-sub mb-3">
                กิจกรรม
              </h3>
              <div className="space-y-3 mb-4 max-h-[300px] overflow-y-auto">
                {comments.length === 0 ? (
                  <p className="text-sm text-jira-text-muted py-4 text-center">
                    ยังไม่มีความคิดเห็น
                  </p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="flex gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-jira-blue text-xs font-bold text-white">
                        {c.user?.name?.charAt(0).toUpperCase() ?? "?"}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2 mb-1">
                          <span className="text-sm font-medium text-jira-text">
                            {c.user?.name}
                          </span>
                          <span className="text-xs text-jira-text-muted">
                            {new Date(c.createdAt).toLocaleString("th-TH", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-jira-text-sub leading-relaxed">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={submitComment} className="flex gap-2">
                <input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="เพิ่มความคิดเห็น..."
                  className="flex-1 rounded border border-jira-border px-3 py-2 text-sm focus:border-jira-blue focus:outline-none focus:ring-1 focus:ring-jira-blue"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded bg-jira-blue px-4 py-2 text-sm font-medium text-white hover:bg-jira-nav-hover disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Details sidebar */}
            <div className="p-5 bg-jira-bg space-y-5">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-jira-text-muted mb-1.5">
                  สถานะ
                </label>
                <select
                  value={task.status}
                  onChange={(e) => updateTask({ status: e.target.value as Task["status"] })}
                  className="w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm text-jira-text focus:border-jira-blue focus:outline-none"
                >
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-jira-text-muted mb-1.5">
                  ความสำคัญ
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => updateTask({ priority: e.target.value as Priority })}
                  className="w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm text-jira-text focus:border-jira-blue focus:outline-none"
                >
                  {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-jira-text-muted mb-1.5">
                  ผู้รับผิดชอบ
                </label>
                <select
                  value={task.assignee?.id ?? ""}
                  onChange={(e) => updateTask({ assigneeId: e.target.value || null })}
                  className="w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm text-jira-text focus:border-jira-blue focus:outline-none"
                >
                  <option value="">ไม่ระบุ</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              {task.dueDate && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-jira-text-muted mb-1.5">กำหนดส่ง</label>
                  <input
                    type="date"
                    value={task.dueDate.slice(0, 10)}
                    onChange={(event) => updateTask({ dueDate: event.target.value })}
                    className="w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm text-jira-text focus:border-jira-blue focus:outline-none"
                  />
                </div>
              )}
              {!task.dueDate && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-jira-text-muted mb-1.5">กำหนดส่ง</label>
                  <input
                    type="date"
                    onChange={(event) => updateTask({ dueDate: event.target.value })}
                    className="w-full rounded border border-jira-border bg-white px-2 py-1.5 text-sm text-jira-text focus:border-jira-blue focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
