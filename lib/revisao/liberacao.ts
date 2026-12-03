import PizZip from "pizzip";

/**
 * Conferência da pasta de entrega antes da liberação (PV-042). Roda no navegador,
 * sobre os arquivos que a Ester escolhe no disco; nada é enviado ao app.
 *
 * 1. Dois arquivos com o mesmo conteúdo e nomes diferentes (um sobrescreveu o outro).
 * 2. Lista do Guia de Utilização contra os arquivos de cada subpasta: o que sobra e o que falta.
 */

export type ArquivoEntrega = { pasta: string; nome: string; assinatura: string };
export type Comparacao = { pasta: string; sobram: string[]; faltam: string[] };

const ARQUIVO_DE_DOCUMENTO = /\.(docx|pdf)$/i;
const GUIA = /^GUIA DE UTILIZA/i;

/** Só DOCX e PDF entram; arquivo de trava do Word (~$) e lixo do sistema ficam de fora. */
export function ehDocumento(nome: string): boolean {
  return ARQUIVO_DE_DOCUMENTO.test(nome) && !nome.startsWith("~$");
}

export function ehGuia(nome: string): boolean {
  return GUIA.test(nome.normalize("NFC")) && /\.docx$/i.test(nome);
}

/** Nome comparável: sem extensão, sem espaço sobrando, em maiúsculas. */
export function nomeDoDocumento(nomeArquivo: string): string {
  return nomeArquivo
    .normalize("NFC")
    .replace(ARQUIVO_DE_DOCUMENTO, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleUpperCase("pt-BR");
}

function textoDosRuns(xml: string): string {
  return Array.from(xml.matchAll(/<w:t\b[^>]*>([^<]*)<\/w:t>/g), (m) => m[1])
    .join("")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function corpoDoDocx(bytes: Uint8Array): string {
  const parte = new PizZip(bytes).file("word/document.xml");
  if (!parte) throw new Error("DOCX sem word/document.xml");
  return parte.asText();
}

async function sha256(dados: Uint8Array | string): Promise<string> {
  const entrada = typeof dados === "string" ? new TextEncoder().encode(dados) : dados;
  const resumo = await crypto.subtle.digest("SHA-256", entrada as BufferSource);
  return Array.from(new Uint8Array(resumo), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Assinatura do conteúdo. No DOCX vale o texto do corpo, porque o Word regrava
 * datas e ids a cada salvamento e dois arquivos iguais nunca têm os mesmos bytes.
 * No PDF vale o arquivo inteiro.
 */
export async function assinatura(nome: string, bytes: Uint8Array): Promise<string> {
  if (/\.docx$/i.test(nome)) {
    try {
      const corpo = corpoDoDocx(bytes);
      const paragrafos = Array.from(corpo.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g), (m) => textoDosRuns(m[0]));
      return `texto:${await sha256(paragrafos.join("\n"))}`;
    } catch {
      // DOCX que não abre ainda pode ser cópia byte a byte de outro.
    }
  }
  return `bytes:${await sha256(bytes)}`;
}

/** Documentos da tabela do Guia (colunas "N" e "Documento"), na ordem do Guia. */
export function listaDoGuia(bytes: Uint8Array): string[] {
  const corpo = corpoDoDocx(bytes);
  for (const tabela of Array.from(corpo.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g), (m) => m[0])) {
    const linhas = Array.from(tabela.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g), (tr) =>
      Array.from(tr[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g), (tc) => textoDosRuns(tc[0]).trim())
    );
    const coluna = (linhas[0] || []).findIndex((celula) => /^documentos?$/i.test(celula));
    if (coluna < 1) continue;
    const nomes = linhas
      .slice(1)
      .filter((celulas) => /^\d+$/.test(celulas[0] || "") && celulas[coluna])
      .map((celulas) => celulas[coluna]);
    if (nomes.length) return nomes;
  }
  return [];
}

/** Grupos de arquivos com o mesmo conteúdo e nomes de documento diferentes. */
export function duplicados(arquivos: ArquivoEntrega[]): ArquivoEntrega[][] {
  const grupos = new Map<string, ArquivoEntrega[]>();
  for (const arquivo of arquivos) {
    grupos.set(arquivo.assinatura, [...(grupos.get(arquivo.assinatura) || []), arquivo]);
  }
  return Array.from(grupos.values()).filter((grupo) => new Set(grupo.map((a) => nomeDoDocumento(a.nome))).size > 1);
}

/**
 * Compara cada subpasta com o Guia. Só entra a subpasta que tem ao menos um
 * documento do Guia, para "Fotos + docs" e "Bônus" não virarem lista de sobras.
 */
export function compararComGuia(guia: string[], arquivos: Array<{ pasta: string; nome: string }>): Comparacao[] {
  const doGuia = new Set(guia.map(nomeDoDocumento));
  const porPasta = new Map<string, string[]>();
  for (const { pasta, nome } of arquivos) porPasta.set(pasta, [...(porPasta.get(pasta) || []), nome]);

  const comparacoes: Comparacao[] = [];
  for (const [pasta, nomes] of Array.from(porPasta.entries())) {
    const presentes = new Set(nomes.map(nomeDoDocumento));
    if (!Array.from(presentes).some((n) => doGuia.has(n))) continue;
    comparacoes.push({
      pasta,
      sobram: nomes.filter((n) => !doGuia.has(nomeDoDocumento(n))).sort(),
      faltam: guia.filter((g) => !presentes.has(nomeDoDocumento(g))),
    });
  }
  return comparacoes.sort((a, b) => a.pasta.localeCompare(b.pasta));
}
