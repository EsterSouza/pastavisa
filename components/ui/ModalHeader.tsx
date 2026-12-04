import { X } from "lucide-react";
import type { ReactNode, Ref } from "react";

/**
 * Faixa navy no topo de modal e painel: título em branco e fechar em ícone.
 * O mesmo desenho da faixa das telas, para o modal não parecer de outro app.
 */
export function ModalHeader({
  id,
  titulo,
  subtitulo,
  onClose,
  fecharRef,
  className = "",
}: {
  id: string;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  onClose: () => void;
  fecharRef?: Ref<HTMLButtonElement>;
  className?: string;
}) {
  return (
    <div className={`brand-dark flex items-start justify-between gap-4 bg-band px-6 py-5 text-brand-on-dark ${className}`}>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-xl text-brand-on-dark">
          {titulo}
        </h2>
        {subtitulo && <div className="mt-1 break-words text-sm text-band-muted">{subtitulo}</div>}
      </div>
      <button
        ref={fecharRef}
        type="button"
        onClick={onClose}
        aria-label="Fechar"
        title="Fechar"
        className="inline-flex h-10 min-h-10 w-10 shrink-0 items-center justify-center rounded-lg text-band-muted hover:bg-white/10 hover:text-brand-on-dark active:scale-95"
      >
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}
