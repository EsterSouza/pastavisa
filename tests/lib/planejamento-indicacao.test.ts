import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { gerarDocxPlanejamento } from "@/lib/planejamento/docx";
import { conferirIndicacoes, conferirPar, idsDeEquipamento } from "@/lib/planejamento/indicacao";
import type { Planejamento } from "@/lib/planejamento/tipos";

// PV-041. Trechos dos manuais reais que a Ester mandou em 03/12/2026, copiados como
// a IA ou a Ester colariam na tela (extraídos do PDF, quebras de linha da extração).

/** Adorned, Manual do usuário V1.3 (Probio, notificação 81405469002), item 7, p. 4. */
const MANUAL_ADORNED = `7. INDICAÇÕES DO PRODUTO
Trata-se de equipamento para auxílio no tratamento de:
• Retração das estrias;
• Tratamento em cicatrizes pós cirúrgicas;
• Tratamento em cicatrizes atróficas e hipertróficas;
• Flacidez tissular.
Diferente de outros equipamentos, o equipamento ADORNED® atinge somente o ESTRATO CÓRNEO do tecido epidérmico.

10.1. Contra-indicações do equipamento:
É contra indicado em casos de manchas cancerígenas, do tipo: Altas, enrugadas ou escuras, verrugas plantares, verrugas anogenitais ou condilomas venéreos.`;

/** Ultramed MPT, versão especial (Medical San, registro 81243819008), itens 1.2, 1.3 (p. 5-6) e 4.9 (p. 20). */
const MANUAL_ULTRAMED = `1.2 - Indicação de uso
O ULTRAMED MPT é um ultrassom de alta intensidade, indicado para o auxílio no tratamento de:
● Gordura localizada e flacidez.

1.3 - Contraindicações
Partes do corpo que não deve ser utilizado ● Áreas inflamadas; ● Infecções ativas; ● Proximidade óssea; ● Proximidade cardíaca; ● Região ocular.

4.9 - Partes aplicadas (tipo de parte, tipo de contato, duração)
Aplicador Íntimo MPT Destacável Pele <60 min`;

describe("indicação de uso do equipamento (PV-041)", () => {
  it("Adorned V1.3 (Probio, 81405469002): manual sem região íntima gera alerta no uso íntimo", () => {
    const r = conferirPar("Rejuvenescimento íntimo", MANUAL_ADORNED);
    expect(r.situacao).toBe("fora");
    expect(r.motivos).toEqual(["a indicação não traz região íntima"]);
  });

  it("Ultramed MPT (Medical San, 81243819008): o nome \"aplicador íntimo\" não indica a região, e o contato é só pele", () => {
    const r = conferirPar("Ultrassom microfocado íntimo", MANUAL_ULTRAMED);
    expect(r.situacao).toBe("fora");
    expect(r.motivos).toEqual(["a indicação não traz região íntima"]);
    expect(conferirPar("Ultrassom microfocado intravaginal", MANUAL_ULTRAMED).motivos).toEqual([
      "a indicação não traz uso intracavitário ou em mucosa",
    ]);
  });

  it("Ultramed MPT: a região ocular, excluída no manual, gera alerta", () => {
    expect(conferirPar("Ultrassom microfocado periorbital", MANUAL_ULTRAMED).motivos).toEqual(["o manual exclui região dos olhos"]);
  });

  it("texto extraído do PDF com espaços duplos e lista com ponto e vírgula", () => {
    // Como sai do PDF do Ultramed: "Aplicador  Íntimo  MPT  Destacável  Pele".
    expect(conferirPar("Ultrassom microfocado íntimo", "Aplicador  Íntimo  MPT  Destacável  Pele  <60  min").situacao).toBe("fora");
    expect(conferirPar("Tratamento periorbital", "Indicado para face e corpo. Não usar em: mucosas; região ocular.").motivos).toEqual([
      "o manual exclui região dos olhos",
    ]);
  });

  it("par dentro da indicação não gera alerta", () => {
    // Os dois manuais indicam por condição, sem delimitar região: face e corpo ficam dentro.
    expect(conferirPar("Tratamento de cicatrizes atróficas na face", MANUAL_ADORNED)).toEqual({ situacao: "dentro", motivos: [] });
    expect(conferirPar("Ultrassom microfocado em abdômen e glúteos", MANUAL_ULTRAMED)).toEqual({ situacao: "dentro", motivos: [] });
    expect(conferirPar("Ultrassom microfocado facial", MANUAL_ULTRAMED).situacao).toBe("dentro");
  });

  it("manual que delimita regiões cobra as que faltam; olhos ficam dentro da face", () => {
    expect(conferirPar("Radiofrequência facial", "Indicado para abdômen e flancos.").motivos).toEqual(["a indicação não traz face"]);
    expect(conferirPar("Tratamento de olheiras", "Indicado para face e pescoço.").situacao).toBe("dentro");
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
    expect(conferirPar("Depilação a laser", MANUAL_ADORNED).situacao).toBe("sem-regiao");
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
        { procedimento: "P01", equipamento: "E01", texto: MANUAL_ADORNED, fonte: "Adorned V1.3, p. 4" },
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
