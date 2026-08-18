import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";

const INPUT_CLASS =
  "h-11 w-full rounded-md border border-[#d9dfda] bg-white px-3.5 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10";

function errorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string" ? detail : "The staff record could not be saved.";
}

export default function StaffForm({
  roleLabel,
  item,
  departments,
  defaultDepartmentId,
  onSave,
  onClose,
}) {
  const [name, setName] = useState("");
  const [designation, setDesignation] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(item?.name || "");
    setDesignation(item?.designation || "");
    setDepartmentId(
      item?.department_id != null
        ? String(item.department_id)
        : defaultDepartmentId != null
          ? String(defaultDepartmentId)
          : ""
    );
    setError("");
  }, [item, defaultDepartmentId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const normalizedName = name.trim();
    const normalizedDesignation = designation.trim();
    if (!normalizedName || !normalizedDesignation || !departmentId) {
      setError("Name, designation and department are required.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: normalizedName,
        designation: normalizedDesignation,
        department_id: Number(departmentId),
      });
      onClose();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#dfe4df] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-form-title"
      >
        <div className="flex items-start justify-between border-b border-[#e5e9e5] px-6 py-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
              Department staff
            </p>
            <h2
              id="staff-form-title"
              className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-pia-ink"
            >
              {item ? `Edit ${roleLabel.toLowerCase()}` : `Add ${roleLabel.toLowerCase()}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-pia-ink disabled:opacity-50"
            aria-label="Close form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="space-y-5 px-6 py-6">
            {error && (
              <div className="border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Full name
              </label>
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={INPUT_CLASS}
                placeholder={`${roleLabel} name`}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Designation
              </label>
              <input
                value={designation}
                onChange={(event) => setDesignation(event.target.value)}
                className={INPUT_CLASS}
                placeholder="e.g. Deputy General Manager"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Department
              </label>
              <select
                value={departmentId}
                onChange={(event) => setDepartmentId(event.target.value)}
                className={INPUT_CLASS}
                required
              >
                <option value="">Select department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name} ({department.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-auto flex items-center justify-end gap-3 border-t border-[#e5e9e5] bg-[#fafbfa] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 rounded-md border border-[#d6ddd7] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              {saving ? "Saving" : item ? "Save changes" : `Add ${roleLabel.toLowerCase()}`}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
