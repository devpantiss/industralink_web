import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, KeyRound, Languages, LifeBuoy, Mail, Monitor, Moon, Palette, ShieldAlert, SlidersHorizontal, Smartphone, Sun, Trash2 } from "lucide-react";
import { setThemeChoice, useThemeChoice, type ThemeChoice } from "@/lib/theme";
import type { PlatformSettings, UserSettings } from "@/types";
import { accountApi, passwordApi, platformApi } from "@/api/extra";
import { qk } from "@/api/keys";
import { authApi } from "@/api/auth";
import { errorCode, errorMessage } from "@/api/client";
import { useAuth, useUser } from "@/app/AuthContext";
import { LANGS, t, useLang } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/Misc";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { Badge } from "@/components/ui/Badge";
import { ConfirmEmailForm, formatWait, useCountdown } from "@/components/auth/ConfirmEmailForm";
import { CodeInput } from "@/components/auth/CodeInput";
import { ListSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";

/** One settings page for every role; each role only sees the parts that apply. */
export default function Settings() {
  const user = useUser();
  const q = useQuery({ queryKey: qk.settings, queryFn: accountApi.settings });
  const qc = useQueryClient();
  const toast = useToast();
  const { lang, setLang } = useLang();
  const save = useMutation({
    mutationFn: (c: Partial<UserSettings>) => accountApi.updateSettings(c),
    onSuccess: (d) => { qc.setQueryData(qk.settings, d); toast.success(t("Settings saved")); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const worker = user.role === "worker";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("Settings")} description={worker ? t("Language, privacy and your account.") : "Appearance, password and your account."} />
      {q.isLoading || !q.data ? <ListSkeleton count={2} /> : (
        <>
          {worker && (
            <Section icon={<Languages className="h-5 w-5" />} title={t("Language")} description={lang === "en" ? "Choose your language" : `${t("Choose your language")} / Choose your language`}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LANGS.map((l) => (
                  <button key={l.code} onClick={async () => { await setLang(l.code); accountApi.updateSettings({ language: l.code }).catch(() => undefined); }} aria-pressed={lang === l.code}
                    className={cn("rounded-lg border px-4 py-3 text-left transition-colors", lang === l.code ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong")}>
                    <span className={cn("block text-body-lg font-semibold", lang === l.code ? "text-primary" : "text-ink")}>{l.native}</span>
                    {l.code !== "en" && <span className="block text-caption text-ink-muted">{l.english}</span>}
                  </button>
                ))}
              </div>
            </Section>
          )}

          {worker && (
            <Section icon={<Eye className="h-5 w-5" />} title={t("Privacy")}>
              <Toggle label={t("Let companies find my profile")}
                hint={t("Verified companies can see your trade, experience and city, and invite you to apply. Your phone number stays hidden until you apply.")}
                checked={q.data.visibleToEmployers} onChange={(v) => save.mutate({ visibleToEmployers: v })} />
            </Section>
          )}

          <AppearanceSection />
          {user.role === "admin" && <PlatformSection />}
          {user.role !== "admin" && <EmailSection />}
          {worker && <PhoneSection />}
          <PasswordSection />

          <Section icon={<LifeBuoy className="h-5 w-5" />} title={t("Help & support")}>
            <p className="text-body text-ink-secondary">{t("Questions, a new mobile number, or a problem with a job?")} <Link to="/help" className="font-medium text-primary hover:underline">{t("Open Help")}</Link></p>
          </Section>

          {user.role !== "admin" && <DeleteSection />}
        </>
      )}
    </div>
  );
}

function Section({ icon, title, description, children }: { icon: ReactNode; title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2"><span className="text-ink-muted">{icon}</span>{title}</span>} description={description} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <span className="min-w-0">
        <span className="block text-body font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-small text-ink-secondary">{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", checked ? "bg-primary" : "bg-border-strong")}>
        <span className={cn("absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
    </label>
  );
}

/** Light, dark, or follow the device. Saved on this device only. */
function AppearanceSection() {
  const choice = useThemeChoice();
  const options: { key: ThemeChoice; label: string; icon: ReactNode }[] = [
    { key: "light", label: t("Light"), icon: <Sun className="h-5 w-5" aria-hidden /> },
    { key: "dark", label: t("Dark"), icon: <Moon className="h-5 w-5" aria-hidden /> },
    { key: "system", label: t("Same as my phone"), icon: <Monitor className="h-5 w-5" aria-hidden /> },
  ];
  return (
    <Section icon={<Palette className="h-5 w-5" />} title={t("Appearance")} description={t("Dark mode is easier on the eyes at night.")}>
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("Appearance")}>
        {options.map((o) => (
          <button key={o.key} type="button" role="radio" aria-checked={choice === o.key} onClick={() => setThemeChoice(o.key)}
            className={cn("flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-body-lg font-semibold transition-colors",
              choice === o.key ? "border-primary bg-primary-soft text-primary" : "border-border text-ink hover:border-border-strong")}>
            {o.icon}{o.label}
          </button>
        ))}
      </div>
    </Section>
  );
}

/** Change the password, or set a first one on an account made with Google (then both work). */
function PasswordSection() {
  const user = useUser();
  const { setUser } = useAuth();
  const hasPassword = user.hasPassword !== false;
  // The password may have been set on the phone meanwhile.
  useEffect(() => { authApi.me().then(setUser).catch(() => undefined); }, [setUser]);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string>();
  const [resetOpen, setResetOpen] = useState(false);
  const toast = useToast();
  const change = useMutation({
    mutationFn: () => passwordApi.change(hasPassword ? cur : undefined, next),
    onSuccess: () => {
      toast.success(hasPassword ? t("Password changed. Other devices are logged out.") : t("Password set."));
      setCur(""); setNext("");
      setUser({ ...user, hasPassword: true });
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (next.length < 8) return setError(t("Use at least 8 characters for your password."));
    change.mutate();
  };
  return (
    <Section icon={<KeyRound className="h-5 w-5" />} title={hasPassword ? t("Password") : t("Set a password")}
      description={hasPassword ? undefined : t("You sign in with Google. Add a password to also log in with your email.")}>
      <form onSubmit={submit} className={cn("grid gap-3 sm:items-end", hasPassword ? "sm:grid-cols-[1fr_1fr_auto]" : "sm:grid-cols-[1fr_auto]")} noValidate>
        {hasPassword && <Field label={t("Current password")}>{(id) => <Input id={id} type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />}</Field>}
        <Field label={t("New password (8+ characters)")} error={error}>{(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} invalid={!!error} />}</Field>
        <Button type="submit" variant="secondary" loading={change.isPending} disabled={(hasPassword && !cur) || !next}>{hasPassword ? t("Change") : t("Set password")}</Button>
      </form>
      {hasPassword && user.role !== "admin" && user.email && (
        <p className="mt-2 text-small text-ink-muted">
          {t("Forgot it?")}{" "}
          <button type="button" onClick={() => setResetOpen(true)} className="font-medium text-primary hover:underline">{t("Reset by email")}</button>
        </p>
      )}
      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title={t("Reset your password")}>
        {resetOpen && user.email && <ResetByEmail email={user.email} onDone={() => setResetOpen(false)} />}
      </Modal>
    </Section>
  );
}

/**
 * Forgot the current password while logged in: a 6-digit code goes to the account's own email,
 * then the code and a new password. Other devices are logged out; this one stays logged in.
 */
function ResetByEmail({ email, onDone }: { email: string; onDone: () => void }) {
  const { signIn } = useAuth();
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ code?: string; password?: string; send?: string }>({});
  const [busy, setBusy] = useState(false);
  const [wait, restart] = useCountdown(0);

  const send = async () => {
    setErrors({});
    setBusy(true);
    try {
      restart((await passwordApi.forgot(email)).resendInSeconds);
      setSent(true);
    } catch (err) {
      setErrors({ send: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (code.length < 6) errs.code = t("Enter the 6-digit code from the email.");
    if (password.length < 8) errs.password = t("Use at least 8 characters for your password.");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      signIn(await passwordApi.reset(email, code, password));
      toast.success(t("Password changed. Other devices are logged out."));
      onDone();
    } catch (err) {
      const c = errorCode(err);
      if (c === "WRONG_CODE" || c === "CODE_LOCKED" || c === "CODE_EXPIRED") {
        setErrors({ code: errorMessage(err) });
        setCode("");
      } else {
        setErrors({ password: errorMessage(err) });
      }
    } finally {
      setBusy(false);
    }
  };

  if (!sent) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-body text-ink">
          {t("We'll send a 6-digit code to")} <span className="break-all font-semibold">{email}</span>
        </p>
        {errors.send && <p role="alert" className="text-small text-danger">{errors.send}</p>}
        <Button onClick={() => void send()} loading={busy} loadingText={t("Sending…")}>{t("Send code")}</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="text-body text-ink">
        {t("We sent a 6-digit code to")} <span className="break-all font-semibold">{email}</span>
      </p>
      <Field label={t("6-digit code")} error={errors.code}>
        {(id) => <CodeInput id={id} label={t("Code")} value={code} onChange={(c) => { setCode(c); setErrors((x) => ({ ...x, code: undefined })); }} invalid={!!errors.code} disabled={busy} autoFocus />}
      </Field>
      <Field label={t("New password")} hint={t("At least 8 characters")} error={errors.password}>
        {(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} />}
      </Field>
      <Button type="submit" loading={busy} loadingText={t("Saving…")}>{t("Save password")}</Button>
      <p className="text-center text-small text-ink-secondary">
        {t("No email? Check your spam folder.")}{" "}
        {wait > 0
          ? <span className="text-ink-muted">{t("Send a new code in {time}", { time: formatWait(wait) })}</span>
          : <button type="button" onClick={() => void send()} disabled={busy} className="font-medium text-primary hover:underline disabled:opacity-60">{t("Send a new code")}</button>}
      </p>
    </form>
  );
}

/** Workers and HR: the login email, and "Confirm email" (6-digit code) if it isn't confirmed yet. */
function EmailSection() {
  const user = useUser();
  const [open, setOpen] = useState(false);
  if (!user.email) return null;
  return (
    <Section icon={<Mail className="h-5 w-5" />} title={t("Email")}
      description={user.emailVerified ? undefined : t("Confirm your email, so you can get your password back if you forget it.")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-center gap-2 text-body text-ink">
          <span className="break-all font-medium">{user.email}</span>
          {user.emailVerified
            ? <Badge tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}>{t("Confirmed")}</Badge>
            : <Badge tone="warning">{t("Not confirmed")}</Badge>}
        </p>
        {!user.emailVerified && <Button variant="secondary" onClick={() => setOpen(true)}>{t("Confirm email")}</Button>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={t("Confirm your email")}>
        {open && <ConfirmEmailForm sent={false} onConfirmed={() => setOpen(false)} />}
      </Modal>
    </Section>
  );
}

/** Worker's mobile number: companies call it after shortlisting. */
function PhoneSection() {
  const user = useUser();
  const { setUser } = useAuth();
  const [phone, setPhone] = useState(user.phone ?? "");
  const [error, setError] = useState<string>();
  const toast = useToast();
  const save = useMutation({
    mutationFn: () => accountApi.savePhone(phone),
    onSuccess: (saved) => { setUser(saved); toast.success(t("Mobile number saved.")); },
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (!/^[6-9]\d{9}$/.test(phone)) return setError(t("Enter a 10-digit mobile number that starts with 6, 7, 8 or 9."));
    save.mutate();
  };
  return (
    <Section icon={<Smartphone className="h-5 w-5" />} title={t("Mobile number")} description={t("Companies call this number when they shortlist you.")}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end" noValidate>
        <Field label={t("Mobile number")} error={error}>
          {(id, d) => <Input id={id} aria-describedby={d} prefix="+91" inputMode="numeric" autoComplete="tel-national" maxLength={10}
            value={phone} invalid={!!error} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />}
        </Field>
        <Button type="submit" variant="secondary" loading={save.isPending} disabled={phone === (user.phone ?? "")}>{t("Save number")}</Button>
      </form>
    </Section>
  );
}

function PlatformSection() {
  const q = useQuery({ queryKey: qk.admin.settings, queryFn: platformApi.get });
  const qc = useQueryClient();
  const toast = useToast();
  const save = useMutation({
    mutationFn: (c: Partial<PlatformSettings>) => platformApi.update(c),
    onSuccess: (d) => { qc.setQueryData(qk.admin.settings, d); toast.success("Platform setting saved. It's in the activity log."); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const p = q.data;
  return (
    <Section icon={<SlidersHorizontal className="h-5 w-5" />} title="Platform" description="Affects every user. Each change is recorded in the activity log.">
      {!p ? <ListSkeleton count={1} /> : (
        <div className="divide-y divide-border">
          <Toggle label="Workers and HR can message each other" hint="Only after a worker is shortlisted. Turn off if it is misused." checked={p.messagingEnabled} onChange={(v) => save.mutate({ messagingEnabled: v })} />
          <Toggle label="Employers can search workers (Find workers)" hint="Only workers who allow it appear. Phone numbers stay hidden." checked={p.talentSearchEnabled} onChange={(v) => save.mutate({ talentSearchEnabled: v })} />
          <Toggle label="Approve new companies automatically" hint="Not recommended: fake companies could post jobs straight away." checked={p.autoApproveCompanies} onChange={(v) => save.mutate({ autoApproveCompanies: v })} />
        </div>
      )}
    </Section>
  );
}

function DeleteSection() {
  const user = useUser();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const del = useMutation({
    mutationFn: accountApi.deleteAccount,
    onSuccess: () => { setOpen(false); signOut(); toast.success(t("Your account was deleted")); navigate("/login", { replace: true }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const worker = user.role === "worker";
  return (
    <Card className="border-danger-fg/25">
      <CardHeader title={<span className="flex items-center gap-2 text-danger-fg"><Trash2 className="h-5 w-5" />{t("Delete account")}</span>} />
      <CardBody>
        <p className="text-body text-ink-secondary">
          {worker
            ? t("Your profile, resume and documents are deleted straight away. Open applications are withdrawn. This can't be undone.")
            : "If you are your company's only HR user, its open jobs close and the company page is hidden. This can't be undone."}
        </p>
        <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>{t("Delete my account")}</Button>
      </CardBody>
      <Modal open={open} onClose={() => setOpen(false)} title={t("Delete your account?")}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>{t("Cancel")}</Button><Button variant="danger" disabled={typed !== "DELETE"} loading={del.isPending} onClick={() => del.mutate()}>{t("Delete for ever")}</Button></>}>
        <p className="flex items-start gap-2"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger-fg" aria-hidden />{t("This removes your account for ever. To confirm, type DELETE below.")}</p>
        <Input className="mt-4" value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} placeholder="DELETE" aria-label="Type DELETE to confirm" />
      </Modal>
    </Card>
  );
}
