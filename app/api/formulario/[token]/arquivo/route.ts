import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSignedStorageUpload, deleteFormularioFile, saveStorageBuffer, storageDriver } from "@/lib/file-storage";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import {
  caminhoArquivo,
  chaveValida,
  conferirArquivo,
  lerArquivos,
  registrarArquivo,
  TAMANHO_MAXIMO_DIRETO_NA_ROTA,
  type ArquivoFormulario,
} from "@/lib/formulario/arquivos";
import { formularioEnviado, formularioTravado, jaEnviado } from "@/lib/formulario/visao";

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
    if (formularioEnviado(formulario)) return jaEnviado();

    if ((req.headers.get("content-type") || "").startsWith("multipart/form-data")) {
      return await receberNaRota(req, formulario);
    }
    return await prepararUploadDireto(req, formulario);
  } catch (erro) {
    logFormulario("arquivo", 500, erro, formularioId);
    return NextResponse.json({ error: "Não conseguimos receber o arquivo. Tente de novo." }, { status: 500 });
  }
}

/**
 * Apaga um arquivo que a cliente mandou errado. Ela informa a chave, a posição na
 * lista e o nome (os dois têm de bater); a referência do Storage nunca sai daqui.
 * A assinatura não se apaga: assinar de novo substitui.
 */
export async function DELETE(req: NextRequest, { params }: Params) {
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
    if (formularioEnviado(formulario)) return jaEnviado();
    const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const { chave, indice, nome } = corpo ?? {};
    if (!chaveValida(chave) || chave === "rubrica" || typeof indice !== "number" || typeof nome !== "string") {
      return NextResponse.json({ error: "Arquivo inválido." }, { status: 400 });
    }
    for (let tentativa = 0; tentativa < 8; tentativa++) {
      const atual = await prisma.formularioCliente.findUnique({
        where: { id: formulario.id },
        select: { arquivos: true, estado: true },
      });
      if (!atual) return naoEncontrado();
      if (atual.estado !== "rascunho") return jaEnviado();
      const arquivos = lerArquivos(atual.arquivos);
      const lista = arquivos[chave] ?? [];
      const alvo = lista[indice];
      if (!alvo || alvo.nome !== nome) return NextResponse.json({ error: "Este arquivo já foi apagado." }, { status: 404 });
      const resto = lista.filter((_, i) => i !== indice);
      const novos = { ...arquivos, [chave]: resto };
      if (!resto.length) delete novos[chave];
      const { count } = await prisma.formularioCliente.updateMany({
        where: { id: formulario.id, arquivos: atual.arquivos, estado: "rascunho" },
        data: { arquivos: JSON.stringify(novos) },
      });
      if (count === 1) {
        await deleteFormularioFile(alvo.ref).catch((erro) => logFormulario("arquivo", 500, erro, formularioId));
        return NextResponse.json({ ok: true }, { headers: SEM_CACHE });
      }
    }
    throw new Error("Concorrência ao apagar arquivo do formulário");
  } catch (erro) {
    logFormulario("arquivo", 500, erro, formularioId);
    return NextResponse.json({ error: "Não conseguimos apagar o arquivo. Tente de novo." }, { status: 500 });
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
  const anotado = await anotar(formulario.id, chave as string, registro);
  if (anotado !== "ok") {
    // Outro envio simultâneo encheu o limite, ou o formulário foi enviado no meio:
    // o arquivo já gravado não fica órfão.
    await deleteFormularioFile(ref);
    if (anotado === "enviado") return jaEnviado();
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
  const anotado = await anotar(formulario.id, chave as string, registro);
  if (anotado === "enviado") return jaEnviado();
  if (anotado !== "ok") return NextResponse.json({ error: "Limite de arquivos atingido." }, { status: 400 });
  return NextResponse.json(
    { mode: "direct", supabaseUrl, supabaseAnonKey, bucket: assinado.bucket, path: assinado.path, token: assinado.token },
    { headers: SEM_CACHE }
  );
}

/**
 * Grava a referência sem perder a de outro envio simultâneo (a cliente escolhe
 * várias fotos de uma vez): só escreve se `arquivos` não mudou desde a leitura
 * (texto exato; o horário do Postgres tem microssegundos e não serve de trava).
 * Só grava em rascunho: formulário enviado no meio do upload não recebe arquivo.
 */
async function anotar(id: string, chave: string, registro: ArquivoFormulario): Promise<"ok" | "limite" | "enviado"> {
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const atual = await prisma.formularioCliente.findUnique({
      where: { id },
      select: { arquivos: true, estado: true },
    });
    if (!atual) return "limite";
    if (atual.estado !== "rascunho") return "enviado";
    const arquivos = lerArquivos(atual.arquivos);
    if (conferirArquivo(arquivos, chave, registro.tipo, registro.tamanho)) return "limite";
    const { count } = await prisma.formularioCliente.updateMany({
      where: { id, arquivos: atual.arquivos, estado: "rascunho" },
      data: { arquivos: JSON.stringify(registrarArquivo(arquivos, chave, registro)) },
    });
    if (count === 1) return "ok";
  }
  throw new Error("Concorrência ao anotar arquivo do formulário");
}

const semRef = ({ nome, tipo, tamanho, em }: ArquivoFormulario) => ({ nome, tipo, tamanho, em });
