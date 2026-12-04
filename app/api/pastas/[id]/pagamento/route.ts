import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ErpErro, pagamentoDas, vendasDaPasta } from "@/lib/erp-vendas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Pagamento real da pasta, vindo do ERP: valor pago, taxa da plataforma e forma.
 * Procura pelos ids de venda dos formulários ligados à pasta e pelos e-mails da
 * compra e da cliente. Sem venda achada, o card fica com a estimativa do Pix.
 */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const [pasta, formularios, respostas] = await Promise.all([
    prisma.pasta.findUnique({ where: { id: params.id }, select: { clienteEmail: true } }),
    prisma.formularioCliente.findMany({ where: { pastaId: params.id }, select: { vendaId: true, compraEmail: true } }),
    prisma.respostaFormulario.findMany({ where: { pastaId: params.id }, select: { vendaId: true, compraEmail: true } }),
  ]);
  if (!pasta) return NextResponse.json({ error: "Pasta não encontrada." }, { status: 404 });

  const ligados = [...formularios, ...respostas];
  const vendaIds = Array.from(new Set(ligados.map((f) => f.vendaId).filter((v): v is string => Boolean(v))));
  const emails = Array.from(
    new Set(
      [pasta.clienteEmail, ...ligados.map((f) => f.compraEmail)]
        .map((e) => e?.trim().toLowerCase())
        .filter((e): e is string => Boolean(e && e.includes("@")))
    )
  );
  if (!vendaIds.length && !emails.length) return NextResponse.json({ pagamento: null, motivo: "A pasta não tem e-mail para achar a venda." });

  try {
    const pagamento = pagamentoDas(await vendasDaPasta(vendaIds, emails));
    return NextResponse.json({
      pagamento,
      motivo: pagamento ? null : `Nenhuma venda paga no ERP (${process.env.ERP_URL?.trim() || "sem ERP_URL"}) para ${emails.join(", ") || "esta pasta"}.`,
    });
  } catch (e) {
    const motivo = e instanceof ErpErro ? e.message : "Não deu para consultar o ERP.";
    if (!(e instanceof ErpErro)) console.error("pagamento da pasta:", e);
    return NextResponse.json({ pagamento: null, motivo });
  }
}
