// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PlanejamentoEditor } from "@/components/planejamento/PlanejamentoEditor";
import type { Planejamento } from "@/lib/planejamento/tipos";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

// PV-041. Trecho do manual Adorned V1.3 (Probio, 81405469002), item 7, p. 4.
const MANUAL_ADORNED =
  "Trata-se de equipamento para auxílio no tratamento de: Retração das estrias; cicatrizes pós cirúrgicas; Flacidez tissular.";

const plano: Planejamento = {
  nomeCliente: "Clínica Teste",
  cidadeUf: "Niterói/RJ",
  introducao: "",
  cronograma: [],
  identificacao: [],
  estruturaFisica: [],
  terceirizados: [],
  procedimentos: [],
  secoes: [],
  avisoPrazo: false,
  equipamentos: [
    { id: "E01", nome: "Adorned", marca: "Probio", serie: "", registroAnvisa: "81405469002" },
    { id: "E02", nome: "Ultramed MPT", marca: "Medical San", serie: "", registroAnvisa: "81243819008" },
  ],
  insumos: [],
  matriz: [
    { id: "P01", procedimento: "Rejuvenescimento íntimo", equipamentos: "E01" },
    { id: "P02", procedimento: "Radiofrequência facial", equipamentos: "E02" },
  ],
  indicacoes: [{ procedimento: "P01", equipamento: "E01", texto: MANUAL_ADORNED, fonte: "Adorned V1.3, p. 4" }],
  referencias: [],
  cnaes: [],
};

describe("tela do planejamento: indicação de uso (PV-041)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("alerta o par fora da indicação, aceita o trecho colado e não manda nada disso para o DOCX", async () => {
    // O localStorage do Node não funciona no jsdom destes testes: um em memória basta.
    const guardado = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => guardado.get(k) ?? null,
      setItem: (k: string, v: string) => void guardado.set(k, v),
      removeItem: (k: string) => void guardado.delete(k),
    });
    window.localStorage.setItem(
      "pastavisa.planejamento.rascunho",
      JSON.stringify({
        rascunho: { planejamento: plano, itens: [], pendencias: [], profissoes: [], avisoFormulario: "", cidade: "Niterói", uf: "RJ" },
        plano,
        resolvidas: [],
      })
    );
    const corpos: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        corpos.push(String(init?.body ?? ""));
        return new Response("erro", { status: 500 });
      })
    );

    render(<PlanejamentoEditor />);
    fireEvent.click(await screen.findByRole("button", { name: "Continuar de onde parei" }));

    expect(await screen.findByText("Fora da indicação de uso (1)")).toBeInTheDocument();
    expect(screen.getAllByText(/a indicação não traz região íntima/).length).toBeGreaterThan(0);
    expect(screen.getByText("Sem indicação registrada")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Indicação de uso: P02 × E02"), {
      target: { value: "O ULTRAMED MPT é um ultrassom de alta intensidade, indicado para o auxílio no tratamento de: Gordura localizada e flacidez." },
    });
    expect(await screen.findByText("Dentro da indicação")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Baixar DOCX" })[0]);
    await waitFor(() => expect(corpos.some((c) => c.includes("Clínica Teste"))).toBe(true));
    const docx = corpos.find((c) => c.includes("Clínica Teste"))!;
    expect(JSON.parse(docx).indicacoes).toBeUndefined();
    expect(docx).not.toContain("estrias");
  });
});
