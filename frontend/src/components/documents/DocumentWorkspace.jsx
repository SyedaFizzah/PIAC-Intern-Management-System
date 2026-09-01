import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import client from "../../api/client";
import Topbar from "../layout/Topbar";
import BulkDocumentGenerationModal from "./BulkDocumentGenerationModal";
import DocumentGenerationModal from "./DocumentGenerationModal";
import {
  downloadBulkDocuments,
  downloadBulkIdCards,
  downloadCardPdf,
  downloadDocument,
  downloadSecurityLetter,
  getDownloadErrorMessage,
} from "../../utils/download";

const TYPE_CONFIG = {
  security: {
    title: "Security Letter",
    eyebrow: "Official documentation",
    description:
      "Build one department security-letter package. The download contains the official DOCX plus a separate compiled PDF of the selected interns' CNIC-card copies.",
    actionLabel: "Generate security letter",
    documentType: "security",
  },
  idCard: {
    title: "ID Card",
    eyebrow: "Identity management",
    description:
      "Generate one ID card or download a ZIP containing ID cards for multiple eligible interns.",
    actionLabel: "Download ID card",
    documentType: null,
  },
  offer: {
    title: "Offer Letter",
    eyebrow: "Official documentation",
    description:
      "Generate one offer letter or prepare a bulk ZIP without keeping a full intern list permanently on screen.",
    actionLabel: "Generate offer letter",
    documentType: "offer",
  },
  certificate: {
    title: "Certificate",
    eyebrow: "Completion documents",
    description:
      "Generate individual internship certificates or download multiple certificates together as one ZIP.",
    actionLabel: "Generate certificate",
    documentType: "certificate",
  },
};

function logout(navigate) {
  localStorage.removeItem("pia_admin_token");
  navigate("/login");
}

function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : error.message || fallback;
}

function assignmentComplete(type, intern) {
  return type === "security"
    ? Boolean(intern.supervisor_id)
    : Boolean(intern.assignment_complete);
}

function assignmentText(type, intern) {
  if (assignmentComplete(type, intern)) {
    return type === "security" ? "Supervisor assigned" : "Complete";
  }

  if (type === "security") return "Missing Supervisor";

  const missing = intern.missing_assignments || [];
  return missing.length ? `Missing ${missing.join(", ")}` : "Incomplete";
}

