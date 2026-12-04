import { afterEach, describe, expect, it, vi } from "vitest";
import { pagamentoDas, taxaEstimada, vendasDaPasta, type VendaErp } from "@/lib/erp-vendas";

const venda = (v: Partial<VendaErp>): VendaErp => ({
  id: "v1",
  status: "paga",
  pago_em: "2026-11-01T12:00:00Z",
  produto: "Pasta Sanitária 100% Personalizada",
  versao: "Digital",
  plataforma: "cakto",
  tipo_pagamento: "pix",
  parcelas: 1,
  valor: 597,
  valor_repasse: 594.51,
  ...v,
});

describe("vendas da pasta no ERP", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("soma a digital e o complemento, com a taxa real e a estimada quando falta o repasse", () => {
    const p = pagamentoDas([
      venda({}),
      venda({ id: "v2", tipo_pagamento: "credit_card", parcelas: 3, valor: 400, valor_repasse: null }),
    ]);
    expect(p?.valor).toBe(997);
    expect(p?.taxa).toBeCloseTo(2.49 + 400 * 0.0499 + 2.49, 2);
    expect(p?.estimada).toBe(true);
    expect(p?.formas).toBe("Pix + cartão em 3x");
    expect(pagamentoDas([])).toBeNull();
    expect(taxaEstimada("dinheiro", 597)).toBe(0);
  });

  it("busca por id e por e-mail, junta repetidas e deixa de fora as reembolsadas", async () => {
    vi.stubEnv("ERP_URL", "https://erp.test/");
    vi.stubEnv("ERP_API_KEY", " Bearer chave\n");
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        urls.push(url);
        expect((init.headers as Record<string, string>).Authorization).toBe("Bearer chave");
        if (url.endsWith("/api/integracao/pastas/v1")) return new Response(JSON.stringify(venda({})));
        return new Response(JSON.stringify({ itens: [venda({}), venda({ id: "v3", status: "reembolsada" })] }));
      })
    );
    const vendas = await vendasDaPasta(["v1"], ["ana@x.com"]);
    expect(vendas.map((v) => v.id)).toEqual(["v1"]);
    expect(urls).toEqual(["https://erp.test/api/integracao/pastas/v1", "https://erp.test/api/integracao/pastas?email=ana%40x.com"]);
  });
});
