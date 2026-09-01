import { useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../api/client";
import { getAvatarColor, getInitials, getInternStatus } from "../../utils/intern";
import { getUniversityCode } from "../../utils/universityCode";
import InternRowActions from "./InternRowActions";

const STATUS_STYLES = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  expired: "border-rose-200 bg-rose-50 text-rose-700",
  neutral: "border-slate-200 bg-slate-50 text-slate-500",
};

function StatusBadge({ validUntil }) {
  const { label, tone } = getInternStatus(validUntil);
  const displayLabel = tone === "active" ? "Ongoing" : label;

  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-[11px] font-semibold ${STATUS_STYLES[tone]}`}
    >
      {displayLabel}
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

const CELL = "whitespace-normal break-words px-3 py-3.5 align-top text-slate-600";

export default function InternTable({
  loading,
  totalCount,
  interns,
  searchTerm,
  hasFilters,
  page,
  pages,
  onPageChange,
  onInternDeleted,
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
      <div className="rounded-xl border border-[#dfe4df] bg-white py-20 text-center">
        <p className="font-semibold text-pia-ink">No interns yet</p>
        <p className="mt-1 text-sm text-slate-400">
          Add your first intern from the navigation above.
        </p>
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
    <div className="rounded-xl border border-[#dfe4df] bg-white">
      <div className="scrollbar-thin overflow-x-auto rounded-t-xl">
        <table className="w-full min-w-[1320px] table-fixed text-sm">
          <thead>
            <tr className="border-b border-[#e7ebe7] bg-[#fafbfa] text-left text-[10px] font-semibold uppercase tracking-[0.11em] text-slate-400">
              <th className="w-[170px] px-4 py-3.5">Intern</th>
              <th className="w-[112px] px-3 py-3.5">Intern ID</th>
              <th className="w-[138px] px-3 py-3.5">CNIC</th>
              <th className="w-[88px] px-3 py-3.5">Department</th>
              <th className="w-[105px] px-3 py-3.5">University</th>
              <th className="w-[190px] px-3 py-3.5">Email</th>
              <th className="w-[125px] px-3 py-3.5">Mobile</th>
              <th className="w-[105px] px-3 py-3.5">Start date</th>
              <th className="w-[105px] px-3 py-3.5">Valid until</th>
              <th className="w-[100px] px-3 py-3.5">Status</th>
              <th className="w-[48px] px-2 py-3.5" aria-label="Actions" />
            </tr>
          </thead>

          <tbody className="divide-y divide-[#edf0ed]">
            {interns.map((intern) => (
              <tr
                key={intern.id}
                className="group transition-colors hover:bg-[#f7f9f7]"
              >
                <td className="whitespace-normal break-words px-4 py-3.5 align-top">
                  <Link
                    to={`/interns/${intern.id}`}
                    className="flex min-w-0 items-start gap-3"
                  >
                    <Avatar intern={intern} />
                    <span className="min-w-0 break-words font-semibold leading-5 text-pia-ink transition group-hover:text-pia-green">
                      {intern.name}
                    </span>
                  </Link>
                </td>
                <td className={`${CELL} font-mono text-xs text-pia-ink`}>
                  {intern.unique_id || "-"}
                </td>
                <td className={`${CELL} font-mono text-xs`}>
                  {intern.cnic || "-"}
                </td>
                <td className={`${CELL} font-semibold text-pia-ink`}>
                  {intern.department_code || "-"}
                </td>
                <td className={`${CELL} font-semibold`} title={intern.university || ""}>
                  {getUniversityCode(intern.university)}
                </td>
                <td className={CELL}>{intern.email || "-"}</td>
                <td className={CELL}>{intern.mobile_number || "-"}</td>
                <td className={CELL}>{intern.start_date || "-"}</td>
                <td className={CELL}>{intern.valid_until || "-"}</td>
                <td className={CELL}>
                  <StatusBadge validUntil={intern.valid_until} />
                </td>
                <td className="px-2 py-3 align-top">
                  <InternRowActions intern={intern} onDeleted={onInternDeleted} />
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
              className="h-9 rounded-md border border-[#dfe4df] px-3 text-xs font-semibold text-slate-600 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pages}
              className="h-9 rounded-md border border-[#dfe4df] px-3 text-xs font-semibold text-slate-600 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
