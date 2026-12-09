import { useEffect, useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { authApi } from "@/api/auth";
import { errorCode, errorMessage } from "@/api/client";
import { useAuth, useUser } from "@/app/AuthContext";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/lib/i18n";
import { CodeInput } from "./CodeInput";

/** Seconds left before "Send a new code" works again. `restart(n)` starts a new wait. */
export function useCountdown(initial: number | (() => number) = 0) {
  const [until, setUntil] = useState(() => Date.now() + (typeof initial === "function" ? initial() : initial) * 1000);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (!left) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [left]);
  return [left, (seconds: number) => { setUntil(Date.now() + seconds * 1000); setNow(Date.now()); }] as const;
}

export const formatWait = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The server says "Please wait 42 seconds…" when a code was sent less than a minute ago. */
export const waitFromError = (err: unknown) =>
  errorCode(err) === "WAIT_TO_RESEND" ? Number(/(\d+) seconds/.exec(errorMessage(err))?.[1] ?? 60) : undefined;

/** When the sign-up code was emailed, so the welcome step can continue the 60-second wait. */
const SENT_KEY = "il.emailCodeSentAt";
export const rememberCodeSent = () => sessionStorage.setItem(SENT_KEY, String(Date.now()));
export const codeWasSent = () => Boolean(sessionStorage.getItem(SENT_KEY));
const secondsSinceSent = () => {
  const at = Number(sessionStorage.getItem(SENT_KEY));
  return at ? Math.max(0, 60 - Math.floor((Date.now() - at) / 1000)) : 0;
};

/**
 * Workers and HR: type the 6-digit code from the email to confirm it. Used after sign-up and in Settings.
 * `sent` = a code was already emailed (otherwise the first tap sends one).
 */
export function ConfirmEmailForm({ sent, onConfirmed }: { sent: boolean; onConfirmed: () => void }) {
  const user = useUser();
  const { setUser } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [hasCode, setHasCode] = useState(sent);
  const [wait, restart] = useCountdown(() => (sent ? secondsSinceSent() : 0));

  const confirm = async (c = code) => {
    if (c.length < 6) return setError(t("Enter the 6-digit code from the email."));
    setError(undefined);
    setBusy(true);
    try {
      setUser(await authApi.confirmEmail(c));
      sessionStorage.removeItem(SENT_KEY);
      toast.success(t("Email confirmed."));
      onConfirmed();
    } catch (err) {
      setError(errorMessage(err));
      setCode(""); // start again from the first box
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(undefined);
    setSending(true);
    try {
      const r = await authApi.sendEmailCode();
      rememberCodeSent();
      restart(r.resendInSeconds);
      setHasCode(true);
      setCode("");
      toast.success(t("We sent a new code."));
    } catch (err) {
      const seconds = waitFromError(err);
      if (seconds) { restart(seconds); setHasCode(true); }
      else setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const submit = (e: FormEvent) => { e.preventDefault(); void confirm(); };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="flex items-start gap-3 rounded-lg bg-primary-soft p-3">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <p className="text-body text-ink">
          {hasCode ? t("We sent a 6-digit code to") : t("We will send a 6-digit code to")}{" "}
          <span className="break-all font-semibold">{user.email}</span>
        </p>
      </div>

      {hasCode ? (
        <>
          <CodeInput label={t("Code")} value={code} onChange={(c) => { setCode(c); setError(undefined); }}
            onComplete={(c) => void confirm(c)} invalid={!!error} disabled={busy} autoFocus />
          {error && <p role="alert" className="text-small text-danger-fg">{error}</p>}
          <Button type="submit" size="lg" loading={busy} loadingText={t("Checking…")} disabled={code.length < 6}>{t("Confirm email")}</Button>
          <p className="text-center text-small text-ink-secondary">
            {t("No email? Check your spam folder.")}{" "}
            {wait > 0
              ? <span className="text-ink-muted">{t("Send a new code in {time}", { time: formatWait(wait) })}</span>
              : <button type="button" onClick={resend} disabled={sending} className="font-medium text-primary hover:underline disabled:opacity-60">{t("Send a new code")}</button>}
          </p>
        </>
      ) : (
        <>
          {error && <p role="alert" className="text-small text-danger-fg">{error}</p>}
          <Button type="button" size="lg" loading={sending} loadingText={t("Sending…")} onClick={resend}>{t("Send code")}</Button>
        </>
      )}
    </form>
  );
}
