import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { visaoInterna } from "@/lib/formulario/interna";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** O formulário inteiro para a Ester ler (só administradora). */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const negado = await requireAdmin();
  if (negado) return negado;
  const f = await prisma.formularioCliente.findUnique({ where: { id: params.id } });
  if (!f) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  return NextResponse.json(visaoInterna(f), { headers: { "Cache-Control": "no-store, private" } });
}
