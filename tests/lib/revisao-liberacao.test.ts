import PizZip from "pizzip";
import { describe, expect, it } from "vitest";

import {
  assinatura,
  compararComGuia,
  duplicados,
  ehDocumento,
  ehGuia,
  listaDoGuia,
  nomeDoDocumento,
  type ArquivoEntrega,
} from "@/lib/revisao/liberacao";

const p = (texto: string) => `<w:p><w:r><w:t xml:space="preserve">${texto}</w:t></w:r></w:p>`;
const tc = (texto: string) => `<w:tc>${p(texto)}</w:tc>`;
const tr = (...celulas: string[]) => `<w:tr>${celulas.map(tc).join("")}</w:tr>`;

/** DOCX mínimo; `data` muda o docProps como o Word muda a cada salvamento. */
function docx(corpo: string, data = "2026-12-01"): Uint8Array {
  const zip = new PizZip();
  zip.file("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corpo}</w:body></w:document>`);
  zip.file("docProps/core.xml", `<cp:coreProperties><dcterms:modified>${data}</dcterms:modified></cp:coreProperties>`);
  return zip.generate({ type: "uint8array" });
}

const GUIA = docx(
  p("4. CHECKLIST DE DOCUMENTOS DA PASTA SANITÁRIA") +
    `<w:tbl>${tr("N", "Documento", "Status OK")}${tr("1", "GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA", "OK (   )")}${tr("2", "POP - HIGIENIZAÇÃO DAS MÃOS", "OK (   )")}${tr("3", "POP - INDUÇÃO PERCUTÂNEA DE COLÁGENO COM MICROAGULHAMENTO", "OK (   )")}</w:tbl>` +
    `<w:tbl>${tr("DOCUMENTO", "FREQUÊNCIA", "AÇÃO NECESSÁRIA")}${tr("Planilha de limpeza", "Diária", "Preencher")}</w:tbl>`
);

describe("listaDoGuia", () => {
  it("lê só a tabela com as colunas N e Documento, na ordem do Guia", () => {
    expect(listaDoGuia(GUIA)).toEqual([
      "GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA",
      "POP - HIGIENIZAÇÃO DAS MÃOS",
      "POP - INDUÇÃO PERCUTÂNEA DE COLÁGENO COM MICROAGULHAMENTO",
    ]);
  });

  it("Guia sem a tabela devolve lista vazia", () => {
    expect(listaDoGuia(docx(p("Sem tabela")))).toEqual([]);
  });
});

describe("nomes", () => {
  it("compara sem extensão, caixa e espaço sobrando", () => {
    expect(nomeDoDocumento("Pop - Higienização das  mãos.PDF")).toBe(nomeDoDocumento("POP - HIGIENIZAÇÃO DAS MÃOS.DOCX"));
  });

  it("ignora arquivo de trava do Word e o que não é DOCX nem PDF", () => {
    expect(ehDocumento("~$P - HIGIENIZAÇÃO.docx")).toBe(false);
    expect(ehDocumento("desktop.ini")).toBe(false);
    expect(ehDocumento("PLANO DE CONTINGÊNCIA.DOCX")).toBe(true);
    expect(ehGuia("GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA.DOCX")).toBe(true);
    expect(ehGuia("GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA.pdf")).toBe(false);
  });
});

describe("duplicados", () => {
  it("acusa o DOCX sobrescrito mesmo com bytes diferentes, como o Word regrava", async () => {
    const curto = docx(p("Protocolo de prescrição, versão curta."), "2026-11-20");
    const modelo = docx(p("Protocolo de prescrição, versão curta."), "2026-12-02");
    expect(Buffer.from(curto).equals(Buffer.from(modelo))).toBe(false);

    const arquivos: ArquivoEntrega[] = [
      { pasta: "Editáveis", nome: "PROTOCOLO INSTITUCIONAL DE PRESCRIÇÃO.DOCX", assinatura: await assinatura("a.docx", curto) },
      { pasta: "Editáveis", nome: "MODELO DE PROTOCOLO INSTITUCIONAL.DOCX", assinatura: await assinatura("b.docx", modelo) },
      { pasta: "Editáveis", nome: "PLANO DE CONTINGÊNCIA.DOCX", assinatura: await assinatura("c.docx", docx(p("Outro texto."))) },
    ];
    const grupos = duplicados(arquivos);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].map((a) => a.nome).sort()).toEqual(["MODELO DE PROTOCOLO INSTITUCIONAL.DOCX", "PROTOCOLO INSTITUCIONAL DE PRESCRIÇÃO.DOCX"]);
  });

  it("o mesmo documento em DOCX e PDF não é duplicado", async () => {
    const igual = await assinatura("x.pdf", new TextEncoder().encode("%PDF-1.7 mesmo"));
    expect(
      duplicados([
        { pasta: "PDF", nome: "POP - HIGIENIZAÇÃO DAS MÃOS.pdf", assinatura: igual },
        { pasta: "Cópia", nome: "POP - HIGIENIZAÇÃO DAS MÃOS.pdf", assinatura: igual },
      ])
    ).toEqual([]);
  });

  it("PDF copiado com outro nome é duplicado", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.7 conteúdo");
    const grupos = duplicados([
      { pasta: "PDF", nome: "A.pdf", assinatura: await assinatura("A.pdf", bytes) },
      { pasta: "PDF", nome: "B.pdf", assinatura: await assinatura("B.pdf", bytes) },
    ]);
    expect(grupos).toHaveLength(1);
  });
});

describe("compararComGuia", () => {
  const guia = listaDoGuia(GUIA);

  it("aponta PDF de nome antigo que sobrou e documento que falta", () => {
    const comparacoes = compararComGuia(guia, [
      { pasta: "PDF", nome: "GUIA DE UTILIZAÇÃO DA PASTA SANITÁRIA.pdf" },
      { pasta: "PDF", nome: "POP - INDUÇÃO PERCUTÂNEA DE COLÁGENO COM MICROAGULHAMENTO.pdf" },
      { pasta: "PDF", nome: "POP - MICROAGULHAMENTO E DRUG DELIVERY.pdf" },
    ]);
    expect(comparacoes).toEqual([
      { pasta: "PDF", sobram: ["POP - MICROAGULHAMENTO E DRUG DELIVERY.pdf"], faltam: ["POP - HIGIENIZAÇÃO DAS MÃOS"] },
    ]);
  });

  it("pasta coerente não gera nada, e subpasta sem documento do Guia fica de fora", () => {
    const comparacoes = compararComGuia(guia, [
      ...guia.map((nome) => ({ pasta: "Editáveis", nome: `${nome}.DOCX` })),
      { pasta: "Bônus", nome: "E-BOOK DE BOAS-VINDAS.pdf" },
    ]);
    expect(comparacoes).toEqual([{ pasta: "Editáveis", sobram: [], faltam: [] }]);
  });
});
