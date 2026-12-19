import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, History, MessageSquare, Plus, Send, XCircle } from "lucide-react";
import type { Milestone, MilestoneDecision } from "../types";
import { supabase } from "../lib/supabase";

type Props = {
  milestones: Milestone[];
  isAdvisor: boolean;
  canManage: boolean;
  onCreate: (data: { title: string; description: string; dueDate: string }) => Promise<void>;
  onSubmit: (milestone: Milestone, url: string, note: string, version: string) => Promise<void>;
  onFeedback: (milestone: Milestone, decision: MilestoneDecision, content: string) => Promise<void>;
};

const statusConfig: Record<
  Milestone["status"],
  { label: string; bg: string; dot: string }
> = {
  PENDING: { label: "รอส่งงาน", bg: "bg-slate-100 text-slate-600 border border-slate-300/80", dot: "bg-slate-400" },
  SUBMITTED: { label: "รอตรวจ", bg: "bg-accent-500/10 text-accent-700 border border-accent-500/30", dot: "bg-accent-500" },
  REVISION_REQUIRED: { label: "ขอแก้ไข", bg: "bg-stamp-amber/15 text-stamp-amber border border-stamp-amber/30", dot: "bg-stamp-amber" },
  APPROVED: { label: "ผ่านแล้ว ✓", bg: "bg-stamp-green/10 text-stamp-green border border-stamp-green/30", dot: "bg-stamp-green" },
};

