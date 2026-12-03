import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { gerarDocxPlanejamento } from "@/lib/planejamento/docx";
import { conferirIndicacoes, conferirPar, idsDeEquipamento } from "@/lib/planejamento/indicacao";
import type { Planejamento } from "@/lib/planejamento/tipos";

// PV-041. Os trechos abaixo são PROVISÓRIOS: resumem o achado de 02/12/2026
// (docs/formulario-proprio/HANDOFF-FORMULARIO-E-SGQ.md, seção 10), não são o texto
// dos manuais. Trocar pelos trechos reais quando a Ester mandar os manuais
// (Adorned V1.3 da Probio, notificação 81405469002; Ultramed MPT da Medical San,
// registro 81243819008).
const PROVISORIO_ADORNED = "Indicado para tratamentos faciais e corporais.";
const PROVISORIO_ULTRAMED_APLICADOR_INTIMO = "Aplicador íntimo: uso exclusivo sobre a pele.";

describe("indicação de uso do equipamento (PV-041)", () => {
  it("Adorned (Probio, 81405469002): manual sem região íntima gera alerta no uso íntimo", () => {
    const r = conferirPar("Rejuvenescimento íntimo", PROVISORIO_ADORNED);
    expect(r.situacao).toBe("fora");
    expect(r.motivos).toEqual(["a indicação não traz região íntima"]);
  });

  it("Ultramed MPT (Medical San, 81243819008): aplicador íntimo só para pele gera alerta no uso íntimo", () => {
    const r = conferirPar("Radiofrequência íntima", PROVISORIO_ULTRAMED_APLICADOR_INTIMO);
    expect(r.situacao).toBe("fora");
    expect(r.motivos).toEqual(["a indicação não traz região íntima"]);
  });

  it("par dentro da indicação não gera alerta", () => {
    expect(conferirPar("Radiofrequência facial", PROVISORIO_ADORNED)).toEqual({ situacao: "dentro", motivos: [] });
    expect(conferirPar("Ultrassom microfocado em abdômen e glúteos", PROVISORIO_ADORNED).situacao).toBe("dentro");
  });

  it("o que o manual exclui pesa mais que o que ele indica", () => {
    const manual = "Indicado para face, corpo e região íntima externa, exceto mucosas e uso intravaginal.";
    expect(conferirPar("Radiofrequência íntima", manual).situacao).toBe("dentro");
    const intravaginal = conferirPar("Radiofrequência intravaginal", manual);
    expect(intravaginal.situacao).toBe("fora");
    expect(intravaginal.motivos).toEqual(["o manual exclui uso intracavitário ou em mucosa"]);
  });

  it("bloco de contraindicações exclui a região até a linha em branco", () => {
    const manual = "Indicações:\nTratamento facial e corporal.\nRegião íntima externa.\n\nContraindicações:\n- região íntima em gestantes\n- mucosas";
    // A região íntima está indicada e aparece também nas contraindicações: o alerta sai, para a Ester ler o manual.
    expect(conferirPar("Rejuvenescimento íntimo", manual).motivos).toEqual(["o manual exclui região íntima"]);
    expect(conferirPar("Radiofrequência facial", manual).situacao).toBe("dentro");
  });

  it("pequenos lábios contam como região íntima, não como face; colo do útero não é colo", () => {
    expect(conferirPar("HIFU em pequenos lábios", "Indicado para face.").motivos).toEqual(["a indicação não traz região íntima"]);
    expect(conferirPar("Preenchimento de lábios", "Indicado para face.").situacao).toBe("dentro");
    expect(conferirPar("Laser no colo do útero", "Indicado para face e pescoço.").situacao).not.toBe("dentro");
  });

  it("sem trecho do manual ou sem região no procedimento não vira alerta, só aviso", () => {
    expect(conferirPar("Rejuvenescimento íntimo", "  ").situacao).toBe("sem-indicacao");
    expect(conferirPar("Depilação a laser", PROVISORIO_ADORNED).situacao).toBe("sem-regiao");
  });

  it("confere cada par da matriz com a indicação registrada para ele", () => {
    expect(idsDeEquipamento("E01, e03 e E01")).toEqual(["E01", "E03"]);
    const conferencias = conferirIndicacoes(
      [
        { id: "P01", procedimento: "Rejuvenescimento íntimo", equipamentos: "E01, E02" },
        { id: "P02", procedimento: "Radiofrequência facial", equipamentos: "E02" },
        { id: "P03", procedimento: "Limpeza de pele", equipamentos: "Não se aplica" },
      ],
      [
        { id: "E01", nome: "Adorned", marca: "Probio", serie: "", registroAnvisa: "81405469002" },
        { id: "E02", nome: "Ultramed MPT", marca: "Medical San", serie: "", registroAnvisa: "81243819008" },
      ],
      [
        { procedimento: "P01", equipamento: "E01", texto: PROVISORIO_ADORNED, fonte: "teste" },
        { procedimento: "P02", equipamento: "E02", texto: "Aplicador facial: face e pescoço.", fonte: "teste" },
      ]
    );
    expect(conferencias.map((c) => [c.procedimentoId, c.equipamentoId, c.situacao])).toEqual([
      ["P01", "E01", "fora"],
      ["P01", "E02", "sem-indicacao"],
      ["P02", "E02", "dentro"],
    ]);
    expect(conferencias[0].equipamento).toBe("Adorned · Probio");
  });

  it("a indicação e o alerta nunca entram no DOCX", async () => {
    const plano: Planejamento = {
      nomeCliente: "Clínica Exemplo",
      cidadeUf: "Niterói/RJ",
      introducao: "Texto de introdução.",
      cronograma: [],
      identificacao: [],
      estruturaFisica: [],
      terceirizados: [],
      procedimentos: ["Rejuvenescimento íntimo"],
      secoes: [],
      avisoPrazo: false,
      equipamentos: [{ id: "E01", nome: "Adorned", marca: "Probio", serie: "", registroAnvisa: "81405469002" }],
      insumos: [],
      matriz: [{ id: "P01", procedimento: "Rejuvenescimento íntimo", equipamentos: "E01" }],
      indicacoes: [{ procedimento: "P01", equipamento: "E01", texto: "TRECHO-DO-MANUAL-SO-NA-TELA", fonte: "manual.pdf" }],
      referencias: [],
      cnaes: [],
    };
    const doc = new PizZip(await gerarDocxPlanejamento(plano)).file("word/document.xml")!.asText();
    expect(doc).toContain("Adorned");
    expect(doc).not.toContain("TRECHO-DO-MANUAL-SO-NA-TELA");
    expect(doc).not.toContain("manual.pdf");
    expect(doc).not.toMatch(/indicação/i);
  });
});
