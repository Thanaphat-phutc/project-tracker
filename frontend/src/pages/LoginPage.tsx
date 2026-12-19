import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const profile = await login(email, password);
      navigate(profile?.role === "ADMIN" && profile.approvalStatus === "APPROVED" ? "/admin" : "/");
    } catch {
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 bg-paper">
      {/* Delicate background grid */}
      <div 
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: `linear-gradient(to right, var(--color-paper-line) 1px, transparent 1px), linear-gradient(to bottom, var(--color-paper-line) 1px, transparent 1px)`,
          backgroundSize: '32px 32px'
        }}
      />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200/80 bg-white/95 p-8 shadow-xl backdrop-blur-xs">
        <div className="mb-8 text-center">
          <div className="inline-block rounded-full bg-accent-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-500 mb-3">
            System Authentication
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">เข้าสู่ระบบ</h1>
          <p className="mt-1 text-xs text-slate-400">ระบบติดตามและบริหารจัดการความก้าวหน้าโครงงาน</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-stamp-red/20 bg-stamp-red/5 px-4 py-3 text-xs font-semibold text-stamp-red">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">อีเมล</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm transition focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">รหัสผ่าน</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm transition focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent-500 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600 active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          ยังไม่มีบัญชี?{" "}
          <Link to="/register" className="font-semibold text-accent-500 hover:underline">
            สมัครสมาชิก
          </Link>
        </p>

        <div className="mt-6 rounded-2xl border border-slate-200/60 bg-slate-50/70 p-3.5 text-xs text-slate-500">
          <p className="font-bold text-slate-700 mb-1">ทดสอบด้วยบัญชีตัวอย่าง:</p>
          <div className="space-y-0.5 text-[11px] font-mono text-slate-600">
            <p>นักศึกษา: thanaphat@example.com / student123</p>
            <p>อาจารย์: advisor@example.com / advisor123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
