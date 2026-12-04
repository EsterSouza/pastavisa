import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { loadBrandAssets } from "@/lib/commercial-planner/brand-assets";

/** Um bloco do PDF: título de seção opcional e pares pergunta → resposta. */
export type BlocoDoPdf = { titulo?: string; linhas: Array<[string, string]> };

/**
 * PDF simples com as respostas da cliente, para o planejamento ler como se tivesse vindo da
 * pasta do Drive. Serve ao forms.app e ao app Formulários (PV-038, 04/12/2026).
 */
export async function pdfDeRespostas(titulo: string, subtitulo: string, blocos: BlocoDoPdf[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const marca = await loadBrandAssets();
  const fonte = async (bytes: Uint8Array | undefined, reserva: StandardFonts): Promise<PDFFont> =>
    bytes ? pdf.embedFont(bytes, { subset: true }).catch(() => pdf.embedFont(reserva)) : pdf.embedFont(reserva);
  const regular = await fonte(marca.body, StandardFonts.Helvetica);
  const negrito = await fonte(marca.bodyStrong, StandardFonts.HelveticaBold);

  const [L, A, M] = [595.28, 841.89, 50];
  let pagina = pdf.addPage([L, A]);
  let y = A - M;
  const escrever = (texto: string, f: PDFFont, tam: number, cinza: number, depois: number) => {
    for (const paragrafo of texto.split(/\r?\n/)) {
      let linha = "";
      const palavras = paragrafo.split(/\s+/);
      for (let i = 0; i <= palavras.length; i++) {
        const tenta = i < palavras.length ? (linha ? `${linha} ${palavras[i]}` : palavras[i]) : null;
        if (tenta !== null && (f.widthOfTextAtSize(tenta, tam) <= L - 2 * M || !linha)) {
          linha = tenta;
          continue;
        }
        if (y < M + tam) {
          pagina = pdf.addPage([L, A]);
          y = A - M;
        }
        pagina.drawText(linha, { x: M, y, size: tam, font: f, color: rgb(cinza, cinza, cinza + 0.05) });
        y -= tam * 1.35;
        linha = i < palavras.length ? palavras[i] : "";
      }
    }
    y -= depois;
  };
  escrever(titulo, negrito, 15, 0.1, 2);
  escrever(subtitulo, regular, 10, 0.4, 14);
  for (const bloco of blocos) {
    if (bloco.titulo) escrever(bloco.titulo, negrito, 13, 0.1, 6);
    for (const [pergunta, valor] of bloco.linhas) {
      escrever(pergunta, negrito, 11, 0.1, 1);
      escrever(valor || "(sem resposta)", regular, 11, 0.15, 10);
    }
    if (bloco.titulo) y -= 6;
  }
  return pdf.save();
}

/** Nome de arquivo que o Windows aceita. */
export const nomeDeArquivoSeguro = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim();
