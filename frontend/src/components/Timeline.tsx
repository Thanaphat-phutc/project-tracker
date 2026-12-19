import { CheckCircle2, Circle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ProjectPhase, PhaseStatus } from "../types";
import { PHASE_LABELS } from "../types";

interface Props {
  phases: ProjectPhase[];
  onPhaseUpdate: (phaseId: string, status: PhaseStatus) => void;
  onAddPhase: (title: string, status: PhaseStatus) => void;
  onRenamePhase: (phaseId: string, title: string) => void;
  onDeletePhase: (phaseId: string) => void;
  readOnly?: boolean;
}

const statusConfig: Record<PhaseStatus, { label: string; className: string }> = {
  PENDING: { label: "รอดำเนินการ", className: "bg-slate-100 text-slate-600" },
  IN_PROGRESS: { label: "กำลังทำ", className: "bg-accent-500/10 text-accent-600" },
  COMPLETED: { label: "เสร็จแล้ว", className: "bg-stamp-green/10 text-stamp-green" },
};

const cycleStatus = (status: PhaseStatus): PhaseStatus => status === "PENDING" ? "IN_PROGRESS" : status === "IN_PROGRESS" ? "COMPLETED" : "PENDING";

export default function Timeline({ phases, onPhaseUpdate, onAddPhase, onRenamePhase, onDeletePhase, readOnly }: Props) {
  const [newTitle, setNewTitle] = useState("");
  const [newStatus, setNewStatus] = useState<PhaseStatus>("PENDING");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const sorted = [...phases].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    onAddPhase(title, newStatus);
    setNewTitle("");
    setNewStatus("PENDING");
  };

  return <div className="space-y-5">
    {!readOnly && <form onSubmit={add} className="flex flex-col gap-2 rounded-2xl border border-dashed border-accent-500/40 bg-accent-500/5 p-3 sm:flex-row">
      <input value={newTitle} onChange={event => setNewTitle(event.target.value)} placeholder="เพิ่มขั้นตอน เช่น ส่งรายงานฉบับสมบูรณ์" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-500" />
      <select value={newStatus} onChange={event => setNewStatus(event.target.value as PhaseStatus)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
        <option value="PENDING">รอดำเนินการ</option><option value="IN_PROGRESS">กำลังทำ</option><option value="COMPLETED">เสร็จแล้ว</option>
      </select>
      <button className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-white hover:bg-accent-600"><Plus className="h-4 w-4" />เพิ่มรายการ</button>
    </form>}

    {sorted.length === 0 ? <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white/40 py-14 text-center text-sm font-semibold text-slate-500">ยังไม่มีรายการใน Timeline</div> :
      <div className="relative ml-4 space-y-4 border-l-2 border-slate-200 pl-7">
        {sorted.map(phase => {
          const completed = phase.status === "COMPLETED";
          const inProgress = phase.status === "IN_PROGRESS";
          const title = phase.title || PHASE_LABELS[phase.phase];
          return <div key={phase.id} className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <button type="button" disabled={readOnly} onClick={() => onPhaseUpdate(phase.id, cycleStatus(phase.status))} title="เปลี่ยนสถานะ" className={`absolute -left-[43px] top-5 flex h-8 w-8 items-center justify-center rounded-full border-2 ${completed ? "border-stamp-green bg-stamp-green text-white" : inProgress ? "border-accent-500 bg-accent-500 text-white" : "border-slate-300 bg-white text-slate-400"}`}>
              {completed ? <CheckCircle2 className="h-4 w-4" /> : inProgress ? <Loader2 className="h-4 w-4 animate-spin" /> : <Circle className="h-4 w-4" />}
            </button>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-800">{title}</p>
                {completed && phase.completedAt && <p className="mt-1 text-xs text-slate-400">เสร็จเมื่อ {new Date(phase.completedAt).toLocaleDateString("th-TH")}</p>}
              </div>
              <div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusConfig[phase.status].className}`}>{statusConfig[phase.status].label}</span>{!readOnly && <><button type="button" onClick={() => { setEditingId(phase.id); setEditingTitle(title); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => onDeletePhase(phase.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-stamp-red/10 hover:text-stamp-red"><Trash2 className="h-4 w-4" /></button></>}</div>
            </div>
          </div>;
        })}
      </div>}
    {!readOnly && <p className="text-center text-xs text-slate-400">กดวงกลมเพื่อเปลี่ยนสถานะ · ใช้ปุ่มดินสอเพื่อแก้ชื่อ · ใช้ถังขยะเพื่อลบ</p>}
    {editingId && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={event => { event.preventDefault(); const title = editingTitle.trim(); if (title) onRenamePhase(editingId, title); setEditingId(null); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-slate-900">แก้ไขรายการ Timeline</h2>
        <label className="mt-4 block text-sm font-medium text-slate-700">ชื่อรายการ<input autoFocus value={editingTitle} onChange={event => setEditingTitle(event.target.value)} onInput={event => setEditingTitle((event.target as HTMLInputElement).value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20" /></label>
        <div className="mt-5 flex gap-2"><button type="button" onClick={() => setEditingId(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600">ยกเลิก</button><button className="flex-1 rounded-xl bg-accent-500 py-2.5 text-sm font-bold text-white">บันทึก</button></div>
      </form>
    </div>}
  </div>;
}
