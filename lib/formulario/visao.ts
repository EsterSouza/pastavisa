import { NextResponse } from "next/server";
import type { FormularioCliente } from "@/app/generated/prisma/client";
import { lerArquivos } from "./arquivos";
import { calcularPendencias, paraCliente } from "./pendencias";

/** Tamanho máximo do JSON da resposta. A rubrica não vai nele: é arquivo. */
export const TAMANHO_MAXIMO_RESPOSTA = 200 * 1024;

export function lerResposta(texto: string | null | undefined): Record<string, unknown> {
  try {
    const valor = JSON.parse(texto || "{}");
    return valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {};
  } catch {
    return {};
  }
}

/** Depois que a produção começa (PV-038 grava pastaId), a cliente só lê. */
export const formularioTravado = (f: Pick<FormularioCliente, "pastaId">) => !!f.pastaId;

/**
 * Depois de enviado, o formulário fica trancado: para editar, a cliente pede em
 * `POST .../liberar`. Nas 24 h seguintes ao envio basta o link (pedido da Ester em
 * 03/12); depois, só com o CPF da compra, porque o link pode ter sido repassado.
 */
export const formularioEnviado = (f: Pick<FormularioCliente, "estado">) => f.estado === "enviada";

export const EDICAO_LIVRE_MS = 24 * 60 * 60 * 1000;

/** Até quando o formulário enviado se libera só com o link; null se já passou. */
export function edicaoLivreAte(f: Pick<FormularioCliente, "estado" | "enviadoEm" | "pastaId">, agora = Date.now()): Date | null {
  if (f.estado !== "enviada" || f.pastaId || !f.enviadoEm) return null;
  const ate = f.enviadoEm.getTime() + EDICAO_LIVRE_MS;
  return ate > agora ? new Date(ate) : null;
}

export const dadosDaCompra = (f: Pick<FormularioCliente, "compraVersao" | "compraCpfHash">) => ({
  versao: f.compraVersao,
  temCpf: !!f.compraCpfHash,
});

/**
 * O que a tela da cliente recebe. Sem as referências do Storage (só nome, tipo
 * e tamanho de cada arquivo), sem os avisos internos da Ester, sem o e-mail da
 * compra (a tela não usa) e com o CPF só mascarado; o HMAC nunca sai do servidor.
 */
export function visaoPublica(f: FormularioCliente) {
  const resposta = lerResposta(f.resposta);
  const arquivos = lerArquivos(f.arquivos);
  return {
    estado: f.estado,
    travado: formularioTravado(f),
    // A máscara só aparece enquanto a cliente preenche (é quando ela confere).
    compra: { nome: f.compraNome, versao: f.compraVersao, cpf: f.estado === "rascunho" ? f.compraCpfMascara : null },
    liberacao: {
      comCpf: !!f.compraCpfHash,
      livreAte: edicaoLivreAte(f),
      bloqueadoAte: f.liberarBloqueadoAte && f.liberarBloqueadoAte.getTime() > Date.now() ? f.liberarBloqueadoAte : null,
    },
    resposta,
    arquivos: Object.fromEntries(
      Object.entries(arquivos).map(([chave, lista]) => [
        chave,
        lista.map(({ nome, tipo, tamanho, em }) => ({ nome, tipo, tamanho, em })),
      ])
    ),
    pendencias: paraCliente(calcularPendencias(resposta, arquivos, dadosDaCompra(f))),
    salvoEm: f.atualizadoEm,
    enviadoEm: f.enviadoEm,
    expiraEm: f.expiraEm,
  };
}

/** 409 de formulário enviado: a tela mostra o pedido de CPF para corrigir. */
export const jaEnviado = () =>
  NextResponse.json(
    { enviado: true, error: "Seu formulário já foi enviado. Para corrigir, confirme o CPF da compra." },
    { status: 409, headers: { "Cache-Control": "no-store" } }
  );
