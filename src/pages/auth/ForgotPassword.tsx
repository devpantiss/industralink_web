import { t } from "@/lib/i18n";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { passwordApi } from "@/api/extra";
import { errorCode, errorMessage } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { CodeInput } from "@/components/auth/CodeInput";
import { formatWait, useCountdown } from "@/components/auth/ConfirmEmailForm";
import { useFinishLogin } from "./LoginPage";
import { AuthLayout } from "./AuthLayout";

type Side = "worker" | "employer";

/**
 * Forgot password, for job seekers and HR: email → 6-digit code + new password → logged in.
 * `?as=employer` shows the company look. Admin accounts are reset by another admin.
 */
export function ForgotPassword() {
  const [sp] = useSearchParams();
  const side: Side = sp.get("as") === "employer" ? "employer" : "worker";
  return <ResetByCode key={side} side={side} initialEmail={sp.get("email") ?? ""} />;
}

function ResetByCode({ side, initialEmail }: { side: Side; initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wait, restart] = useCountdown(0);

  const send = async () => {
    setError(undefined);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t("Enter a valid email address."));
    setBusy(true);
    try {
      const r = await passwordApi.forgot(email.trim());
      restart(r.resendInSeconds);
      setStep("code");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (step === "code") {
    return <NewPassword side={side} email={email.trim()} wait={wait} onResend={send} resending={busy} onChangeEmail={() => setStep("email")} />;
  }

  return (
    <AuthLayout side={side} title={t("Reset your password")} subtitle={t("Enter the email you log in with. We'll send you a 6-digit code.")}>
      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex flex-col gap-4" noValidate>
        <Field label={side === "worker" ? t("Email") : "Work email"} error={error}>
          {(id, d) => <Input id={id} aria-describedby={d} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!error} autoFocus />}
        </Field>
        <Button type="submit" size="lg" loading={busy} loadingText={t("Sending…")}>{t("Send code")}</Button>
        <Link to={`/login?as=${side}`} className="text-center text-body font-medium text-primary hover:underline">{t("Back to log in")}</Link>
        {side === "employer" && <p className="text-center text-small text-ink-muted">Admin account? Another admin can reset it.</p>}
      </form>
    </AuthLayout>
  );
}

/** Step 2: the code from the email and the new password. Success logs in here. */
function NewPassword({ side, email, wait, onResend, resending, onChangeEmail }: {
  side: Side;
  email: string;
  wait: number;
  onResend: () => void;
  resending: boolean;
  onChangeEmail: () => void;
}) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ code?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const finishLogin = useFinishLogin();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (code.length < 6) errs.code = t("Enter the 6-digit code from the email.");
    if (password.length < 8) errs.password = t("Use at least 8 characters for your password.");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await passwordApi.reset(email, code, password);
      toast.success(t("Password changed. Other devices are logged out."));
      finishLogin(res);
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

  return (
    <AuthLayout side={side} title={t("Check your email")} subtitle={t("If this email has an account, we sent it a 6-digit code.")}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="flex items-start gap-3 rounded-lg bg-primary-soft p-3">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p className="min-w-0 text-body text-ink">
            <span className="break-all font-semibold">{email}</span>{" "}
            <button type="button" onClick={onChangeEmail} className="font-medium text-primary hover:underline">{t("Change")}</button>
          </p>
        </div>
        <Field label={t("6-digit code")} error={errors.code}>
          {(id) => <CodeInput id={id} label={t("Code")} value={code} onChange={(c) => { setCode(c); setErrors((x) => ({ ...x, code: undefined })); }} invalid={!!errors.code} disabled={busy} autoFocus />}
        </Field>
        <Field label={t("New password")} hint={t("At least 8 characters")} error={errors.password}>
          {(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} />}
        </Field>
        <Button type="submit" size="lg" loading={busy} loadingText={t("Saving…")}>{t("Save password and log in")}</Button>
        <p className="text-center text-small text-ink-secondary">
          {t("No email? Check your spam folder.")}{" "}
          {wait > 0
            ? <span className="text-ink-muted">{t("Send a new code in {time}", { time: formatWait(wait) })}</span>
            : <button type="button" onClick={onResend} disabled={resending} className="font-medium text-primary hover:underline disabled:opacity-60">{t("Send a new code")}</button>}
        </p>
      </form>
    </AuthLayout>
  );
}

/** Old reset links (before codes) land here: send them to the code flow. */
export function ResetPassword() {
  return <Navigate to="/forgot-password" replace />;
}
