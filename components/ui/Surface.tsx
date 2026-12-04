import Link from "next/link";
import type { ReactNode } from "react";

/** Superfície padrão de conteúdo: fundo branco, borda discreta, raio moderado. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-gray-200 bg-surface-card ${className}`}>{children}</div>;
}

interface CardHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
}

/** Cabeçalho de card em faixa azul-clara sólida: a cor da marca em bloco, não só na borda. */
export function CardHeader({ title, description, actions, meta }: CardHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border-b border-gray-200 bg-surface-subtle px-5 py-3">
      <div className="min-w-0 flex-[1_1_24rem]">
        <h2 className="font-display text-base text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {meta && <span className="text-sm font-semibold text-ink-muted">{meta}</span>}
        {actions}
      </div>
    </div>
  );
}

/** Seção de formulário: faixa de título e corpo, para que o formulário longo continue navegável. */
export function FormSection({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-surface-card ${className}`}>
      <CardHeader title={title} description={description} actions={actions} />
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

interface PageHeaderProps {
  title: string;
  /** Dado curto sob o título (cidade, contagem). Explicação não entra aqui. */
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  /** Trilha acima do título, já com os links. */
  breadcrumb?: ReactNode;
  /** Abas ou filtros que fecham a faixa por baixo. */
  children?: ReactNode;
  /** Título ainda carregando: fica mais apagado. */
  loading?: boolean;
}

/**
 * Faixa navy do topo de cada tela (direção B, 04/12/2026). Os botões dentro dela
 * trocam de cor pela classe `page-band` em app/globals.css: o principal fica branco
 * e o secundário ganha contorno claro.
 */
export function PageHeader({ title, description, badge, actions, breadcrumb, children, loading }: PageHeaderProps) {
  return (
    <header className="page-band brand-dark mb-6 rounded-xl bg-band px-8 pt-6 text-brand-on-dark">
      {breadcrumb && <div className="mb-2 text-sm text-band-muted">{breadcrumb}</div>}
      <div className={`flex flex-wrap items-center justify-between gap-4 ${children ? "pb-4" : "pb-7"}`}>
        <div className="min-w-0 flex-[1_1_24rem]">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className={`font-display text-3xl ${loading ? "text-band-muted" : "text-brand-on-dark"}`}>{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-1.5 text-sm text-band-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/** Abas que fecham a faixa navy: a ativa ganha um bloco claro, as outras ficam em texto claro. */
export function BandTabs({ items, label = "Seções" }: { items: Array<{ href: string; label: string; active: boolean }>; label?: string }) {
  return (
    <nav aria-label={label} className="-mx-2 flex gap-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-t-lg px-4 text-sm font-semibold ${
            item.active ? "bg-surface-page text-ink" : "text-band-muted hover:bg-white/10 hover:text-brand-on-dark"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

type StatTone = "neutro" | "atencao" | "sucesso" | "erro";

const STAT_TONE: Record<StatTone, { box: string; value: string }> = {
  neutro: { box: "border-gray-200 bg-surface-card", value: "text-ink" },
  atencao: { box: "border-status-warning bg-status-warning-soft", value: "text-status-warning" },
  sucesso: { box: "border-status-success bg-status-success-soft", value: "text-status-success" },
  erro: { box: "border-status-danger bg-status-danger-soft", value: "text-status-danger" },
};

/**
 * Número que importa, grande. Com `onClick` vira filtro: `pressed` marca o ativo
 * com faixa azul sólida no topo.
 */
export function StatCard({
  label,
  value,
  tone = "neutro",
  onClick,
  pressed,
  className = "",
}: {
  label: ReactNode;
  value: ReactNode;
  tone?: StatTone;
  onClick?: () => void;
  pressed?: boolean;
  className?: string;
}) {
  const estilo = STAT_TONE[tone];
  const corpo = (
    <>
      <span className="text-sm font-semibold text-ink-muted">{label}</span>
      <span className={`font-display text-4xl leading-none tabular-nums ${estilo.value}`}>{value}</span>
    </>
  );
  const base = `relative flex min-w-[9rem] flex-1 flex-col gap-3 overflow-hidden rounded-lg border px-5 py-4 text-left ${estilo.box} ${className}`;
  if (!onClick) return <div className={base}>{corpo}</div>;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`${base} hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${
        pressed ? "border-brand-action ring-1 ring-brand-action" : ""
      }`}
    >
      {pressed && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-brand-action" />}
      {corpo}
    </button>
  );
}

/** Cabeçalho de tabela em faixa azul-clara sólida. */
export const tableHeadClass =
  "border-y border-gray-200 bg-surface-subtle px-5 py-2 text-xs font-bold uppercase tracking-wide text-ink-muted";

/** Tabela de dados dentro de um Card: cabeçalho em faixa azul-clara, números à esquerda como o texto. */
export const tableClass = "w-full text-left text-sm";
export const theadClass = "border-b border-gray-200 bg-surface-subtle text-xs uppercase tracking-wide text-ink-muted";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-surface-card px-5 py-12 text-center">
      <p className="font-display text-lg text-ink">{title}</p>
      {description && <p className="mt-2 text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
