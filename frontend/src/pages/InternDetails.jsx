import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import { ArrowLeft, Camera, Loader2, User } from "lucide-react";
import client, { API_BASE_URL } from "../api/client";
import Topbar from "../components/layout/Topbar";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";
import { skills as skillOptions } from "../data/skills";
import { selectStyles } from "../utils/selectStyles";

const FIELDS = [
  { key: "name", label: "Name" },
  { key: "gender", label: "Gender" },
  { key: "university", label: "University" },
  { key: "discipline", label: "Discipline" },
  { key: "department_id", label: "Department", kind: "department" },
  { key: "manager_id", label: "Manager", kind: "staff", source: "managers" },
  {
    key: "supervisor_id",
    label: "Supervisor",
    kind: "staff",
    source: "supervisors",
  },
  { key: "mentor_id", label: "Mentor", kind: "staff", source: "mentors" },
  { key: "skills", label: "Skills", kind: "skills" },
  { key: "cnic", label: "CNIC" },
  { key: "start_date", label: "Start date", type: "date" },
  { key: "duration_weeks", label: "Duration (weeks)", type: "number" },
  { key: "end_date", label: "Valid until", type: "date" },
];

const INPUT_CLASS =
  "h-10 w-full rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10";
const SKILL_OPTIONS = skillOptions.map((skill) => ({ value: skill, label: skill }));

