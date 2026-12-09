import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

const LENGTH = 6;

/**
 * Six boxes for an email code. Typing moves to the next box, Backspace goes back, and pasting
 * "123456" (or "123 456") fills them all. `onComplete` runs when the sixth digit is typed.
 */
export function CodeInput({ id, value, onChange, onComplete, invalid, disabled, autoFocus, label }: {
  /** Given to the first box, so a <label htmlFor> points at it. */
  id?: string;
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  label: string;
}) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (i: number) => boxes.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  useEffect(() => { if (autoFocus) focus(0); }, [autoFocus]);
  // A wrong code is cleared by the parent: start again from the first box.
  const had = useRef(value);
  useEffect(() => {
    if (had.current && !value) focus(0);
    had.current = value;
  }, [value]);

  const set = (next: string) => {
    const code = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(code);
    if (code.length === LENGTH) onComplete?.(code);
    return code;
  };

  const type = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    // Phones may fill the whole code into one box (one-time-code autofill).
    const code = set(value.slice(0, i) + digits + value.slice(i + digits.length));
    focus(Math.min(code.length, LENGTH - 1));
  };

  const key = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const at = value[i] ? i : i - 1;
      if (at < 0) return;
      set(value.slice(0, at) + value.slice(at + 1));
      focus(at);
    } else if (e.key === "ArrowLeft") focus(i - 1);
    else if (e.key === "ArrowRight") focus(i + 1);
  };

  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const code = set(e.clipboardData.getData("text"));
    focus(Math.min(code.length, LENGTH - 1));
  };

  return (
    <div role="group" aria-label={label} className="flex justify-between gap-2">
      {Array.from({ length: LENGTH }, (_, i) => (
        <input key={i} id={i === 0 ? id : undefined} ref={(el) => { boxes.current[i] = el; }}
          aria-label={`${label} ${i + 1}`} aria-invalid={invalid || undefined}
          inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} pattern="[0-9]*"
          maxLength={i === 0 ? LENGTH : 1} value={value[i] ?? ""} disabled={disabled}
          onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => key(i, e)} onPaste={paste} onFocus={(e) => e.target.select()}
          className={cn(
            "h-14 w-full min-w-0 max-w-14 rounded-md border bg-surface text-center text-h1 tabular-nums text-ink transition-colors",
            "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-surface-muted",
            invalid ? "border-danger-fg" : "border-border hover:border-border-strong",
          )} />
      ))}
    </div>
  );
}
