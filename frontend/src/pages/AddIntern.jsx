import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import client from "../api/client";
import Topbar from "../components/layout/Topbar";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";
import { useInternFormOptions } from "../hooks/useInternFormOptions";
import { universities } from "../data/universities";
import { disciplines } from "../data/disciplines";
import { genders } from "../data/genders";
import { skills as skillOptions } from "../data/skills";
import { selectStyles } from "../utils/selectStyles";

const INPUT_CLASS =
  "h-11 w-full rounded-md border bg-white px-3.5 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:ring-2";

function inputClass(hasError) {
  return `${INPUT_CLASS} ${
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-[#d9dfda] focus:border-pia-green/60 focus:ring-pia-green/10"
  }`;
}

function selectStylesForError(hasError) {
  if (!hasError) return selectStyles;

  return {
    ...selectStyles,
    control: (base, state) => ({
      ...selectStyles.control(base, state),
      borderColor: "#fca5a5",
      boxShadow: state.isFocused ? "0 0 0 3px rgba(239, 68, 68, 0.08)" : "none",
      "&:hover": { borderColor: "#f87171" },
    }),
  };
}

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-sm font-semibold text-pia-ink">{title}</h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
    </div>
  );
}

function FieldLabel({ children, optional = false }) {
  return (
    <label className="mb-2 block text-xs font-semibold text-slate-600">
      {children}
      {optional ? (
        <span className="ml-1 font-normal text-slate-400">Optional</span>
      ) : (
        <span className="ml-1 text-red-500" aria-hidden="true">*</span>
      )}
    </label>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium text-red-600">{message}</p>;
}

function FilePicker({
  label,
  description,
  file,
  accept,
  onChange,
  required = false,
  error,
}) {
  return (
    <div>
      <FieldLabel optional={!required}>{label}</FieldLabel>
      <label
        className={`flex min-h-24 cursor-pointer items-center rounded-md border border-dashed bg-[#fafbfa] px-4 py-4 transition hover:bg-[#f6f9f7] ${
          error
            ? "border-red-300 hover:border-red-400"
            : "border-[#cbd5cc] hover:border-pia-green/50"
        }`}
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-pia-ink">
            {file ? file.name : `Choose ${label.toLowerCase()}`}
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-400">
            {description}
          </span>
        </span>
        <input
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => onChange(event.target.files?.[0] || null)}
        />
      </label>
      <FieldError message={error} />
    </div>
  );
}

function staffOptions(records, departmentId) {
  if (!departmentId) return [];
  return records
    .filter(
      (record) =>
        record.department_id === departmentId && record.active !== false
    )
    .map((record) => ({
      value: record.id,
      label: `${record.name} - ${record.designation}`,
    }));
}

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

