import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Plane, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const formData = new URLSearchParams();
      formData.append("grant_type", "password");
      formData.append("username", username);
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

  return (
    <main className="min-h-screen bg-[#edf0ec] p-0 lg:p-6">
      <div className="mx-auto grid min-h-screen max-w-[1500px] overflow-hidden bg-white shadow-[0_24px_70px_-42px_rgba(6,34,22,0.6)] lg:min-h-[calc(100vh-3rem)] lg:grid-cols-[1.15fr_0.85fr] lg:rounded-2xl">
        <section className="login-aviation relative flex min-h-[340px] flex-col justify-between overflow-hidden p-7 text-white sm:p-10 lg:min-h-0 lg:p-14">
          <Plane
            size={470}
            strokeWidth={0.8}
            className="pointer-events-none absolute -bottom-28 -right-32 rotate-[-8deg] text-white/[0.055]"
          />

          <div className="relative z-10 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-white/10">
              <Plane size={20} />
            </span>
            <div>
              <p className="text-sm font-bold tracking-[0.2em]">PIAC</p>
              <p className="mt-0.5 text-[9px] uppercase tracking-[0.17em] text-white/55">
                Intern management system
              </p>
            </div>
          </div>

          <div className="relative z-10 max-w-xl py-12 lg:py-0">
            <div className="mb-5 h-px w-12 bg-[#c8a85b]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/60">
              Internship administration
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Precision in every record.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-7 text-white/65 sm:text-base">
              A focused PIAC workspace for intern records, identification and official documentation.
            </p>
          </div>

          <p className="relative z-10 text-[10px] uppercase tracking-[0.13em] text-white/40">
            Pakistan International Airlines Corporation
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-14">
          <form onSubmit={handleSubmit} className="w-full max-w-sm">
            <div className="mb-9">
              <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#dce2dc] text-pia-green">
                <LockKeyhole size={18} />
              </span>
              <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.2em] text-pia-gold">
                Secure access
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-pia-ink">
                Welcome back
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Sign in with your authorized PIAC administrator account.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Username
            </label>
            <input
              className="mb-5 h-11 w-full rounded-lg border border-[#d9dfd9] bg-white px-3.5 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              required
            />

            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Password
            </label>
            <div className="relative mb-6">
              <input
                type={showPassword ? "text" : "password"}
                className="h-11 w-full rounded-lg border border-[#d9dfd9] bg-white px-3.5 pr-11 text-sm text-pia-ink outline-none transition placeholder:text-slate-400 focus:border-pia-green/50 focus:ring-2 focus:ring-pia-green/10"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-pia-green"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-lg bg-pia-green text-sm font-semibold text-white transition hover:bg-pia-greenDark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>

            <div className="mt-6 flex items-center gap-2 border-t border-[#e5e9e5] pt-5 text-[11px] text-slate-400">
              <ShieldCheck size={14} />
              Authorized personnel only
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
