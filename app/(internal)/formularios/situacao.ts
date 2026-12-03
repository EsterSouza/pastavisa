import type { Tone } from "@/components/ui/Status";

/** Cor de cada situação do formulário (lib/formulario/interna.ts). */
export const TOM_DA_SITUACAO: Record<string, Tone> = {
  Enviado: "sucesso",
  "Em produção": "info",
  "Liberado para corrigir": "atencao",
  Preenchendo: "neutro",
  "Link vencido": "erro",
};

export const dataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
