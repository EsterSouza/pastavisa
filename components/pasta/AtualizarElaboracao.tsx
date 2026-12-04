"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Surface";

function resumir(nomes: string[]): string {
  if (nomes.length <= 3) return nomes.join("; ");
  return `${nomes.slice(0, 3).join("; ")} e mais ${nomes.length - 3}`;
}

/**
 * Troca o "Documentos em elaboração" da pasta pela versão final fechada no Cowork.
 * A rota relê dele a lista de documentos, os prazos, a versão e as legislações.
 */
export function AtualizarElaboracao({ pastaId, onAtualizado }: { pastaId: string; onAtualizado: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);

  async function enviar(arquivo: File) {
    setEnviando(true);
    setMsg(null);
    try {
      const corpo = new FormData();
      corpo.append("documentosElaboracao", arquivo);
      const res = await fetch(`/api/pastas/${pastaId}/elaboracao`, { method: "POST", body: corpo });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não deu para atualizar o Documentos em elaboração.");
      const partes = [`${data.documentos} documentos na lista`];
      if (data.acrescentados.length) partes.push(`entraram ${data.acrescentados.length}: ${resumir(data.acrescentados)}`);
      if (data.retirados.length) partes.push(`saíram: ${data.retirados.join("; ")}`);
      if (data.jaGerados.length) {
        partes.push(`já gerados e fora da lista nova (ficaram, apague à mão se for o caso): ${data.jaGerados.join("; ")}`);
      }
      partes.push(
        `${data.legislacoes} ${data.legislacoes === 1 ? "legislação reconhecida" : "legislações reconhecidas"}; prazos e versão relidos`
      );
      setMsg({ erro: false, texto: partes.join(". ") + "." });
      onAtualizado();
    } catch (error) {
      setMsg({ erro: true, texto: error instanceof Error ? error.message : "Não deu para atualizar." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Documentos em elaboração" />
      <div className="p-4">
      <label className={`${buttonClass("primary")} w-full cursor-pointer ${enviando ? "pointer-events-none opacity-60" : ""}`}>
        {enviando ? "Atualizando..." : "Atualizar com o DOCX final"}
        <input
          type="file"
          accept=".docx"
          className="sr-only"
          disabled={enviando}
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            e.target.value = "";
            if (arquivo) void enviar(arquivo);
          }}
        />
      </label>
      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.erro ? "text-status-danger" : "text-ink"}`}>
          {msg.texto}
        </p>
      )}
      </div>
    </Card>
  );
}
