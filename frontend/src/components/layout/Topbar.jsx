import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Award,
  Bell,
  ChevronDown,
  FileStack,
  FileText,
  IdCard,
  LayoutDashboard,
  LogOut,
  Plane,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/add-intern", label: "Add intern", icon: UserPlus },
  { to: "/department-staff", label: "Department staff", icon: Users },
];

const DOCUMENT_ITEMS = [
  { to: "/security-letter", label: "Security Letter", icon: ShieldCheck },
  { to: "/id-card", label: "ID Card", icon: IdCard },
  { to: "/offer-letter", label: "Offer Letter", icon: FileText },
  { to: "/certificate", label: "Certificate", icon: Award },
];

export default function Topbar({ onLogout }) {
  const location = useLocation();
  const [accountOpen, setAccountOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const accountRef = useRef(null);
  const docsRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
      if (docsRef.current && !docsRef.current.contains(event.target)) {
        setDocsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDocumentRoute = DOCUMENT_ITEMS.some(
    ({ to }) => location.pathname === to
  );

  const navItemClass = (active) =>
    `relative flex h-16 items-center gap-2 px-3 text-sm font-medium transition-colors sm:px-4 ${
      active
        ? "text-pia-green after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-pia-green"
        : "text-slate-500 hover:text-pia-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#dfe4df] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3 pr-5 sm:pr-8">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-pia-green text-white">
            <Plane size={18} strokeWidth={2.1} />
          </span>
          <span className="hidden leading-tight md:block">
            <span className="block text-sm font-bold tracking-[0.16em] text-pia-green">
              PIAC
            </span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.15em] text-slate-400">
              Intern management
            </span>
          </span>
        </Link>

        <nav className="flex min-w-0 flex-1 items-center">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link key={to} to={to} className={navItemClass(active)}>
                <Icon size={16} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}

          <div className="relative" ref={docsRef}>
            <button
              type="button"
              onClick={() => setDocsOpen((value) => !value)}
              className={navItemClass(isDocumentRoute || docsOpen)}
              aria-expanded={docsOpen}
              aria-haspopup="menu"
            >
              <FileStack size={16} />
              <span className="hidden sm:inline">Documents</span>
              <ChevronDown
                size={14}
                className={`hidden transition-transform sm:block ${
                  docsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {docsOpen && (
              <div
                className="absolute left-0 top-[58px] w-60 border border-[#dfe4df] bg-white p-1.5 shadow-[0_18px_45px_-24px_rgba(18,38,28,0.45)]"
                role="menu"
              >
                {DOCUMENT_ITEMS.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setDocsOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-[#f1f4f1] hover:text-pia-green"
                    role="menuitem"
                  >
                    <Icon size={16} />
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-1 border-l border-[#e4e8e4] pl-3 sm:pl-4">
          <button
            type="button"
            className="hidden h-9 w-9 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#f1f4f1] hover:text-pia-green sm:flex"
            title="Notifications"
          >
            <Bell size={17} />
          </button>

          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() => setAccountOpen((value) => !value)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#dfe4df] bg-white text-pia-green transition hover:border-pia-green/40 hover:bg-[#f7f9f7]"
              title="Account"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
            >
              <User size={16} />
            </button>

            {accountOpen && (
              <div
                className="absolute right-0 top-11 w-44 border border-[#dfe4df] bg-white p-1.5 shadow-[0_18px_45px_-24px_rgba(18,38,28,0.45)]"
                role="menu"
              >
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm text-slate-600 transition hover:bg-red-50 hover:text-red-600"
                  role="menuitem"
                >
                  <LogOut size={15} />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