export default function Milestones({ milestones, isAdvisor, canManage, onCreate, onSubmit, onFeedback }: Props) {
  const [form, setForm] = useState({ title: "", description: "", dueDate: "" });
  const [creating, setCreating] = useState(false);
  const [submission, setSubmission] = useState<Record<string, { url: string; note: string; version: string; file?: File }>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<Milestone["status"] | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [feedbackError, setFeedbackError] = useState<Record<string, string>>({});

  const isOverdue = (m: Milestone) =>
    m.status !== "APPROVED" && new Date(`${m.dueDate}T23:59:59`).getTime() < Date.now();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    await onCreate(form);
    setForm({ title: "", description: "", dueDate: "" });
    setCreating(false);
  };

  const handleSubmit = async (m: Milestone) => {
    const vals = submission[m.id] || { url: "", note: "", version: "v1.0" };
    if (!vals.url && !vals.file) return;
    setSubmitting({ ...submitting, [m.id]: true });
    let submissionUrl = vals.url;
    if (vals.file) {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        setSubmitting({ ...submitting, [m.id]: false });
        return;
      }
      const safeName = vals.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${authData.user.id}/${m.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("milestone-files").upload(path, vals.file, { upsert: false });
      if (uploadError) {
        setSubmitting({ ...submitting, [m.id]: false });
        return;
      }
      submissionUrl = supabase.storage.from("milestone-files").getPublicUrl(path).data.publicUrl;
    }
    await onSubmit(m, submissionUrl, vals.note, vals.version || "v1.0");
    setSubmission({ ...submission, [m.id]: { url: "", note: "", version: "v1.0" } });
    setSubmitting({ ...submitting, [m.id]: false });
  };

  const handleFeedback = async (m: Milestone, decision: MilestoneDecision) => {
    const content = (feedback[m.id] || "").trim();
    if (decision === "REVISION_REQUIRED" && !content) {
      setFeedbackError({ ...feedbackError, [m.id]: "กรุณาระบุสิ่งที่ต้องแก้ไขก่อนส่งผลตรวจ" });
      return;
    }
    setFeedbackError({ ...feedbackError, [m.id]: "" });
    await onFeedback(m, decision, content);
    setFeedback({ ...feedback, [m.id]: "" });
  };

  const visibleMilestones = useMemo(() => {
    const query = search.trim().toLowerCase();
    return milestones.filter((milestone) => {
      const matchesFilter = filter === "ALL" || milestone.status === filter;
      const matchesSearch = !query || `${milestone.title} ${milestone.description ?? ""}`.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [filter, milestones, search]);

  const approvedCount = milestones.filter((milestone) => milestone.status === "APPROVED").length;
  const progress = milestones.length ? Math.round((approvedCount / milestones.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ทั้งหมด</p><p className="mt-1 text-xl font-extrabold text-slate-800">{milestones.length}</p></div>
        <div className="rounded-xl border border-accent-500/20 bg-accent-500/5 p-3 shadow-2xs"><p className="text-[10px] font-bold uppercase tracking-wider text-accent-700">รอตรวจ</p><p className="mt-1 text-xl font-extrabold text-slate-800">{milestones.filter((m) => m.status === "SUBMITTED").length}</p></div>
        <div className="rounded-xl border border-stamp-amber/20 bg-stamp-amber/5 p-3 shadow-2xs"><p className="text-[10px] font-bold uppercase tracking-wider text-stamp-amber">ต้องแก้ไข</p><p className="mt-1 text-xl font-extrabold text-slate-800">{milestones.filter((m) => m.status === "REVISION_REQUIRED").length}</p></div>
        <div className="rounded-xl border border-stamp-green/20 bg-stamp-green/5 p-3 shadow-2xs"><p className="text-[10px] font-bold uppercase tracking-wider text-stamp-green">ผ่านแล้ว</p><p className="mt-1 text-xl font-extrabold text-slate-800">{milestones.filter((m) => m.status === "APPROVED").length}</p></div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-600"><span>ความคืบหน้าการส่งงาน</span><span className="text-accent-600">{progress}%</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${progress}%` }} /></div>
        <p className="mt-2 text-[11px] text-slate-400">อนุมัติแล้ว {approvedCount} จาก {milestones.length} หมุดหมาย</p>
      </div>

      {milestones.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาหมุดหมาย..." className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-500" />
          <select value={filter} onChange={(event) => setFilter(event.target.value as Milestone["status"] | "ALL")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-accent-500">
            <option value="ALL">ทุกสถานะ</option><option value="PENDING">รอส่งงาน</option><option value="SUBMITTED">รอตรวจ</option><option value="REVISION_REQUIRED">ต้องแก้ไข</option><option value="APPROVED">ผ่านแล้ว</option>
          </select>
        </div>
      )}

      {/* Create milestone form — students only */}
      {canManage && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-dashed border-accent-500/40 bg-accent-500/5 p-4"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-accent-600">
            + เพิ่มหมุดหมายใหม่
          </p>
          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto_auto]">
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="ชื่อหมุดหมาย เช่น ส่งบทที่ 1"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
            />
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="สิ่งที่ต้องส่ง (ถ้ามี)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
            />
            <input
              required
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-60 hover:bg-accent-600 transition"
            >
              <Plus className="h-4 w-4" />
              เพิ่ม
            </button>
          </div>
        </form>
      )}

      {/* Empty state */}
      {milestones.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white/40 py-16 text-center text-sm text-slate-400">
          ยังไม่มีหมุดหมายการส่งงาน
        </div>
      )}

      {/* Milestone cards */}
      {visibleMilestones.map((m) => {
        const latestFeedback = m.feedback.reduce((latest, item) => !latest || new Date(item.createdAt) > new Date(latest.createdAt) ? item : latest, null as typeof m.feedback[number] | null);
        const latestSubmission = m.submissions.reduce((latest, item) => !latest || new Date(item.submittedAt) > new Date(latest.submittedAt) ? item : latest, null as typeof m.submissions[number] | null);
        const effectiveStatus: Milestone["status"] = latestSubmission && latestFeedback && new Date(latestSubmission.submittedAt) > new Date(latestFeedback.createdAt)
          ? "SUBMITTED"
          : latestFeedback?.decision || m.status;
        const canReview = String(effectiveStatus) === "SUBMITTED";
        const cfg = statusConfig[effectiveStatus];
        const vals = submission[m.id] || { url: "", note: "", version: "v1.0" };
        const overdue = isOverdue({ ...m, status: effectiveStatus });
        const hasSubmission = m.submissions.length > 0;

        return (
          <article
            key={m.id}
            className={`rounded-2xl border bg-white p-5 shadow-xs transition ${
              overdue ? "border-stamp-red/40" : "border-slate-200/80"
            }`}
          >
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="font-bold text-slate-800 text-base">{m.title}</h3>
                {m.description && (
                  <p className="mt-0.5 text-sm text-slate-500">{m.description}</p>
                )}
                <p className={`mt-1.5 text-xs font-semibold ${overdue ? "text-stamp-red" : "text-slate-400"}`}>
                  ครบกำหนด {new Date(m.dueDate).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "2-digit" })}
                  {overdue && " · เลยกำหนดแล้ว"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">ส่งแล้ว {m.submissions.length} รอบ · Feedback {m.feedback.length} ครั้ง</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${cfg.bg}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                {cfg.label}
              </span>
            </div>

            <div className="mb-4 flex items-center gap-1">
              {["PENDING", "SUBMITTED", "APPROVED"].map((step, index) => {
                const reached = step === "PENDING" || (step === "SUBMITTED" && ["SUBMITTED", "REVISION_REQUIRED", "APPROVED"].includes(effectiveStatus)) || (step === "APPROVED" && effectiveStatus === "APPROVED");
                return <div key={step} className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${reached ? "bg-accent-500 text-white" : "bg-slate-100 text-slate-400"}`}>{index + 1}</span>
                  <span className={`truncate text-[10px] font-semibold ${reached ? "text-slate-700" : "text-slate-400"}`}>{step === "PENDING" ? "เตรียมส่ง" : step === "SUBMITTED" ? "รอตรวจ" : "อนุมัติ"}</span>
                  {index < 2 && <span className={`h-px min-w-3 flex-1 ${reached ? "bg-accent-300" : "bg-slate-200"}`} />}
                </div>;
              })}
            </div>

            {/* Submission history */}
            {m.submissions.map((s, index) => (
              <div
                key={s.id}
                className="mt-3 flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-sm"
              >
                {index === m.submissions.length - 1 ? <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" /> : <History className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                <div>
                  {index === m.submissions.length - 1 && <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-accent-600">การส่งล่าสุด</p>}
                  <p className="mb-1 text-xs font-bold text-slate-700">Version {s.version}</p>
                  <a
                    href={s.submissionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-accent-600 hover:underline break-all"
                  >
                    {s.submissionUrl}
                  </a>
                  {s.note && <p className="mt-1 text-slate-500">{s.note}</p>}
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    ส่งเมื่อ {new Date(s.submittedAt).toLocaleDateString("th-TH")}
                  </p>
                </div>
              </div>
            ))}

            {/* Feedback history */}
            {m.feedback.map((f) => (
              <div
                key={f.id}
                className={`mt-3 flex gap-3 rounded-xl border px-4 py-3 text-sm ${
                  f.decision === "APPROVED"
                    ? "border-stamp-green/30 bg-stamp-green/5"
                    : "border-stamp-amber/30 bg-stamp-amber/5"
                }`}
              >
                <MessageSquare
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    f.decision === "APPROVED" ? "text-stamp-green" : "text-stamp-amber"
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-800 text-xs">{f.advisor?.name ?? "อาจารย์"}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        f.decision === "APPROVED"
                          ? "bg-stamp-green/10 text-stamp-green"
                          : "bg-stamp-amber/15 text-stamp-amber"
                      }`}
                    >
                      {f.decision === "APPROVED" ? "✓ อนุมัติ" : "✏️ ขอแก้ไข"}
                    </span>
                  </div>
                  {f.content && (
                    <p className="mt-1 text-slate-600 leading-relaxed">{f.content}</p>
                  )}
                </div>
              </div>
            ))}

            {/* Student: submit form */}
            {!isAdvisor && effectiveStatus !== "APPROVED" && (
              <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <div className="space-y-2">
                  <input value={vals.version} onChange={(e) => setSubmission({ ...submission, [m.id]: { ...vals, version: e.target.value } })} placeholder="Version เช่น v1.0" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none" />
                  <input type="url" value={vals.url} onChange={(e) => setSubmission({ ...submission, [m.id]: { ...vals, url: e.target.value } })} placeholder="ลิงก์ Google Drive / GitHub / Vercel" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none" />
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-500 hover:border-accent-500 hover:text-accent-600">
                    <input type="file" className="sr-only" onChange={(e) => setSubmission({ ...submission, [m.id]: { ...vals, file: e.target.files?.[0] } })} />
                    {vals.file ? `ไฟล์: ${vals.file.name}` : "แนบไฟล์จากเครื่อง"}
                  </label>
                </div>
                <input value={vals.note} onChange={(e) => setSubmission({ ...submission, [m.id]: { ...vals, note: e.target.value } })} placeholder="หมายเหตุ (ไม่บังคับ)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none" />
                <button
                  type="button"
                  disabled={(!vals.url && !vals.file) || submitting[m.id]}
                  onClick={() => handleSubmit(m)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40 hover:bg-accent-600 transition"
                >
                  <Send className="h-4 w-4" />
                  ส่งงาน
                </button>
              </div>
            )}

            {/* Advisor: review form — shown when student has submitted */}
            {isAdvisor && hasSubmission && canReview && (
              <div className="mt-4 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">ตรวจงาน</p>
                <textarea
                  value={feedback[m.id] || ""}
                  onChange={(e) => setFeedback({ ...feedback, [m.id]: e.target.value })}
                  placeholder="เขียน Feedback ให้นักศึกษา (ไม่บังคับ)"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
                />
                {feedbackError[m.id] && <p className="text-xs font-semibold text-stamp-red">{feedbackError[m.id]}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback(m, "REVISION_REQUIRED")}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-stamp-amber/50 bg-stamp-amber/10 px-4 py-2.5 text-sm font-bold text-stamp-amber hover:bg-stamp-amber/20 transition"
                  >
                    <XCircle className="h-4 w-4" />
                    ขอแก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback(m, "APPROVED")}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stamp-green px-4 py-2.5 text-sm font-bold text-white hover:bg-stamp-green/90 transition"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    อนุมัติ
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
