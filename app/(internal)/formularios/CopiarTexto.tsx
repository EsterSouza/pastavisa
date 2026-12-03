"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function CopiarTexto({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <code className="break-all rounded bg-surface-card px-2 py-1 text-ink">{texto}</code>
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          void navigator.clipboard.writeText(texto).then(() => setCopiado(true));
        }}
      >
        {copiado ? "Copiado" : "Copiar"}
      </Button>
    </div>
  );
}
