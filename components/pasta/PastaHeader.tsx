"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { StatusBadge } from "@/components/ui/Status";
import { BandTabs, PageHeader } from "@/components/ui/Surface";
import { ETAPA_INFO, etapaDa, type Etapa } from "@/lib/etapas";

const ABAS = [
  { sufixo: "", label: "Resumo" },
  { sufixo: "/editar", label: "Dados da cliente" },
  { sufixo: "/processar", label: "Gerar documentos" },
  { sufixo: "/varredura", label: "Varredura" },
  { sufixo: "/corrigir-lote", label: "Corrigir em lote" },
];

export interface PastaCabecalho {
  nome: string | null;
  /** Etapa da pasta (lib/etapas.ts), mostrada no selo ao lado do nome. */
  status: string;
  /** "Cidade / UF", vazio se a pasta ainda não tem endereço. */
  local: string;
}

/**
 * Lê só o que o cabeçalho precisa, para as telas que não carregam a pasta
 * inteira. Falha de leitura deixa o cabeçalho com "Pasta sem nome": a tela
 * em si tem suas próprias mensagens de erro.
 */
export function usePastaCabecalho(id: string): PastaCabecalho | null {
  const [cabecalho, setCabecalho] = useState<PastaCabecalho | null>(null);
  useEffect(() => {
    let ativo = true;
    fetch(`/api/pastas/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((pasta) => {
        if (!ativo) return;
        setCabecalho({
          nome: pasta?.clienteNomeFantasia ?? null,
          status: pasta ? etapaDa(pasta) : "producao",
          local: [pasta?.clienteCidade, pasta?.clienteEstado].filter(Boolean).join(" / "),
        });
      })
      .catch(() => {
        if (ativo) setCabecalho({ nome: null, status: "producao", local: "" });
      });
    return () => {
      ativo = false;
    };
  }, [id]);
  return cabecalho;
}

/**
 * Cabeçalho comum às telas de uma pasta: trilha, nome da cliente, situação e
 * abas. Antes cada tela tinha só "Voltar para a pasta" e nenhuma dizia de qual
 * cliente era.
 */
export function PastaHeader({
  id,
  nome,
  status,
  meta,
  actions,
}: {
  id: string;
  /** undefined enquanto a pasta carrega; null quando ela não tem nome fantasia. */
  nome: string | null | undefined;
  status?: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  const pathname = usePathname();
  const base = `/pasta/${id}`;
  const situacao = status ? ETAPA_INFO[status as Etapa] || ETAPA_INFO.producao : null;
  const titulo = nome === undefined ? "Carregando..." : nome || "Pasta sem nome";

  return (
    <PageHeader
      title={titulo}
      loading={nome === undefined}
      badge={situacao && <StatusBadge tone={situacao.tone}>{situacao.label}</StatusBadge>}
      description={meta}
      actions={actions}
      breadcrumb={
        <nav aria-label="Trilha" className="flex items-center gap-1.5">
          <Link href="/" className="rounded hover:text-brand-on-dark hover:underline">
            Pastas
          </Link>
          <span aria-hidden="true">›</span>
          <span className="truncate">{titulo}</span>
        </nav>
      }
    >
      <BandTabs
        label="Seções da pasta"
        items={ABAS.map((aba) => {
          const href = `${base}${aba.sufixo}`;
          return { href, label: aba.label, active: pathname === href };
        })}
      />
    </PageHeader>
  );
}
