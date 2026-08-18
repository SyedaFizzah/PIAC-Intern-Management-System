import { Loader2, Pencil, Trash2 } from "lucide-react";

export default function StaffTable({
  records,
  loading,
  roleLabel,
  assignmentCounts,
  deletingId,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin" />
        Loading {roleLabel.toLowerCase()} records...
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="px-6 py-20 text-center">
        <p className="text-sm font-semibold text-pia-ink">No records found</p>
        <p className="mt-1 text-sm text-slate-400">
          Add a {roleLabel.toLowerCase()} or adjust the active filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
          <tr>
            <th className="px-5 py-3.5">Name</th>
            <th className="px-4 py-3.5">Designation</th>
            <th className="px-4 py-3.5">Department</th>
            <th className="px-4 py-3.5">Assigned interns</th>
            <th className="px-5 py-3.5 text-right">Manage</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf0ed]">
          {records.map((record) => {
            const assigned = assignmentCounts.get(record.id) || 0;
            const deleting = deletingId === record.id;

            return (
              <tr key={record.id} className="transition-colors hover:bg-[#f7f9f7]">
                <td className="px-5 py-4 font-semibold text-pia-ink">{record.name}</td>
                <td className="px-4 py-4 text-slate-500">{record.designation}</td>
                <td className="px-4 py-4 text-slate-500">
                  {record.department_name || "-"}
                </td>
                <td className="px-4 py-4 font-medium tabular-nums text-slate-600">
                  {assigned}
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(record)}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#edf4ef] hover:text-pia-green"
                      aria-label={`Edit ${record.name}`}
                      title="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(record)}
                      disabled={deleting}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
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
