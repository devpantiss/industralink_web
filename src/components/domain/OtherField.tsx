import { Field, Input } from "@/components/ui/Field";
import { TYPED_NAME_MAX } from "@/lib/typedName";
import { t } from "@/lib/i18n";

interface Props {
  value: string;
  onChange: (text: string) => void;
  error?: string;
  inputSize?: "md" | "lg";
  autoFocus?: boolean;
  className?: string;
}

/** Shown after choosing "Other" in a list: the person types the name. */
function OtherField({ value, onChange, error, inputSize, autoFocus, className, label, hint, placeholder }: Props & Record<"label" | "hint" | "placeholder", string>) {
  return (
    <Field label={t(label)} hint={t(hint)} error={error} required className={className}>
      {(id, d) => (
        <Input data-other-input id={id} aria-describedby={d} aria-required inputSize={inputSize} maxLength={TYPED_NAME_MAX} autoComplete="off"
          placeholder={t(placeholder)} value={value} invalid={!!error} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/** After an error: puts the cursor in the "Other" input on screen. */
export const focusOtherField = () => document.querySelector<HTMLInputElement>("[data-other-input]")?.focus();

export const CustomTradeField = (props: Props) => (
  <OtherField {...props} label="Your work" hint="Companies will see this on your profile." placeholder="e.g. Plumber, painter, mason" />
);

export const CustomSectorField = (props: Props) => (
  <OtherField {...props} label="Your industry" hint="Workers will see this on your company and jobs." placeholder="e.g. Textiles, cement, food processing" />
);
