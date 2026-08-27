import { useEffect, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";
import client from "../../api/client";
import { getDownloadErrorMessage } from "../../utils/download";

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "Document signatory options could not be loaded.";
}

export default function BulkDocumentGenerationModal({
  open,
  title,
  selectedInterns = [],
  documentType,
  busy,
  onClose,
  onGenerate,
}) {
  const departments = useMemo(() => {
    const map = new Map();

    selectedInterns.forEach((intern) => {
      if (!intern.department_id) return;
      if (!map.has(intern.department_id)) {
        map.set(intern.department_id, {
          id: Number(intern.department_id),
          name: intern.department_name || "Department",
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [selectedInterns]);

  const [options, setOptions] = useState({});
  const [loading, setLoading] = useState(false);
  const [includeSignature, setIncludeSignature] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !documentType || departments.length === 0) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");
    setOptions({});
    setIncludeSignature(false);

    Promise.all(
      departments.map(async (department) => {
        const { data } = await client.get(
          "/department-staff/document-options",
          {
            params: {
              department_id: department.id,
              document_type: documentType,
            },
          }
        );

        const fallbackId = data.staff?.[0]?.id ?? null;
        return {
          department,
          staff: data.staff || [],
          selectedId:
            data.default_staff_id != null
              ? String(data.default_staff_id)
              : fallbackId != null
                ? String(fallbackId)
                : "",
        };
      })
    )
      .then((rows) => {
        if (cancelled) return;

        const next = {};
        rows.forEach((row) => {
          next[row.department.id] = row;
        });
        setOptions(next);
      })
      .catch((loadError) => {
        if (!cancelled) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, documentType, departments]);

  if (!open) return null;

  const selectedStaff = departments.map((department) => {
    const row = options[department.id];
    if (!row) return null;
    return (
      row.staff.find(
        (member) => String(member.id) === String(row.selectedId)
      ) || null
    );
  });

  const hasMissingStaff = departments.some(
    (department) => (options[department.id]?.staff || []).length === 0
  );
  const signedBulkAvailable =
    selectedStaff.length === departments.length &&
    selectedStaff.every((member) => member?.has_signature);

  const hasUnsignedSelection =
    includeSignature && !signedBulkAvailable;

  const canGenerate =
    !loading &&
    !busy &&
    departments.length > 0 &&
    !hasMissingStaff &&
    selectedStaff.every(Boolean) &&
    !hasUnsignedSelection;

  function changeSignatory(departmentId, value) {
    setOptions((current) => ({
      ...current,
      [departmentId]: {
        ...current[departmentId],
        selectedId: value,
      },
    }));

    if (includeSignature) {
      const row = options[departmentId];
      const next = row?.staff.find(
        (member) => String(member.id) === String(value)
      );
      if (!next?.has_signature) setIncludeSignature(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!canGenerate) {
      setError(
        "Choose a valid closing signatory for every department before generating."
      );
      return;
    }

    try {
      await onGenerate({
        signatories: departments.map((department) => ({
          departmentId: department.id,
          signatoryId: Number(options[department.id].selectedId),
        })),
        includeSignature,
      });
    } catch (generationError) {
      setError(
        await getDownloadErrorMessage(
          generationError,
          "The bulk download could not be generated."
        )
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <form
        onSubmit={submit}
        noValidate
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#d7ddd8] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between border-b border-[#e6eae7] px-6 py-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
              Bulk document authorization
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-pia-ink">
              Generate {title}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {selectedInterns.length} intern
              {selectedInterns.length === 1 ? "" : "s"} across{" "}
              {departments.length} department
              {departments.length === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-pia-ink disabled:opacity-50"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-600">
              Closing signatory by department
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Each department keeps its own remembered document signatory.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#e1e6e2] px-4 py-5 text-sm text-slate-400">
              <Loader2 size={16} className="animate-spin" />
              Loading department staff...
            </div>
          ) : (
            <div className="divide-y divide-[#edf0ed] overflow-hidden rounded-lg border border-[#dfe5df]">
              {departments.map((department) => {
                const row = options[department.id];
                const staff = row?.staff || [];

                return (
                  <div
                    key={department.id}
                    className="grid gap-3 px-4 py-3.5 sm:grid-cols-[minmax(140px,0.7fr)_minmax(220px,1.3fr)] sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-pia-ink">
                        {department.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {
                          selectedInterns.filter(
                            (intern) =>
                              Number(intern.department_id) === department.id
                          ).length
                        }{" "}
                        selected
                      </p>
                    </div>

                    {staff.length === 0 ? (
                      <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
                        No active staff configured.
                      </div>
                    ) : (
                      <select
                        value={row?.selectedId || ""}
                        onChange={(event) =>
                          changeSignatory(department.id, event.target.value)
                        }
                        className="h-10 w-full rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
                      >
                        {staff.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name} — {member.designation}
                            {member.has_signature ? " • signature stored" : ""}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-slate-600">
              Signature mode
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label
                className={`cursor-pointer rounded-lg border px-4 py-3.5 transition ${
                  !includeSignature
                    ? "border-pia-green bg-[#f4f8f5]"
                    : "border-[#dfe5df] bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="bulk-signature-mode"
                  checked={!includeSignature}
                  onChange={() => setIncludeSignature(false)}
                  className="mr-2 accent-[#0d5634]"
                />
                <span className="text-sm font-semibold text-pia-ink">
                  Without stored signatures
                </span>
                <span className="mt-1 block pl-6 text-xs leading-5 text-slate-400">
                  Recommended default for bulk downloads.
                </span>
              </label>

              <label
                className={`rounded-lg border px-4 py-3.5 transition ${
                  includeSignature
                    ? "border-pia-green bg-[#f4f8f5]"
                    : "border-[#dfe5df] bg-white"
                } ${
                  signedBulkAvailable
                    ? "cursor-pointer"
                    : "cursor-not-allowed bg-slate-50 opacity-60"
                }`}
              >
                <input
                  type="radio"
                  name="bulk-signature-mode"
                  checked={includeSignature}
                  disabled={!signedBulkAvailable}
                  onChange={() => setIncludeSignature(true)}
                  className="mr-2 accent-[#0d5634]"
                />
                <span className="text-sm font-semibold text-pia-ink">
                  Include stored signatures
                </span>
                <span className="mt-1 block pl-6 text-xs leading-5 text-slate-400">
                  {signedBulkAvailable
                    ? "Every selected department signatory has a stored signature."
                    : "At least one selected signatory does not have a stored signature."}
                </span>
              </label>
            </div>
          </fieldset>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
            Signature inclusion resets to unsigned every time. A signed bulk
            download therefore requires an explicit choice for this generation.
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#e6eae7] bg-[#fafbfa] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-10 rounded-md border border-[#d6ddd7] bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canGenerate}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-pia-green px-4 text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {busy ? "Generating ZIP..." : "Generate ZIP"}
          </button>
        </div>
      </form>
    </div>
  );
}
