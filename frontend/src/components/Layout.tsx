import { Link, useNavigate } from "react-router-dom";
import { LogOut, User, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationDropdown from "./NotificationDropdown";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="group flex items-baseline gap-2">
            <span className="text-lg font-black tracking-tight text-slate-800 transition group-hover:text-accent-500">
              PROJECT
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-accent-500">
              Tracker
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user?.role === "ADMIN" && <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-accent-600 hover:bg-accent-500/10"><Shield className="h-4 w-4" />จัดการผู้ใช้</Link>}
            <NotificationDropdown />
            
            <div className="h-4 w-px bg-slate-200" />

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl border border-slate-200/60 bg-slate-50/50 px-3 py-1.5 transition hover:bg-white hover:border-slate-300 hover:shadow-xs"
              title="แก้ไขโปรไฟล์"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-500/10 text-xs font-bold text-accent-500">
                {user?.name ? user.name.charAt(0).toUpperCase() : <User className="h-3.5 w-3.5" />}
              </div>
              <div className="text-left text-xs">
                <p className="font-semibold text-slate-800 leading-tight">{user?.name}</p>
                <p className="text-[11px] text-slate-400 leading-tight">
                  {user?.role === "ADVISOR" ? "อาจารย์ที่ปรึกษา" : "นักศึกษา"}
                  {user?.studentId && ` · ${user.studentId}`}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              title="ออกจากระบบ"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
