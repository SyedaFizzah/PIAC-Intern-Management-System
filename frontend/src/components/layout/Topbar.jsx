import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, User } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard" },
  { to: "/add-intern", label: "Add intern" },
  { to: "/department-staff", label: "Departments" },
];

const DOCUMENT_ITEMS = [
  { to: "/security-letter", label: "Security Letter" },
  { to: "/id-card", label: "ID Card" },
  { to: "/offer-letter", label: "Offer Letter" },
  { to: "/certificate", label: "Certificate" },
];

export default function Topbar({ onLogout }) {
  const location = useLocation();

  const [accountOpen, setAccountOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [visible, setVisible] = useState(true);

  const accountRef = useRef(null);
  const docsRef = useRef(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target)
      ) {
        setAccountOpen(false);
      }

      if (
        docsRef.current &&
        !docsRef.current.contains(event.target)
      ) {
        setDocsOpen(false);
      }
    };

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Always show the topbar at the very top
      if (currentScrollY <= 10) {
        setVisible(true);
      }
      // Scrolling down → hide
      else if (currentScrollY > lastScrollY.current) {
        setVisible(false);
        setAccountOpen(false);
        setDocsOpen(false);
      }
      // Scrolling up → show
      else if (currentScrollY < lastScrollY.current) {
        setVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const isDocumentRoute = DOCUMENT_ITEMS.some(
    ({ to }) => location.pathname === to
  );

  const navItemClass = (active) =>
    `relative flex h-16 items-center rounded-md px-3 text-sm font-medium transition-all sm:px-4 ${
      active
        ? "text-[#d9b74f] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-[#d9b74f]"
        : "text-white"
    } hover:bg-[#c6a23a] hover:text-[#0d5634]`;

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[#0d5634] shadow-[0_10px_30px_-24px_rgba(0,0,0,0.55)] transition-all duration-300 ease-in-out ${
        visible
          ? "translate-y-0 opacity-100"
          : "-translate-y-full opacity-0"
      }`}
    >
      <div className="flex h-16 w-full items-center bg-[#0d5634] px-4 sm:px-6 lg:px-8">

        {/* Logo + System Name */}
        <div className="flex shrink-0 items-center gap-3 pr-5 sm:pr-8">
          <img
            src="/assets/branding/pia-logo.png"
            alt="PIA logo"
            className="h-14 w-auto object-contain"
          />

          <span className="hidden leading-tight md:block">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">
              PIAC
            </span>

            <span className="block text-[15px] font-semibold text-white">
              Intern Management System
            </span>
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex min-w-0 flex-1 items-center gap-1">
          {NAV_ITEMS.map(({ to, label }) => {
            const active = location.pathname === to;

            return (
              <Link
                key={to}
                to={to}
                className={navItemClass(active)}
              >
                <span className="hidden sm:inline">
                  {label}
                </span>
              </Link>
            );
          })}

          {/* Documents Dropdown */}
          <div className="relative" ref={docsRef}>
            <button
              type="button"
              onClick={() => setDocsOpen((value) => !value)}
              className={navItemClass(
                isDocumentRoute || docsOpen
              )}
              aria-expanded={docsOpen}
              aria-haspopup="menu"
            >
              <span className="hidden sm:inline">
                Documents
              </span>

              <ChevronDown
                size={14}
                className={`ml-1 hidden transition-transform sm:block ${
                  docsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {docsOpen && (
              <div
                className="absolute left-0 top-[58px] w-60 rounded-lg border border-[#d9cfad] bg-white p-1.5 shadow-[0_18px_45px_-24px_rgba(18,38,28,0.45)]"
                role="menu"
              >
                {DOCUMENT_ITEMS.map(({ to, label }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setDocsOpen(false)}
                    className="flex items-center rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-[#c6a23a] hover:text-[#0d5634]"
                    role="menuitem"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Account */}
        <div className="ml-auto flex items-center pl-3 sm:pl-4">
          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() =>
                setAccountOpen((value) => !value)
              }
              className={`flex h-10 w-10 items-center justify-center rounded-md border transition ${
                accountOpen
                  ? "border-[#c6a23a] bg-[#c6a23a] text-[#0d5634]"
                  : "border-white/20 bg-white/5 text-white hover:border-[#c6a23a] hover:bg-[#c6a23a] hover:text-[#0d5634]"
              }`}
              title="Account"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
            >
              <User size={17} />
            </button>

            {accountOpen && (
              <div
                className="absolute right-0 top-12 w-44 rounded-lg border border-[#d9cfad] bg-white p-1.5 shadow-[0_18px_45px_-24px_rgba(18,38,28,0.45)]"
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
