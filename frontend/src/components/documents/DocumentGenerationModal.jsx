import { useEffect, useMemo, useState } from "react";
import {
  FileSignature,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import client from "../../api/client";
import { getDownloadErrorMessage } from "../../utils/download";

function errorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "Signatory options could not be loaded.";
}

export default function DocumentGenerationModal({
  open,
  title,
  subjectName,
  departmentId,
  documentType,
  busy,
  onClose,
  onGenerate,
}) {
  const [staff, setStaff] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [includeSignature, setIncludeSignature] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !departmentId || !documentType) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");
    setStaff([]);
    setSelectedId("");
    // Signature inclusion is deliberately never remembered.
    setIncludeSignature(false);

    client
      .get("/department-staff/document-options", {
        params: {
          department_id: departmentId,
          document_type: documentType,
        },
      })
      .then(({ data }) => {
        if (cancelled) return;
        setStaff(data.staff || []);
        const fallback = data.staff?.[0]?.id;
        setSelectedId(
          data.default_staff_id != null
            ? String(data.default_staff_id)
            : fallback != null
              ? String(fallback)
              : ""
        );
      })
      .catch((loadError) => {
        if (!cancelled) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, departmentId, documentType]);

  const selected = useMemo(
    () => staff.find((member) => String(member.id) === selectedId) || null,
    [staff, selectedId]
  );

  if (!open) return null;

  const canGenerate = Boolean(selected) && !loading && !busy;

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!selected) {
      setError("Select the staff member whose name should appear on the document.");
      return;
    }
    if (includeSignature && !selected.has_signature) {
      setError(
        `No signature is stored for ${selected.name}. Upload one from the department staff page or generate the document without a signature.`
      );
      return;
    }

    try {
      await onGenerate({
        signatoryId: selected.id,
        includeSignature,
      });
    } catch (generationError) {
      setError(
        await getDownloadErrorMessage(
          generationError,
          "The document could not be generated."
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
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[#d7ddd8] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-generation-title"
      >
        <div className="flex items-start justify-between border-b border-[#e6eae7] px-6 py-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
              Document authorization
            </p>
            <h2
              id="document-generation-title"
              className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-pia-ink"
            >
              Generate {title}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{subjectName}</p>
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

        <div className="space-y-5 px-6 py-6">
          {error && (
            <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Closing signatory
            </label>

            {loading ? (
              <div className="flex h-11 items-center gap-2 rounded-md border border-[#d9dfda] px-3 text-sm text-slate-400">
                <Loader2 size={15} className="animate-spin" />
                Loading department staff...
              </div>
            ) : staff.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                No active staff members are configured for this department.
                Add department staff before generating this document.
              </div>
            ) : (
              <select
                value={selectedId}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedId(value);
                  const next = staff.find(
                    (member) => String(member.id) === value
                  );
                  if (!next?.has_signature) setIncludeSignature(false);
                }}
                className="h-11 w-full rounded-md border border-[#d9dfda] bg-white px-3 text-sm text-pia-ink outline-none transition focus:border-pia-green/60 focus:ring-2 focus:ring-pia-green/10"
              >
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} - {member.designation}
                  </option>
                ))}
              </select>
            )}

            <p className="mt-2 text-xs leading-5 text-slate-400">
              The selected person becomes the default signatory for this
              department and document type after generation. You can change the
              person the next time you generate it.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-slate-600">
              Signature
            </legend>

            <div className="divide-y divide-[#e8ece9] overflow-hidden rounded-lg border border-[#dfe5df]">
              <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
                <input
                  type="radio"
                  name="signature-mode"
                  checked={!includeSignature}
                  onChange={() => setIncludeSignature(false)}
                  className="mt-0.5 h-4 w-4 accent-[#0d5634]"
                />
                <span>
                  <span className="block text-sm font-semibold text-pia-ink">
                    Generate without stored signature
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-400">
                    The signatory name and designation are included, but no
                    signature image is embedded.
                  </span>
                </span>
              </label>

              <label
                className={`flex items-start gap-3 px-4 py-3.5 ${
                  selected?.has_signature
                    ? "cursor-pointer"
                    : "cursor-not-allowed bg-slate-50 opacity-60"
                }`}
              >
                <input
                  type="radio"
                  name="signature-mode"
                  checked={includeSignature}
                  disabled={!selected?.has_signature}
                  onChange={() => setIncludeSignature(true)}
                  className="mt-0.5 h-4 w-4 accent-[#0d5634]"
                />
                <span>
                  <span className="flex items-center gap-2 text-sm font-semibold text-pia-ink">
                    <FileSignature size={15} className="text-pia-green" />
                    Include stored signature
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-400">
                    {selected?.has_signature
                      ? "Embed this staff member's stored signature image."
                      : "This staff member does not have a stored signature."}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <div className="flex gap-2 border-l-2 border-pia-gold/50 bg-[#fffdf7] px-3 py-2.5 text-xs leading-5 text-slate-500">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-pia-green" />
            Signature inclusion always resets to "without signature" for every
            new document, reducing accidental distribution of signed copies.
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
            {busy ? "Generating" : "Generate document"}
          </button>
        </div>
      </form>
    </div>
  );
}
