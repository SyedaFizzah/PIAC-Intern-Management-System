import { ChevronDown, RotateCcw, Search } from "lucide-react";
import { departments } from "../../data/departments";
import { genders } from "../../data/genders";

export const EMPTY_FILTERS = {
  search: "",
  gender: "",
  department: "",
};

const SELECT =
  "h-10 appearance-none rounded-lg border border-[#dfe4df] bg-white pl-3 pr-9 text-sm text-pia-ink " +
  "outline-none transition focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10 cursor-pointer";

const hasActiveFilters = (filters) =>
  Object.values(filters).some((value) => value !== "");

export default function InternFilters({ filters, onChange, resultCount, totalCount }) {
  function set(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function reset() {
    onChange(EMPTY_FILTERS);
  }

  return (
    <div className="mb-4 rounded-xl border border-[#dfe4df] bg-white p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full xl:max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(event) => set("search", event.target.value)}
            placeholder="Search name, ID, university or CNIC"
            className="h-10 w-full rounded-lg border border-[#dfe4df] bg-white pl-9 pr-3 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={filters.gender}
              onChange={(event) => set("gender", event.target.value)}
              className={SELECT}
            >
              <option value="">All genders</option>
              {genders.map((gender) => (
                <option key={gender} value={gender}>
                  {gender}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          <div className="relative">
            <select
              value={filters.department}
              onChange={(event) => set("department", event.target.value)}
              className={SELECT}
            >
              <option value="">All departments</option>
              {departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={reset}
            disabled={!hasActiveFilters(filters)}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-[#dfe4df] px-3 text-sm font-medium text-slate-500 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-4 border-t border-[#edf0ed] pt-3 text-xs text-slate-500">
        Showing <span className="font-semibold text-pia-ink">{resultCount}</span> of{" "}
        <span className="font-semibold text-pia-ink">{totalCount}</span> interns
      </div>
    </div>
  );
}
