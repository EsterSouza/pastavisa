import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSignedStorageUpload, deleteFormularioFile, saveStorageBuffer, storageDriver } from "@/lib/file-storage";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import {
  caminhoArquivo,
  conferirArquivo,
  lerArquivos,
  registrarArquivo,
  TAMANHO_MAXIMO_DIRETO_NA_ROTA,
  type ArquivoFormulario,
} from "@/lib/formulario/arquivos";
import { formularioTravado } from "@/lib/formulario/visao";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: { token: string } };
type Formulario = NonNullable<Awaited<ReturnType<typeof formularioPorToken>>>;

/**
 * Sobe um arquivo da cliente. Dois caminhos, como o `/api/uploads/sign`:
 * - multipart (`chave` + `arquivo`, até 4 MB): o servidor grava no Storage;
 * - JSON (`chave`, `nome`, `tipo`, `tamanho`): com Supabase, devolve um upload
 *   assinado para o navegador mandar direto, sem passar pelo limite da Vercel.
 * Nos dois, o caminho nasce aqui, debaixo de `storage/formularios/<id>/`.
 */
export async function POST(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "arquivo");
  if (limite) return limite;
  let formularioId: string | undefined;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();
    formularioId = formulario.id;
    if (formularioTravado(formulario)) {
      return NextResponse.json({ error: "A produção da sua pasta já começou." }, { status: 409 });
    }

    if ((req.headers.get("content-type") || "").startsWith("multipart/form-data")) {
      return await receberNaRota(req, formulario);
    }
    return await prepararUploadDireto(req, formulario);
  } catch (erro) {
    logFormulario("arquivo", 500, erro, formularioId);
    return NextResponse.json({ error: "Não consegui receber o arquivo. Tente de novo." }, { status: 500 });
  }
}

async function receberNaRota(req: NextRequest, formulario: Formulario) {
  const dados = await req.formData().catch(() => null);
  const chave = dados?.get("chave");
  const arquivo = dados?.get("arquivo");
  if (!(arquivo instanceof File)) return NextResponse.json({ error: "Arquivo ausente." }, { status: 400 });
  if (arquivo.size > TAMANHO_MAXIMO_DIRETO_NA_ROTA) {
    return NextResponse.json({ error: "Arquivo grande demais para este envio." }, { status: 413 });
  }
  const recusa = conferirArquivo(lerArquivos(formulario.arquivos), chave, arquivo.type, arquivo.size);
  if (recusa) return NextResponse.json({ error: recusa }, { status: 400 });

  const caminho = caminhoArquivo(formulario.id, chave as string, arquivo.name);
  const ref = await saveStorageBuffer("formularios", caminho, Buffer.from(await arquivo.arrayBuffer()), arquivo.type);
  const registro = { ref, nome: arquivo.name.slice(-120), tipo: arquivo.type, tamanho: arquivo.size, em: new Date().toISOString() };
  const ok = await anotar(formulario.id, chave as string, registro);
  if (!ok) {
    // Outro envio simultâneo encheu o limite: o arquivo já gravado não fica órfão.
    await deleteFormularioFile(ref);
    return NextResponse.json({ error: "Limite de arquivos atingido." }, { status: 400 });
  }
  return NextResponse.json({ mode: "multipart", arquivo: semRef(registro) }, { headers: SEM_CACHE });
}

async function prepararUploadDireto(req: NextRequest, formulario: Formulario) {
  if (storageDriver() !== "supabase") return NextResponse.json({ mode: "multipart" }, { headers: SEM_CACHE });

  const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const { chave, nome, tipo, tamanho } = corpo ?? {};
  if (typeof nome !== "string" || !nome.trim()) return NextResponse.json({ error: "Nome do arquivo ausente." }, { status: 400 });
  const recusa = conferirArquivo(lerArquivos(formulario.arquivos), chave, tipo, tamanho);
  if (recusa) return NextResponse.json({ error: recusa }, { status: 400 });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ error: "Envio de arquivo indisponível agora." }, { status: 503 });
  }

  const assinado = await createSignedStorageUpload("formularios", caminhoArquivo(formulario.id, chave as string, nome));
  // Anotado já na assinatura; o envio confere no Storage que o arquivo chegou
  // antes de aceitar foto, logo ou rubrica como entregue.
  const registro = {
    ref: assinado.ref,
    nome: nome.slice(-120),
    tipo: tipo as string,
    tamanho: tamanho as number,
    em: new Date().toISOString(),
  };
  const ok = await anotar(formulario.id, chave as string, registro);
  if (!ok) return NextResponse.json({ error: "Limite de arquivos atingido." }, { status: 400 });
  return NextResponse.json(
    { mode: "direct", supabaseUrl, supabaseAnonKey, bucket: assinado.bucket, path: assinado.path, token: assinado.token },
    { headers: SEM_CACHE }
  );
}

/**
 * Grava a referência sem perder a de outro envio simultâneo (a cliente escolhe
 * várias fotos de uma vez): só escreve se ninguém mexeu na linha desde a leitura.
 */
async function anotar(id: string, chave: string, registro: ArquivoFormulario): Promise<boolean> {
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const atual = await prisma.formularioCliente.findUnique({
      where: { id },
      select: { arquivos: true, atualizadoEm: true },
    });
    if (!atual) return false;
    const arquivos = lerArquivos(atual.arquivos);
    if (conferirArquivo(arquivos, chave, registro.tipo, registro.tamanho)) return false;
    const { count } = await prisma.formularioCliente.updateMany({
      where: { id, atualizadoEm: atual.atualizadoEm },
      data: { arquivos: JSON.stringify(registrarArquivo(arquivos, chave, registro)) },
    });
    if (count === 1) return true;
  }
  throw new Error("Concorrência ao anotar arquivo do formulário");
}

const semRef = ({ nome, tipo, tamanho, em }: ArquivoFormulario) => ({ nome, tipo, tamanho, em });
