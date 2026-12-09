import { useState, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { useUser } from "@/app/AuthContext";
import { codeWasSent, ConfirmEmailForm } from "./ConfirmEmailForm";

const SKIP_EMAIL_KEY = "il.skipEmailConfirm";

/**
 * First welcome step for workers and HR, right after an email sign-up whose code went out:
 * confirm the email with the 6-digit code. Otherwise (or after "Skip for now") the welcome
 * steps show, and Settings has "Confirm email".
 */
export function EmailStepGate({ children }: { children: ReactNode }) {
  const user = useUser();
  const [skipped, setSkipped] = useState(() => sessionStorage.getItem(SKIP_EMAIL_KEY) === user.id);
  if (!user.email || user.emailVerified || skipped || !codeWasSent()) return <>{children}</>;

  const skip = () => {
    sessionStorage.setItem(SKIP_EMAIL_KEY, user.id);
    setSkipped(true);
  };
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-h1">{t("Confirm your email")}</h1>
      <p className="mt-1 text-body-lg text-ink-secondary">{t("So you can get your password back if you forget it.")}</p>
      <div className="mt-6">
        <ConfirmEmailForm sent={codeWasSent()} onConfirmed={() => undefined} />
      </div>
      <button type="button" onClick={skip} className="mt-6 w-full text-center text-body font-medium text-ink-secondary hover:text-ink hover:underline">
        {t("Skip for now")}
      </button>
    </div>
  );
}
