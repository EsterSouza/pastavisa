import type { ReactNode } from "react";
import { Check, Circle, CircleDot, TriangleAlert, X, type LucideIcon } from "lucide-react";

export type Tone = "neutro" | "info" | "sucesso" | "atencao" | "erro";

// Cor nunca é o único sinal: cada tom carrega rótulo em texto e um ícone
// redundante (docs/DESIGN.md). Os tokens fortes trocam de valor no tema escuro.
const TONE_SURFACE: Record<Tone, string> = {
  neutro: "bg-surface-subtle text-ink-muted ring-gray-300",
  info: "bg-surface-subtle text-brand-accent ring-brand-focus/60",
  sucesso: "bg-status-success-soft text-status-success ring-status-success/30",
  atencao: "bg-status-warning-soft text-status-warning ring-status-warning/30",
  erro: "bg-status-danger-soft text-status-danger ring-status-danger/30",
};

const TONE_ICON: Record<Tone, LucideIcon> = {
  neutro: Circle,
  info: CircleDot,
  sucesso: Check,
  atencao: TriangleAlert,
  erro: X,
};

const TONE_BAR: Record<Tone, string> = {
  neutro: "bg-ink-subtle",
  info: "bg-brand-action",
  sucesso: "bg-status-success",
  atencao: "bg-status-warning",
  erro: "bg-status-danger",
};

function ToneIcon({ tone, className }: { tone: Tone; className: string }) {
  const Icone = TONE_ICON[tone];
  return <Icone aria-hidden="true" className={className} strokeWidth={2.5} />;
}

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONE_SURFACE[tone]}`}>
      <ToneIcon tone={tone} className="h-3 w-3" />
      {children}
    </span>
  );
}

/** Só o ícone do tom, para listas de conferência em que o texto vem ao lado. */
export function ToneMark({ tone }: { tone: Tone }) {
  return (
    <span aria-hidden="true" className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${TONE_SURFACE[tone]}`}>
      <ToneIcon tone={tone} className="h-3.5 w-3.5" />
    </span>
  );
}

/** Bloco de mensagem: erro, atenção, sucesso ou orientação. */
export function Feedback({
  tone,
  title,
  children,
  live,
  className = "",
}: {
  tone: Tone;
  title?: string;
  children?: ReactNode;
  live?: boolean;
  className?: string;
}) {
  return (
    <div
      role={live ? "status" : undefined}
      aria-live={live ? "polite" : undefined}
      className={`flex gap-3 rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${TONE_SURFACE[tone]} ${className}`}
    >
      <ToneIcon tone={tone} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-1" : ""}>{children}</div>}
      </div>
    </div>
  );
}

export function ProgressBar({ value, label, tone = "info" }: { value: number; label: string; tone?: Tone }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
    >
      <div className={`h-full transition-all ${TONE_BAR[tone]}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export interface StatusInfo {
  label: string;
  tone: Tone;
}

export const PASTA_STATUS: Record<string, StatusInfo> = {
  rascunho: { label: "Rascunho", tone: "neutro" },
  processando: { label: "Processando", tone: "info" },
  concluida: { label: "Concluída", tone: "sucesso" },
};

export const DOCUMENTO_STATUS: Record<string, StatusInfo> = {
  pendente: { label: "Pendente", tone: "neutro" },
  processando: { label: "Processando", tone: "info" },
  gerado: { label: "Gerado", tone: "sucesso" },
  erro: { label: "Erro", tone: "erro" },
};

export const UPLOAD_STATUS: Record<string, StatusInfo> = {
  // `pendente` é o padrão do banco: arquivo enviado, nenhuma rodada aplicada.
  pendente: { label: "Enviado", tone: "neutro" },
  processando: { label: "Processando", tone: "info" },
  processado: { label: "Processado", tone: "sucesso" },
  restaurado: { label: "Restaurado", tone: "atencao" },
  erro: { label: "Erro", tone: "erro" },
};

export function statusInfo(mapa: Record<string, StatusInfo>, status: string, padrao: StatusInfo): StatusInfo {
  return mapa[status] || padrao;
}

export type ErrorOrigin = "template" | "logo" | "upload" | "banco" | "geracao";

const ORIGIN_LABEL: Record<ErrorOrigin, string> = {
  template: "Falha no template",
  logo: "Falha na logo",
  upload: "Falha no upload",
  banco: "Falha no banco",
  geracao: "Falha na geração",
};

/**
 * Toda falha exibida nomeia onde ela aconteceu. O operador precisa saber se
 * troca o template, reenvia a logo, sobe o arquivo de novo, avisa sobre o banco
 * ou apenas tenta gerar outra vez — "erro desconhecido" não decide nada disso.
 * A mensagem crua continua visível: a classificação orienta, não substitui.
 */
export function describeErrorOrigin(mensagem: string): { origem: ErrorOrigin; rotulo: string } {
  // Radicais sem acento de propósito: assim "persistência" e "migração" casam
  // sem precisar normalizar a mensagem inteira.
  const texto = mensagem.toLowerCase();

  const origem: ErrorOrigin =
    /template/.test(texto) ? "template"
    : /logo/.test(texto) ? "logo"
    : /upload|envi|storage/.test(texto) ? "upload"
    : /banco|prisma|persist|database|migra|coluna/.test(texto) ? "banco"
    : "geracao";

  return { origem, rotulo: ORIGIN_LABEL[origem] };
}
