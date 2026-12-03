"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Surface";
import { StatusBadge } from "@/components/ui/Status";
import type { ArquivoEntrega, Comparacao } from "@/lib/revisao/liberacao";

type Resultado = { total: number; duplicados: ArquivoEntrega[][]; comparacoes: Comparacao[] };

/** Subpasta do arquivo dentro da pasta escolhida ("PDF", "Editáveis"); na raiz, o nome da própria pasta. */
function subpasta(arquivo: File): string {
  const partes = (arquivo.webkitRelativePath || arquivo.name).split("/");
  return partes.length > 2 ? partes.slice(1, -1).join("/") : partes[0];
}

/**
 * Conferência da pasta de entrega (PV-042). Ela escolhe a pasta "Pasta Sanitária
 * Digital" da cliente; o navegador lê os arquivos e nada é enviado ao app.
 */
export function ConferenciaEntrega() {
  const entrada = useRef<HTMLInputElement>(null);
  const [lendo, setLendo] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);

  async function conferir(lista: FileList | null) {
    const { assinatura, compararComGuia, duplicados, ehDocumento, ehGuia, listaDoGuia } = await import("@/lib/revisao/liberacao");
    const arquivos = Array.from(lista || []).filter((a) => ehDocumento(a.name));
    if (entrada.current) entrada.current.value = "";
    setErro("");
    setResultado(null);

    const guias = arquivos.filter((a) => ehGuia(a.name));
    if (guias.length === 0) {
      setErro("Não achei o Guia de Utilização em DOCX. Escolha a pasta que tem as subpastas Editáveis e PDF.");
      return;
    }
    try {
      const guia = listaDoGuia(new Uint8Array(await guias[0].arrayBuffer()));
      if (guia.length === 0) {
        setErro("O Guia de Utilização não tem a tabela com as colunas N e Documento.");
        return;
      }
      const assinados: ArquivoEntrega[] = [];
      for (let i = 0; i < arquivos.length; i++) {
        setLendo(`Lendo ${i + 1} de ${arquivos.length}…`);
        const arquivo = arquivos[i];
        assinados.push({
          pasta: subpasta(arquivo),
          nome: arquivo.name,
          assinatura: await assinatura(arquivo.name, new Uint8Array(await arquivo.arrayBuffer())),
        });
      }
      setResultado({ total: arquivos.length, duplicados: duplicados(assinados), comparacoes: compararComGuia(guia, assinados) });
    } catch (e) {
      setErro(`Não deu para conferir: ${e instanceof Error ? e.message : "erro desconhecido"}.`);
    } finally {
      setLendo("");
    }
  }

  const problemas = resultado
    ? resultado.duplicados.length + resultado.comparacoes.reduce((n, c) => n + c.sobram.length + c.faltam.length, 0)
    : 0;

  return (
    <Card className="mb-6">
      <CardHeader
        title="Conferência da entrega"
        description="Arquivo com o mesmo conteúdo de outro e documentos que sobram ou faltam em relação ao Guia de Utilização. Escolha a pasta “Pasta Sanitária Digital” da cliente; os arquivos são lidos aqui e não saem do computador."
        meta={resultado ? `${resultado.total} arquivos, ${problemas} ${problemas === 1 ? "ponto" : "pontos"} a ver` : undefined}
        actions={
          <Button variant="secondary" disabled={Boolean(lendo)} onClick={() => entrada.current?.click()}>
            {resultado ? "Conferir de novo" : "Escolher a pasta"}
          </Button>
        }
      />
      <input
        ref={entrada}
        type="file"
        multiple
        className="hidden"
        {...{ webkitdirectory: "" }}
        onChange={(e) => void conferir(e.target.files)}
      />
      <div className="px-4 pb-4 sm:px-5">
        {lendo && <p className="text-sm text-ink-muted" role="status">{lendo}</p>}
        {erro && <p className="text-sm text-status-danger">{erro}</p>}
        {resultado && problemas === 0 && <p className="text-sm text-ink-muted">Tudo bate com o Guia e nenhum arquivo repete o conteúdo de outro.</p>}

        {resultado && resultado.duplicados.length > 0 && (
          <section className="mt-2">
            <h3 className="text-sm font-semibold text-ink">Mesmo conteúdo com nomes diferentes</h3>
            <ul className="mt-1 space-y-2">
              {resultado.duplicados.map((grupo) => (
                <li key={grupo[0].assinatura} className="rounded border border-gray-200 p-2 text-sm">
                  <StatusBadge tone="erro">Sobrescrito?</StatusBadge>
                  <ul className="mt-1">
                    {grupo.map((a) => (
                      <li key={`${a.pasta}/${a.nome}`} className="text-ink">
                        {a.nome} <span className="text-ink-muted">({a.pasta})</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        {resultado?.comparacoes.map((c) =>
          c.sobram.length + c.faltam.length === 0 ? null : (
            <section key={c.pasta} className="mt-3">
              <h3 className="text-sm font-semibold text-ink">{c.pasta}</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {c.sobram.map((nome) => (
                  <li key={`s-${nome}`} className="flex flex-wrap items-start gap-2">
                    <StatusBadge tone="atencao">Não está no Guia</StatusBadge>
                    <span className="text-ink">{nome}</span>
                  </li>
                ))}
                {c.faltam.map((nome) => (
                  <li key={`f-${nome}`} className="flex flex-wrap items-start gap-2">
                    <StatusBadge tone="erro">Falta na pasta</StatusBadge>
                    <span className="text-ink">{nome}</span>
                  </li>
                ))}
              </ul>
            </section>
          )
        )}
      </div>
    </Card>
  );
}
