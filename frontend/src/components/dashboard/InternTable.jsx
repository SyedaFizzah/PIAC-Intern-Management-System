import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { API_BASE_URL } from "../../api/client";
import { getAvatarColor, getInitials, getInternStatus } from "../../utils/intern";

const STATUS_STYLES = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  expired: "border-rose-200 bg-rose-50 text-rose-700",
  neutral: "border-slate-200 bg-slate-50 text-slate-500",
};

function StatusBadge({ validUntil }) {
  const { label, tone } = getInternStatus(validUntil);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold ${STATUS_STYLES[tone]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function Avatar({ intern }) {
  const [errored, setErrored] = useState(false);

  if (!intern.photo_path || errored) {
    return (
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${getAvatarColor(
          intern.name
        )}`}
      >
        {getInitials(intern.name)}
      </span>
    );
  }

  return (
    <img
      src={`${API_BASE_URL}/interns/${intern.id}/photo`}
      alt={intern.name}
      onError={() => setErrored(true)}
      className="h-9 w-9 shrink-0 rounded-full border border-[#e3e7e3] object-cover"
    />
  );
}

export default function InternTable({
  loading,
  totalCount,
  interns,
  searchTerm,
  hasFilters,
  page,
  pages,
  onPageChange,
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#dfe4df] bg-white py-20 text-slate-400">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-pia-green border-t-transparent" />
        <span className="text-sm">Loading interns...</span>
      </div>
    );
  }

  if (totalCount === 0 && !hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#dfe4df] bg-white py-20 text-center">
        <Users size={22} className="text-pia-green" />
        <div>
          <p className="font-semibold text-pia-ink">No interns yet</p>
          <p className="mt-1 text-sm text-slate-400">
            Add your first intern from the navigation above.
          </p>
        </div>
      </div>
    );
  }

  if (interns.length === 0) {
    return (
      <div className="rounded-xl border border-[#dfe4df] bg-white py-16 text-center text-sm text-slate-400">
        {searchTerm
          ? `No interns match "${searchTerm}".`
          : "No interns match the selected filters."}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#dfe4df] bg-white">
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">
              <th className="px-5 py-3.5">Intern</th>
              <th className="px-4 py-3.5">Department</th>
              <th className="px-4 py-3.5">University</th>
              <th className="px-4 py-3.5">Start date</th>
              <th className="px-4 py-3.5">Valid until</th>
              <th className="px-4 py-3.5">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#edf0ed]">
            {interns.map((intern) => (
              <tr
                key={intern.id}
                className="group transition-colors hover:bg-[#f7f9f7]"
              >
                <td className="px-5 py-3.5">
                  <Link
                    to={`/interns/${intern.id}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar intern={intern} />
                    <span>
                      <span className="block font-semibold text-pia-ink transition group-hover:text-pia-green">
                        {intern.name}
                      </span>
                      <span className="block font-mono text-[10px] text-slate-400">
                        {intern.unique_id}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {intern.department_name || "-"}
                </td>
                <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-600">
                  {intern.university || "-"}
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {intern.start_date || "-"}
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {intern.valid_until || "-"}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge validUntil={intern.valid_until} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex flex-col gap-3 border-t border-[#edf0ed] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Page <span className="font-semibold text-pia-ink">{page}</span> of{" "}
            <span className="font-semibold text-pia-ink">{pages}</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#dfe4df] px-3 text-xs font-semibold text-slate-600 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pages}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#dfe4df] px-3 text-xs font-semibold text-slate-600 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
