import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", studentId: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      await register({ ...form, studentId: form.studentId || undefined });
      navigate("/");
    } catch (err: any) { setError(err?.message || "สมัครสมาชิกไม่สำเร็จ"); }
    finally { setLoading(false); }
  };
  const field = "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20";
  return <div className="flex min-h-screen items-center justify-center bg-paper p-4">
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
      <div className="mb-6 text-center"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-accent-500">New account</p><h1 className="text-2xl font-extrabold text-slate-900">สมัครสมาชิก</h1><p className="mt-2 text-xs text-slate-400">บัญชีใหม่จะรอการตรวจสอบและกำหนดสิทธิ์โดยผู้ดูแลระบบ</p></div>
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-xl bg-stamp-red/5 px-4 py-3 text-xs font-semibold text-stamp-red">{error}</p>}
        <label className="block text-xs font-semibold text-slate-600">ชื่อ-นามสกุล<input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} className={`${field} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">อีเมล<input required type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} className={`${field} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">รหัสผ่าน<input required minLength={6} type="password" value={form.password} onChange={e => setForm({...form, password:e.target.value})} className={`${field} mt-1`} /></label>
        <label className="block text-xs font-semibold text-slate-600">รหัสนักศึกษา <span className="font-normal text-slate-400">(ถ้ามี)</span><input value={form.studentId} onChange={e => setForm({...form, studentId:e.target.value})} className={`${field} mt-1`} /></label>
        <button disabled={loading} className="w-full rounded-xl bg-accent-500 py-3 text-sm font-semibold text-white disabled:opacity-50">{loading ? "กำลังสมัคร..." : "สมัครสมาชิก"}</button>
      </form>
      <p className="mt-6 text-center text-xs text-slate-500">มีบัญชีแล้ว? <Link to="/login" className="font-semibold text-accent-500">เข้าสู่ระบบ</Link></p>
    </div>
  </div>;
}
