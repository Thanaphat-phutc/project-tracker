import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, CheckCircle } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

export default function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setStudentId(user.studentId || "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSaved(false);
    try {
      const updates: Record<string, string> = { name };
      if (user.role === "STUDENT") {
        updates.student_id = studentId;
      }
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);
      if (error) throw error;
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("เกิดข้อผิดพลาดในการบันทึก");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <Layout>
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-accent-500 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับหน้าหลัก
      </Link>

      <div className="mx-auto max-w-lg">
        <h1 className="mb-1 text-2xl font-extrabold text-slate-900">โปรไฟล์ของฉัน</h1>
        <p className="mb-6 text-xs text-slate-400">แก้ไขข้อมูลส่วนตัวของคุณ</p>

        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <div className="space-y-4">
            {/* Email - read only */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                อีเมล
              </label>
              <p className="mb-1 text-[11px] text-slate-400">
                อีเมลที่ใช้เข้าสู่ระบบ (ไม่สามารถเปลี่ยนได้)
              </p>
              <input
                value={user.email}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Role - read only */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                บทบาท
              </label>
              <input
                value={user.role === "ADVISOR" ? "อาจารย์ที่ปรึกษา" : "นักศึกษา"}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Name - editable */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                ชื่อ-นามสกุล <span className="text-red-500">*</span>
              </label>
              <p className="mb-1 text-[11px] text-slate-400">
                ชื่อที่แสดงในระบบและเพื่อนร่วมทีมจะเห็น
              </p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="เช่น สมชาย ใจดี"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
              />
            </div>

            {/* Student ID - editable, only for students */}
            {user.role === "STUDENT" && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  รหัสนักศึกษา
                </label>
                <p className="mb-1 text-[11px] text-slate-400">
                  รหัสประจำตัวนักศึกษาที่มหาวิทยาลัยกำหนด
                </p>
                <input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="เช่น 6540001234"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-2.5 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-50 transition-all shadow-xs"
            >
              <Save className="h-4 w-4" />
              {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-xs font-bold text-stamp-green">
                <CheckCircle className="h-4 w-4" />
                บันทึกเรียบร้อยแล้ว
              </span>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
