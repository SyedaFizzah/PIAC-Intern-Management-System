import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Upload,
  User,
} from "lucide-react";
import client, { API_BASE_URL } from "../api/client";
import Topbar from "../components/layout/Topbar";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";
import { useInternFormOptions } from "../hooks/useInternFormOptions";
import { universities } from "../data/universities";
import { disciplines } from "../data/disciplines";
import { genders } from "../data/genders";
import { skills as skillOptions } from "../data/skills";
import { selectStyles } from "../utils/selectStyles";

const FIELDS = [
  { key: "name", label: "Name" },
  { key: "father_name", label: "Father's name" },
  { key: "gender", label: "Gender", kind: "gender" },
  { key: "university", label: "University", kind: "university" },
  { key: "discipline", label: "Discipline", kind: "discipline" },
  { key: "department_id", label: "Department", kind: "department" },
  { key: "manager_id", label: "Manager", kind: "staff" },
  { key: "supervisor_id", label: "Supervisor", kind: "staff" },
  { key: "mentor_id", label: "Mentor", kind: "staff" },
  { key: "project_name", label: "Project / assignment" },
  { key: "skills", label: "Skills", kind: "skills" },
  { key: "cnic", label: "CNIC number" },
  { key: "email", label: "Email", type: "email" },
  { key: "mobile_number", label: "Mobile number", type: "tel" },
  { key: "start_date", label: "Start date", type: "date" },
  { key: "duration_weeks", label: "Duration (weeks)", type: "number" },
  { key: "end_date", label: "Valid until", type: "date" },
];

const DOCUMENTS = [
  {
    key: "cnic_path",
    label: "CNIC PDF",
    endpoint: "cnic",
    accept: "application/pdf,.pdf",
    helper: "Required · PDF containing both front and back",
  },
  {
    key: "CV_path",
    label: "CV",
    endpoint: "cv",
    accept: ".pdf,.doc,.docx",
    helper: "Optional · PDF, DOC or DOCX",
  },
  {
    key: "university_id_card_path",
    label: "University ID card",
    endpoint: "university-id-card",
    accept: "image/jpeg,image/png,image/webp,.pdf",
    helper: "Required · JPG, PNG, WEBP or PDF",
  },
];

const INPUT_CLASS =
  "h-10 w-full rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10";
const GENDER_OPTIONS = genders.map((gender) => ({ value: gender, label: gender }));

