"use client";

import { useRef, type ReactNode } from "react";
import { ModalHeader } from "@/components/ui/ModalHeader";
import { useDialogKeyboard } from "@/components/ui/useDialogKeyboard";

const LARGURAS = { md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-6xl" } as const;

/**
 * Painel lateral para tarefas de apoio (revisar legislações, importar). A tela
 * principal continua visível atrás, e o painel não empurra a lista para baixo.
 */
export function Drawer({
  aberto,
  titulo,
  descricao,
  onClose,
  children,
  rodape,
  largura = "md",
}: {
  aberto: boolean;
  titulo: string;
  descricao?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  /** "lg" para conteúdo em grade, como a biblioteca de variáveis; "xl" para formulário com prévia ao lado. */
  largura?: "md" | "lg" | "xl";
}) {
  const painelRef = useRef<HTMLDivElement>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);

  useDialogKeyboard(aberto, onClose, painelRef, fecharRef);

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-modal flex justify-end bg-black/45"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-titulo"
        className={`flex h-full w-full ${LARGURAS[largura]} flex-col border-l border-gray-200 bg-surface-card shadow-lg`}
      >
        <ModalHeader id="drawer-titulo" titulo={titulo} subtitulo={descricao} onClose={onClose} fecharRef={fecharRef} />
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {rodape && <div className="border-t border-gray-200 bg-surface-subtle px-6 py-4">{rodape}</div>}
      </div>
    </div>
  );
}
