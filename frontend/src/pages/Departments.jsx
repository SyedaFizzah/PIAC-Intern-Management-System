import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FileSignature,
  Plus,
  Search,
  Users,
} from "lucide-react";
import client from "../api/client";
import Topbar from "../components/layout/Topbar";
import StaffForm from "../components/staff/StaffForm";
import StaffTable from "../components/staff/StaffTable";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "The requested action could not be completed.";
}

export default function DepartmentStaff() {
  const navigate = useNavigate();
  const { departmentId } = useParams();
  const staff = useDepartmentStaff();

  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [signatureBusyId, setSignatureBusyId] = useState(null);
  const [defaultBusyId, setDefaultBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [departmentFormOpen, setDepartmentFormOpen] = useState(false);
  const [departmentName, setDepartmentName] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [departmentSaving, setDepartmentSaving] = useState(false);
  const [departmentError, setDepartmentError] = useState("");

  const selectedDepartment = useMemo(() => {
    if (!departmentId) return null;
    const id = Number(departmentId);
    return staff.departments.find((department) => department.id === id) || null;
  }, [departmentId, staff.departments]);

  const defaultsByDepartment = useMemo(() => {
    const values = new Map();
    for (const member of staff.staff) {
      if (member.is_default_supervisor && member.active !== false) {
        values.set(member.department_id, member);
      }
    }
    return values;
  }, [staff.staff]);

  const departments = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return staff.departments;

    return staff.departments.filter((department) =>
      [department.name, department.code]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [staff.departments, search]);

  const departmentRecords = useMemo(() => {
    if (!selectedDepartment) return [];
    const term = search.trim().toLowerCase();

    return staff.staff
      .filter((member) => member.department_id === selectedDepartment.id)
      .filter(
        (member) =>
          !term ||
          [member.name, member.designation]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(term))
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [staff.staff, selectedDepartment, search]);

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  async function createDepartment(event) {
    event.preventDefault();
    setDepartmentError("");

    const name = departmentName.trim();
    const code = departmentCode.trim().toUpperCase();

    if (!name) {
      setDepartmentError("Department name is required.");
      return;
    }

    if (!code) {
      setDepartmentError("Department code is required.");
      return;
    }

    if (code.length > 10) {
      setDepartmentError("Department code must be 10 characters or fewer.");
      return;
    }

    setDepartmentSaving(true);
    setActionError("");
    setNotice("");

    try {
      await client.post("/departments/", { name, code });
      await staff.reload();
      setDepartmentName("");
      setDepartmentCode("");
      setDepartmentFormOpen(false);
      setNotice(`${name} department added successfully.`);
    } catch (error) {
      setDepartmentError(getErrorMessage(error));
    } finally {
      setDepartmentSaving(false);
    }
  }

  function closeDepartmentForm() {
    if (departmentSaving) return;
    setDepartmentFormOpen(false);
    setDepartmentName("");
    setDepartmentCode("");
    setDepartmentError("");
  }

  async function saveStaff(payload) {
    setActionError("");
    setNotice("");

    if (editor?.item) {
      await client.put(`/department-staff/${editor.item.id}`, payload);
    } else {
      await client.post("/department-staff/", payload);
    }

    await staff.reload();
    setNotice(editor?.item ? "Staff member updated." : "Staff member added.");
  }

  async function deleteStaff(record) {
    const confirmed = window.confirm(
      `Delete ${record.name}? This is only allowed if they are not assigned to any interns.`
    );
    if (!confirmed) return;

    setDeletingId(record.id);
    setActionError("");
    setNotice("");

    try {
      await client.delete(`/department-staff/${record.id}`);
      await staff.reload();
      setNotice("Staff member deleted.");
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  async function uploadSignature(record, file) {
    setSignatureBusyId(record.id);
    setActionError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      await client.post(
        `/department-staff/${record.id}/signature`,
        formData
      );
      await staff.reload();
      setNotice(`Signature stored for ${record.name}.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSignatureBusyId(null);
    }
  }

  async function removeSignature(record) {
    const confirmed = window.confirm(
      `Remove the stored signature for ${record.name}?`
    );
    if (!confirmed) return;

    setSignatureBusyId(record.id);
    setActionError("");
    setNotice("");

    try {
      await client.delete(`/department-staff/${record.id}/signature`);
      await staff.reload();
      setNotice(`Signature removed for ${record.name}.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSignatureBusyId(null);
    }
  }

  async function setDefaultSupervisor(record) {
    setDefaultBusyId(record.id);
    setActionError("");
    setNotice("");

    try {
      await client.put(`/department-staff/${record.id}`, {
        is_default_supervisor: true,
      });
      await staff.reload();
      setNotice(`${record.name} is now the default supervisor.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDefaultBusyId(null);
    }
  }

  if (departmentId && !staff.loading && !selectedDepartment) {
    return (
      <div className="dashboard-shell min-h-screen text-pia-ink">
        <Topbar onLogout={logout} />
        <main className="mx-auto max-w-3xl px-6 py-16">
          <div className="border border-red-200 bg-white px-6 py-8">
            <p className="text-sm font-semibold text-red-600">
              This department could not be found.
            </p>
            <Link
              to="/department-staff"
              className="mt-4 inline-flex text-sm font-medium text-pia-green hover:underline"
            >
              Return to departments
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1180px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        {!selectedDepartment ? (
          <>
            <header className="border-b border-white/70 pb-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                    Department administration
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
                    Departments
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    Select a department to view its staff, maintain designations,
                    store signatures and choose its default intern supervisor.
                  </p>
                </div>

                <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setDepartmentError("");
                      setDepartmentFormOpen(true);
                    }}
                    className="h-10 shrink-0 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark"
                  >
                    Add department
                  </button>

                  <div className="relative w-full sm:w-72 lg:w-80">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search departments"
                      className="h-10 w-full rounded-md border border-[#d9dfda] bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                    />
                  </div>
                </div>
              </div>
            </header>

            {notice && (
              <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {notice}
              </div>
            )}

            {(staff.error || actionError) && (
              <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {actionError || staff.error}
              </div>
            )}

            <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe5df] bg-white shadow-[0_14px_36px_-30px_rgba(18,38,28,0.45)]">
              <div className="grid items-center gap-3 border-b border-[#e7ebe7] bg-[#fafbfa] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400 sm:grid-cols-[minmax(0,1fr)_minmax(220px,280px)_52px]">
                <span>Department</span>
                <span className="hidden sm:block">Default supervisor</span>
                <span />
              </div>

              {staff.loading ? (
                <div className="py-20 text-center text-sm text-slate-400">
                  Loading departments...
                </div>
              ) : departments.length === 0 ? (
                <div className="py-20 text-center text-sm text-slate-400">
                  No matching departments found.
                </div>
              ) : (
                <div className="divide-y divide-[#edf0ed]">
                  {departments.map((department) => {
                    const defaultSupervisor =
                      defaultsByDepartment.get(department.id);

                    return (
                      <Link
                        key={department.id}
                        to={`/department-staff/${department.id}`}
                        onClick={() => setSearch("")}
                        className="group grid items-center gap-3 px-5 py-4 transition hover:bg-[#f7f9f7] sm:grid-cols-[minmax(0,1fr)_minmax(220px,280px)_52px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-pia-ink">
                            {department.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-slate-400">
                            {department.code}
                          </p>
                        </div>

                        <div className="hidden min-w-0 sm:block">
                          {defaultSupervisor ? (
                            <>
                              <p className="truncate text-sm font-medium text-pia-ink">
                                {defaultSupervisor.name}
                              </p>
                              <p className="truncate text-xs text-slate-400">
                                {defaultSupervisor.designation}
                              </p>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Not configured
                            </span>
                          )}
                        </div>

                        <span
                          className="justify-self-end text-xs font-semibold text-pia-green opacity-70 transition group-hover:opacity-100"
                          aria-hidden="true"
                        >
                          View
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <Link
              to="/department-staff"
              onClick={() => {
                setSearch("");
                setActionError("");
                setNotice("");
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
            >
              <ArrowLeft size={16} />
              All departments
            </Link>

            <header className="mt-6 flex flex-col gap-5 border-b border-white/70 pb-7 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                  <Users size={14} />
                  {selectedDepartment.code}
                </div>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
                  {selectedDepartment.name}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Staff names and designations are shared across intern
                  assignments. Stored signatures are only used when an admin
                  explicitly requests a signed document.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditor({ item: null })}
                className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark lg:self-auto"
              >
                <Plus size={16} />
                Add staff member
              </button>
            </header>

            {notice && (
              <div className="mt-5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {notice}
              </div>
            )}

            {(staff.error || actionError) && (
              <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {actionError || staff.error}
              </div>
            )}

            <section className="mt-6 overflow-hidden rounded-xl border border-[#dfe5df] bg-white shadow-[0_14px_36px_-30px_rgba(18,38,28,0.45)]">
              <div className="flex flex-col gap-4 border-b border-[#e7ebe7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-pia-ink">
                    Department staff
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Manage staff names, designations, signatures and the default supervisor.
                  </p>
                </div>

                <div className="relative w-full sm:w-80">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name or designation"
                    className="h-10 w-full rounded-md border border-[#d9dfda] bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 border-b border-[#edf0ed] bg-[#fbfcfb] px-5 py-3 text-xs text-slate-500">
                <FileSignature size={14} className="text-pia-green" />
                Signature images are kept behind authenticated backend endpoints
                and are not displayed publicly.
              </div>

              <StaffTable
                records={departmentRecords}
                loading={staff.loading}
                deletingId={deletingId}
                signatureBusyId={signatureBusyId}
                defaultBusyId={defaultBusyId}
                onEdit={(item) => setEditor({ item })}
                onDelete={deleteStaff}
                onSignatureUpload={uploadSignature}
                onSignatureRemove={removeSignature}
                onSetDefault={setDefaultSupervisor}
              />
            </section>
          </>
        )}
      </main>

      {editor && selectedDepartment && (
        <StaffForm
          item={editor.item}
          department={selectedDepartment}
          onSave={saveStaff}
          onClose={() => setEditor(null)}
        />
      )}

      {departmentFormOpen && !selectedDepartment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDepartmentForm();
          }}
        >
          <form
            onSubmit={createDepartment}
            noValidate
            className="w-full max-w-md overflow-hidden rounded-xl border border-[#dfe5df] bg-white shadow-[0_24px_70px_-28px_rgba(15,45,30,0.6)]"
          >
            <div className="border-b border-[#e7ebe7] px-6 py-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-pia-gold">
                Department administration
              </p>
              <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-pia-ink">
                Add department
              </h2>
              <p className="mt-1.5 text-sm leading-5 text-slate-500">
                Create a department first, then open it to add staff and choose its default supervisor.
              </p>
            </div>

            <div className="space-y-4 px-6 py-5">
              {departmentError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">
                  {departmentError}
                </div>
              )}

              <div>
                <label
                  htmlFor="department-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Department name
                </label>
                <input
                  id="department-name"
                  type="text"
                  value={departmentName}
                  onChange={(event) => {
                    setDepartmentName(event.target.value);
                    setDepartmentError("");
                  }}
                  placeholder="e.g. Information Technology"
                  autoFocus
                  className="h-10 w-full rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                />
              </div>

              <div>
                <label
                  htmlFor="department-code"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Department code
                </label>
                <input
                  id="department-code"
                  type="text"
                  value={departmentCode}
                  onChange={(event) => {
                    setDepartmentCode(event.target.value.toUpperCase());
                    setDepartmentError("");
                  }}
                  placeholder="e.g. IT"
                  maxLength={10}
                  className="h-10 w-full rounded-md border border-[#d9dfda] bg-white px-3 font-mono text-sm uppercase text-pia-ink outline-none transition placeholder:normal-case placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Used as the short department identifier throughout the system.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#e7ebe7] bg-[#fbfcfb] px-6 py-4">
              <button
                type="button"
                onClick={closeDepartmentForm}
                disabled={departmentSaving}
                className="h-9 rounded-md border border-[#d6ddd7] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={departmentSaving}
                className="h-9 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {departmentSaving ? "Adding..." : "Add department"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
