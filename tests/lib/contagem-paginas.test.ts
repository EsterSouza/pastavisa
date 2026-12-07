import { describe, expect, it } from "vitest";
import {
  cicloDe,
  custoDaPasta,
  faltaContar,
  folhasDa,
  lerDocumentos,
  mesDe,
  nomeDoCiclo,
  pastaImpressa,
  pastasNoMes,
  planilhaCsv,
  tipoDoDocumento,
} from "@/lib/contagem-paginas";

describe("contagem de páginas", () => {
  it("classifica os PDFs reais da Pasta Personalizada", () => {
    expect(tipoDoDocumento("TCLE — TOXINA BOTULÍNICA")).toBe("TCLE");
    expect(tipoDoDocumento("POP — HIGIENIZAÇÃO DAS MÃOS")).toBe("POP");
    expect(tipoDoDocumento("MANUAL DE BOAS PRÁTICAS EM SERVIÇO DE SAÚDE")).toBe("MBP");
    expect(tipoDoDocumento("PLANO DE GERENCIAMENTO DE RESÍDUOS DE SERVIÇOS DE SAÚDE (PGRSS)")).toBe("PGRSS");
    expect(tipoDoDocumento("PLANO DE SEGURANÇA DO PACIENTE")).toBe("PSP");
    expect(tipoDoDocumento("PLANO DE CONTINGÊNCIA E EMERGÊNCIAS")).toBe("Outros planos");
    expect(tipoDoDocumento("PLANILHA DE CONTROLE DE TEMPERATURA E UMIDADE")).toBe("Planilha");
    expect(tipoDoDocumento("FICHA DE ANAMNESE ESTÉTICA INTEGRATIVA")).toBe("Ficha");
  });

  it("separa pasta impressa de digital pela versão do planejamento", () => {
    expect(pastaImpressa("Digital + Colorida")).toBe(true);
    expect(pastaImpressa("Digital + Preto e Branco")).toBe(true);
    expect(pastaImpressa("Digital")).toBe(false);
    expect(pastaImpressa(null)).toBe(false);
  });

  it("só aceita lista com nome e páginas válidos", () => {
    expect(lerDocumentos([{ nome: " POP ", paginas: 5 }])).toEqual([{ nome: "POP", paginas: 5 }]);
    expect(lerDocumentos([])).toBeNull();
    expect(lerDocumentos([{ nome: "POP", paginas: 0 }])).toBeNull();
    expect(lerDocumentos([{ nome: "POP", paginas: 2.5 }])).toBeNull();
    expect(lerDocumentos([{ nome: "", paginas: 3 }])).toBeNull();
    expect(lerDocumentos("x")).toBeNull();
  });

  it("rateia o Kevin pelas pastas do mês e a impressora só pelas impressas do ciclo", () => {
    // Ciclo com 3 digitais, 3 preto e branco e 3 coloridas; 9 pastas em andamento no mês.
    const ciclo = [
      ...Array(3).fill({ versao: "Digital" }),
      ...Array(3).fill({ versao: "Digital + Preto e Branco" }),
      ...Array(3).fill({ versao: "Digital + Colorida" }),
    ];
    const documentos = JSON.stringify([{ nome: "MBP", paginas: 311 }]);
    const colorida = custoDaPasta({ versao: "Digital + Colorida", paginas: 311, documentos }, ciclo, 9);
    expect(colorida.preco).toBe(957);
    const item = (nome: string) => colorida.itens.find(([rotulo]) => rotulo === nome)?.[1];
    expect(item("Kevin")).toBeCloseTo(44.44, 2);
    expect(item("Impressora")).toBeCloseTo(245 / 6, 2);
    expect(item("Papel")).toBeCloseTo(156 * 0.04, 2);
    expect(item("Taxa da venda")).toBe(2.49);
    const noCartao = custoDaPasta({ versao: "Digital + Colorida", paginas: 311, documentos }, ciclo, 9, { valor: 1010.5, taxa: 70.86 });
    expect(noCartao.preco).toBe(1010.5);
    expect(noCartao.itens.find(([rotulo]) => rotulo === "Taxa da venda")?.[1]).toBe(70.86);
    // Digital no ERP e complemento da colorida por Pix no Nubank: vale a versão marcada, com a taxa só da digital.
    const complementoFora = custoDaPasta({ versao: "Digital + Colorida", paginas: 311, documentos }, ciclo, 9, { valor: 597, taxa: 2.49 });
    expect(complementoFora.preco).toBe(957);
    expect(complementoFora.itens.find(([rotulo]) => rotulo === "Taxa da venda")?.[1]).toBe(2.49);
    const digital = custoDaPasta({ versao: "Digital", paginas: 311 }, ciclo, 9);
    expect(digital.itens.map(([rotulo]) => rotulo)).not.toContain("Papel");
    expect(custoDaPasta({ versao: "Digital", paginas: 311 }, ciclo, 0).itens.find(([r]) => r === "Kevin")?.[1]).toBe(400);
  });

  it("conta folhas frente e verso, cada documento numa folha nova", () => {
    expect(folhasDa({ paginas: 6, documentos: JSON.stringify([{ nome: "A", paginas: 3 }, { nome: "B", paginas: 3 }]) })).toBe(4);
    expect(folhasDa({ paginas: 7 })).toBe(4);
  });

  it("divide o Kevin pelas pastas em andamento no mês, inclusive as apagadas que foram contadas", () => {
    const pastas = [
      { id: "a", criadaEm: "2026-11-10T12:00:00Z", concluidaEm: null }, // em andamento
      { id: "b", criadaEm: "2026-11-20T12:00:00Z", concluidaEm: "2026-12-02T12:00:00Z" }, // entregue em dezembro
      { id: "c", criadaEm: "2026-10-01T12:00:00Z", concluidaEm: "2026-11-28T12:00:00Z" }, // entregue antes
      { id: "d", criadaEm: "2027-01-02T12:00:00Z", concluidaEm: null }, // ainda não existia
    ];
    const contagens = [
      { id: "x", pastaId: "apagada", contadaEm: "2026-12-03T15:00:00Z" },
      { id: "y", pastaId: "a", contadaEm: "2026-12-04T15:00:00Z" },
      { id: "z", pastaId: "velha", contadaEm: "2026-11-04T15:00:00Z" },
    ];
    expect(pastasNoMes("2026-12", pastas, contagens)).toBe(3);
    expect(mesDe("2026-12-01T02:00:00Z")).toBe("2026-11");
  });

  it("conta a franquia do dia 21 ao dia 20 do mês seguinte", () => {
    expect(cicloDe("2026-11-20T23:00:00")).toBe("2026-10");
    expect(cicloDe("2026-11-21T00:30:00")).toBe("2026-11");
    expect(cicloDe("2026-01-05T12:00:00")).toBe("2025-12");
    expect(nomeDoCiclo("2025-12")).toBe("21/12 a 20/01/2026");
    expect(nomeDoCiclo("2026-10")).toBe("21/10 a 20/11/2026");
  });

  it("monta a planilha no formato do Excel em português", () => {
    const csv = planilhaCsv([
      ["Cliente", "Custo"],
      ['Clínica "Bela"; Estética', 101.756],
      ["=SOMA(A1)", 597],
    ]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split("\r\n")).toEqual(["Cliente;Custo", '"Clínica ""Bela""; Estética";101,76', "'=SOMA(A1);597"]);
  });

  it("cobra a contagem de toda pasta entregue, digital ou impressa", () => {
    const base = { etapa: null, paginasContadas: false };
    expect(faltaContar({ ...base, status: "concluida", versaoPasta: "Digital" })).toBe(true);
    expect(faltaContar({ ...base, status: "concluida", versaoPasta: null })).toBe(true);
    expect(faltaContar({ ...base, status: "concluida", versaoPasta: "Digital + Colorida" })).toBe(true);
    expect(faltaContar({ ...base, status: "concluida", versaoPasta: "Digital", paginasContadas: true })).toBe(false);
    expect(faltaContar({ ...base, status: "rascunho", etapa: "impressao", versaoPasta: "Digital + Preto e Branco" })).toBe(true);
    expect(faltaContar({ ...base, status: "rascunho", etapa: "impressao", versaoPasta: "Digital" })).toBe(false);
    expect(faltaContar({ ...base, status: "rascunho", etapa: "apreciacao", versaoPasta: "Digital + Colorida" })).toBe(false);
  });
});
