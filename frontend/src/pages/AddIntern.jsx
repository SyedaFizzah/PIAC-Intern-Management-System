import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import {
  ArrowLeft,
  Calendar,
  GraduationCap,
  Image,
  User,
} from "lucide-react";
import client from "../api/client";
import Topbar from "../components/layout/Topbar";
import { useDepartmentStaff } from "../hooks/useDepartmentStaff";
import { universities } from "../data/universities";
import { disciplines } from "../data/disciplines";
import { genders } from "../data/genders";
import { skills as skillOptions } from "../data/skills";
import { selectStyles } from "../utils/selectStyles";

const INPUT_CLASS =
  "h-11 w-full rounded-md border border-[#d9dfda] bg-white px-3.5 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10";

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#dbe2dc] bg-[#f7f9f7] text-pia-green">
        <Icon size={17} />
      </span>
      <div>
        <h2 className="text-sm font-semibold text-pia-ink">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function FieldLabel({ children, optional = false }) {
  return (
    <label className="mb-2 block text-xs font-semibold text-slate-600">
      {children}
      {optional && <span className="ml-1 font-normal text-slate-400">Optional</span>}
    </label>
  );
}

function staffOptions(records, departmentId) {
  if (!departmentId) return [];
  return records
    .filter((record) => record.department_id === departmentId)
    .map((record) => ({
      value: record.id,
      label: `${record.name} — ${record.designation}`,
    }));
}

