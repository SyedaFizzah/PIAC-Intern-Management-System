import { ChevronDown, RotateCcw, Search } from "lucide-react";
import {
  EMPTY_FILTERS,
  hasActiveDashboardFilters,
} from "../../utils/filters";

const SELECT =
  "h-10 w-full appearance-none rounded-lg border border-[#dfe4df] bg-white pl-3 pr-9 text-sm text-pia-ink " +
  "outline-none transition focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10 cursor-pointer";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest records" },
  { value: "name_asc", label: "Name A-Z" },
  { value: "name_desc", label: "Name Z-A" },
  { value: "id_asc", label: "ID A-Z" },
  { value: "id_desc", label: "ID Z-A" },
  { value: "start_newest", label: "Start date newest" },
  { value: "start_oldest", label: "Start date oldest" },
  { value: "expiring_soon", label: "Expiring soon" },
  { value: "end_latest", label: "End date latest" },
];

export default function InternFilters({
  filters,
  options,
  onChange,
  resultCount,
  totalCount,
  page,
  pageSize,
}) {
  function set(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function reset() {
    onChange({ ...EMPTY_FILTERS });
  }

  const firstResult = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = totalCount === 0 ? 0 : firstResult + resultCount - 1;

  return (
    <div className="mb-4 rounded-xl border border-[#dfe4df] bg-white p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(260px,1.5fr)_minmax(155px,0.8fr)_minmax(130px,0.65fr)_minmax(190px,1fr)_minmax(170px,0.9fr)_auto]">
        <div className="relative md:col-span-2 xl:col-span-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(event) => set("search", event.target.value)}
            placeholder="Search name, intern ID or CNIC"
            className="h-10 w-full rounded-lg border border-[#dfe4df] bg-white pl-9 pr-3 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10"
          />
        </div>

        <SelectField
          value={filters.department}
          onChange={(value) => set("department", value)}
          placeholder="All departments"
          options={options.departments}
        />

        <SelectField
          value={filters.gender}
          onChange={(value) => set("gender", value)}
          placeholder="All genders"
          options={options.genders}
        />

        <SelectField
          value={filters.university}
          onChange={(value) => set("university", value)}
          placeholder="All universities"
          options={options.universities}
        />

        <div className="relative">
          <select
            value={filters.sort}
            onChange={(event) => set("sort", event.target.value)}
            className={SELECT}
            aria-label="Sort interns"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
          disabled={!hasActiveDashboardFilters(filters)}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#dfe4df] px-3 text-sm font-medium text-slate-500 transition hover:border-pia-green/40 hover:text-pia-green disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>

      <div className="mt-4 border-t border-[#edf0ed] pt-3 text-xs text-slate-500">
        {totalCount > 0 ? (
          <>
            Showing <span className="font-semibold text-pia-ink">{firstResult}-{lastResult}</span> of{" "}
            <span className="font-semibold text-pia-ink">{totalCount}</span> matching interns
          </>
        ) : (
          <>No matching interns</>
        )}
      </div>
    </div>
  );
}

function SelectField({ value, onChange, placeholder, options }) {
  return (
    <div className="relative min-w-0">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={SELECT}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}
