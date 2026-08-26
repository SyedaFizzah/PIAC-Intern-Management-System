import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useInterns } from "../hooks/useInterns";
import { filterInterns } from "../utils/filters";
import Topbar from "../components/layout/Topbar";
import StatCards from "../components/dashboard/StatCards";
import InternFilters, { EMPTY_FILTERS } from "../components/dashboard/InternFilters";
import InternTable from "../components/dashboard/InternTable";

export default function Dashboard() {
  const { interns, loading } = useInterns();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const navigate = useNavigate();

  const filteredInterns = useMemo(
    () => filterInterns(interns, filters),
    [interns, filters]
  );

  function logout() {
    localStorage.removeItem("pia_admin_token");
    navigate("/login");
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
                Review intern records, monitor validity and manage PIAC internship operations from one focused workspace.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 bg-emerald-500" />
              Live intern records
            </div>
          </div>
        </header>

        {!loading && interns.length > 0 && (
          <div className="mt-6">
            <StatCards interns={interns} />
          </div>
        )}

        <section className="mt-6">
          {!loading && interns.length > 0 && (
            <InternFilters
              filters={filters}
              onChange={setFilters}
              resultCount={filteredInterns.length}
              totalCount={interns.length}
            />
          )}
          <InternTable
            loading={loading}
            totalCount={interns.length}
            interns={filteredInterns}
            searchTerm={filters.search}
          />
        </section>
      </main>
    </div>
  );
}
