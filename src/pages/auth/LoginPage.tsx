import { useState, type FormEvent, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { Building2, HardHat, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "@/api/auth";
import { errorMessage } from "@/api/client";
import type { AuthResponse } from "@/types";
import { homeFor, useAuth } from "@/app/AuthContext";
import { takeNext } from "@/lib/next";
import { landingFor } from "@/app/guards";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { GoogleSection } from "@/components/auth/GoogleAuth";
import { AuthLayout } from "./AuthLayout";
import { audienceFromUrl, RolePicker, type Audience } from "./RolePicker";

export function useFinishLogin() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  return (res: AuthResponse) => {
    signIn(res);
    const home = homeFor(res.user.role);
    const saved = takeNext(res.user.role);
    navigate(from?.startsWith(home) ? from : saved ?? landingFor(res.user.role), { replace: true });
  };
}

export default function LoginPage() {
  const [sp] = useSearchParams();
  const [as, setAs] = useState<Audience>(() => audienceFromUrl(sp));
  const done = useFinishLogin();

  return (
    <AuthLayout side={as} title={t("Welcome back")} subtitle={t("Log in to continue.")}>
      <RolePicker value={as} onChange={setAs} />
      <div key={as} className="animate-page mt-6">
        {/* The same form on both tabs; the tab tells the server which kind of account to expect. */}
        <GoogleSection mode="signin" role={as} onSuccess={done} />
        <EmailLogin role={as} onSuccess={done} />
        <p className="mt-8 text-center text-body text-ink-secondary">
          {as === "worker" ? t("New here?") : "New company?"}{" "}
          <Link to={`/signup?as=${as}`} className="font-semibold text-primary hover:underline">
            {as === "worker" ? t("Create a free job seeker account") : "Register your company"}
          </Link>
        </p>
      </div>
      {SHOW_DEMO_LOGIN && <DemoLogin onSuccess={done} />}
    </AuthLayout>
  );
}

/** Email + password. `role` is the chosen tab; the admin page sends none. */
export function EmailLogin({ role, onSuccess, footer }: { role?: Audience; onSuccess: (r: AuthResponse) => void; footer?: ReactNode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (!email.trim() || !password) return setError(t("Enter your email and password."));
    setBusy(true);
    try {
      onSuccess(await authApi.login(email.trim(), password, role));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label={role === "worker" ? t("Email") : "Work email"}>{(id) => <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!error} autoFocus />}</Field>
      <Field label={t("Password")} error={error}>
        {(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!error} />}
      </Field>
      <Link to={`/forgot-password?as=${role ?? "employer"}${email ? `&email=${encodeURIComponent(email)}` : ""}`} className="-mt-2 self-end text-small font-medium text-primary hover:underline">{t("Forgot password?")}</Link>
      <Button type="submit" size="lg" loading={busy} loadingText={t("Logging in…")}>{t("Log in")}</Button>
      {footer}
    </form>
  );
}

/**
 * One-click demo accounts, until real sign-ups are open. They log in with the normal email +
 * password (the demo data's accounts), so the backend's test login stays off online.
 * Shown on your computer, and online when VITE_DEMO_LOGIN=true. Turn it off at launch.
 */
const SHOW_DEMO_LOGIN = import.meta.env.DEV || import.meta.env.VITE_DEMO_LOGIN === "true";
const DEMO_PASSWORD = "demo1234";

const DEMO_USERS = [
  { key: "worker", label: "Worker", who: "Ramesh, welder", icon: HardHat, email: "ramesh.kumar@worker.demo", role: "worker" },
  { key: "employer", label: "HR / Employer", who: "Konark Heavy", icon: Building2, email: "hr@konark.demo", role: "employer" },
  { key: "admin", label: "Admin", who: "Platform team", icon: ShieldCheck, email: "admin@industrialink.demo", role: undefined },
] as const;

function DemoLogin({ onSuccess }: { onSuccess: (r: AuthResponse) => void }) {
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const go = async (u: (typeof DEMO_USERS)[number]) => {
    setBusy(u.key); setError(undefined);
    try { onSuccess(await authApi.login(u.email, DEMO_PASSWORD, u.role)); } catch (e) { setError(errorMessage(e)); } finally { setBusy(undefined); }
  };
  return (
    <div className="mt-8 rounded-lg border border-primary/30 bg-primary-soft p-4">
      <p className="flex items-center gap-1.5 text-small font-semibold text-ink">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden /> Try the demo
      </p>
      <p className="text-caption text-ink-muted">One click, no sign-up. Explore with sample data.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {DEMO_USERS.map((u) => (
          <Button key={u.key} variant="secondary" size="sm" className="h-auto min-w-0 flex-col gap-0.5 py-2" onClick={() => go(u)}
            loading={busy === u.key} disabled={!!busy && busy !== u.key} icon={<u.icon className="h-4 w-4" aria-hidden />}>
            <span className="font-semibold">{u.label}</span>
            <span className="max-w-full truncate text-caption font-normal text-ink-muted">{u.who}</span>
          </Button>
        ))}
      </div>
      {error && <p className="mt-2 text-small text-danger-fg" role="alert">{error}</p>}
    </div>
  );
}
