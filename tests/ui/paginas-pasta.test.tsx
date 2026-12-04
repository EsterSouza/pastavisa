// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PaginasPasta } from "@/components/pasta/PaginasPasta";

const contagem = {
  id: "c1",
  versao: "Digital + Colorida",
  paginas: 439,
  documentos: JSON.stringify([{ nome: "MBP", paginas: 439 }]),
  contadaEm: "2026-11-16T19:56:24.851Z",
};

describe("card de páginas: data de impressão", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("mostra o dia da impressão com o ciclo e grava a data trocada", async () => {
    const chamadas: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        chamadas.push({ url, init });
        if (init?.method === "PATCH") {
          return new Response(JSON.stringify({ contagem: { ...contagem, contadaEm: "2026-08-28T15:00:00.000Z" } }));
        }
        if (url === "/api/impressoes") return new Response(JSON.stringify({ contagens: [contagem] }));
        return new Response(JSON.stringify({ contagem }));
      })
    );

    render(<PaginasPasta pastaId="p1" />);
    const campo = await screen.findByLabelText("Impressa em");
    expect(campo).toHaveValue("2026-11-16");
    expect(screen.getByText(/21\/10 a 20\/11\/2026/)).toBeInTheDocument();

    fireEvent.change(campo, { target: { value: "2026-08-28" } });
    await waitFor(() => expect(screen.getByText(/21\/08 a 20\/09\/2026/)).toBeInTheDocument());
    const patch = chamadas.find((c) => c.init?.method === "PATCH");
    expect(JSON.parse(String(patch?.init?.body))).toEqual({ impressaEm: "2026-08-28" });
  });

  it("troca a versão para a impressa e o preço muda", async () => {
    const digital = { ...contagem, versao: "Digital" };
    const chamadas: Array<RequestInit | undefined> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          chamadas.push(init);
          return new Response(JSON.stringify({ contagem: { ...digital, versao: "Digital + Colorida" } }));
        }
        if (url === "/api/impressoes") return new Response(JSON.stringify({ contagens: [digital], pastasPorMes: { "2026-11": 6 } }));
        return new Response(JSON.stringify({ contagem: digital }));
      })
    );

    render(<PaginasPasta pastaId="p1" />);
    const campo = await screen.findByLabelText("Versão");
    expect(campo).toHaveValue("Digital");
    await screen.findByText("R$ 597,00");

    fireEvent.change(campo, { target: { value: "Digital + Colorida" } });
    await screen.findByText("R$ 957,00");
    expect(screen.getByText("Impressora")).toBeInTheDocument();
    expect(screen.getByText(/Kevin dividido por 6 pasta/)).toBeInTheDocument();
    expect(screen.getByText(/220 folhas, frente e verso/)).toBeInTheDocument();
    expect(JSON.parse(String(chamadas[0]?.body))).toEqual({ versao: "Digital + Colorida" });
  });

  it("usa o valor pago e a taxa da venda vinda do ERP", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url === "/api/pastas/p1/pagamento") {
          return new Response(JSON.stringify({ pagamento: { valor: 957, taxa: 50.24, estimada: false, formas: "cartão em 2x" } }));
        }
        if (url === "/api/impressoes") return new Response(JSON.stringify({ contagens: [contagem], pastasPorMes: { "2026-11": 4 } }));
        return new Response(JSON.stringify({ contagem }));
      })
    );
    render(<PaginasPasta pastaId="p1" />);
    expect(await screen.findByText("R$ 50,24")).toBeInTheDocument();
    expect(screen.getByText(/Preço e taxa da venda no ERP: cartão em 2x\./)).toBeInTheDocument();
  });
});
