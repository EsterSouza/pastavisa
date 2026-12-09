/**
 * Contrato da resposta que o app Formulários manda ao PastaVISA (03/12/2026).
 * O formulário da cliente mora no app Formulários; o PastaVISA só recebe a
 * resposta enviada para o planejamento da pasta. Cada campo é conferido aqui;
 * nada chega ao banco sem passar por `lerRespostaRecebida`.
 */

export type ArquivoRecebido = { nome: string; tipo: string; tamanho: number; ref: string };

/** A resposta já legível, montada pelo Formulários (PV-038): seções do painel e o título de cada campo de arquivo. */
export type LeituraRecebida = {
  secoes: Array<{ titulo: string; linhas: Array<[string, string]> }>;
  arquivos: Record<string, string>;
};

export type RespostaRecebida = {
  origemId: string;
  formulario: string;
  compraNome: string | null;
  compraEmail: string | null;
  compraVersao: string | null;
  vendaId: string | null;
  dados: Record<string, unknown>;
  arquivos: Record<string, ArquivoRecebido[]>;
  pendencias: unknown[] | null;
  leitura: LeituraRecebida | null;
  aceiteEm: Date | null;
  aceiteNome: string | null;
  enviadaEm: Date;
};

export const TAMANHO_MAXIMO_RESPOSTA = 1_000_000;

/** Só arquivos do formulário no mesmo Storage (Supabase ou S3); nada fora de uma pasta `formularios/`. */
const REF_DE_FORMULARIO = /^(?:supabase|s3):\/\/[a-z0-9-]{3,63}\/(?:[A-Za-z0-9_-]+\/)*formularios\/[A-Za-z0-9._\/-]+$/;

const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const texto = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
function data(v: unknown): Date | null {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function arquivosValidos(v: unknown): Record<string, ArquivoRecebido[]> | string {
  if (v === undefined || v === null) return {};
  if (!objeto(v)) return "arquivos precisa ser um objeto";
  const saida: Record<string, ArquivoRecebido[]> = {};
  for (const [chave, lista] of Object.entries(v)) {
    if (!/^[a-z][a-z0-9]{0,30}$/i.test(chave)) return `chave de arquivo inválida: ${chave.slice(0, 40)}`;
    if (!Array.isArray(lista) || lista.length > 120) return `lista de arquivos inválida em ${chave}`;
    saida[chave] = [];
    for (const a of lista) {
      if (!objeto(a)) return `arquivo inválido em ${chave}`;
      const ref = texto(a.ref, 500);
      if (!ref || !REF_DE_FORMULARIO.test(ref) || ref.includes("..")) return `arquivo fora do Storage do formulário em ${chave}`;
      saida[chave].push({
        nome: texto(a.nome, 200) ?? "arquivo",
        tipo: texto(a.tipo, 100) ?? "",
        tamanho: typeof a.tamanho === "number" && a.tamanho >= 0 ? a.tamanho : 0,
        ref,
      });
    }
  }
  return saida;
}

/**
 * A leitura é um extra para o PDF do planejamento: se vier fora do formato, fica de fora e a
 * resposta continua valendo (o PDF cai na leitura crua dos dados).
 */
export function leituraValida(v: unknown): LeituraRecebida | null {
  if (!objeto(v) || !Array.isArray(v.secoes) || v.secoes.length > 60) return null;
  const secoes: LeituraRecebida["secoes"] = [];
  for (const s of v.secoes) {
    if (!objeto(s) || !Array.isArray(s.linhas) || s.linhas.length > 400) return null;
    const titulo = texto(s.titulo, 200);
    if (!titulo) return null;
    const linhas: Array<[string, string]> = [];
    for (const l of s.linhas) {
      if (!Array.isArray(l) || l.length !== 2 || typeof l[0] !== "string" || typeof l[1] !== "string") return null;
      linhas.push([l[0].trim().slice(0, 300), l[1].trim().slice(0, 5000)]);
    }
    secoes.push({ titulo, linhas });
  }
  const arquivos: Record<string, string> = {};
  if (objeto(v.arquivos)) {
    for (const [chave, titulo] of Object.entries(v.arquivos)) {
      const t = texto(titulo, 200);
      if (/^[a-z][a-z0-9]{0,30}$/i.test(chave) && t) arquivos[chave] = t;
    }
  }
  return { secoes, arquivos };
}

/** Confere o corpo; devolve a resposta pronta para gravar ou o motivo da recusa. */
export function lerRespostaRecebida(corpo: unknown): RespostaRecebida | string {
  if (!objeto(corpo)) return "corpo precisa ser um objeto JSON";
  const origemId = texto(corpo.origemId, 100);
  const formulario = texto(corpo.formulario, 60);
  const enviadaEm = data(corpo.enviadaEm);
  if (!origemId || !/^[A-Za-z0-9_-]+$/.test(origemId)) return "origemId inválido";
  if (!formulario) return "formulario é obrigatório";
  if (!enviadaEm) return "enviadaEm precisa ser uma data ISO";
  if (!objeto(corpo.dados)) return "dados precisa ser um objeto";
  const arquivos = arquivosValidos(corpo.arquivos);
  if (typeof arquivos === "string") return arquivos;
  const compra = objeto(corpo.compra) ? corpo.compra : {};
  return {
    origemId,
    formulario,
    compraNome: texto(compra.nome, 200),
    compraEmail: texto(compra.email, 200),
    compraVersao: texto(compra.versao, 60),
    vendaId: texto(compra.vendaId, 80),
    dados: corpo.dados,
    arquivos,
    pendencias: Array.isArray(corpo.pendencias) ? corpo.pendencias.slice(0, 200) : null,
    leitura: leituraValida(corpo.leitura),
    aceiteEm: data(corpo.aceiteEm),
    aceiteNome: texto(corpo.aceiteNome, 200),
    enviadaEm,
  };
}
