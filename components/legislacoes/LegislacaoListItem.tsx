"use client";

import { Pencil, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { TIPOS_FORM, esferaDe, segmentoDe, type Legislacao } from "@/components/legislacoes/constants";

// Esfera em bloco sólido: federal navy, estadual azul de ação, municipal azul-claro.
const ESFERA_BLOCO: Record<ReturnType<typeof esferaDe>, string> = {
  federal: "bg-brand-navy text-brand-on-dark",
  estadual: "bg-brand-action text-brand-on-dark",
  municipal: "bg-brand-focus text-brand-deep",
};

interface LegislacaoListItemProps {
  leg: Legislacao;
  onEditar: (leg: Legislacao) => void;
  onToggleAtivo: (id: string, ativo: boolean) => void;
  onExcluir: (leg: Legislacao) => void;
  deletando: boolean;
}

export function LegislacaoListItem({ leg, onEditar, onToggleAtivo, onExcluir, deletando }: LegislacaoListItemProps) {
  const esfera = esferaDe(leg.tipo);

  return (
    <li className="group grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-5 px-5 py-4 hover:bg-surface-subtle/70">
      <div className="flex flex-col items-stretch gap-1">
        <span className={`rounded-md py-1.5 text-center font-display text-sm ${ESFERA_BLOCO[esfera]}`}>{leg.estadoUf}</span>
        {leg.municipio && <span className="truncate text-center text-xs font-semibold text-ink-muted" title={leg.municipio}>{leg.municipio}</span>}
      </div>

      <div className={`min-w-0 ${leg.ativo ? "" : "opacity-50"}`}>
        <p className="break-words font-semibold text-ink">{leg.titulo}</p>
        <p className="mt-0.5 line-clamp-2 break-words text-sm text-ink-muted">{leg.referenciaAbnt}</p>
        <p className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold text-ink-muted">
          <span className="rounded-full bg-surface-subtle px-2 py-0.5">{TIPOS_FORM.find((t) => t.value === leg.tipo)?.label || leg.tipo}</span>
          <span className="rounded-full bg-surface-subtle px-2 py-0.5">{segmentoDe(leg.titulo, leg.referenciaAbnt)}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Switch
          checked={leg.ativo}
          onChange={() => onToggleAtivo(leg.id, leg.ativo)}
          label={`Ativa: ${leg.titulo}`}
          onLabel="Ativa"
          offLabel="Inativa"
        />
        <IconButton label="Editar" icon={<Pencil aria-hidden="true" />} onClick={() => onEditar(leg)} />
        <IconButton label="Excluir" tone="perigo" icon={<Trash2 aria-hidden="true" />} disabled={deletando} onClick={() => onExcluir(leg)} />
      </div>
    </li>
  );
}