export default function DocumentWorkspace({ type }) {
  const config = TYPE_CONFIG[type];
  const navigate = useNavigate();
  const actionLockRef = useRef(false);

  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [mode, setMode] = useState(type === "security" ? "bulk" : null);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [busyKey, setBusyKey] = useState(null);
  const [generationTarget, setGenerationTarget] = useState(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const { data } = await client.get("/interns/document-candidates");
      setCandidates(Array.isArray(data) ? data : []);
    } catch (loadFailure) {
      setCandidates([]);
      setLoadError(
        getErrorMessage(
          loadFailure,
          "Document candidates could not be loaded."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const departments = useMemo(() => {
    const map = new Map();

    candidates.forEach((intern) => {
      if (!intern.department_id) return;
      if (!map.has(intern.department_id)) {
        map.set(intern.department_id, {
          id: Number(intern.department_id),
          code: intern.department_code || "Department",
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.code.localeCompare(b.code)
    );
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const term = search.trim().toLowerCase();

    return candidates.filter((intern) => {
      if (
        departmentFilter &&
        String(intern.department_id) !== String(departmentFilter)
      ) {
        return false;
      }

      if (
        assignmentFilter === "complete" &&
        !assignmentComplete(type, intern)
      ) {
        return false;
      }

      if (
        assignmentFilter === "incomplete" &&
        assignmentComplete(type, intern)
      ) {
        return false;
      }

      if (!term) return true;

      return [
        intern.name,
        intern.unique_id,
        intern.department_code,
        intern.department_name,
        intern.university,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        );
    });
  }, [
    candidates,
    search,
    departmentFilter,
    assignmentFilter,
    type,
  ]);

  const selectedInterns = useMemo(
    () =>
      candidates.filter((intern) => selectedIds.has(intern.id)),
    [candidates, selectedIds]
  );

  function bulkBlockReason(intern) {
    if (type === "security" && intern.security_letter_issued_at) {
      return "Already included in a security letter";
    }

    if (!assignmentComplete(type, intern)) {
      return assignmentText(type, intern);
    }

    if (type === "idCard" && !intern.has_photo) {
      return "Profile photo missing";
    }

    if (type === "security" && !intern.has_cnic_document) {
      return "CNIC PDF missing";
    }

    return "";
  }

  const eligibleFiltered = useMemo(
    () =>
      filteredCandidates.filter(
        (intern) => !bulkBlockReason(intern)
      ),
    // bulkBlockReason depends only on type and intern data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredCandidates, type]
  );

  function changeMode(nextMode) {
    setMode(nextMode);
    setSearch("");
    setDepartmentFilter("");
    setAssignmentFilter("all");
    setSelectedIds(new Set());
    setError("");
  }

  function toggleSelected(intern) {
    const reason = bulkBlockReason(intern);
    if (reason) return;

    if (type === "security") {
      if (!departmentFilter) {
        setError("Choose a department before selecting interns.");
        return;
      }

      if (!selectedIds.has(intern.id) && selectedIds.size >= 15) {
        setError("A security letter can contain a maximum of 15 interns.");
        return;
      }
    } else if (!selectedIds.has(intern.id) && selectedIds.size >= 100) {
      setError("A bulk download can contain a maximum of 100 interns.");
      return;
    }

    setError("");
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(intern.id)) next.delete(intern.id);
      else next.add(intern.id);
      return next;
    });
  }

  function selectAllVisible() {
    setError("");

    setSelectedIds((current) => {
      const next = new Set(current);
      const maximum = type === "security" ? 15 : 100;
      const limit = Math.max(0, maximum - next.size);

      let added = 0;
      for (const intern of eligibleFiltered) {
        if (next.has(intern.id)) continue;
        if (added >= limit) break;
        next.add(intern.id);
        added += 1;
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
    setError("");
  }

  async function runLocked(key, task) {
    if (actionLockRef.current) return;

    actionLockRef.current = true;
    setBusyKey(key);
    setError("");

    try {
      await task();
    } finally {
      actionLockRef.current = false;
      setBusyKey(null);
    }
  }

  function requestSingle(intern) {
    if (type === "idCard") {
      runLocked(intern.id, async () => {
        try {
          await downloadCardPdf(intern.id, intern.unique_id);
        } catch (failure) {
          setError(
            await getDownloadErrorMessage(
              failure,
              "The ID card could not be generated."
            )
          );
        }
      });
      return;
    }

    if (!intern.department_id) {
      setError("This intern does not have a valid department.");
      return;
    }

    setGenerationTarget({
      key: intern.id,
      departmentId: Number(intern.department_id),
      subjectName: `${intern.name} (${intern.unique_id})`,
      intern,
      securityInternIds: null,
    });
  }

  function requestBulk() {
    if (selectedInterns.length === 0) {
      setError("Select at least one eligible intern.");
      return;
    }

    if (type === "security") {
      if (!departmentFilter) {
        setError("Choose a department before generating a security letter.");
        return;
      }

      const department = departments.find(
        (item) => String(item.id) === String(departmentFilter)
      );
      if (!department) {
        setError("The selected department could not be resolved.");
        return;
      }

      setGenerationTarget({
        key: "security-bulk",
        departmentId: department.id,
        subjectName: `${selectedInterns.length} intern${
          selectedInterns.length === 1 ? "" : "s"
        } — ${department.code}`,
        intern: null,
        securityInternIds: selectedInterns.map((intern) => intern.id),
        departmentName: department.code,
      });
      return;
    }

    if (type === "idCard") {
      runLocked("bulk", async () => {
        try {
          await downloadBulkIdCards(
            selectedInterns.map((intern) => intern.id)
          );
          clearSelection();
        } catch (failure) {
          setError(
            await getDownloadErrorMessage(
              failure,
              "Bulk ID cards could not be generated."
            )
          );
        }
      });
      return;
    }

    setBulkModalOpen(true);
  }

  async function generateSingleOrSecurity({
    signatoryId,
    includeSignature,
  }) {
    if (!generationTarget) return;

    const target = generationTarget;

    await runLocked(target.key, async () => {
      if (type === "security") {
        await downloadSecurityLetter(
          target.departmentId,
          target.departmentName,
          target.securityInternIds,
          { signatoryId, includeSignature }
        );
        setGenerationTarget(null);
        clearSelection();
        await loadCandidates();
        return;
      }

      const documentType =
        type === "offer"
          ? "offer-letter"
          : "internship-certificate";

      await downloadDocument(
        target.intern.id,
        target.intern.unique_id,
        documentType,
        { signatoryId, includeSignature }
      );
      setGenerationTarget(null);
    });
  }

  async function generateBulk({
    signatories,
    includeSignature,
  }) {
    const documentType =
      type === "offer"
        ? "offer-letter"
        : "internship-certificate";

    await runLocked("bulk", async () => {
      await downloadBulkDocuments(
        documentType,
        selectedInterns.map((intern) => intern.id),
        signatories,
        includeSignature
      );
      setBulkModalOpen(false);
      clearSelection();
    });
  }

  const showSingleResults =
    mode === "single" &&
    (search.trim().length >= 2 || Boolean(departmentFilter));

  return (
    <div className="min-h-screen bg-[#f3f5f2] text-pia-ink">
      <Topbar onLogout={() => logout(navigate)} />

      <main className="mx-auto max-w-[1180px] px-4 pb-12 pt-7 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <header className="mt-6 border-b border-[#dfe4df] pb-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
            {config.eyebrow}
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
            {config.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            {config.description}
          </p>

          {type === "security" && (
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span>Maximum 15 interns per letter</span>
              <span>One-time inclusion per intern</span>
              <span>CNIC PDFs appended automatically</span>
            </div>
          )}
        </header>

        {type !== "security" && !mode && (
          <section className="mt-6 grid gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={() => changeMode("single")}
              className="rounded-xl border border-[#dfe4df] bg-white p-6 text-left shadow-[0_16px_40px_-34px_rgba(18,38,28,0.5)] transition hover:border-pia-green/35 hover:shadow-[0_20px_45px_-32px_rgba(18,38,28,0.55)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-pia-gold">
                Individual
              </p>
              <h2 className="mt-2 text-lg font-semibold text-pia-ink">
                Generate one document
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Search for one intern when you need a single document. The
                full intern list stays hidden until you search.
              </p>
              <span className="mt-5 inline-block text-sm font-semibold text-pia-green">
                Choose individual generation
              </span>
            </button>

            <button
              type="button"
              onClick={() => changeMode("bulk")}
              className="rounded-xl border border-[#dfe4df] bg-white p-6 text-left shadow-[0_16px_40px_-34px_rgba(18,38,28,0.5)] transition hover:border-pia-green/35 hover:shadow-[0_20px_45px_-32px_rgba(18,38,28,0.55)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-pia-gold">
                Bulk
              </p>
              <h2 className="mt-2 text-lg font-semibold text-pia-ink">
                Download multiple documents
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Select eligible interns and receive one ZIP. Manager,
                Supervisor and Mentor must all be assigned.
              </p>
              <span className="mt-5 inline-block text-sm font-semibold text-pia-green">
                Choose bulk generation
              </span>
            </button>
          </section>
        )}

        {(mode || type === "security") && (
          <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe4df] bg-white shadow-[0_16px_40px_-34px_rgba(18,38,28,0.45)]">
            <div className="border-b border-[#e7ebe7] px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-pia-ink">
                    {type === "security"
                      ? "Choose interns for this security letter"
                      : mode === "single"
                        ? "Find an intern"
                        : "Choose interns for bulk download"}
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    {type === "security"
                      ? "Choose a department first. A Supervisor is the only staff assignment required for Security Letter eligibility; interns already issued cannot be selected again."
                      : mode === "single"
                        ? "Search by intern name or PIAC ID. No full list is shown by default."
                        : "Only interns with Manager, Supervisor and Mentor assigned are eligible for bulk generation."}
                  </p>
                </div>

                {type !== "security" && (
                  <button
                    type="button"
                    onClick={() => changeMode(mode === "single" ? "bulk" : "single")}
                    className="h-9 self-start rounded-md border border-[#d9dfda] bg-white px-3 text-xs font-semibold text-pia-green transition hover:bg-[#f4f8f5] sm:self-auto"
                  >
                    Switch to {mode === "single" ? "bulk" : "individual"}
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-3 border-b border-[#edf0ed] bg-[#fbfcfb] p-4 sm:grid-cols-[minmax(220px,1fr)_220px_180px] sm:px-6">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, PIAC ID or university"
                  className="h-10 w-full rounded-md border border-[#d9dfda] bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                />
              </div>

              <select
                value={departmentFilter}
                onChange={(event) => {
                  setDepartmentFilter(event.target.value);
                  setSelectedIds(new Set());
                  setError("");
                }}
                className="h-10 rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
              >
                <option value="">
                  {type === "security"
                    ? "Choose department"
                    : "All departments"}
                </option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.code}
                  </option>
                ))}
              </select>

              {mode === "bulk" && type !== "security" ? (
                <select
                  value={assignmentFilter}
                  onChange={(event) =>
                    setAssignmentFilter(event.target.value)
                  }
                  className="h-10 rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                >
                  <option value="all">All assignment states</option>
                  <option value="complete">Assignment complete</option>
                  <option value="incomplete">Assignment incomplete</option>
                </select>
              ) : (
                <div className="hidden sm:block" />
              )}
            </div>

            {(error || loadError) && (
              <div className="mx-5 mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 sm:mx-6">
                {error || loadError}
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-400">
                <Loader2 size={17} className="animate-spin" />
                Loading intern records...
              </div>
            ) : mode === "single" ? (
              !showSingleResults ? (
                <div className="px-6 py-16 text-center">
                  <p className="text-sm font-semibold text-pia-ink">
                    Search when you need an intern
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-400">
                    Enter at least two characters, or choose a department. This
                    keeps the document page clean instead of displaying every
                    intern immediately.
                  </p>
                </div>
              ) : filteredCandidates.length === 0 ? (
                <div className="px-6 py-16 text-center text-sm text-slate-400">
                  No matching interns found.
                </div>
              ) : (
                <div className="divide-y divide-[#edf0ed]">
                  {filteredCandidates.slice(0, 20).map((intern) => (
                    <div
                      key={intern.id}
                      className="grid gap-3 px-5 py-4 transition hover:bg-[#fafcfa] sm:grid-cols-[minmax(220px,1fr)_minmax(160px,0.7fr)_minmax(180px,0.8fr)_auto] sm:items-center sm:px-6"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/interns/${intern.id}`}
                          className="truncate text-sm font-semibold text-pia-ink transition hover:text-pia-green"
                        >
                          {intern.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                          {intern.unique_id}
                        </p>
                      </div>

                      <p className="text-sm text-slate-500">
                        {intern.department_code || "-"}
                      </p>

                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            assignmentComplete(type, intern)
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {assignmentComplete(type, intern)
                            ? type === "security"
                              ? "Supervisor assigned"
                              : "Assignment complete"
                            : type === "security"
                              ? "Supervisor missing"
                              : "Assignment incomplete"}
                        </p>
                        {!assignmentComplete(type, intern) && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            {assignmentText(type, intern)}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => requestSingle(intern)}
                        disabled={busyKey === intern.id}
                        className="h-9 rounded-md bg-pia-green px-3.5 text-xs font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busyKey === intern.id
                          ? "Generating..."
                          : config.actionLabel}
                      </button>
                    </div>
                  ))}

                  {filteredCandidates.length > 20 && (
                    <div className="bg-[#fbfcfb] px-6 py-3 text-center text-xs text-slate-400">
                      Showing the first 20 matches. Refine the search to find a
                      specific intern.
                    </div>
                  )}
                </div>
              )
            ) : type === "security" && !departmentFilter ? (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-semibold text-pia-ink">
                  Choose a department first
                </p>
                <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-slate-400">
                  Security letters are department-specific. Once selected, the
                  list will show available interns, already-issued interns and
                  any missing prerequisites.
                </p>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div className="px-6 py-16 text-center text-sm text-slate-400">
                No matching interns found.
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-3 border-b border-[#edf0ed] px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-pia-ink">
                      {selectedIds.size} selected
                    </span>
                    <span className="mx-2 text-slate-300">•</span>
                    {eligibleFiltered.length} eligible in this view
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={selectAllVisible}
                      disabled={eligibleFiltered.length === 0}
                      className="h-8 rounded-md border border-[#d9dfda] bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                    >
                      Select eligible shown
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      disabled={selectedIds.size === 0}
                      className="h-8 rounded-md border border-[#d9dfda] bg-white px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="max-h-[500px] overflow-auto">
                  <table className="w-full min-w-[780px] text-sm">
                    <thead className="sticky top-0 z-10 border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                      <tr>
                        <th className="w-12 px-5 py-3.5" />
                        <th className="px-3 py-3.5">Intern</th>
                        <th className="px-3 py-3.5">Department</th>
                        <th className="px-3 py-3.5">
                          {type === "security" ? "Supervisor" : "Assignment"}
                        </th>
                        <th className="px-5 py-3.5">Eligibility</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#edf0ed]">
                      {filteredCandidates.map((intern) => {
                        const blocked = bulkBlockReason(intern);
                        const checked = selectedIds.has(intern.id);

                        return (
                          <tr
                            key={intern.id}
                            className={
                              blocked
                                ? "bg-slate-50/60"
                                : "transition hover:bg-[#fafcfa]"
                            }
                          >
                            <td className="px-5 py-3.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={Boolean(blocked)}
                                onChange={() => toggleSelected(intern)}
                                className="h-4 w-4 rounded accent-[#0d5634] disabled:cursor-not-allowed"
                                aria-label={`Select ${intern.name}`}
                              />
                            </td>
                            <td className="px-3 py-3.5">
                              <p className="font-semibold text-pia-ink">
                                {intern.name}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                {intern.unique_id}
                              </p>
                            </td>
                            <td className="px-3 py-3.5 text-slate-500">
                              {intern.department_code || "-"}
                            </td>
                            <td className="px-3 py-3.5">
                              <span
                                className={
                                  assignmentComplete(type, intern)
                                    ? "text-xs font-semibold text-emerald-700"
                                    : "text-xs font-semibold text-amber-700"
                                }
                              >
                                {assignmentComplete(type, intern)
                                  ? type === "security"
                                    ? "Assigned"
                                    : "Complete"
                                  : assignmentText(type, intern)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              {blocked ? (
                                <span className="text-xs font-medium text-slate-400">
                                  {blocked}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-emerald-700">
                                  Ready
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#e7ebe7] bg-[#fbfcfb] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="text-xs leading-5 text-slate-400">
                    {type === "security"
                      ? "The download is one ZIP containing the Security Letter DOCX and a separate compiled CNIC-copies PDF."
                      : "Bulk generation returns one ZIP containing a separately named document for each selected intern."}
                  </p>

                  <button
                    type="button"
                    onClick={requestBulk}
                    disabled={
                      selectedIds.size === 0 ||
                      busyKey === "bulk" ||
                      busyKey === "security-bulk"
                    }
                    className="h-10 shrink-0 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyKey === "bulk" || busyKey === "security-bulk"
                      ? "Generating..."
                      : type === "security"
                        ? `Generate package (${selectedIds.size})`
                        : `Generate ZIP (${selectedIds.size})`}
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <DocumentGenerationModal
        open={Boolean(generationTarget)}
        title={config.title}
        subjectName={generationTarget?.subjectName || ""}
        departmentId={generationTarget?.departmentId}
        documentType={config.documentType}
        busy={busyKey === generationTarget?.key}
        onClose={() => {
          if (!actionLockRef.current) setGenerationTarget(null);
        }}
        onGenerate={generateSingleOrSecurity}
      />

      <BulkDocumentGenerationModal
        open={bulkModalOpen}
        title={
          type === "offer" ? "Offer Letters" : "Internship Certificates"
        }
        selectedInterns={selectedInterns}
        documentType={config.documentType}
        busy={busyKey === "bulk"}
        onClose={() => {
          if (!actionLockRef.current) setBulkModalOpen(false);
        }}
        onGenerate={generateBulk}
      />
    </div>
  );
}