export default function AddIntern() {
  const navigate = useNavigate();
  const staff = useDepartmentStaff();

  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [university, setUniversity] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [gender, setGender] = useState("");
  const [cnic, setCnic] = useState("");
  const [departmentId, setDepartmentId] = useState(null);
  const [managerId, setManagerId] = useState(null);
  const [supervisorId, setSupervisorId] = useState(null);
  const [mentorId, setMentorId] = useState(null);
  const [skills, setSkills] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [photo, setPhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const universityOptions = useMemo(
    () => universities.map((item) => ({ value: item, label: item })),
    []
  );
  const disciplineOptions = useMemo(
    () => disciplines.map((item) => ({ value: item, label: item })),
    []
  );
  const skillSelectOptions = useMemo(
    () => skillOptions.map((item) => ({ value: item, label: item })),
    []
  );
  const departmentOptions = useMemo(
    () =>
      staff.departments.map((department) => ({
        value: department.id,
        label: `${department.name} (${department.code})`,
      })),
    [staff.departments]
  );

  const managerOptions = useMemo(
    () => staffOptions(staff.managers, departmentId),
    [staff.managers, departmentId]
  );
  const supervisorOptions = useMemo(
    () => staffOptions(staff.supervisors, departmentId),
    [staff.supervisors, departmentId]
  );
  const mentorOptions = useMemo(
    () => staffOptions(staff.mentors, departmentId),
    [staff.mentors, departmentId]
  );

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  function changeDepartment(selected) {
    setDepartmentId(selected?.value ?? null);
    setManagerId(null);
    setSupervisorId(null);
    setMentorId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const cnicDigits = cnic.replace(/\D/g, "");
    if (cnicDigits.length !== 13) {
      setError("CNIC must contain exactly 13 digits.");
      setSubmitting(false);
      return;
    }

    if (!university || !discipline || !gender || !departmentId) {
      setError("University, discipline, gender and department are required.");
      setSubmitting(false);
      return;
    }

    if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
      setError("End date must be after the start date.");
      setSubmitting(false);
      return;
    }

    const msPerWeek = 1000 * 60 * 60 * 24 * 7;
    const durationWeeks = Math.max(
      1,
      Math.round((new Date(endDate) - new Date(startDate)) / msPerWeek)
    );

    try {
      const internResponse = await client.post("/interns/", {
        name,
        father_name: fatherName,
        gender,
        cnic,
        university,
        discipline,
        department_id: departmentId,
        manager_id: managerId,
        supervisor_id: supervisorId,
        mentor_id: mentorId,
        skills: skills.map((item) => item.value).join(", "),
        start_date: startDate,
        duration_weeks: durationWeeks,
        valid_until: endDate,
      });

      const internId = internResponse.data.id;
      if (photo) {
        const formData = new FormData();
        formData.append("file", photo);
        await client.post(`/uploads/interns/${internId}/photo`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      navigate("/");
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

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1180px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-pia-green"
        >
          <ArrowLeft size={16} />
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
            Create the intern record and assign the appropriate department manager, supervisor and mentor.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mt-6 overflow-hidden rounded-lg border border-white/80 bg-white/95 shadow-[0_18px_50px_-40px_rgba(18,38,28,0.55)] backdrop-blur-sm"
        >
          {(error || staff.error) && (
            <div className="m-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error || staff.error}
            </div>
          )}

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              icon={User}
              title="Personal information"
              description="Identity details used across intern records and official documents."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>Full name</FieldLabel>
                <input
                  className={INPUT_CLASS}
                  value={name}
                  onChange={(event) => {
                    const formatted = event.target.value
                      .replace(/[^a-zA-Z\s]/g, "")
                      .replace(/\s+/g, " ")
                      .replace(/^\s/, "")
                      .toLowerCase()
                      .replace(/\b\w/g, (character) => character.toUpperCase());
                    setName(formatted);
                  }}
                  placeholder="Intern's full name"
                  required
                />
              </div>

              <div>
                <FieldLabel>Father&apos;s name</FieldLabel>
                <input
                  className={INPUT_CLASS}
                  value={fatherName}
                  onChange={(event) => setFatherName(event.target.value)}
                  placeholder="Father's full name"
                  required
                />
              </div>

              <div>
                <FieldLabel>Gender</FieldLabel>
                <select
                  className={INPUT_CLASS}
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  required
                >
                  <option value="">Select gender</option>
                  {genders.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel>CNIC</FieldLabel>
                <input
                  inputMode="numeric"
                  className={INPUT_CLASS}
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
                    if (error.includes("CNIC")) setError("");
                  }}
                  placeholder="XXXXX-XXXXXXX-X"
                  required
                />
              </div>
            </div>
          </section>

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              icon={GraduationCap}
              title="Education and placement"
              description="Select the academic background, department and reporting structure."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>University</FieldLabel>
                <Select
                  options={universityOptions}
                  value={universityOptions.find((option) => option.value === university) || null}
                  onChange={(selected) => setUniversity(selected?.value || "")}
                  placeholder="Select university"
                  isSearchable
                  styles={selectStyles}
                />
              </div>

              <div>
                <FieldLabel>Discipline</FieldLabel>
                <Select
                  options={disciplineOptions}
                  value={disciplineOptions.find((option) => option.value === discipline) || null}
                  onChange={(selected) => setDiscipline(selected?.value || "")}
                  placeholder="Select discipline"
                  isSearchable
                  styles={selectStyles}
                />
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
                  styles={selectStyles}
                />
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
                  noOptionsMessage={() => "No managers configured for this department"}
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
                  noOptionsMessage={() => "No supervisors configured for this department"}
                  styles={selectStyles}
                />
              </div>

              <div className="md:col-span-1">
                <FieldLabel optional>Mentor</FieldLabel>
                <Select
                  options={mentorOptions}
                  value={mentorOptions.find((option) => option.value === mentorId) || null}
                  onChange={(selected) => setMentorId(selected?.value ?? null)}
                  placeholder={departmentId ? "Select mentor" : "Select department first"}
                  isSearchable
                  isClearable
                  isDisabled={!departmentId || staff.loading}
                  noOptionsMessage={() => "No mentors configured for this department"}
                  styles={selectStyles}
                />
              </div>
            </div>
          </section>

          <section className="border-b border-[#e7ebe7] p-6 sm:p-7">
            <SectionHeading
              icon={Calendar}
              title="Internship details"
              description="Set the internship period and relevant working skills."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <FieldLabel optional>Skills</FieldLabel>
                <CreatableSelect
                  options={skillSelectOptions}
                  value={skills}
                  onChange={(selected) => setSkills(selected || [])}
                  placeholder="Select or type skills"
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
                  className={INPUT_CLASS}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </div>

              <div>
                <FieldLabel>End date</FieldLabel>
                <input
                  type="date"
                  className={INPUT_CLASS}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  min={startDate}
                  required
                />
              </div>
            </div>
          </section>

          <section className="p-6 sm:p-7">
            <SectionHeading
              icon={Image}
              title="Profile photograph"
              description="Upload a clear portrait for the intern profile and ID card."
            />

            <label className="flex min-h-24 cursor-pointer items-center gap-4 rounded-md border border-dashed border-[#cbd5cc] bg-[#fafbfa] px-5 py-4 transition hover:border-pia-green/50 hover:bg-[#f6f9f7]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#eaf2ec] text-pia-green">
                <Image size={18} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-pia-ink">
                  {photo ? photo.name : "Choose profile photograph"}
                </span>
                <span className="mt-1 block text-xs text-slate-400">
                  JPG, PNG or another supported image format
                </span>
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => setPhoto(event.target.files?.[0] || null)}
              />
            </label>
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
