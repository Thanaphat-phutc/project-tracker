import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AdminLoginPage() {
  const { login, logout, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN" && user.approvalStatus === "APPROVED") {
      navigate("/admin", { replace: true });
    }
  }, [authLoading, navigate, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const profile = await login(email, password);
      if (profile?.role === "ADMIN" && profile.approvalStatus === "APPROVED") {
        navigate("/admin", { replace: true });
        return;
      }
      await logout();
      setError("บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ");
    } catch {
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    } finally {
      setSubmitting(false);
    }
  };

  return <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
    <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-500/20 text-accent-400"><ShieldCheck className="h-6 w-6" /></div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-400">Restricted access</p>
        <h1 className="mt-2 text-2xl font-extrabold text-white">Admin Portal</h1>
        <p className="mt-2 text-sm text-slate-400">เข้าสู่ระบบสำหรับผู้ดูแลเท่านั้น</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}
        <label className="block text-sm font-medium text-slate-300">อีเมล<input type="email" required value={email} onChange={event => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-accent-400" /></label>
        <label className="block text-sm font-medium text-slate-300">รหัสผ่าน<input type="password" required value={password} onChange={event => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-accent-400" /></label>
        <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-500 py-3 font-bold text-white transition hover:bg-accent-600 disabled:opacity-50"><LockKeyhole className="h-4 w-4" />{submitting ? "กำลังตรวจสอบ..." : "เข้าสู่ Admin Portal"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">ต้องการเข้าสู่ระบบทั่วไป? <Link to="/login" className="font-semibold text-accent-400 hover:underline">ไปหน้าเข้าสู่ระบบ</Link></p>
    </div>
  </div>;
}
