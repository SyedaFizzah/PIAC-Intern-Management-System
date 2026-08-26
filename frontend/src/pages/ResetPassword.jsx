import { useMemo, useState } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import client from "../api/client";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleForgotPassword(event) {
  event.preventDefault();

  setResetError("");
  setResetMessage("");
  setResetSubmitting(true);

  const submittedEmail = resetEmail.trim();

  try {
    await client.post("/auth/forgot-password", {
      email: submittedEmail,
    });

    setResetMessage(
      `If ${submittedEmail} is linked to an administrator account, a password reset link has been sent. Please check your inbox and spam folder.`
    );

    setResetEmail("");
  } catch (err) {
    console.error("Forgot password error:", err.response?.data || err);

    setResetError(
      err.response?.data?.detail ||
        "We couldn't process your password reset request. Please try again."
    );
  } finally {
    setResetSubmitting(false);
  }
}

  return (
    <main className="min-h-screen bg-[#edf1ed] px-5 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center justify-center">
        <section className="grid w-full overflow-hidden rounded-[26px] bg-white shadow-[0_28px_80px_-44px_rgba(7,40,25,0.55)] lg:grid-cols-[0.88fr_1.12fr]">
          <div className="relative hidden min-h-[560px] overflow-hidden bg-[#0d5634] p-10 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(255,255,255,0.06),transparent_45%,rgba(199,166,83,0.14))]" />
            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
                PIAC
              </p>
              <p className="mt-1 text-sm text-white/85">Intern Management System</p>
            </div>
            <div className="relative max-w-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d6bc74]">
                Account recovery
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">
                Create a new secure password.
              </h1>
              <p className="mt-4 text-sm leading-7 text-white/65">
                Reset access to the administration workspace without changing intern records or documents.
              </p>
            </div>
            <p className="relative text-[10px] uppercase tracking-[0.14em] text-white/40">
              Pakistan International Airlines Corporation
            </p>
          </div>

          <div className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
            <form onSubmit={handleSubmit} className="w-full max-w-md">
              <div className="mb-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d5634]/10 text-[#0d5634]">
                  <KeyRound size={20} />
                </span>
                <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a68235]">
                  Password reset
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-[#14251c]">
                  Choose a new password
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Use at least 8 characters. After the reset, this link cannot be reused.
                </p>
              </div>

              {!token && (
                <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  This reset link is incomplete. Request a new one from the login page.
                </div>
              )}

              {error && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {success}
                </div>
              )}

              <label className="mb-2 block text-xs font-semibold text-slate-600">
                New password
              </label>
              <div className="relative mb-5">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-[#dce3dc] px-4 pr-12 text-sm outline-none transition focus:border-[#0d5634]/50 focus:ring-2 focus:ring-[#0d5634]/10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-[#0d5634]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Confirm new password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat new password"
                autoComplete="new-password"
                className="mb-6 h-12 w-full rounded-xl border border-[#dce3dc] px-4 text-sm outline-none transition focus:border-[#0d5634]/50 focus:ring-2 focus:ring-[#0d5634]/10"
                required
              />

              <button
                type="submit"
                disabled={submitting || !token || Boolean(success)}
                className="h-12 w-full rounded-xl bg-[#0d5634] text-sm font-semibold text-white transition hover:bg-[#09462a] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Updating password..." : "Update password"}
              </button>

              <div className="mt-6 flex items-center justify-between border-t border-[#e6ebe7] pt-5 text-xs">
                <span className="flex items-center gap-2 text-slate-400">
                  <ShieldCheck size={14} /> Secure reset
                </span>
                <Link to="/login" className="font-semibold text-[#0d5634] hover:underline">
                  Back to sign in
                </Link>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
