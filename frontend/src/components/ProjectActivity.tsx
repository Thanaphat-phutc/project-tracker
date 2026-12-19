import { Activity, CheckCircle2, FileUp, MessageSquare, RefreshCw } from "lucide-react";

export interface ActivityItem {
  id: string;
  action: string;
  detail: string;
  actor?: { name: string } | null;
  createdAt: string;
}

export default function ProjectActivity({ items }: { items: ActivityItem[] }) {
  const icons = { status: RefreshCw, submission: FileUp, feedback: MessageSquare, complete: CheckCircle2 };
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500/10 text-accent-600"><Activity className="h-5 w-5" /></span>
        <div><h2 className="font-bold text-slate-800">ประวัติการทำงาน</h2><p className="text-xs text-slate-400">ติดตามทุกการเปลี่ยนแปลงในโครงงาน</p></div>
      </div>
      {items.length === 0 ? <p className="py-10 text-center text-sm text-slate-400">ยังไม่มีประวัติการทำงาน</p> : <div className="space-y-4">{items.map((item) => { const Icon = icons[item.action as keyof typeof icons] || Activity; return <div key={item.id} className="flex gap-3"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-800">{item.detail}</span><span className="text-xs text-slate-400">โดย {item.actor?.name || "ผู้ใช้"}</span></div><p className="mt-0.5 text-[11px] text-slate-400">{new Date(item.createdAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p></div></div>; })}</div>}
    </section>
  );
}
