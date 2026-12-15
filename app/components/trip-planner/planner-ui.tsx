import type { ButtonHTMLAttributes, ReactNode } from "react";

export const inputClass =
  "min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100";

export const cardClass =
  "rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-900 sm:p-5";

const BUTTON_STYLES = {
  primary: "bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-200 dark:text-emerald-950 dark:hover:bg-emerald-100",
  secondary:
    "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800",
  quiet: "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_STYLES }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-40 ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-stone-700 dark:text-stone-200">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-stone-500 dark:text-stone-400">{hint}</span> : null}
    </label>
  );
}

export function NumberInput({
  value,
  onChange,
  label,
  step = 1,
}: {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  step?: number;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      aria-label={label}
      placeholder="0"
      value={value === 0 ? "" : value}
      onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))}
      className={inputClass}
    />
  );
}

export function shekels(value: number): string {
  return `₪${Math.round(value).toLocaleString("he-IL")}`;
}
