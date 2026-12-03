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
 * O que a tela da cliente recebe. Sem as referências do Storage (só nome, tipo
 * e tamanho de cada arquivo) e sem os avisos internos da Ester.
 */
export function visaoPublica(f: FormularioCliente) {
  const resposta = lerResposta(f.resposta);
  const arquivos = lerArquivos(f.arquivos);
  return {
    estado: f.estado,
    travado: formularioTravado(f),
    compra: { nome: f.compraNome, email: f.compraEmail, versao: f.compraVersao },
    resposta,
    arquivos: Object.fromEntries(
      Object.entries(arquivos).map(([chave, lista]) => [
        chave,
        lista.map(({ nome, tipo, tamanho, em }) => ({ nome, tipo, tamanho, em })),
      ])
    ),
    pendencias: paraCliente(calcularPendencias(resposta, arquivos, f.compraVersao)),
    salvoEm: f.atualizadoEm,
    enviadoEm: f.enviadoEm,
    expiraEm: f.expiraEm,
  };
}
