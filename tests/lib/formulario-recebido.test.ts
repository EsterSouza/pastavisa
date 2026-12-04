/**
 * PV-038 (04/12/2026): a resposta do app Formulários chega ao planejamento como a do forms.app,
 * um PDF com as respostas e os arquivos um a um.
 */
import { describe, expect, it } from "vitest";
import { arquivosParaPlanejamento, blocosDaResposta, linhasCruas } from "@/lib/formulario-recebido";
import { leituraValida } from "@/lib/integracao/resposta-formulario";

const arq = (nome: string) => ({ nome, tipo: "image/png", tamanho: 1, ref: `supabase://pasta-visa/storage/formularios/r1/${nome}` });

describe("respostas do Formulários no planejamento", () => {
  it("lista os arquivos com o título do campo, marca a logo pelo nome e deixa a assinatura de fora", () => {
    const leitura = { secoes: [], arquivos: { logo: "Logo", fotos: "Fotos do espaço", rubrica: "Assinatura" } };
    expect(arquivosParaPlanejamento({ logo: [arq("a.png")], fotos: [arq("b.png"), arq("c.png")], rubrica: [arq("r.png")] }, leitura)).toEqual([
      { id: "logo.0", tipo: "logo" },
      { id: "fotos.0", tipo: "Fotos do espaço" },
      { id: "fotos.1", tipo: "Fotos do espaço" },
    ]);
    expect(arquivosParaPlanejamento({ termos: [arq("t.pdf")] }, null)).toEqual([{ id: "termos.0", tipo: "termos" }]);
  });

  it("monta o PDF pelas seções legíveis, com as pendências e o aceite", () => {
    const blocos = blocosDaResposta({
      dados: "{}",
      leitura: JSON.stringify({ secoes: [{ titulo: "Cadastro", linhas: [["Razão social", "Clínica Teste"]] }], arquivos: {} }),
      pendencias: JSON.stringify([{ texto: "Falta a foto do DML", bloqueia: false }, { texto: "Serviço sem aparelho", bloqueia: false, interno: true }]),
      aceiteEm: new Date("2026-12-04T13:00:00.000Z"),
      aceiteNome: "Maria",
    });
    expect(blocos.map((b) => b.titulo)).toEqual(["Cadastro", "Pendências no envio", "Aceite"]);
    expect(blocos[1].linhas).toEqual([
      ["Aviso à cliente", "Falta a foto do DML"],
      ["Aviso para a equipe", "Serviço sem aparelho"],
    ]);
    expect(blocos[2].linhas[0][1]).toContain("Maria");
  });

  it("sem leitura, os dados crus entram como caminho e valor, sem perder nada", () => {
    expect(linhasCruas({ cad: { cnpj: "123", rf: { razao: "X" } }, est: { amb: ["Sala", "DML"] }, vazio: "", ok: true })).toEqual([
      ["cad.cnpj", "123"],
      ["cad.rf.razao", "X"],
      ["est.amb", "Sala, DML"],
      ["ok", "sim"],
    ]);
    const blocos = blocosDaResposta({ dados: JSON.stringify({ cad: { cnpj: "123" } }), leitura: null, pendencias: null, aceiteEm: null, aceiteNome: null });
    expect(blocos).toEqual([{ titulo: "Respostas", linhas: [["cad.cnpj", "123"]] }]);
  });

  it("leitura fora do formato fica de fora sem recusar a resposta", () => {
    expect(leituraValida({ secoes: [{ titulo: "A", linhas: [["r", "v"]] }], arquivos: { logo: "Logo", "x/y": "ruim" } })).toEqual({
      secoes: [{ titulo: "A", linhas: [["r", "v"]] }],
      arquivos: { logo: "Logo" },
    });
    expect(leituraValida({ secoes: [{ titulo: "A", linhas: [["só um"]] }] })).toBeNull();
    expect(leituraValida("texto")).toBeNull();
    expect(leituraValida(undefined)).toBeNull();
  });
});
