"use client";

import { useRef } from "react";
import { RotateCcw } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { ModalHeader } from "@/components/ui/ModalHeader";
import { useDialogKeyboard } from "@/components/ui/useDialogKeyboard";
import { getPtInfo, type Template, type TemplateVersion } from "@/components/templates/constants";

interface VersionsModalProps {
  template: Template;
  versoes: TemplateVersion[];
  onRestaurar: (templateId: string, versaoId: string) => void;
  onClose: () => void;
  restoringVersion: string | null;
}

export function VersionsModal({ template, versoes, onRestaurar, onClose, restoringVersion }: VersionsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);

  useDialogKeyboard(true, onClose, dialogRef, fecharRef);

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center bg-black/45 p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="versoes-titulo"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-surface-card p-6 shadow-2xl"
      >
        <ModalHeader id="versoes-titulo" titulo="Versões do template" subtitulo={template.nome} onClose={onClose} fecharRef={fecharRef} className="-mx-6 -mt-6 mb-4" />
        {versoes.length === 0 ? (
          <p className="rounded-lg border border-gray-200 bg-surface-subtle px-4 py-3 text-sm text-ink-muted">
            Ainda não há versões anteriores para este template. A partir de agora, edições e importações guardam histórico automaticamente.
          </p>
        ) : (
          <div className="space-y-2">
            {versoes.map((versao) => (
              <div key={versao.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{versao.nome}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {new Date(versao.criadaEm).toLocaleString("pt-BR")} · {versao.tipo} · {getPtInfo(versao.processingType).label}
                  </p>
                  {versao.motivo && <p className="mt-1 text-xs text-ink-subtle">{versao.motivo}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => onRestaurar(template.id, versao.id)}
                  disabled={restoringVersion === versao.id}
                  className={buttonClass("secondary", "shrink-0", "sm")}
                >
                  <RotateCcw aria-hidden="true" />
                  {restoringVersion === versao.id ? "Restaurando..." : "Restaurar"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
