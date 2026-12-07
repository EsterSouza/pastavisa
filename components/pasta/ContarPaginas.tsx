"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { DocumentoContado } from "@/lib/contagem-paginas";

export type Contagem = { id: string; versao: string | null; paginas: number; documentos: string; contadaEm: string };

/** Avisa as outras partes da tela (card de páginas, e-mail de entrega) que a pasta foi contada. */
export const EVENTO_CONTAGEM = "pastavisa:paginas-contadas";

/**
 * Botão "Contar páginas": ela escolhe a pasta "PDF" da cliente; o navegador conta
 * as páginas com o pdf-lib, sem enviar os arquivos, e só o resultado vai para o app.
 */
export function ContarPaginas({
  pastaId,
  rotulo,
  destaque = false,
  onContada,
}: {
  pastaId: string;
  rotulo: string;
  destaque?: boolean;
  onContada?: (contagem: Contagem) => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [contando, setContando] = useState("");
  const [erro, setErro] = useState("");

  async function contar(arquivos: FileList | null) {
    const pdfs = Array.from(arquivos || []).filter((a) => /\.pdf$/i.test(a.name));
    if (entrada.current) entrada.current.value = "";
    if (pdfs.length === 0) {
      setErro('Não há PDF nessa pasta. Escolha a pasta "PDF" da cliente.');
      return;
    }
    setErro("");
    const { PDFDocument } = await import("pdf-lib");
    const documentos: DocumentoContado[] = [];
    const falhas: string[] = [];
    for (let i = 0; i < pdfs.length; i++) {
      const arquivo = pdfs[i];
      setContando(`Contando ${i + 1} de ${pdfs.length}…`);
      try {
        const pdf = await PDFDocument.load(await arquivo.arrayBuffer(), { ignoreEncryption: true, updateMetadata: false });
        documentos.push({ nome: arquivo.name.replace(/\.pdf$/i, ""), paginas: pdf.getPageCount() });
      } catch {
        falhas.push(arquivo.name);
      }
    }
    if (falhas.length > 0) {
      setContando("");
      setErro(`Não deu para ler ${falhas.length} PDF(s), e nada foi guardado: ${falhas.join(", ")}`);
      return;
    }
    setContando("Guardando…");
    try {
      const r = await fetch(`/api/pastas/${pastaId}/paginas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentos }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      onContada?.(d.contagem);
      window.dispatchEvent(new CustomEvent(EVENTO_CONTAGEM, { detail: { pastaId, contagem: d.contagem } }));
    } catch (e) {
      setErro(`A contagem não foi guardada: ${e instanceof Error ? e.message : "erro desconhecido"}.`);
    } finally {
      setContando("");
    }
  }

  return (
    <div>
      <input
        ref={entrada}
        type="file"
        multiple
        className="hidden"
        {...{ webkitdirectory: "" }}
        onChange={(e) => void contar(e.target.files)}
      />
      <Button variant={destaque ? "primary" : "secondary"} disabled={Boolean(contando)} onClick={() => entrada.current?.click()}>
        {rotulo}
      </Button>
      {contando && <p className="mt-2 text-sm text-ink-muted" role="status">{contando}</p>}
      {erro && <p className="mt-2 text-sm text-status-danger">{erro}</p>}
    </div>
  );
}
