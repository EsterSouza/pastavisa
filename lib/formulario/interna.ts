import type { FormularioCliente } from "@/app/generated/prisma/client";
import { lerArquivos } from "./arquivos";
import { gruposDeArquivos, secoesDaResposta } from "./leitura";
import { calcularPendencias } from "./pendencias";
import { dadosDaCompra, edicaoLivreAte, lerResposta } from "./visao";

/** Situação do formulário em palavras, para a lista e a tela da Ester. */
export function situacao(f: Pick<FormularioCliente, "estado" | "pastaId" | "enviadoEm" | "expiraEm">, agora = Date.now()): string {
  if (f.pastaId) return "Em produção";
  if (f.estado === "enviada") return "Enviado";
  if (f.expiraEm.getTime() < agora) return "Link vencido";
  return f.enviadoEm ? "Liberado para corrigir" : "Preenchendo";
}

/** Linha da lista: nada da resposta, só o que identifica e a situação. */
export function itemDaLista(f: FormularioCliente) {
  return {
    id: f.id,
    nome: f.compraNome,
    email: f.compraEmail,
    versao: f.compraVersao,
    situacao: situacao(f),
    criadoEm: f.criadoEm,
    atualizadoEm: f.atualizadoEm,
    enviadoEm: f.enviadoEm,
  };
}

/**
 * Tudo para a Ester ler o formulário: respostas por seção, arquivos (sem a
 * referência do Storage; abrem pela rota de arquivo), pendências com os avisos
 * internos. O CPF inteiro não vem aqui: só pela rota própria, a cada leitura.
 */
export function visaoInterna(f: FormularioCliente) {
  const resposta = lerResposta(f.resposta);
  const arquivos = lerArquivos(f.arquivos);
  return {
    ...itemDaLista(f),
    estado: f.estado,
    travado: !!f.pastaId,
    cpfMascara: f.compraCpfMascara,
    temCpf: !!f.compraCpfCifrado,
    expiraEm: f.expiraEm,
    aceiteEm: f.aceiteEm,
    aceiteNome: f.aceiteNome,
    livreAte: edicaoLivreAte(f),
    bloqueadoAte: f.liberarBloqueadoAte && f.liberarBloqueadoAte.getTime() > Date.now() ? f.liberarBloqueadoAte : null,
    secoes: secoesDaResposta(resposta, f.compraVersao),
    arquivos: gruposDeArquivos(arquivos, resposta),
    pendencias: calcularPendencias(resposta, arquivos, dadosDaCompra(f)),
  };
}
