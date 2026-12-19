import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Check, Plus, Search, X, LayoutGrid, ShieldAlert } from "lucide-react";
import Layout from "../components/Layout";
import HealthBadge from "../components/HealthBadge";
import RiskDashboard from "../components/RiskDashboard";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { calculateHealth, calculateProgress } from "../lib/projectUtils";
import type { Project, User } from "../types";

type Advisor = Pick<User, "id" | "name" | "email">;
type ViewMode = "projects" | "risk";
const PHASES = ["REQUIREMENT", "DESIGN", "IMPLEMENTATION", "TESTING", "DEPLOYMENT"] as const;

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [advisorSearch, setAdvisorSearch] = useState("");
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("projects");

  const [form, setForm] = useState({
    title: "",
    description: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    advisorIds: [] as string[],
    softwareTemplate: true,
  });

  const projectSelect =
    "id,title,description,start_date,end_date,creator:profiles!projects_creator_id_fkey(id,name,email),members:project_members(id,user:profiles(id,name,email,student_id)),tasks(id,title,status,priority,due_date,assignee:profiles(id,name)),project_advisors(advisor:profiles(id,name,email))";

  const mapProject = (p: any): Project => ({
    id: p.id,
    title: p.title,
    description: p.description,
    startDate: p.start_date,
    endDate: p.end_date,
    progress: calculateProgress(p.tasks || []),
    health: calculateHealth(p.start_date, p.end_date, p.tasks || []),
    creator: Array.isArray(p.creator) ? p.creator[0] : p.creator,
    members: (p.members || []).map((m: any) => ({
      id: m.id,
      user: Array.isArray(m.user) ? m.user[0] : m.user,
    })),
    tasks: (p.tasks || []).map((t: any) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.due_date,
      assignee: Array.isArray(t.assignee) ? t.assignee[0] : t.assignee,
    })),
    advisors: (p.project_advisors || [])
      .map((x: any) => (Array.isArray(x.advisor) ? x.advisor[0] : x.advisor))
      .filter(Boolean),
  });

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      let query = supabase.from("projects").select(projectSelect).order("updated_at", { ascending: false });
      if (user.role === "ADVISOR") {
        const { data, error } = await supabase.from("project_advisors").select("project_id").eq("advisor_id", user.id);
        if (error) throw error;
        const ids = (data || []).map((x) => x.project_id);
        if (!ids.length) {
          setProjects([]);
          return;
        }
        query = query.in("id", ids);
      } else if (user.role === "STUDENT") {
        const { data: memberships, error: membershipError } = await supabase
          .from("project_members")
          .select("project_id")
          .eq("user_id", user.id);
        if (membershipError) throw membershipError;
        const ids = (memberships || []).map((x) => x.project_id);
        query = ids.length
          ? query.or(`creator_id.eq.${user.id},id.in.(${ids.join(",")})`)
          : query.eq("creator_id", user.id);
      }
      const { data, error } = await query;
      if (error) throw error;
      setProjects((data || []).map(mapProject));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAdvisors = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id,name,email")
      .eq("role", "ADVISOR")
      .eq("approval_status", "APPROVED");
    setAdvisors(data || []);
  };

  useEffect(() => {
    load();
  }, [user]);

  useEffect(() => {
    if (showCreate) loadAdvisors();
  }, [showCreate]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setError("");
    try {
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          title: form.title,
          description: form.description,
          start_date: new Date(form.startDate).toISOString(),
          end_date: new Date(form.endDate).toISOString(),
          creator_id: user.id,
        })
        .select()
        .single();
      if (projectError) throw projectError;
      const writes: PromiseLike<any>[] = [
        supabase.from("project_members").insert({ project_id: project.id, user_id: user.id }),
      ];
      if (form.advisorIds.length)
        writes.push(
          supabase.from("project_advisors").insert(
            form.advisorIds.map((advisor_id) => ({
              project_id: project.id,
              advisor_id,
            }))
          )
        );
      if (form.softwareTemplate) {
        writes.push(
          supabase.from("project_phases").insert(
            PHASES.map((phase, idx) => ({
              project_id: project.id,
              phase,
              sort_order: idx,
              status: idx === 0 ? "IN_PROGRESS" : "PENDING",
            }))
          )
        );
      }
      await Promise.all(writes);
      setShowCreate(false);
      setForm({
        title: "",
        description: "",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "",
        advisorIds: [],
        softwareTemplate: true,
      });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const filteredAdvisors = useMemo(
    () =>
      advisors.filter(
        (advisor) =>
          advisor.name.toLowerCase().includes(advisorSearch.toLowerCase()) ||
          advisor.email.toLowerCase().includes(advisorSearch.toLowerCase())
      ),
    [advisors, advisorSearch]
  );

  return (
    <Layout>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {user?.role === "ADVISOR"
              ? "โครงงานที่ปรึกษา"
              : user?.role === "ADMIN"
              ? "ภาพรวมโครงงาน"
              : "โครงงานของฉัน"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle Switch (Only for Advisor / Admin) */}
          {(user?.role === "ADVISOR" || user?.role === "ADMIN") && (
            <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode("projects")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === "projects"
                    ? "bg-white text-slate-800 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                โครงงานทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => setViewMode("risk")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  viewMode === "risk"
                    ? "bg-accent-500 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                แดชบอร์ดความเสี่ยง
              </button>
            </div>
          )}

          {user?.role === "STUDENT" && (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-accent-600 active:scale-95"
            >
              <Plus className="h-4 w-4" />
              สร้างโครงงาน
            </button>
          )}
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl bg-stamp-red/10 p-3 text-xs text-stamp-red">{error}</p>}

      {showCreate && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/30 backdrop-blur-xs p-4 pt-10">
          <form onSubmit={create} className="mx-auto w-full max-w-xl rounded-3xl bg-white p-7 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">สร้างโครงงานใหม่</h2>
                <p className="text-xs text-slate-400">เลือกอาจารย์จากรายชื่อที่ได้รับอนุมัติแล้ว</p>
              </div>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="h-5 w-5 text-slate-400 hover:text-slate-700" />
              </button>
            </div>
            <div className="space-y-4">
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="ชื่อโครงงาน"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-accent-500 focus:outline-none"
              />
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="รายละเอียดโครงงาน"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-accent-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-accent-500 focus:outline-none"
                />
                <input
                  required
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-accent-500 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.softwareTemplate}
                  onChange={(e) => setForm({ ...form, softwareTemplate: e.target.checked })}
                  className="h-4 w-4 rounded accent-accent-500"
                />
                สร้าง phase สำหรับ Software Development
              </label>
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  อาจารย์ที่ปรึกษา
                </label>
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={advisorSearch}
                    onChange={(e) => setAdvisorSearch(e.target.value)}
                    placeholder="ค้นหาอาจารย์ที่ปรึกษา"
                    className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-accent-500 focus:outline-none"
                  />
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200 p-2">
                  {filteredAdvisors.map((advisor) => {
                    const selected = form.advisorIds.includes(advisor.id);
                    return (
                      <button
                        key={advisor.id}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            advisorIds: selected
                              ? form.advisorIds.filter((id) => id !== advisor.id)
                              : [...form.advisorIds, advisor.id],
                          })
                        }
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          selected
                            ? "bg-accent-500/10 text-accent-700 font-semibold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div>
                          <p>{advisor.name}</p>
                          <p className="text-[11px] text-slate-400">{advisor.email}</p>
                        </div>
                        {selected && <Check className="h-4 w-4 text-accent-500" />}
                      </button>
                    );
                  })}
                  {filteredAdvisors.length === 0 && (
                    <p className="p-3 text-center text-xs text-slate-400">ไม่พบอาจารย์ที่ปรึกษา</p>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button className="flex-1 rounded-xl bg-accent-500 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-accent-600">
                สร้างโครงงาน
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-slate-400">กำลังโหลด...</p>
      ) : viewMode === "risk" ? (
        <RiskDashboard projects={projects} />
      ) : projects.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 py-20 text-center text-sm text-slate-400">
          ยังไม่มีโครงงาน
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="flex justify-between gap-3 mb-2">
                <h2 className="font-bold text-slate-800 group-hover:text-accent-500 transition-colors">
                  {p.title}
                </h2>
                <HealthBadge health={p.health} />
              </div>
              {p.description && (
                <p className="line-clamp-2 text-xs text-slate-500 mb-4">{p.description}</p>
              )}

              <div className="mt-auto space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1 font-semibold">
                    <span className="text-slate-500">ความก้าวหน้า</span>
                    <span className="text-accent-500 font-extrabold">{p.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/50">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        p.health === "DELAYED"
                          ? "bg-stamp-red"
                          : p.health === "AT_RISK"
                          ? "bg-stamp-amber"
                          : "bg-stamp-green"
                      }`}
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(p.endDate).toLocaleDateString("th-TH", {
                      day: "numeric",
                      month: "short",
                      year: "2-digit",
                    })}
                  </span>
                  <span>{p.members.length} สมาชิก</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