const skillsStringToOptions = (value) =>
  (value || "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean)
    .map((skill) => ({ value: skill, label: skill }));

const skillsOptionsToString = (options) =>
  (options || []).map((option) => option.value).join(", ");

function toFormValues(data) {
  return {
    name: data.name || "",
    gender: data.gender || "",
    university: data.university || "",
    discipline: data.discipline || "",
    department_id: data.department_id ?? null,
    manager_id: data.manager_id ?? null,
    supervisor_id: data.supervisor_id ?? null,
    mentor_id: data.mentor_id ?? null,
    skills: skillsStringToOptions(data.skills),
    cnic: data.cnic || "",
    start_date: data.start_date || "",
    end_date: data.valid_until || "",
    duration_weeks: data.duration_weeks ?? "",
  };
}

export default function InternDetails() {
  const { internId } = useParams();
  const navigate = useNavigate();
  const staff = useDepartmentStaff();

  const [intern, setIntern] = useState(null);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("loading");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoCacheBust, setPhotoCacheBust] = useState(0);

  const departmentOptions = useMemo(
    () =>
      staff.departments.map((department) => ({
        value: department.id,
        label: `${department.name} (${department.code})`,
      })),
    [staff.departments]
  );

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  const fetchIntern = useCallback(
    () =>
      client.get(`/interns/${internId}`).then(({ data }) => {
        setIntern(data);
        setForm(toFormValues(data));
        return data;
      }),
    [internId]
  );

  useEffect(() => {
    let cancelled = false;

    fetchIntern()
      .then(() => !cancelled && setStatus("ready"))
      .catch(() => !cancelled && setStatus("error"));

    return () => {
      cancelled = true;
    };
  }, [fetchIntern]);

  const backendKey = (key) => (key === "end_date" ? "valid_until" : key);
  const originalValue = (key) =>
    key === "end_date" ? intern.valid_until : intern[key];

  function staffOptions(source, departmentId) {
    if (!departmentId) return [];
    return (staff[source] || [])
      .filter((record) => record.department_id === departmentId)
      .map((record) => ({
        value: record.id,
        label: `${record.name} — ${record.designation}`,
      }));
  }

  function staffDisplay(source, id) {
    if (id == null) return "—";
    const record = (staff[source] || []).find((item) => item.id === id);
    return record ? `${record.name} — ${record.designation}` : `Staff #${id}`;
  }

  function handleChange(key, value) {
    if (key === "department_id") {
      setForm((previous) => ({
        ...previous,
        department_id: value,
        manager_id: null,
        supervisor_id: null,
        mentor_id: null,
      }));
      return;
    }

    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function cancelEdit() {
    setForm(toFormValues(intern));
    setEditing(false);
    setError("");
  }

  async function saveChanges() {
    setSaving(true);
    setError("");

    if (form.end_date <= form.start_date) {
      setError("End date must be after the start date.");
      setSaving(false);
      return;
    }

    const payload = {};
    for (const { key } of FIELDS) {
      const original = originalValue(key) ?? "";
      const current =
        key === "skills" ? skillsOptionsToString(form.skills) : form[key];

      if (String(current ?? "") !== String(original ?? "")) {
        payload[backendKey(key)] = current;
      }
    }

    if (Object.keys(payload).length === 0) {
      setEditing(false);
      setSaving(false);
      return;
    }

    try {
      const { data } = await client.put(`/interns/${internId}`, payload);
      setIntern(data);
      setForm(toFormValues(data));
      setEditing(false);
    } catch (saveError) {
      const detail = saveError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      await client.post(`/uploads/interns/${internId}/photo`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await fetchIntern();
      setPhotoCacheBust((value) => value + 1);
    } catch (uploadError) {
      const detail = uploadError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="dashboard-shell min-h-screen text-pia-ink">
        <Topbar onLogout={logout} />
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin" />
          Loading intern record...
        </div>
      </div>
    );
  }

  if (status === "error" || !intern || !form) {
    return (
      <div className="dashboard-shell min-h-screen text-pia-ink">
        <Topbar onLogout={logout} />
        <main className="mx-auto max-w-3xl px-6 py-16">
          <div className="border border-red-200 bg-white px-6 py-8">
            <p className="text-sm font-semibold text-red-600">
              Could not load this intern.
            </p>
            <div className="mt-4 flex gap-4">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="text-sm font-medium text-pia-green hover:underline"
              >
                Go back
              </button>
              <Link to="/" className="text-sm font-medium text-pia-green hover:underline">
                Dashboard
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1080px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <header className="mt-6 flex flex-col gap-5 border-b border-white/70 pb-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/80 bg-white text-slate-300 shadow-sm">
              <User size={28} />
              <img
                src={`${API_BASE_URL}/interns/${internId}/photo?v=${photoCacheBust}`}
                alt={intern.name}
                className="absolute inset-0 h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
              <label
                className="absolute inset-x-0 bottom-0 flex h-7 cursor-pointer items-center justify-center gap-1 bg-slate-950/65 text-[10px] font-semibold text-white transition hover:bg-slate-950/80"
                title="Change photo"
              >
                {uploadingPhoto ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Camera size={12} />
                )}
                {uploadingPhoto ? "Uploading" : "Change"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                Intern profile
              </p>
              <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.035em] text-pia-ink">
                {intern.name}
              </h1>
              <p className="mt-1 font-mono text-xs text-slate-500">
                {intern.unique_id}
              </p>
            </div>
          </div>

          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="h-10 self-start rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark sm:self-auto"
            >
              Edit details
            </button>
          ) : (
            <div className="flex gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="h-10 rounded-md border border-[#d6ddd7] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveChanges}
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:opacity-50"
              >
                {saving && <Loader2 size={15} className="animate-spin" />}
                {saving ? "Saving" : "Save changes"}
              </button>
            </div>
          )}
        </header>

        {(error || staff.error) && (
          <div className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error || staff.error}
          </div>
        )}

        <section className="mt-6 overflow-hidden rounded-lg border border-white/80 bg-white/95 shadow-[0_18px_50px_-40px_rgba(18,38,28,0.55)] backdrop-blur-sm">
          <div className="border-b border-[#e7ebe7] px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold text-pia-ink">Intern information</h2>
            <p className="mt-1 text-xs text-slate-400">
              Department staff options are filtered by the selected department.
            </p>
          </div>

          <dl className="divide-y divide-[#edf0ed]">
            {FIELDS.map(({ key, label, type, kind, source }) => {
              const roleOptions = kind === "staff" ? staffOptions(source, form.department_id) : [];

              return (
                <div
                  key={key}
                  className="grid gap-2 px-5 py-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:items-center sm:px-6"
                >
                  <dt className="text-xs font-semibold text-slate-500">{label}</dt>
                  <dd className="min-w-0 text-sm text-pia-ink">
                    {editing ? (
                      kind === "skills" ? (
                        <CreatableSelect
                          options={SKILL_OPTIONS}
                          value={form.skills}
                          onChange={(selected) => handleChange("skills", selected || [])}
                          placeholder="Select or type skills"
                          isMulti
                          isSearchable
                          closeMenuOnSelect={false}
                          styles={selectStyles}
                        />
                      ) : kind === "department" ? (
                        <Select
                          options={departmentOptions}
                          value={
                            departmentOptions.find(
                              (option) => option.value === form.department_id
                            ) || null
                          }
                          onChange={(selected) =>
                            handleChange("department_id", selected?.value ?? null)
                          }
                          placeholder="Select department"
                          isSearchable
                          isDisabled={staff.loading}
                          styles={selectStyles}
                        />
                      ) : kind === "staff" ? (
                        <Select
                          options={roleOptions}
                          value={
                            roleOptions.find((option) => option.value === form[key]) || null
                          }
                          onChange={(selected) =>
                            handleChange(key, selected?.value ?? null)
                          }
                          placeholder={
                            form.department_id
                              ? `Select ${label.toLowerCase()}`
                              : "Select department first"
                          }
                          isSearchable
                          isClearable
                          isDisabled={!form.department_id || staff.loading}
                          noOptionsMessage={() =>
                            `No ${label.toLowerCase()}s configured for this department`
                          }
                          styles={selectStyles}
                        />
                      ) : (
                        <input
                          type={type || "text"}
                          value={form[key]}
                          onChange={(event) => handleChange(key, event.target.value)}
                          min={
                            key === "end_date"
                              ? form.start_date
                              : key === "duration_weeks"
                                ? 1
                                : undefined
                          }
                          className={INPUT_CLASS}
                        />
                      )
                    ) : kind === "skills" ? (
                      <div className="flex flex-wrap gap-1.5">
                        {form.skills.length === 0 ? (
                          <span>—</span>
                        ) : (
                          form.skills.map((skill) => (
                            <span
                              key={skill.value}
                              className="rounded-sm bg-[#eaf2ec] px-2 py-1 text-xs font-medium text-pia-green"
                            >
                              {skill.value}
                            </span>
                          ))
                        )}
                      </div>
                    ) : kind === "department" ? (
                      <span>{intern.department_name || "—"}</span>
                    ) : kind === "staff" ? (
                      <span>{staffDisplay(source, intern[key])}</span>
                    ) : (
                      <span>{originalValue(key) || "—"}</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      </main>
    </div>
  );
}
