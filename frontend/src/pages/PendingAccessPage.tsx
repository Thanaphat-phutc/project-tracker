import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function PendingAccessPage() {
  const { user, logout } = useAuth();
  const rejected = user?.approvalStatus === "REJECTED";
  return <main className="flex min-h-screen items-center justify-center bg-paper p-4"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
    <p className={`mx-auto mb-4 inline-flex rounded-full px-3 py-1 text-xs font-bold ${rejected ? "bg-stamp-red/10 text-stamp-red" : "bg-stamp-amber/10 text-stamp-amber"}`}>{rejected ? "REJECTED" : "PENDING REVIEW"}</p>
    <h1 className="text-2xl font-extrabold text-slate-900">{rejected ? "คำขอของคุณไม่ได้รับอนุมัติ" : "บัญชีกำลังรอการอนุมัติ"}</h1>
    <p className="mt-3 text-sm leading-relaxed text-slate-500">{rejected ? "โปรดติดต่อผู้ดูแลระบบหากต้องการข้อมูลเพิ่มเติม" : "ผู้ดูแลระบบจะตรวจสอบข้อมูลและกำหนดสิทธิ์การใช้งานให้คุณ"}</p>
    <button onClick={() => logout()} className="mt-7 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"><LogOut className="h-4 w-4" />ออกจากระบบ</button>
  </section></main>;
}
