import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useDashboardFilterOptions,
  useDashboardInterns,
} from "../hooks/useInterns";
import { EMPTY_FILTERS, hasActiveDashboardFilters } from "../utils/filters";
import Topbar from "../components/layout/Topbar";
import InternFilters from "../components/dashboard/InternFilters";
import InternTable from "../components/dashboard/InternTable";

const PAGE_SIZE = 25;

function useDebouncedValue(value, delay = 350) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export default function Dashboard() {
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const debouncedSearch = useDebouncedValue(filters.search);
  const filterOptions = useDashboardFilterOptions();

  const {
    interns,
    total,
    pages,
    loading,
    error,
    reload,
  } = useDashboardInterns({
    ...filters,
    search: debouncedSearch,
    page,
    pageSize: PAGE_SIZE,
  });

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
  }

  function changeFilters(nextFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  function changePage(nextPage) {
    if (nextPage < 1 || (pages > 0 && nextPage > pages)) return;
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleInternDeleted() {
    if (interns.length === 1 && page > 1) {
      setPage((current) => current - 1);
      return;
    }
    await reload();
  }

  return (
    <div className="dashboard-shell min-h-screen text-pia-ink">
      <Topbar onLogout={logout} />

      <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <header className="border-b border-[#dfe4df] pb-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-pia-gold">
            Operations overview
          </p>
          <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-[-0.035em] text-pia-ink sm:text-4xl">
                Intern Management
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Search, filter and review PIAC intern records from one focused workspace.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live intern records
            </div>
          </div>
        </header>

        <section className="mt-6">
          <InternFilters
            filters={filters}
            options={filterOptions}
            onChange={changeFilters}
            resultCount={interns.length}
            totalCount={total}
            page={page}
            pageSize={PAGE_SIZE}
          />

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <InternTable
            loading={loading}
            totalCount={total}
            interns={interns}
            searchTerm={filters.search}
            hasFilters={hasActiveDashboardFilters(filters)}
            page={page}
            pages={pages}
            onPageChange={changePage}
            onInternDeleted={handleInternDeleted}
          />
        </section>
      </main>
    </div>
  );
}
