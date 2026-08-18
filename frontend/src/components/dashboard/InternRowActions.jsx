import { useEffect, useRef, useState } from "react";
import { MoreVertical, IdCard, FileText, ShieldCheck, Loader2 } from "lucide-react";

export default function InternRowActions({ intern, onGenerateCard, onDownloadCard, onDownloadDocument }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function run(action) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <div className="relative flex justify-end" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-pia-tint hover:text-pia-green disabled:opacity-50"
        title="Actions"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <MoreVertical size={16} />}
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-20 w-56 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-card">
          {intern.card_front_path ? (
            <MenuItem
              icon={IdCard}
              label="Download ID card"
              onClick={() => run(() => onDownloadCard(intern.id, intern.unique_id))}
            />
          ) : (
            <MenuItem
              icon={IdCard}
              label="Generate ID card"
              onClick={() => run(() => onGenerateCard(intern.id))}
            />
          )}
          <MenuItem
            icon={ShieldCheck}
            label="Security letter"
            onClick={() => run(() => onDownloadDocument(intern.id, "security-letter"))}
          />
          <MenuItem
            icon={FileText}
            label="Offer letter"
            onClick={() => run(() => onDownloadDocument(intern.id, "offer-letter"))}
          />
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-gray-700 hover:bg-pia-tint hover:text-pia-green"
    >
      <Icon size={15} />
      {label}
    </button>
  );
}
