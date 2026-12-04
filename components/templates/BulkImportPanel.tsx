"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { BulkImportResult } from "@/components/templates/constants";

interface BulkImportPanelProps {
  bulkFiles: File[];
  onFilesChange: (files: File[]) => void;
  onImport: () => void;
  importing: boolean;
  importResults: BulkImportResult[];
}

const RESULTADO_COR: Record<string, string> = {
  erro: "text-status-danger",
  atualizado: "text-brand-accent",
  importado: "text-status-success",
};

/** Importação em lote, mostrada dentro do painel "Importar templates". */
export function BulkImportPanel({ bulkFiles, onFilesChange, onImport, importing, importResults }: BulkImportPanelProps) {
  const [arrastando, setArrastando] = useState(false);

  return (
    <div className="space-y-3">
      <label
        htmlFor="importar-docx"
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastando(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setArrastando(false);
          if (importing) return;
          onFilesChange(Array.from(e.dataTransfer.files).filter((f) => /\.docx$/i.test(f.name)));
        }}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-10 text-center focus-within:ring-2 focus-within:ring-brand-focus hover:border-[rgb(var(--color-focus-ring))] hover:bg-surface-subtle ${
          arrastando ? "border-[rgb(var(--color-focus-ring))] bg-surface-subtle" : "border-gray-300"
        } ${importing ? "pointer-events-none opacity-60" : ""}`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-action text-brand-on-dark shadow-md shadow-brand-action/30">
          <Upload aria-hidden="true" className="h-6 w-6" />
        </span>
        <span className="font-semibold text-ink">Arraste os .docx ou clique para escolher</span>
        <input
          id="importar-docx"
          type="file"
          accept=".docx"
          multiple
          onChange={(e) => onFilesChange(Array.from(e.target.files || []))}
          disabled={importing}
          className="sr-only"
        />
      </label>

      {bulkFiles.length > 0 && (
        <p className="text-sm text-ink-muted">
          <span className="font-semibold text-ink">{bulkFiles.length} selecionado(s):</span>{" "}
          {bulkFiles.map((selectedFile) => selectedFile.name).join(", ")}
        </p>
      )}

      <Button type="button" onClick={onImport} disabled={importing || bulkFiles.length === 0} className="w-full">
        {importing
          ? "Importando..."
          : bulkFiles.length > 0
          ? `Importar ou atualizar ${bulkFiles.length} template${bulkFiles.length > 1 ? "s" : ""}`
          : "Importar"}
      </Button>

      {importResults.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 bg-surface-subtle px-3 py-2 text-xs font-bold uppercase tracking-wide text-ink-muted">
            <span>Template</span>
            <span>Resultado</span>
            <span>Validação</span>
          </div>
          {importResults.map((result, index) => (
            <div
              key={`${result.nome}-${index}`}
              className="grid grid-cols-[1fr_auto_auto] gap-3 border-t border-gray-200 px-3 py-2 text-sm"
            >
              <span className="truncate text-ink" title={result.nome}>
                {result.nome}
              </span>
              <span className={`font-semibold ${RESULTADO_COR[result.status] || "text-ink-muted"}`}>{result.status}</span>
              <span className={result.status === "erro" || (result.errosValidacao || 0) > 0 ? "text-status-danger" : "text-ink-muted"}>
                {result.status === "erro" ? result.error : `${result.variaveis ?? 0} variáveis, ${result.errosValidacao ?? 0} erro(s)`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
