import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  GraduationCap,
  Plus,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import client from "../api/client";
import Topbar from "../components/layout/Topbar";
import StaffForm from "../components/staff/StaffForm";
import StaffTable from "../components/staff/StaffTable";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";
import { useInterns } from "../hooks/useInterns";

const STAFF_TYPES = {
  managers: {
    label: "Managers",
    singular: "Manager",
    endpoint: "/managers",
    internKey: "manager_id",
    icon: Briefcase,
  },
  supervisors: {
    label: "Supervisors",
    singular: "Supervisor",
    endpoint: "/supervisors",
    internKey: "supervisor_id",
    icon: UserCheck,
  },
  mentors: {
    label: "Mentors",
    singular: "Mentor",
    endpoint: "/mentors",
    internKey: "mentor_id",
    icon: GraduationCap,
  },
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string" ? detail : "The requested action could not be completed.";
}

export default function DepartmentStaff() {
  const navigate = useNavigate();
  const staff = useDepartmentStaff();
  const { interns, loading: internsLoading, error: internsError } = useInterns();
  const [activeType, setActiveType] = useState("managers");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [editor, setEditor] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const config = STAFF_TYPES[activeType];
  const records = staff[activeType] || [];

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesDepartment =
        departmentFilter === "all" ||
        String(record.department_id) === departmentFilter;
      const matchesSearch =
        !term ||
        [record.name, record.designation, record.department_name]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));

      return matchesDepartment && matchesSearch;
    });
  }, [records, search, departmentFilter]);

  const assignmentCounts = useMemo(() => {
    const counts = new Map();
    for (const intern of interns) {
      const staffId = intern[config.internKey];
      if (staffId != null) {
        counts.set(staffId, (counts.get(staffId) || 0) + 1);
      }
    }
    return counts;
  }, [interns, config.internKey]);

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  function changeType(type) {
    setActiveType(type);
    setSearch("");
    setEditor(null);
    setActionError("");
  }

  async function saveStaff(payload) {
    setActionError("");
    if (editor?.item) {
      await client.put(`${config.endpoint}/${editor.item.id}`, payload);
    } else {
      await client.post(`${config.endpoint}/`, payload);
    }
    await staff.reload();
  }

  async function deleteStaff(record) {
    const confirmed = window.confirm(
      `Delete ${record.name}? This is only allowed when no interns are assigned to this ${config.singular.toLowerCase()}.`
    );
    if (!confirmed) return;

    setDeletingId(record.id);
    setActionError("");
    try {
      await client.delete(`${config.endpoint}/${record.id}`);
      await staff.reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  const loadError = staff.error || internsError;
  const loading = staff.loading || internsLoading;

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1320px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <header className="border-b border-white/70 pb-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                <Users size={14} />
                Department administration
              </div>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
                Department staff
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Maintain the managers, supervisors and mentors available for intern assignments across PIAC departments.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEditor({ item: null })}
              disabled={staff.loading || staff.departments.length === 0}
              className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-50 lg:self-auto"
            >
              <Plus size={16} />
              Add {config.singular.toLowerCase()}
            </button>
          </div>
        </header>

        <section className="mt-6 overflow-hidden rounded-lg border border-white/80 bg-white/95 shadow-[0_18px_50px_-40px_rgba(18,38,28,0.55)] backdrop-blur-sm">
          <div className="flex flex-col border-b border-[#e5e9e5] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex overflow-x-auto px-3 sm:px-5">
              {Object.entries(STAFF_TYPES).map(([key, item]) => {
                const Icon = item.icon;
                const active = activeType === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => changeType(key)}
                    className={`relative flex h-14 shrink-0 items-center gap-2 px-3 text-sm font-semibold transition-colors sm:px-4 ${
                      active
                        ? "text-pia-green after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-pia-green"
                        : "text-slate-400 hover:text-pia-ink"
                    }`}
                  >
                    <Icon size={16} />
                    {item.label}
                    <span className="font-mono text-[10px] text-slate-400">
                      {staff[key]?.length || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 border-t border-[#edf0ed] px-5 py-4 sm:flex-row lg:border-l lg:border-t-0">
              <div className="relative min-w-0 sm:w-72">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${config.label.toLowerCase()}`}
                  className="h-10 w-full rounded-md border border-[#d9dfda] bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                />
              </div>

              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="h-10 rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-slate-600 outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
              >
                <option value="all">All departments</option>
                {staff.departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-[#edf0ed] px-5 py-3 text-xs text-slate-400">
            <span>
              {loading
                ? "Loading staff records..."
                : `${filteredRecords.length} of ${records.length} ${config.label.toLowerCase()}`}
            </span>
            <span>Assignments are restricted to matching departments</span>
          </div>

          {(loadError || actionError) && (
            <div className="m-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {actionError || loadError}
            </div>
          )}

          <StaffTable
            records={filteredRecords}
            loading={loading}
            roleLabel={config.singular}
            assignmentCounts={assignmentCounts}
            deletingId={deletingId}
            onEdit={(item) => setEditor({ item })}
            onDelete={deleteStaff}
          />
        </section>
      </main>

      {editor && (
        <StaffForm
          roleLabel={config.singular}
          item={editor.item}
          departments={staff.departments}
          defaultDepartmentId={
            departmentFilter === "all" ? null : Number(departmentFilter)
          }
          onSave={saveStaff}
          onClose={() => setEditor(null)}
        />
      )}
    </div>
  );
}
