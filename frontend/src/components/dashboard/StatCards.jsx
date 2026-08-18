import { BadgeCheck, Building2, TimerReset, Users } from "lucide-react";
import { getInternStatus } from "../../utils/intern";

export default function StatCards({ interns }) {
  const total = interns.length;
  const active = interns.filter(
    (intern) => getInternStatus(intern.valid_until).tone === "active"
  ).length;
  const expiringSoon = interns.filter(
    (intern) => getInternStatus(intern.valid_until).tone === "warning"
  ).length;
  const departments = new Set(
    interns
      .map((intern) => intern.department || intern.department_name)
      .filter(Boolean)
  ).size;

  const cards = [
    { label: "Total interns", value: total, icon: Users, sub: "All departments" },
    {
      label: "Active",
      value: active,
      icon: BadgeCheck,
      sub: total ? `${Math.round((active / total) * 100)}% of records` : "No records",
    },
    { label: "Expiring soon", value: expiringSoon, icon: TimerReset, sub: "Within 14 days" },
    { label: "Departments", value: departments, icon: Building2, sub: "Hosting interns" },
  ];

  const borderClass = (index) => {
    if (index === 0) return "";
    if (index === 1) return "border-t sm:border-l sm:border-t-0";
    if (index === 2) return "border-t lg:border-l lg:border-t-0";
    return "border-t sm:border-l lg:border-t-0";
  };

  return (
    <div className="grid overflow-hidden rounded-xl border border-[#dfe4df] bg-white sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, sub }, index) => (
        <div
          key={label}
          className={`border-[#e7ebe7] px-5 py-5 sm:px-6 ${borderClass(index)}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {label}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-pia-ink">
                {value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{sub}</p>
            </div>
            <Icon size={18} className="mt-0.5 text-pia-green" strokeWidth={1.8} />
          </div>
        </div>
      ))}
    </div>
  );
}
