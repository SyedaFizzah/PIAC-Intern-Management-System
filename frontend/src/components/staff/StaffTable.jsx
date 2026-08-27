import {
  Check,
  FileSignature,
  Loader2,
  Pencil,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

export default function StaffTable({
  records,
  loading,
  deletingId,
  signatureBusyId,
  defaultBusyId,
  onEdit,
  onDelete,
  onSignatureUpload,
  onSignatureRemove,
  onSetDefault,
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" />
        Loading department staff...
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="px-6 py-20 text-center">
        <p className="text-sm font-semibold text-pia-ink">
          No staff members yet
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Add the first staff member for this department.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[840px] text-sm">
        <thead className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
          <tr>
            <th className="px-5 py-3.5">Name</th>
            <th className="px-4 py-3.5">Designation</th>
            <th className="px-4 py-3.5">Signature</th>
            <th className="px-4 py-3.5">Default supervisor</th>
            <th className="px-5 py-3.5 text-right">Manage</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#edf0ed]">
          {records.map((record) => {
            const deleting = deletingId === record.id;
            const signatureBusy = signatureBusyId === record.id;
            const defaultBusy = defaultBusyId === record.id;

            return (
              <tr
                key={record.id}
                className="transition-colors hover:bg-[#f7f9f7]"
              >
                <td className="px-5 py-4 font-semibold text-pia-ink">
                  {record.name}
                </td>
                <td className="px-4 py-4 text-slate-500">
                  {record.designation}
                </td>

                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                        record.has_signature
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {record.has_signature ? (
                        <Check size={12} />
                      ) : (
                        <FileSignature size={12} />
                      )}
                      {record.has_signature ? "Stored" : "Not uploaded"}
                    </span>

                    <label
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-2 text-xs font-semibold text-pia-green transition hover:bg-[#edf4ef] ${
                        signatureBusy ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      {signatureBusy ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Upload size={13} />
                      )}
                      {record.has_signature ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={signatureBusy}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) onSignatureUpload(record, file);
                        }}
                      />
                    </label>

                    {record.has_signature && (
                      <button
                        type="button"
                        onClick={() => onSignatureRemove(record)}
                        disabled={signatureBusy}
                        className="flex h-8 w-8 items-center justify-center text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        title="Remove signature"
                        aria-label={`Remove signature for ${record.name}`}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </td>

                <td className="px-4 py-4">
                  {record.is_default_supervisor ? (
                    <span className="inline-flex items-center gap-1.5 border border-[#ead99d] bg-[#fffaf0] px-2 py-1 text-xs font-semibold text-[#8b6a16]">
                      <Star size={13} className="fill-current" />
                      Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSetDefault(record)}
                      disabled={defaultBusy || record.active === false}
                      className="inline-flex h-8 items-center gap-1.5 px-2 text-xs font-semibold text-slate-500 transition hover:bg-[#fffaf0] hover:text-[#8b6a16] disabled:opacity-50"
                    >
                      {defaultBusy ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Star size={13} />
                      )}
                      Set default
                    </button>
                  )}
                </td>

                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(record)}
                      className="flex h-9 w-9 items-center justify-center text-slate-400 transition hover:bg-[#edf4ef] hover:text-pia-green"
                      aria-label={`Edit ${record.name}`}
                      title="Edit"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(record)}
                      disabled={deleting}
                      className="flex h-9 w-9 items-center justify-center text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={`Delete ${record.name}`}
                      title="Delete"
                    >
                      {deleting ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
