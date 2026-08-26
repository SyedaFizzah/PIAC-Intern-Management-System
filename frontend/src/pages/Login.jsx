import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  const navigate = useNavigate();

  const PIA_LOGO_PATH = "/assets/branding/pia-logo.png";
  const LOGIN_BG_PATH = "/assets/login/pia-aircraft-background.jpg";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!username.trim()) {
      setError("Please enter your username.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new URLSearchParams();
      formData.append("grant_type", "password");
      formData.append("username", username.trim());
      formData.append("password", password);
      formData.append("scope", "");
      formData.append("client_id", "");
      formData.append("client_secret", "");

      const response = await client.post("/auth/login", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      localStorage.setItem("pia_admin_token", response.data.access_token);
      navigate("/");
    } catch (err) {
      console.error("Login error:", err.response?.data || err);
      setError("Invalid username or password.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault();

    setResetError("");
    setResetMessage("");

    const submittedUsername = username.trim();

    if (!submittedUsername) {
      setResetError("Enter your username first.");
      return;
    }

    setResetSubmitting(true);

    try {
      const response = await client.post("/auth/forgot-password", {
        username: submittedUsername,
      });

      setResetMessage(
        response.data?.message ||
          "A password reset link has been sent to the recovery email registered for this account."
      );
    } catch (err) {
      console.error("Forgot password error:", err.response?.data || err);
      setResetError(
        err.response?.data?.detail ||
          "Unable to process the reset request right now. Please try again."
      );
    } finally {
      setResetSubmitting(false);
    }
  }

  function openForgotPassword() {
    setResetError("");
    setResetMessage("");

    if (!username.trim()) {
      setError("Enter your username before requesting a password reset.");
      return;
    }

    setError("");
    setForgotOpen(true);
  }

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[#0b3f29]"
      style={{
        backgroundImage: `url(${LOGIN_BG_PATH})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Background treatment */}
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute inset-0 bg-[rgba(7,74,44,0.52)]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[rgba(3,31,19,0.78)] via-[rgba(3,31,19,0.38)] to-[rgba(3,31,19,0.14)]" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/30 to-transparent" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1450px] flex-col px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-12 xl:px-16">
        {/* Left content */}
        <section className="flex min-h-[calc(100vh-4rem)] max-w-[760px] flex-1 flex-col text-white">
          <div className="flex items-center gap-3">
            <img
              src={PIA_LOGO_PATH}
              alt="PIA logo"
              className="h-12 w-auto object-contain sm:h-14"
            />

            <div className="leading-tight">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65">
                PIAC
              </p>
              <p className="mt-0.5 text-[16px] font-semibold text-white sm:text-[18px]">
                Intern Management System
              </p>
            </div>
          </div>

          <div className="my-auto max-w-[760px] py-12">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#dfc76f]">
              Internship administration
            </p>

            <h1 className="mt-4 text-4xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-[54px] xl:whitespace-nowrap xl:text-[58px]">
              PIA Internship Administration
            </h1>

            <p className="mt-5 max-w-[720px] text-sm leading-7 text-white/82 sm:text-base xl:whitespace-nowrap">
              A centralized platform for streamlined intern onboarding and management at PIAC.
            </p>
          </div>

          <p className="mt-auto hidden text-[10px] uppercase tracking-[0.14em] text-white/45 lg:block">
            Pakistan International Airlines Corporation
          </p>
        </section>

        {/* Compact login card */}
        <section className="w-full lg:w-auto">
          <form
            onSubmit={handleSubmit}
            className="mx-auto w-full max-w-[430px] rounded-[24px] border border-white/55 bg-white/95 p-6 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:p-8 lg:min-w-[400px]"
          >
            <div className="mb-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d5634]/10 text-[#0d5634]">
                <LockKeyhole size={19} />
              </span>

              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a68235]">
                Administrator access
              </p>

              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-[#14251c]">
                Sign in
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Use your authorized PIAC administrator credentials to continue.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Username
            </label>
            <input
              className="mb-5 h-12 w-full rounded-xl border border-[#dce3dc] bg-white px-4 text-sm text-[#14251c] outline-none transition placeholder:text-slate-400 focus:border-[#0d5634]/50 focus:ring-2 focus:ring-[#0d5634]/10"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
            />

            <div className="mb-2 flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-600">
                Password
              </label>

              <button
                type="button"
                onClick={openForgotPassword}
                className="text-xs font-semibold text-[#0d5634] transition hover:text-[#09462a] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <div className="relative mb-6">
              <input
                type={showPassword ? "text" : "password"}
                className="h-12 w-full rounded-xl border border-[#dce3dc] bg-white px-4 pr-12 text-sm text-[#14251c] outline-none transition placeholder:text-slate-400 focus:border-[#0d5634]/50 focus:ring-2 focus:ring-[#0d5634]/10"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-[#0d5634]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-xl bg-[#0d5634] text-sm font-semibold text-white transition hover:bg-[#09462a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>

            <div className="mt-6 flex items-center gap-2 border-t border-[#e7ece7] pt-5 text-[11px] text-slate-400">
              <ShieldCheck size={14} />
              Authorized personnel only
            </div>
          </form>
        </section>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.14em] text-white/45 lg:hidden">
          Pakistan International Airlines Corporation
        </p>
      </div>

      {/* Forgot password modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081811]/65 px-4 backdrop-blur-[3px]">
          <div className="relative w-full max-w-md rounded-[22px] bg-white p-6 shadow-[0_35px_70px_-30px_rgba(5,25,17,0.55)] sm:p-7">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close forgot password dialog"
            >
              <X size={18} />
            </button>

            <div className="mb-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d5634]/10 text-[#0d5634]">
                <Mail size={18} />
              </div>

              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a68235]">
                Account recovery
              </p>

              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#14251c]">
                Reset your password
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                We’ll send a secure password reset link to the recovery email registered for this administrator account.
              </p>
            </div>

            <form onSubmit={handleForgotPassword}>
              {resetMessage && (
                <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-4">
                  <p className="text-sm font-semibold text-emerald-800">
                    Check your email
                  </p>
                  <p className="mt-1 text-sm leading-5 text-emerald-700">
                    {resetMessage}
                  </p>
                </div>
              )}

              {resetError && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {resetError}
                </div>
              )}

              <div className="mb-5 rounded-xl border border-[#dce3dc] bg-[#f8faf8] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Administrator
                </p>
                <p className="mt-1 text-sm font-semibold text-[#14251c]">
                  {username}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  The reset link will be sent to this account’s registered recovery email.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="h-12 flex-1 rounded-xl border border-[#dce3dc] bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={resetSubmitting || Boolean(resetMessage)}
                  className="h-12 flex-1 rounded-xl bg-[#0d5634] text-sm font-semibold text-white transition hover:bg-[#09462a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resetSubmitting ? "Sending..." : "Send reset link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}