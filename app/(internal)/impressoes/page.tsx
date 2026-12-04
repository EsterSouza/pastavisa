"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Download } from "lucide-react";
import { Card, CardHeader, EmptyState, PageHeader, StatCard, tableClass, theadClass } from "@/components/ui/Surface";
import { Feedback } from "@/components/ui/Status";
import {
  cicloDe,
  custoDaPasta,
  FRANQUIA_PAGINAS,
  ITENS_DE_CUSTO,
  mesDe,
  nomeDoCiclo,
  pastaImpressa,
  planilhaCsv,
  reais,
  tipoDoDocumento,
  type DocumentoContado,
} from "@/lib/contagem-paginas";

type Contagem = {
  id: string;
  pastaId: string | null;
  cliente: string;
  versao: string | null;
  paginas: number;
  documentos: string;
  contadaEm: string;
};

const media = (soma: number, n: number) => (n ? Math.round(soma / n) : 0);

export default function Impressoes() {
  const [contagens, setContagens] = useState<Contagem[] | null>(null);
  const [pastasPorMes, setPastasPorMes] = useState<Record<string, number>>({});
  const [erro, setErro] = useState("");
  const [faltam, setFaltam] = useState<Array<{ id: string; nome: string }>>([]);

  useEffect(() => {
    fetch("/api/impressoes")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setContagens(d.contagens);
        setPastasPorMes(d.pastasPorMes || {});
      })
      .catch(() => setErro("Não deu para carregar as contagens."));
    // Pasta impressa em impressão ou já entregue sem contagem: o aviso fica até alguém contar.
    fetch("/api/pastas")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((pastas: Array<{ id: string; status: string; etapa: string | null; versaoPasta: string | null; paginasContadas: boolean; clienteNomeFantasia: string | null }>) =>
        setFaltam(
          pastas
            .filter((p) => (p.status === "concluida" || p.etapa === "impressao") && pastaImpressa(p.versaoPasta) && !p.paginasContadas)
            .map((p) => ({ id: p.id, nome: p.clienteNomeFantasia || "Pasta sem nome" }))
        )
      )
      .catch(() => setFaltam([]));
  }, []);

  if (erro) return <p className="text-sm text-status-danger">{erro}</p>;
  if (!contagens) return <p className="text-sm text-ink-muted">Carregando…</p>;

  const impressas = contagens.filter((c) => pastaImpressa(c.versao));
  // Agrupado pelo ciclo da franquia (dia 21 a 20); o Kevin é dividido pelas pastas do mês do calendário.
  const doCicloDe = (ciclo: string) => contagens.filter((c) => cicloDe(c.contadaEm) === ciclo);
  const custos = new Map(contagens.map((c) => [c.id, custoDaPasta(c, doCicloDe(cicloDe(c.contadaEm)), pastasPorMes[mesDe(c.contadaEm)] || 0)]));
  const ciclos = Array.from(new Set(contagens.map((c) => cicloDe(c.contadaEm)))).map((ciclo) => {
    const todas = doCicloDe(ciclo);
    const doCiclo = todas.filter((c) => pastaImpressa(c.versao));
    const soma = (campo: "preco" | "custo" | "sobra") => todas.reduce((s, c) => s + (custos.get(c.id)?.[campo] || 0), 0);
    return {
      ciclo,
      pastas: doCiclo.length,
      digitais: todas.length - doCiclo.length,
      paginas: doCiclo.reduce((s, c) => s + c.paginas, 0),
      faturamento: soma("preco"),
      custo: soma("custo"),
      sobra: soma("sobra"),
    };
  });

  const porTipo = new Map<string, { paginas: number; documentos: number }>();
  for (const c of impressas) {
    for (const d of JSON.parse(c.documentos) as DocumentoContado[]) {
      const tipo = tipoDoDocumento(d.nome);
      const atual = porTipo.get(tipo) || { paginas: 0, documentos: 0 };
      porTipo.set(tipo, { paginas: atual.paginas + d.paginas, documentos: atual.documentos + 1 });
    }
  }
  const tipos = Array.from(porTipo.entries()).sort((a, b) => b[1].paginas - a[1].paginas);
  const ultimas = impressas.slice(0, 3);
  const mediaUltimas = media(ultimas.reduce((s, c) => s + c.paginas, 0), ultimas.length);
  const cicloAtual = cicloDe(new Date());
  const usadas = doCicloDe(cicloAtual)
    .filter((c) => pastaImpressa(c.versao))
    .reduce((s, c) => s + c.paginas, 0);
  const restam = FRANQUIA_PAGINAS - usadas;

  /** Uma linha por pasta contada, com cada item do custo; o resumo por ciclo sai de uma tabela dinâmica. */
  const exportar = () => {
    const linhas: Array<Array<string | number>> = [
      ["Impressa em", "Ciclo da franquia", "Cliente", "Versão", "PDFs", "Páginas", "Preço", ...ITENS_DE_CUSTO, "Custo", "Sobra"],
    ];
    for (const c of contagens) {
      const custo = custos.get(c.id)!;
      const itens = new Map(custo.itens);
      linhas.push([
        new Date(c.contadaEm).toLocaleDateString("pt-BR"),
        nomeDoCiclo(cicloDe(c.contadaEm)),
        c.cliente,
        c.versao || "",
        (JSON.parse(c.documentos) as DocumentoContado[]).length,
        c.paginas,
        custo.preco,
        ...ITENS_DE_CUSTO.map((rotulo) => itens.get(rotulo) || 0),
        custo.custo,
        custo.sobra,
      ]);
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([planilhaCsv(linhas)], { type: "text/csv;charset=utf-8" }));
    link.download = `impressoes-pastavisa-${new Date().toLocaleDateString("sv-SE")}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div>
      <PageHeader
        title="Impressões"
        actions={
          contagens.length > 0 && (
            <Button variant="secondary" icon={<Download aria-hidden="true" />} onClick={exportar}>
              Exportar planilha
            </Button>
          )
        }
      />
      {faltam.length > 0 && (
        <Feedback
          tone="atencao"
          className="mb-6"
          title={faltam.length === 1 ? "1 pasta impressa sem as páginas contadas" : `${faltam.length} pastas impressas sem as páginas contadas`}
        >
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {faltam.map((p) => (
              <li key={p.id}>
                <Link href={`/pasta/${p.id}`} className="font-semibold underline underline-offset-4">
                  {p.nome}
                </Link>
              </li>
            ))}
          </ul>
        </Feedback>
      )}
      {contagens.length === 0 ? (
        <EmptyState
          title="Nenhuma pasta contada ainda"
        />
      ) : (
        <div className="grid gap-6">
          <div className="flex gap-4">
            <StatCard
              label={`Franquia ${nomeDoCiclo(cicloAtual)}`}
              tone={restam < 0 ? "erro" : "neutro"}
              value={restam < 0 ? `+${(-restam).toLocaleString("pt-BR")}` : restam.toLocaleString("pt-BR")}
              className="flex-[2]"
            />
            <StatCard label="Páginas usadas" value={`${Math.round((usadas / FRANQUIA_PAGINAS) * 100)}%`} />
            {restam > 0 && mediaUltimas > 0 && <StatCard label="Cabem mais" value={Math.floor(restam / mediaUltimas)} />}
            <StatCard label="Média das 3 últimas" value={mediaUltimas} />
            <StatCard label="Média geral" value={media(impressas.reduce((s, c) => s + c.paginas, 0), impressas.length)} />
          </div>

          <Card>
            <CardHeader title="Por ciclo da franquia" meta="dia 21 a 20" />
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className="px-5 py-2.5 font-bold">Ciclo</th>
                  <th className="px-5 py-2.5 font-bold">Impressas</th>
                  <th className="px-5 py-2.5 font-bold">Só digitais</th>
                  <th className="px-5 py-2.5 font-bold">Páginas impressas</th>
                  <th className="px-5 py-2.5 font-bold">Franquia de {FRANQUIA_PAGINAS.toLocaleString("pt-BR")}</th>
                  <th className="px-5 py-2.5 font-bold">Faturamento</th>
                  <th className="px-5 py-2.5 font-bold">Custo</th>
                  <th className="px-5 py-2.5 font-bold">Sobra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {ciclos.map((m) => {
                  const uso = Math.round((m.paginas / FRANQUIA_PAGINAS) * 100);
                  return (
                    <tr key={m.ciclo} className="hover:bg-surface-subtle/60">
                      <td className="px-5 py-2.5 text-ink">{nomeDoCiclo(m.ciclo)}</td>
                      <td className="px-5 py-2.5 text-ink">{m.pastas}</td>
                      <td className="px-5 py-2.5 text-ink">{m.digitais}</td>
                      <td className="px-5 py-2.5 font-semibold text-ink">{m.paginas.toLocaleString("pt-BR")}</td>
                      <td className={`py-1.5 font-semibold ${uso > 100 ? "text-status-danger" : "text-ink"}`}>
                        {uso}%{uso > 100 ? `, ${(m.paginas - FRANQUIA_PAGINAS).toLocaleString("pt-BR")} além` : ""}
                      </td>
                      <td className="px-5 py-2.5 text-ink">{reais(m.faturamento)}</td>
                      <td className="px-5 py-2.5 text-ink">{reais(m.custo)}</td>
                      <td className="px-5 py-2.5 font-semibold text-status-success">{reais(m.sobra)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card>
            <CardHeader title="Páginas por tipo de documento" meta="pastas impressas" />
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className="px-5 py-2.5 font-bold">Tipo</th>
                  <th className="px-5 py-2.5 font-bold">Páginas por documento</th>
                  <th className="px-5 py-2.5 font-bold">Páginas por pasta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {tipos.map(([tipo, t]) => (
                  <tr key={tipo} className="hover:bg-surface-subtle/60">
                    <td className="px-5 py-2.5 text-ink">{tipo}</td>
                    <td className="px-5 py-2.5 text-ink">{(t.paginas / t.documentos).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</td>
                    <td className="px-5 py-2.5 font-semibold text-ink">{media(t.paginas, impressas.length)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card>
            <CardHeader title="Pastas contadas" meta={contagens.length} />
            <table className={tableClass}>
              <thead className={theadClass}>
                <tr>
                  <th className="px-5 py-2.5 font-bold">Impressa em</th>
                  <th className="px-5 py-2.5 font-bold">Cliente</th>
                  <th className="px-5 py-2.5 font-bold">Versão</th>
                  <th className="px-5 py-2.5 font-bold">PDFs</th>
                  <th className="px-5 py-2.5 font-bold">Páginas</th>
                  <th className="px-5 py-2.5 font-bold">Preço</th>
                  <th className="px-5 py-2.5 font-bold">Custo</th>
                  <th className="px-5 py-2.5 font-bold">Sobra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {contagens.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-subtle/60">
                    <td className="px-5 py-2.5 text-ink">{new Date(c.contadaEm).toLocaleDateString("pt-BR")}</td>
                    <td className="px-5 py-2.5 text-ink">
                      {c.pastaId ? (
                        <Link href={`/pasta/${c.pastaId}`} className="text-brand-accent underline-offset-4 hover:underline">
                          {c.cliente}
                        </Link>
                      ) : (
                        c.cliente
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-ink">{c.versao || "—"}</td>
                    <td className="px-5 py-2.5 text-ink">{(JSON.parse(c.documentos) as DocumentoContado[]).length}</td>
                    <td className="px-5 py-2.5 font-semibold text-ink">{c.paginas}</td>
                    <td className="px-5 py-2.5 text-ink">{reais(custos.get(c.id)?.preco || 0)}</td>
                    <td className="px-5 py-2.5 text-ink">{reais(custos.get(c.id)?.custo || 0)}</td>
                    <td className="px-5 py-2.5 font-semibold text-status-success">{reais(custos.get(c.id)?.sobra || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
