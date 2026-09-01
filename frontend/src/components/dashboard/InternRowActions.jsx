import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import client from "../../api/client";

const MENU_WIDTH = 190;
const MENU_ESTIMATED_HEIGHT = 155;

export default function InternRowActions({ intern, onDeleted }) {
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  function closeMenu() {
    if (deleting) return;
    setOpen(false);
    setConfirmingDelete(false);
    setError("");
  }

  function openMenu() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const openAbove = rect.bottom + MENU_ESTIMATED_HEIGHT > window.innerHeight - 8;

    setPosition({
      top: openAbove
        ? Math.max(8, rect.top - MENU_ESTIMATED_HEIGHT - 6)
        : rect.bottom + 6,
      left: Math.max(
        8,
        Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8)
      ),
    });
    setOpen(true);
    setConfirmingDelete(false);
    setError("");
  }

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (
        buttonRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      closeMenu();
    }

    function handleViewportChange() {
      closeMenu();
    }

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, deleting]);

  async function deleteIntern() {
    setDeleting(true);
    setError("");

    try {
      await client.delete(`/interns/${intern.id}`);
      setOpen(false);
      setConfirmingDelete(false);
      await onDeleted?.(intern.id);
    } catch (deleteError) {
      const detail = deleteError.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "The intern could not be deleted. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closeMenu() : openMenu())}
        className="flex h-8 w-8 items-center justify-center rounded-md text-xl font-semibold leading-none text-slate-500 transition hover:bg-[#eef3ef] hover:text-pia-green"
        aria-label={`Actions for ${intern.name}`}
        aria-expanded={open}
      >
        ⋮
      </button>

      {open && (
        <div
          ref={menuRef}
          className="fixed z-[80] overflow-hidden rounded-lg border border-[#dfe4df] bg-white shadow-[0_16px_40px_-20px_rgba(20,45,30,0.35)]"
          style={{ top: position.top, left: position.left, width: MENU_WIDTH }}
        >
          {!confirmingDelete ? (
            <div className="py-1.5">
              <Link
                to={`/interns/${intern.id}`}
                state={{ edit: true }}
                onClick={closeMenu}
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-[#f5f8f5] hover:text-pia-green"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(true);
                  setError("");
                }}
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          ) : (
            <div className="p-3.5">
              <p className="text-xs font-semibold text-pia-ink">
                Delete intern permanently?
              </p>
              <p className="mt-1 text-[11px] leading-4 text-slate-500">
                This removes the intern record from the database.
              </p>

              {error && (
                <p className="mt-2 text-[11px] leading-4 text-red-600">{error}</p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(false);
                    setError("");
                  }}
                  disabled={deleting}
                  className="h-8 flex-1 rounded-md border border-[#dfe4df] text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={deleteIntern}
                  disabled={deleting}
                  className="h-8 flex-1 rounded-md bg-red-600 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