const skillsStringToOptions = (value) =>
  (value || "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean)
    .map((skill) => ({ value: skill, label: skill }));

const skillsOptionsToString = (options) =>
  (options || []).map((option) => option.value).join(", ");

function mergeValues(...groups) {
  const seen = new Set();
  const values = [];

  groups.flat().forEach((item) => {
    const value = String(item || "").trim();
    if (!value) return;
    const key = value.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    values.push(value);
  });

  return values.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

function selectedOption(options, value) {
  if (!value) return null;
  return options.find((option) => option.value === value) || { value, label: value };
}

function storedFileName(path) {
  if (!path) return "";
  return String(path).split(/[\\/]/).pop() || "document";
}

function toFormValues(data) {
  return {
    name: data.name || "",
    father_name: data.father_name || "",
    gender: data.gender || "",
    university: data.university || "",
    discipline: data.discipline || "",
    department_id: data.department_id ?? null,
    manager_id: data.manager_id ?? null,
    supervisor_id: data.supervisor_id ?? null,
    mentor_id: data.mentor_id ?? null,
    project_name: data.project_name || "",
    skills: skillsStringToOptions(data.skills),
    cnic: data.cnic || "",
    email: data.email || "",
    mobile_number: data.mobile_number || "",
    start_date: data.start_date || "",
    end_date: data.valid_until || "",
    duration_weeks: data.duration_weeks ?? "",
  };
}

export default function InternDetails() {
  const { internId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const staff = useDepartmentStaff();
  const formOptions = useInternFormOptions();

  const [intern, setIntern] = useState(null);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(Boolean(location.state?.edit));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("loading");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoCacheBust, setPhotoCacheBust] = useState(0);
  const [uploadingDocument, setUploadingDocument] = useState("");
  const [downloadingDocument, setDownloadingDocument] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [noticeTone, setNoticeTone] = useState(location.state?.noticeTone || "success");

  const departmentOptions = useMemo(
    () =>
      staff.departments.map((department) => ({
        value: department.id,
        label: department.code,
      })),
    [staff.departments]
  );

  const universityOptions = useMemo(
    () =>
      mergeValues(universities, formOptions.universities).map((item) => ({
        value: item,
        label: item,
      })),
    [formOptions.universities]
  );

  const disciplineOptions = useMemo(
    () =>
      mergeValues(disciplines, formOptions.disciplines).map((item) => ({
        value: item,
        label: item,
      })),
    [formOptions.disciplines]
  );

  const skillSelectOptions = useMemo(
    () =>
      mergeValues(skillOptions, formOptions.skills).map((item) => ({
        value: item,
        label: item,
      })),
    [formOptions.skills]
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

  function staffOptions(departmentId) {
    if (!departmentId) return [];
    return staff.staff
      .filter(
        (record) =>
          record.department_id === departmentId && record.active !== false
      )
      .map((record) => ({
        value: record.id,
        label: `${record.name} - ${record.designation}`,
      }));
  }

  function staffDisplay(id) {
    if (id == null) return "—";
    const record = staff.staff.find((item) => item.id === id);
    return record ? `${record.name} - ${record.designation}` : `Staff #${id}`;
  }

  function handleChange(key, value) {
    setError("");

    if (key === "department_id") {
      const defaultSupervisor = staff.staff.find(
        (member) =>
          member.department_id === value &&
          member.active !== false &&
          member.is_default_supervisor
      );

      setForm((previous) => ({
        ...previous,
        department_id: value,
        manager_id: null,
        supervisor_id: defaultSupervisor?.id ?? null,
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

  function validateChanges() {
    if (!form.name.trim()) return "Name is required.";
    if (!form.father_name.trim()) return "Father's name is required.";
    if (!form.gender) return "Gender is required.";
    if (!form.university.trim()) return "University is required.";
    if (!form.discipline.trim()) return "Discipline is required.";
    if (!form.department_id) return "Department is required.";
    if (form.cnic.replace(/\D/g, "").length !== 13) {
      return "CNIC must contain exactly 13 digits.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Enter a valid email address.";
    }
    const mobileDigits = form.mobile_number.replace(/\D/g, "");
    if (form.mobile_number.trim() && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      return "Enter a valid mobile number.";
    }
    if (!form.start_date || !form.end_date) return "Start and end dates are required.";
    if (form.end_date <= form.start_date) return "End date must be after the start date.";
    if (!form.duration_weeks || Number(form.duration_weeks) < 1) {
      return "Duration must be at least one week.";
    }
    return "";
  }

  async function saveChanges() {
    setSaving(true);
    setError("");

    const validationError = validateChanges();
    if (validationError) {
      setError(validationError);
      setSaving(false);
      return;
    }

    const payload = {};
    for (const { key } of FIELDS) {
      const original = originalValue(key) ?? "";
      const current =
        key === "skills" ? skillsOptionsToString(form.skills) : form[key];

      if (String(current ?? "") !== String(original ?? "")) {
        payload[backendKey(key)] =
          current === "" && ["project_name", "email", "mobile_number"].includes(key)
            ? null
            : current;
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
      setNoticeTone("success");
      setNotice("Intern details updated successfully.");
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
      await client.post(`/uploads/interns/${internId}/photo`, formData);
      await fetchIntern();
      setPhotoCacheBust((value) => value + 1);
      setNoticeTone("success");
      setNotice("Profile photograph updated.");
    } catch (uploadError) {
      const detail = uploadError.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleDocumentChange(document, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingDocument(document.endpoint);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      await client.post(`/uploads/interns/${internId}/${document.endpoint}`, formData);
      await fetchIntern();
      setNoticeTone("success");
      setNotice(`${document.label} uploaded successfully.`);
    } catch (uploadError) {
      const detail = uploadError.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : `Could not upload ${document.label.toLowerCase()}.`
      );
    } finally {
      setUploadingDocument("");
    }
  }

  async function downloadDocument(document) {
    setDownloadingDocument(document.endpoint);
    setError("");

    try {
      const response = await client.get(
        `/uploads/interns/${internId}/${document.endpoint}`,
        { responseType: "blob" }
      );
      const blobUrl = URL.createObjectURL(response.data);
      const anchor = window.document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = storedFileName(intern[document.key]) || document.label;
      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (downloadError) {
      const detail = downloadError.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : `Could not download ${document.label.toLowerCase()}.`
      );
    } finally {
      setDownloadingDocument("");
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

  const loadError = staff.error || formOptions.error;

  const fieldMap = Object.fromEntries(FIELDS.map((field) => [field.key, field]));

  const sections = [
    {
      title: "Personal information",
      description: "Core identity information for the intern record.",
      keys: ["name", "father_name", "gender", "cnic", "email", "mobile_number"],
    },
    {
      title: "Academic profile",
      description: "University, discipline and professional skills.",
      keys: ["university", "discipline", "skills"],
    },
    {
      title: "Internship placement",
      description: "Department assignment, reporting structure and internship timeline.",
      keys: [
        "department_id",
        "manager_id",
        "supervisor_id",
        "mentor_id",
        "project_name",
        "start_date",
        "duration_weeks",
        "end_date",
      ],
    },
  ];

  function displayValue(key, kind) {
    if (kind === "skills") {
      const savedSkills = skillsStringToOptions(intern.skills);
      if (savedSkills.length === 0) {
        return <span className="text-slate-400">Not specified</span>;
      }

      return (
        <div className="flex flex-wrap gap-1.5">
          {savedSkills.map((skill) => (
            <span
              key={skill.value}
              className="border border-[#d9e7dc] bg-[#f4f8f5] px-2 py-1 text-xs font-medium text-pia-green"
            >
              {skill.value}
            </span>
          ))}
        </div>
      );
    }

    if (kind === "department") {
      return intern.department_code || <span className="text-slate-400">Not assigned</span>;
    }

    if (kind === "staff") {
      const value = staffDisplay(intern[key]);
      return value === "—" ? <span className="text-slate-400">Not assigned</span> : value;
    }

    const value = originalValue(key);
    return value || <span className="text-slate-400">Not specified</span>;
  }

  function editControl({ key, label, type, kind }) {
    const roleOptions =
      kind === "staff" ? staffOptions(form.department_id) : [];

    if (kind === "skills") {
      return (
        <CreatableSelect
          options={skillSelectOptions}
          value={form.skills}
          onChange={(selected) => handleChange("skills", selected || [])}
          placeholder="Select or type skills"
          formatCreateLabel={(value) => `Use new skill: ${value}`}
          isMulti
          isSearchable
          closeMenuOnSelect={false}
          styles={selectStyles}
        />
      );
    }

    if (kind === "university") {
      return (
        <CreatableSelect
          options={universityOptions}
          value={selectedOption(universityOptions, form.university)}
          onChange={(selected) =>
            handleChange("university", selected?.value || "")
          }
          placeholder="Select or type university"
          formatCreateLabel={(value) => `Use new university: ${value}`}
          isSearchable
          isClearable
          styles={selectStyles}
        />
      );
    }

    if (kind === "discipline") {
      return (
        <CreatableSelect
          options={disciplineOptions}
          value={selectedOption(disciplineOptions, form.discipline)}
          onChange={(selected) =>
            handleChange("discipline", selected?.value || "")
          }
          placeholder="Select or type discipline"
          formatCreateLabel={(value) => `Use new discipline: ${value}`}
          isSearchable
          isClearable
          styles={selectStyles}
        />
      );
    }

    if (kind === "gender") {
      return (
        <Select
          options={GENDER_OPTIONS}
          value={selectedOption(GENDER_OPTIONS, form.gender)}
          onChange={(selected) =>
            handleChange("gender", selected?.value || "")
          }
          placeholder="Select gender"
          styles={selectStyles}
        />
      );
    }

    if (kind === "department") {
      return (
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
      );
    }

    if (kind === "staff") {
      return (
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
          noOptionsMessage={() => "No department staff configured yet"}
          styles={selectStyles}
        />
      );
    }

    return (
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
        maxLength={
          key === "project_name" || key === "email"
            ? 255
            : key === "mobile_number"
              ? 30
              : undefined
        }
        className={INPUT_CLASS}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f4] text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1180px] px-4 pb-14 pt-7 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>

          <span className="hidden text-xs font-medium uppercase tracking-[0.16em] text-slate-400 sm:block">
            Intern record
          </span>
        </div>

        <section className="overflow-hidden border border-[#dfe5df] bg-white shadow-[0_16px_45px_-38px_rgba(20,55,36,0.7)]">
          <div className="relative bg-pia-green px-5 py-6 sm:px-7 sm:py-7">
            <div className="absolute inset-y-0 right-0 w-56 bg-[radial-gradient(circle_at_center,rgba(201,164,76,0.22),transparent_68%)]" />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-5">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border-2 border-white/25 bg-white/10 text-white/55 sm:h-28 sm:w-28">
                  <User size={34} />
                  <img
                    src={`${API_BASE_URL}/interns/${internId}/photo?v=${photoCacheBust}`}
                    alt={intern.name}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />

                  <label
                    className="absolute inset-x-0 bottom-0 flex h-8 cursor-pointer items-center justify-center gap-1.5 bg-black/60 text-[10px] font-semibold uppercase tracking-wide text-white transition hover:bg-black/75"
                    title="Change photo"
                  >
                    {uploadingPhoto ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Camera size={12} />
                    )}
                    {uploadingPhoto ? "Uploading" : "Change photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="min-w-0">
                  
                  <h1 className="mt-2 truncate text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl">
                    {intern.name}
                  </h1>
                  <p className="mt-1.5 font-mono text-xs tracking-wide text-white/65">
                    {intern.unique_id}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
                    <span>
                      <strong className="font-semibold text-white">Department:</strong>{" "}
                      {intern.department_code || "Not assigned"}
                    </span>
                    <span>
                      <strong className="font-semibold text-white">University:</strong>{" "}
                      {intern.university || "Not specified"}
                    </span>
                  </div>
                </div>
              </div>

              {!editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="h-10 shrink-0 self-start border border-[#d8b855] bg-[#d8b855] px-5 text-sm font-semibold text-[#124d32] transition hover:bg-[#e2c56c] sm:self-center"
                >
                  Edit details
                </button>
              ) : (
                <div className="flex shrink-0 gap-2 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    disabled={saving}
                    className="h-10 border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={saveChanges}
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-2 border border-[#d8b855] bg-[#d8b855] px-4 text-sm font-semibold text-[#124d32] transition hover:bg-[#e2c56c] disabled:opacity-50"
                  >
                    {saving && <Loader2 size={15} className="animate-spin" />}
                    {saving ? "Saving" : "Save changes"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid border-t border-[#dfe5df] bg-[#fbfcfb] sm:grid-cols-3">
            <div className="border-b border-[#e7ebe8] px-5 py-4 sm:border-b-0 sm:border-r">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Project / Assignment
              </p>
              <p className="mt-1.5 truncate text-sm font-semibold text-pia-ink">
                {intern.project_name || "Not assigned"}
              </p>
            </div>
            <div className="border-b border-[#e7ebe8] px-5 py-4 sm:border-b-0 sm:border-r">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Internship period
              </p>
              <p className="mt-1.5 text-sm font-semibold text-pia-ink">
                {intern.start_date || "—"} <span className="px-1 text-slate-300">→</span>{" "}
                {intern.valid_until || "—"}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Duration
              </p>
              <p className="mt-1.5 text-sm font-semibold text-pia-ink">
                {intern.duration_weeks ? `${intern.duration_weeks} weeks` : "Not specified"}
              </p>
            </div>
          </div>
        </section>

        {notice && (
          <div
            className={`mt-5 flex items-start justify-between gap-4 border px-4 py-3 text-sm ${
              noticeTone === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="shrink-0 text-xs font-semibold uppercase tracking-wide opacity-65 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {(error || loadError) && (
          <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {error || loadError}
          </div>
        )}

        <div className="mt-6 space-y-5">
          {sections.map((section, sectionIndex) => (
            <section
              key={section.title}
              className="border border-[#dfe5df] bg-white shadow-[0_14px_40px_-38px_rgba(20,55,36,0.65)]"
            >
              <div className="flex items-start gap-4 border-b border-[#e7ebe8] px-5 py-4 sm:px-6">
                <span className="mt-0.5 text-xs font-bold tabular-nums text-pia-gold">
                  0{sectionIndex + 1}
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-pia-ink">{section.title}</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2">
                {section.keys.map((key, index) => {
                  const field = fieldMap[key];
                  const wide = key === "skills" || key === "project_name";
                  const isRightColumn = !wide && index % 2 === 1;

                  return (
                    <div
                      key={key}
                      className={`min-w-0 border-[#edf0ed] px-5 py-4 sm:px-6 ${
                        wide ? "sm:col-span-2" : ""
                      } ${
                        isRightColumn ? "sm:border-l" : ""
                      } border-b last:border-b-0`}
                    >
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        {field.label}
                      </p>

                      {editing ? (
                        editControl(field)
                      ) : (
                        <div className="min-h-6 text-sm font-medium leading-6 text-pia-ink">
                          {displayValue(field.key, field.kind)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-6 border border-[#dfe5df] bg-white shadow-[0_14px_40px_-38px_rgba(20,55,36,0.65)]">
          <div className="flex flex-col gap-2 border-b border-[#e7ebe8] px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div>
              <h2 className="text-sm font-semibold text-pia-ink">Supporting documents</h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Stored onboarding documents for this intern. CNIC is maintained as one PDF containing both sides.
              </p>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Maximum 10 MB per file
            </span>
          </div>

          <div className="grid lg:grid-cols-3">
            {DOCUMENTS.map((document, index) => {
              const uploaded = Boolean(intern[document.key]);
              const isUploading = uploadingDocument === document.endpoint;
              const isDownloading = downloadingDocument === document.endpoint;

              return (
                <div
                  key={document.endpoint}
                  className={`flex min-h-[180px] flex-col justify-between gap-5 px-5 py-5 sm:px-6 ${
                    index !== DOCUMENTS.length - 1
                      ? "border-b border-[#edf0ed] lg:border-b-0 lg:border-r"
                      : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-pia-ink">
                          {document.label}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          {document.helper}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                          uploaded
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                        }`}
                      >
                        {uploaded ? "Stored" : "Missing"}
                      </span>
                    </div>

                    {uploaded && (
                      <div className="mt-4 border-l-2 border-pia-green/20 pl-3">
                        <p className="truncate text-xs font-medium text-slate-600">
                          {storedFileName(intern[document.key])}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {uploaded && (
                      <button
                        type="button"
                        onClick={() => downloadDocument(document)}
                        disabled={isDownloading}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-2 border border-[#d6ddd7] bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-pia-green/40 hover:text-pia-green disabled:opacity-50"
                      >
                        {isDownloading ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Download size={14} />
                        )}
                        Download
                      </button>
                    )}

                    <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 bg-pia-green px-3 text-xs font-semibold text-white transition hover:bg-pia-greenDark">
                      {isUploading ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      {isUploading ? "Uploading" : uploaded ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept={document.accept}
                        onChange={(event) => handleDocumentChange(document, event)}
                        disabled={isUploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
