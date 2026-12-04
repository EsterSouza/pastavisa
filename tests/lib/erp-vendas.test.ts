import http from "node:http";
import type { AddressInfo } from "node:net";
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

  it("busca por id e por e-mail, sem cara de navegador, e deixa de fora as reembolsadas", async () => {
    // O ERP recusa com 401 o que traz Sec-Fetch-Mode, e o fetch do Node manda esse cabeçalho.
    const pedidos: Array<{ url?: string; auth?: string; secFetch?: string }> = [];
    const servidor = http.createServer((req, res) => {
      pedidos.push({ url: req.url, auth: req.headers.authorization, secFetch: req.headers["sec-fetch-mode"] as string | undefined });
      const corpo = req.url === "/api/integracao/pastas/v1" ? venda({}) : { itens: [venda({}), venda({ id: "v3", status: "reembolsada" })] };
      res.end(JSON.stringify(corpo));
    });
    await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
    try {
      vi.stubEnv("ERP_URL", `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/`);
      vi.stubEnv("ERP_API_KEY", " Bearer chave\n");
      const vendas = await vendasDaPasta(["v1"], ["ana@x.com"]);
      expect(vendas.map((v) => v.id)).toEqual(["v1"]);
      expect(pedidos).toEqual([
        { url: "/api/integracao/pastas/v1", auth: "Bearer chave", secFetch: undefined },
        { url: "/api/integracao/pastas?email=ana%40x.com", auth: "Bearer chave", secFetch: undefined },
      ]);
    } finally {
      servidor.close();
    }
  });
  it("404 na busca por e-mail é endereço errado, não lista vazia", async () => {
    const servidor = http.createServer((_req, res) => {
      res.statusCode = 404;
      res.end("{}");
    });
    await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
    try {
      vi.stubEnv("ERP_URL", `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`);
      vi.stubEnv("ERP_API_KEY", "chave");
      await expect(vendasDaPasta([], ["ana@x.com"])).rejects.toThrow(/Confira a ERP_URL/);
    } finally {
      servidor.close();
    }
  });
});
