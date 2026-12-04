/** Filtro em pílula: o ativo vira bloco azul sólido, o resto fica branco com contorno. */
export function chipClass(ativo: boolean): string {
  return `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold active:scale-[0.97] ${
    ativo
      ? "border-brand-action bg-brand-action text-brand-on-dark shadow-sm"
      : "border-gray-300 bg-surface-card text-ink-muted hover:border-[rgb(var(--color-focus-ring))] hover:text-brand-accent"
  }`;
}
