import { useEffect, useState } from "react";
import { X, Send } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Task, Comment, Priority } from "../types";
import { PRIORITY_LABELS, STATUS_LABELS } from "../types";

interface Props {
  task: Task;
  projectId: string;
  members: { id: string; name: string }[];
  onClose: () => void;
  onUpdate: () => void;
}

export default function TaskModal({ task, projectId: _projectId, members, onClose, onUpdate }: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from("comments")
      .select(`
        id, content, created_at,
        user:profiles(id, name)
      `)
      .eq("task_id", task.id)
      .order("created_at", { ascending: true });
    
    if (error) {
      console.error(error);
    } else {
      const formatted = (data || []).map((c: any) => ({
        id: c.id,
        content: c.content,
        createdAt: c.created_at,
        user: Array.isArray(c.user) ? c.user[0] : c.user
      }));
      setComments(formatted);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [task.id]);

  const updateTask = async (data: Partial<Task> & { assigneeId?: string | null }) => {
    const payload: any = {};
    if (data.status !== undefined) payload.status = data.status;
    if (data.priority !== undefined) payload.priority = data.priority;
    if (data.assigneeId !== undefined) payload.assignee_id = data.assigneeId;

    const { error } = await supabase
      .from("tasks")
      .update(payload)
      .eq("id", task.id);
    
    if (error) {
      console.error(error);
    } else {
      onUpdate();
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("comments")
        .insert({
          task_id: task.id,
          user_id: user.id,
          content: newComment
        })
        .select(`
          id, content, created_at,
          user:profiles(id, name)
        `)
        .single();
      
      if (error) throw error;
      
      const formatted = {
        id: data.id,
        content: data.content,
        createdAt: data.created_at,
        user: Array.isArray(data.user) ? data.user[0] : data.user
      };
      
      setComments((prev) => [...prev, formatted]);
      setNewComment("");
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
          <div>
            <span className="inline-block rounded-md bg-accent-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-500 mb-1">
              Task Details
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">{task.title}</h2>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">สถานะ</label>
              <select
                value={task.status}
                onChange={(e) => updateTask({ status: e.target.value as Task["status"] })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 bg-white"
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">ความสำคัญ</label>
              <select
                value={task.priority}
                onChange={(e) => updateTask({ priority: e.target.value as Priority })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 bg-white"
              >
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">ผู้รับผิดชอบ</label>
            <select
              value={task.assignee?.id ?? ""}
              onChange={(e) =>
                updateTask({ assigneeId: e.target.value || null })
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 bg-white"
            >
              <option value="">ไม่ระบุผู้รับผิดชอบ</option>
              {members.filter((m) => m != null && m.id != null).map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          {task.description && (
            <div className="rounded-2xl border border-slate-200/60 bg-slate-50/60 p-3.5">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">รายละเอียด</label>
              <p className="text-xs leading-relaxed text-slate-700">{task.description}</p>
            </div>
          )}

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">ความคิดเห็น ({comments.length})</h3>
            <div className="mb-3 max-h-48 space-y-2 overflow-y-auto pr-1">
              {comments.length === 0 && (
                <p className="py-4 text-center text-xs text-slate-400">ยังไม่มีความคิดเห็น</p>
              )}
              {comments.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200/50 bg-slate-50/70 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{c.user?.name ?? "Unknown"}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(c.createdAt).toLocaleString("th-TH", { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{c.content}</p>
                </div>
              ))}
            </div>

            <form onSubmit={submitComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="เขียนความคิดเห็น..."
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center rounded-xl bg-accent-500 px-4 py-2 text-white transition hover:bg-accent-600 active:scale-95 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
