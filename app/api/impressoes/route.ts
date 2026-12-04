import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mesDe, pastasNoMes } from "@/lib/contagem-paginas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Todas as contagens de páginas, da mais recente para a mais antiga (tela Impressões),
 * e quantas pastas dividem o Kevin em cada mês que tem contagem.
 */
export async function GET() {
  const [contagens, pastas] = await Promise.all([
    prisma.contagemPaginas.findMany({ orderBy: { contadaEm: "desc" } }),
    prisma.pasta.findMany({ select: { id: true, criadaEm: true, concluidaEm: true } }),
  ]);
  const meses = Array.from(new Set(contagens.map((c) => mesDe(c.contadaEm))));
  const pastasPorMes = Object.fromEntries(meses.map((mes) => [mes, pastasNoMes(mes, pastas, contagens)]));
  return NextResponse.json({ contagens, pastasPorMes });
}
