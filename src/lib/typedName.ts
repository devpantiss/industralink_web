import { t } from "@/lib/i18n";

/**
 * "Other" in a list (trade, industry): the person types the name.
 * Same rule as the server (other-choice.ts): a name in any language, no symbols or phone numbers.
 */
export const TYPED_NAME_MAX = 50;

const NAME = /^(?=.*\p{L})(?!.*\p{N}{5})[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} &/,.()'+-]|\u200c|\u200d)*$/u;

export const cleanName = (text = "") => text.normalize("NFC").replace(/\s+/g, " ").trim();

/** What is wrong with the typed text, or undefined when it is fine. */
export function typedNameError(text: string | undefined, empty: string, wrong: string): string | undefined {
  const v = cleanName(text);
  if (v.length < 2) return t(empty);
  return v.length > TYPED_NAME_MAX || !NAME.test(v) || /^others?$/i.test(v) ? t(wrong) : undefined;
}