export default function AddIntern() {
  const navigate = useNavigate();
  const staff = useDepartmentStaff();
  const formOptions = useInternFormOptions();

  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [university, setUniversity] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [gender, setGender] = useState("");
  const [cnic, setCnic] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [departmentId, setDepartmentId] = useState(null);
  const [managerId, setManagerId] = useState(null);
  const [supervisorId, setSupervisorId] = useState(null);
  const [mentorId, setMentorId] = useState(null);
  const [projectName, setProjectName] = useState("");
  const [skills, setSkills] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [photo, setPhoto] = useState(null);
  const [cnicDocument, setCnicDocument] = useState(null);
  const [cv, setCv] = useState(null);
  const [universityIdCard, setUniversityIdCard] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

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

  const departmentOptions = useMemo(
    () =>
      staff.departments.map((department) => ({
        value: department.id,
        label: department.code,
      })),
    [staff.departments]
  );

  const departmentStaffOptions = useMemo(
    () => staffOptions(staff.staff, departmentId),
    [staff.staff, departmentId]
  );

  const managerOptions = departmentStaffOptions;
  const supervisorOptions = departmentStaffOptions;
  const mentorOptions = departmentStaffOptions;

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  function clearFieldError(key) {
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function changeDepartment(selected) {
    const nextDepartmentId = selected?.value ?? null;
    setDepartmentId(nextDepartmentId);
    setManagerId(null);
    setMentorId(null);

    const defaultSupervisor = staff.staff.find(
      (member) =>
        member.department_id === nextDepartmentId &&
        member.active !== false &&
        member.is_default_supervisor
    );
    setSupervisorId(defaultSupervisor?.id ?? null);
    clearFieldError("departmentId");
  }

  function validateForm() {
    const errors = {};
    const cnicDigits = cnic.replace(/\D/g, "");

    if (!name.trim()) errors.name = "Full name is required.";
    if (!fatherName.trim()) errors.fatherName = "Father's name is required.";
    if (!gender) errors.gender = "Please select a gender.";
    if (cnicDigits.length !== 13) errors.cnic = "CNIC must contain exactly 13 digits.";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    const mobileDigits = mobileNumber.replace(/\D/g, "");
    if (mobileNumber.trim() && (mobileDigits.length < 7 || mobileDigits.length > 15)) {
      errors.mobileNumber = "Enter a valid mobile number.";
    }
    if (!university.trim()) errors.university = "Please select or enter a university.";
    if (!discipline.trim()) errors.discipline = "Please select or enter a discipline.";
    if (!departmentId) errors.departmentId = "Please select a department.";
    if (!startDate) errors.startDate = "Start date is required.";
    if (!endDate) errors.endDate = "End date is required.";
    if (!photo) errors.photo = "Profile photograph is required.";
    if (!cnicDocument) {
      errors.cnicDocument = "CNIC PDF containing both front and back is required.";
    } else if (!cnicDocument.name.toLowerCase().endsWith(".pdf")) {
      errors.cnicDocument = "CNIC document must be uploaded as a PDF.";
    }
    if (!universityIdCard) {
      errors.universityIdCard = "University ID card image or PDF is required.";
    }

    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      errors.endDate = "End date must be after the start date.";
    }

    return errors;
  }

  async function uploadFiles(internId) {
    const uploads = [
      { label: "profile photo", endpoint: "photo", file: photo, required: true },
      { label: "CNIC PDF", endpoint: "cnic", file: cnicDocument, required: true },
      cv && { label: "CV", endpoint: "cv", file: cv, required: false },
      {
        label: "university ID card",
        endpoint: "university-id-card",
        file: universityIdCard,
        required: true,
      },
    ].filter(Boolean);

    const results = await Promise.allSettled(
      uploads.map(({ endpoint, file }) => {
        const formData = new FormData();
        formData.append("file", file);
        return client.post(`/uploads/interns/${internId}/${endpoint}`, formData);
      })
    );

    return uploads
      .map((upload, index) => ({ ...upload, result: results[index] }))
      .filter(({ result }) => result.status === "rejected")
      .map(({ label, required }) => ({ label, required }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError("Please correct the highlighted fields before saving the intern.");
      return;
    }

    setSubmitting(true);

    const msPerWeek = 1000 * 60 * 60 * 24 * 7;
    const durationWeeks = Math.max(
      1,
      Math.round((new Date(endDate) - new Date(startDate)) / msPerWeek)
    );

    try {
      const internResponse = await client.post("/interns/", {
        name: name.trim(),
        father_name: fatherName.trim(),
        gender,
        cnic,
        email: email.trim() || null,
        mobile_number: mobileNumber.trim() || null,
        university: university.trim(),
        discipline: discipline.trim(),
        department_id: departmentId,
        manager_id: managerId,
        supervisor_id: supervisorId,
        mentor_id: mentorId,
        project_name: projectName.trim() || null,
        skills: skills.map((item) => item.value).join(", "),
        start_date: startDate,
        duration_weeks: durationWeeks,
        valid_until: endDate,
      });

      const internId = internResponse.data.id;
      const failedUploads = await uploadFiles(internId);
      const failedRequiredUploads = failedUploads.filter((item) => item.required);
      const failedOptionalUploads = failedUploads.filter((item) => !item.required);

      if (failedRequiredUploads.length > 0) {
        try {
          await client.delete(`/interns/${internId}`);
        } catch (cleanupError) {
          console.error("Could not remove incomplete intern record:", cleanupError);
        }

        setError(
          `The intern was not added because these required files could not be uploaded: ${failedRequiredUploads
            .map((item) => item.label)
            .join(", ")}. Please check the files and try again.`
        );
        return;
      }

      navigate(`/interns/${internId}`, {
        state: {
          notice:
            failedOptionalUploads.length === 0
              ? "Intern created successfully."
              : `Intern created successfully, but the optional ${failedOptionalUploads
                  .map((item) => item.label)
                  .join(", ")} could not be uploaded. You can upload it later from the intern profile.`,
          noticeTone: failedOptionalUploads.length === 0 ? "success" : "warning",
        },
      });
    } catch (submitError) {
      const detail = submitError.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Could not save the intern. Check that the backend is running."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const loadError = staff.error || formOptions.error;

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1180px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-slate-500 transition hover:text-pia-green"
        >
          Back to dashboard
        </Link>

        <header className="mt-6 border-b border-white/70 pb-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
            Intern onboarding
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
            Add intern
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Fill in the details for the new intern.
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Required fields are marked with an asterisk (*).
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            You can add optional files later from the intern profile.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 overflow-hidden rounded-lg border border-white/80 bg-white/95 shadow-[0_18px_50px_-40px_rgba(18,38,28,0.55)] backdrop-blur-sm"
        >
          {(error || loadError) && (
            <div className="m-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error || loadError}
            </div>
          )}

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              title="Personal information"
              description="Identity details used across intern records and official documents."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>Full name</FieldLabel>
                <input
                  className={inputClass(fieldErrors.name)}
                  value={name}
                  onChange={(event) => {
                    const formatted = event.target.value
                      .replace(/[^a-zA-Z\s]/g, "")
                      .replace(/\s+/g, " ")
                      .replace(/^\s/, "")
                      .toLowerCase()
                      .replace(/\b\w/g, (character) => character.toUpperCase());
                    setName(formatted);
                    clearFieldError("name");
                  }}
                  placeholder="Intern's full name"
                />
                <FieldError message={fieldErrors.name} />
              </div>

              <div>
                <FieldLabel>Father&apos;s name</FieldLabel>
                <input
                  className={inputClass(fieldErrors.fatherName)}
                  value={fatherName}
                  onChange={(event) => {
                    setFatherName(event.target.value);
                    clearFieldError("fatherName");
                  }}
                  placeholder="Father's full name"
                />
                <FieldError message={fieldErrors.fatherName} />
              </div>

              <div>
                <FieldLabel>Gender</FieldLabel>
                <select
                  className={inputClass(fieldErrors.gender)}
                  value={gender}
                  onChange={(event) => {
                    setGender(event.target.value);
                    clearFieldError("gender");
                  }}
                >
                  <option value="">Select gender</option>
                  {genders.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <FieldError message={fieldErrors.gender} />
              </div>

              <div>
                <FieldLabel>CNIC number</FieldLabel>
                <input
                  inputMode="numeric"
                  className={inputClass(fieldErrors.cnic)}
                  value={cnic}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, "").slice(0, 13);
                    let formatted = digits;
                    if (digits.length > 5) {
                      formatted = `${digits.slice(0, 5)}-${digits.slice(5)}`;
                    }
                    if (digits.length > 12) {
                      formatted = `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
                    }
                    setCnic(formatted);
                    clearFieldError("cnic");
                  }}
                  placeholder="XXXXX-XXXXXXX-X"
                />
                <FieldError message={fieldErrors.cnic} />
              </div>

              <div>
                <FieldLabel optional>Email</FieldLabel>
                <input
                  type="email"
                  className={inputClass(fieldErrors.email)}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearFieldError("email");
                  }}
                  placeholder="name@example.com"
                  maxLength={255}
                />
                <FieldError message={fieldErrors.email} />
              </div>

              <div>
                <FieldLabel optional>Mobile number</FieldLabel>
                <input
                  type="tel"
                  inputMode="tel"
                  className={inputClass(fieldErrors.mobileNumber)}
                  value={mobileNumber}
                  onChange={(event) => {
                    setMobileNumber(event.target.value.slice(0, 30));
                    clearFieldError("mobileNumber");
                  }}
                  placeholder="e.g. 0300-1234567"
                  maxLength={30}
                />
                <FieldError message={fieldErrors.mobileNumber} />
              </div>
            </div>
          </section>

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              title="Education and placement"
              description="Provide details about the intern's education and placement information."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>University</FieldLabel>
                <CreatableSelect
                  options={universityOptions}
                  value={selectedOption(universityOptions, university)}
                  onChange={(selected) => {
                    setUniversity(selected?.value || "");
                    clearFieldError("university");
                  }}
                  placeholder="Select or type university"
                  formatCreateLabel={(value) => `Use new university: ${value}`}
                  isSearchable
                  isClearable
                  isLoading={formOptions.loading}
                  styles={selectStylesForError(fieldErrors.university)}
                />
                <FieldError message={fieldErrors.university} />
              </div>

              <div>
                <FieldLabel>Discipline</FieldLabel>
                <CreatableSelect
                  options={disciplineOptions}
                  value={selectedOption(disciplineOptions, discipline)}
                  onChange={(selected) => {
                    setDiscipline(selected?.value || "");
                    clearFieldError("discipline");
                  }}
                  placeholder="Select or type discipline"
                  formatCreateLabel={(value) => `Use new discipline: ${value}`}
                  isSearchable
                  isClearable
                  isLoading={formOptions.loading}
                  styles={selectStylesForError(fieldErrors.discipline)}
                />
                <FieldError message={fieldErrors.discipline} />
              </div>

              <div className="md:col-span-2">
                <FieldLabel>Department</FieldLabel>
                <Select
                  options={departmentOptions}
                  value={departmentOptions.find((option) => option.value === departmentId) || null}
                  onChange={changeDepartment}
                  placeholder={staff.loading ? "Loading departments..." : "Select department"}
                  isSearchable
                  isDisabled={staff.loading}
                  styles={selectStylesForError(fieldErrors.departmentId)}
                />
                <FieldError message={fieldErrors.departmentId} />
                
              </div>

              <div>
                <FieldLabel optional>Manager</FieldLabel>
                <Select
                  options={managerOptions}
                  value={managerOptions.find((option) => option.value === managerId) || null}
                  onChange={(selected) => setManagerId(selected?.value ?? null)}
                  placeholder={departmentId ? "Select manager" : "Select department first"}
                  isSearchable
                  isClearable
                  isDisabled={!departmentId || staff.loading}
                  noOptionsMessage={() => "No department staff configured yet"}
                  styles={selectStyles}
                />
              </div>

              <div>
                <FieldLabel optional>Supervisor</FieldLabel>
                <Select
                  options={supervisorOptions}
                  value={supervisorOptions.find((option) => option.value === supervisorId) || null}
                  onChange={(selected) => setSupervisorId(selected?.value ?? null)}
                  placeholder={departmentId ? "Select supervisor" : "Select department first"}
                  isSearchable
                  isClearable
                  isDisabled={!departmentId || staff.loading}
                  noOptionsMessage={() => "No department staff configured yet"}
                  styles={selectStyles}
                />
              </div>

              <div>
                <FieldLabel optional>Mentor</FieldLabel>
                <Select
                  options={mentorOptions}
                  value={mentorOptions.find((option) => option.value === mentorId) || null}
                  onChange={(selected) => setMentorId(selected?.value ?? null)}
                  placeholder={departmentId ? "Select mentor" : "Select department first"}
                  isSearchable
                  isClearable
                  isDisabled={!departmentId || staff.loading}
                  noOptionsMessage={() => "No department staff configured yet"}
                  styles={selectStyles}
                />
              </div>
            </div>
          </section>

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              title="Internship details"
              description="Set the internship period, project or assignment and relevant working skills."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <FieldLabel optional>Project / assignment name</FieldLabel>
                <input
                  className={inputClass(false)}
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  placeholder="Project can also be added or changed later"
                  maxLength={255}
                />
              </div>

              <div className="md:col-span-2">
                <FieldLabel optional>Skills</FieldLabel>
                <CreatableSelect
                  options={skillSelectOptions}
                  value={skills}
                  onChange={(selected) => setSkills(selected || [])}
                  placeholder="Select or type skills"
                  formatCreateLabel={(value) => `Use new skill: ${value}`}
                  isMulti
                  isSearchable
                  closeMenuOnSelect={false}
                  styles={selectStyles}
                />
              </div>

              <div>
                <FieldLabel>Start date</FieldLabel>
                <input
                  type="date"
                  className={inputClass(fieldErrors.startDate)}
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    clearFieldError("startDate");
                    clearFieldError("endDate");
                  }}
                />
                <FieldError message={fieldErrors.startDate} />
              </div>

              <div>
                <FieldLabel>End date</FieldLabel>
                <input
                  type="date"
                  className={inputClass(fieldErrors.endDate)}
                  value={endDate}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    clearFieldError("endDate");
                  }}
                  min={startDate}
                />
                <FieldError message={fieldErrors.endDate} />
              </div>
            </div>
          </section>

          <section className="p-6 sm:p-7">
            <SectionHeading
              title="Files and supporting documents"
              description="Provide the required files and supporting documents"
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>Profile photograph</FieldLabel>
                <label
                  className={`flex min-h-24 cursor-pointer items-center rounded-md border border-dashed bg-[#fafbfa] px-4 py-4 transition hover:bg-[#f6f9f7] ${
                    fieldErrors.photo
                      ? "border-red-300 hover:border-red-400"
                      : "border-[#cbd5cc] hover:border-pia-green/50"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-pia-ink">
                      {photo ? photo.name : "Choose profile photograph"}
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      JPG, JPEG, PNG or WEBP
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      setPhoto(event.target.files?.[0] || null);
                      clearFieldError("photo");
                    }}
                  />
                </label>
                <FieldError message={fieldErrors.photo} />
              </div>

              <FilePicker
                label="CNIC PDF"
                description="Required — one PDF containing both the front and back of the CNIC, up to 10 MB"
                file={cnicDocument}
                accept="application/pdf,.pdf"
                required
                error={fieldErrors.cnicDocument}
                onChange={(file) => {
                  setCnicDocument(file);
                  clearFieldError("cnicDocument");
                }}
              />

              <FilePicker
                label="CV"
                description="PDF, DOC or DOCX, up to 10 MB"
                file={cv}
                accept=".pdf,.doc,.docx"
                onChange={setCv}
              />

              <FilePicker
                label="University ID card"
                description="Required — JPG, PNG, WEBP or PDF, up to 10 MB"
                file={universityIdCard}
                accept="image/jpeg,image/png,image/webp,.pdf"
                required
                error={fieldErrors.universityIdCard}
                onChange={(file) => {
                  setUniversityIdCard(file);
                  clearFieldError("universityIdCard");
                }}
              />
            </div>
          </section>

          <footer className="flex flex-col-reverse gap-3 border-t border-[#e5e9e5] bg-[#fafbfa] px-6 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
            <Link
              to="/"
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#d6ddd7] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-md bg-pia-green px-5 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Saving intern..." : "Save intern"}
            </button>
          </footer>
        </form>
      </main>
    </div>
  );
}
