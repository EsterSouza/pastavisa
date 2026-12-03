import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { decifrarCpf, formatarCpf } from "@/lib/formulario/cpf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SEM_CACHE = { "Cache-Control": "no-store, private", Pragma: "no-cache" };

/**
 * CPF de quem comprou, inteiro, para a etiqueta de envio (03/12/2026, decisão da
 * Ester). Só administradora. Cada leitura fica registrada no log com o id do
 * formulário, nunca com o número.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const negado = await requireAdmin();
  if (negado) return negado;

  const f = await prisma.formularioCliente.findUnique({ where: { id: params.id }, select: { id: true, compraCpfCifrado: true } });
  if (!f) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404, headers: SEM_CACHE });
  const cpf = decifrarCpf(f.compraCpfCifrado);
  console.info(JSON.stringify({ rota: "formularios/cpf", formularioId: f.id, lido: !!cpf }));
  if (!cpf) {
    return NextResponse.json(
      { error: "Este formulário não tem o CPF da compra. Grave pela rota de liberar, com o CPF." },
      { status: 404, headers: SEM_CACHE }
    );
  }
  return NextResponse.json({ cpf: formatarCpf(cpf) }, { headers: SEM_CACHE });
}
