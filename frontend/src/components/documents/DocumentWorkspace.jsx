import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Download,
  FileText,
  IdCard,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import Topbar from "../layout/Topbar";
import { useInterns } from "../../hooks/useInterns";
import {
  downloadCardPdf,
  downloadDocument,
  downloadSecurityLetter,
} from "../../utils/download";

const TYPE_CONFIG = {
  security: {
    title: "Security Letter",
    eyebrow: "Official documentation",
    description:
      "Generate department-level security letters using the current PIAC intern records.",
    icon: ShieldCheck,
    actionLabel: "Download letter",
  },
  idCard: {
    title: "ID Card",
    eyebrow: "Identity management",
    description:
      "Generate and download official identification cards from registered intern profiles.",
    icon: IdCard,
    actionLabel: "Download ID card",
  },
  offer: {
    title: "Offer Letter",
    eyebrow: "Official documentation",
    description:
      "Issue offer letters directly from each intern's registered profile data.",
    icon: FileText,
    actionLabel: "Download offer letter",
  },
  certificate: {
    title: "Certificate",
    eyebrow: "Completion documents",
    description:
      "Create internship completion certificates from verified intern records.",
    icon: Award,
    actionLabel: "Download certificate",
  },
};

function logout(navigate) {
  localStorage.removeItem("pia_admin_token");
  navigate("/login");
}

export default function DocumentWorkspace({ type }) {
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;
  const navigate = useNavigate();
  const { interns, loading } = useInterns();
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const actionLockRef = useRef(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return interns;

    return interns.filter((intern) =>
      [
        intern.name,
        intern.unique_id,
        intern.department,
        intern.department_name,
        intern.university,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [interns, search]);

  const departmentGroups = useMemo(() => {
    const map = new Map();

    for (const intern of filtered) {
      const name = intern.department || intern.department_name || "Unassigned";
      const id = intern.department_id ?? name;

      if (!map.has(id)) {
        map.set(id, { id, name, interns: [] });
      }
      map.get(id).interns.push(intern);
    }

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [filtered]);

  async function runAction(intern) {
    if (actionLockRef.current !== null) return;
    actionLockRef.current = intern.id;
    setBusyId(intern.id);
    setError("");

    try {
      if (type === "idCard") {
        await downloadCardPdf(intern.id, intern.unique_id);
      } else if (type === "offer") {
        await downloadDocument(intern.id, "offer-letter");
      } else if (type === "certificate") {
        await downloadDocument(intern.id, "internship-certificate");
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "The document could not be generated."
      );
    } finally {
      actionLockRef.current = null;
      setBusyId(null);
    }
  }

  async function runSecurity(group) {
    if (actionLockRef.current !== null) return;
    actionLockRef.current = `dept-${group.id}`;
    setBusyId(`dept-${group.id}`);
    setError("");

    try {
      await downloadSecurityLetter(group.id, group.name);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "The department security letter could not be generated."
      );
    } finally {
      actionLockRef.current = null;
      setBusyId(null);
    }
  }

  const rows = type === "security" ? departmentGroups : filtered;

  return (
    <div className="min-h-screen bg-[#f3f5f2] text-pia-ink">
      <Topbar onLogout={() => logout(navigate)} />

      <main className="mx-auto max-w-[1280px] px-4 pb-12 pt-7 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <header className="mt-6 border-b border-[#dfe4df] pb-7">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#d8dfd9] bg-white text-pia-green">
              <Icon size={21} strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                {config.eyebrow}
              </p>
              <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
                {config.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                {config.description}
              </p>
            </div>
          </div>
        </header>

        <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe4df] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#e7ebe7] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-pia-ink">
                {type === "security" ? "Departments" : "Intern records"}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {loading
                  ? "Loading records..."
                  : `${rows.length} ${
                      type === "security" ? "departments" : "records"
                    } available`}
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  type === "security"
                    ? "Search department or intern"
                    : "Search intern, ID or department"
                }
                className="h-10 w-full rounded-lg border border-[#dfe4df] bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10"
              />
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
              <Loader2 size={18} className="animate-spin" />
              Loading records...
            </div>
          ) : rows.length === 0 ? (
            <div className="py-20 text-center text-sm text-slate-400">
              No matching records found.
            </div>
          ) : type === "security" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-sm">
                <thead className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Interns</th>
                    <th className="px-4 py-3.5">Count</th>
                    <th className="px-5 py-3.5 text-right">Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ed]">
                  {departmentGroups.map((group) => {
                    const preview = group.interns
                      .slice(0, 4)
                      .map((intern) => intern.name)
                      .join(", ");
                    const remaining = group.interns.length - 4;

                    return (
                      <tr
                        key={group.id}
                        className="transition-colors hover:bg-[#f7f9f7]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <ShieldCheck
                              size={17}
                              className="shrink-0 text-pia-green"
                              strokeWidth={1.8}
                            />
                            <span className="font-semibold text-pia-ink">
                              {group.name}
                            </span>
                          </div>
                        </td>
                        <td className="max-w-[420px] px-4 py-4 text-slate-500">
                          {preview}
                          {remaining > 0 ? ` and ${remaining} more` : ""}
                        </td>
                        <td className="px-4 py-4 text-slate-600">
                          {group.interns.length}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => runSecurity(group)}
                            disabled={busyId === `dept-${group.id}`}
                            className="inline-flex h-9 items-center gap-2 rounded-md bg-pia-green px-3.5 text-xs font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {busyId === `dept-${group.id}` ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Download size={14} />
                            )}
                            Download
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Intern</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">University</th>
                    <th className="px-5 py-3.5 text-right">Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0ed]">
                  {filtered.map((intern) => (
                    <tr
                      key={intern.id}
                      className="transition-colors hover:bg-[#f7f9f7]"
                    >
                      <td className="px-5 py-4">
                        <Link
                          to={`/interns/${intern.id}`}
                          className="font-semibold text-pia-ink transition hover:text-pia-green"
                        >
                          {intern.name}
                        </Link>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                          {intern.unique_id}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-500">
                        {intern.department || intern.department_name || "-"}
                      </td>
                      <td className="max-w-[260px] truncate px-4 py-4 text-slate-500">
                        {intern.university || "-"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => runAction(intern)}
                          disabled={busyId === intern.id}
                          className="inline-flex h-9 items-center gap-2 rounded-md bg-pia-green px-3.5 text-xs font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {busyId === intern.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Download size={14} />
                          )}
                          {config.actionLabel}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
