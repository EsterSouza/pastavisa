import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { lerArquivos } from "@/lib/formulario/arquivos";
import { contentDispositionHeader, readStorageBuffer } from "@/lib/file-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Abre na aba só o que o navegador mostra sem rodar nada; o resto baixa. */
const MOSTRA = /^(image\/(jpeg|png|webp)|application\/pdf)$/;

/**
 * Um arquivo que a cliente mandou (só administradora). Pede pela chave e pela
 * posição, nunca pelo caminho: o caminho sai da resposta gravada no servidor.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const negado = await requireAdmin();
  if (negado) return negado;
  const chave = req.nextUrl.searchParams.get("chave") || "";
  const indice = Number(req.nextUrl.searchParams.get("i"));
  const f = await prisma.formularioCliente.findUnique({ where: { id: params.id }, select: { arquivos: true } });
  const arquivo = f && Number.isInteger(indice) ? lerArquivos(f.arquivos)[chave]?.[indice] : undefined;
  if (!arquivo) return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });

  try {
    const corpo = await readStorageBuffer(arquivo.ref);
    const mostra = MOSTRA.test(arquivo.tipo);
    const disposicao = contentDispositionHeader(arquivo.nome);
    return new NextResponse(new Uint8Array(corpo), {
      headers: {
        "Content-Type": mostra ? arquivo.tipo : "application/octet-stream",
        "Content-Disposition": mostra ? disposicao.replace(/^attachment/, "inline") : disposicao,
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return NextResponse.json({ error: "Não deu para abrir o arquivo agora." }, { status: 502 });
  }
}
