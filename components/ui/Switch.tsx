"use client";

/** Chave liga/desliga com trilho azul sólido. O rótulo ao lado diz o estado em texto. */
export function Switch({
  checked,
  onChange,
  label,
  onLabel,
  offLabel,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Nome acessível: o que a chave liga. */
  label: string;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
}) {
  const estado = checked ? onLabel : offLabel;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex min-h-9 items-center gap-2 rounded-full disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-brand-action" : "bg-gray-300 group-hover:bg-gray-400"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-brand-on-dark shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </span>
      {estado && (
        <span className={`w-14 text-left text-sm font-semibold ${checked ? "text-brand-accent" : "text-ink-muted"}`}>{estado}</span>
      )}
    </button>
  );
}
