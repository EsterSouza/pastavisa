import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "quiet";
export type ButtonSize = "md" | "sm";

// Ação principal é sempre azul de ação; âmbar nunca é CTA (docs/DESIGN.md).
// As classes btn-* deixam a faixa navy (app/globals.css) recolorir o botão.
export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "btn-primary bg-brand-action text-brand-on-dark shadow-sm shadow-brand-action/25 hover:bg-brand-navy hover:shadow-md disabled:bg-brand-action/50 disabled:shadow-none",
  secondary:
    "btn-secondary border border-gray-300 bg-surface-card text-ink shadow-sm hover:border-[rgb(var(--color-focus-ring))] hover:bg-surface-subtle hover:text-brand-accent disabled:text-ink-muted",
  danger:
    "btn-danger border border-status-danger/50 bg-surface-card text-status-danger shadow-sm hover:border-status-danger hover:bg-status-danger-soft disabled:text-ink-subtle",
  quiet: "btn-quiet text-brand-accent underline-offset-4 hover:underline disabled:text-ink-subtle disabled:no-underline",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-sm",
  sm: "min-h-9 px-3 text-sm",
};

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ícone da lucide-react antes do texto. */
  icon?: ReactNode;
}

export function Button({ className = "", variant = "primary", size = "md", icon, children, ...props }: ButtonProps) {
  return (
    <button {...props} className={buttonClass(variant, className, size)}>
      {icon}
      {children}
    </button>
  );
}

/** Mesma aparência do Button para links de navegação e download. */
export function buttonClass(variant: ButtonVariant = "primary", className = "", size: ButtonSize = "md"): string {
  const tamanho = variant === "quiet" ? "min-h-11 px-2 text-sm" : SIZES[size];
  return `${BASE} ${tamanho} ${BUTTON_VARIANTS[variant]} ${className}`;
}

type IconTone = "neutro" | "perigo";

const ICON_TONE: Record<IconTone, string> = {
  neutro: "text-ink-muted hover:bg-surface-subtle hover:text-brand-accent",
  perigo: "text-ink-muted hover:bg-status-danger-soft hover:text-status-danger",
};

/** Classe do botão só de ícone, para usar também em link (`<a>`). */
export function iconButtonClass(tone: IconTone = "neutro", className = ""): string {
  return `inline-flex h-9 min-h-9 w-9 shrink-0 items-center justify-center rounded-lg active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:h-[1.125rem] [&>svg]:w-[1.125rem] ${ICON_TONE[tone]} ${className}`;
}

/** Ação de linha só com ícone. O nome vai no aria-label e aparece ao parar o mouse. */
export function IconButton({
  label,
  icon,
  tone = "neutro",
  className = "",
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { label: string; icon: ReactNode; tone?: IconTone }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={iconButtonClass(tone, className)}
    >
      {icon}
    </button>
  );
}
