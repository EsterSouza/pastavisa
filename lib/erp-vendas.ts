/**
 * Vendas da Pasta Personalizada no ERP (adm.treinavisa.com.br), que recebe a
 * Cakto, a Hotmart e as vendas diretas. Conta de serviço "PastaVISA" com a
 * capacidade pasta_operar; a chave fica só no servidor (ERP_URL, ERP_API_KEY).
 */
import http from "node:http";
import https from "node:https";

export interface VendaErp {
  id: string;
  status: "paga" | "reembolsada";
  pago_em: string | null;
  produto: string;
  versao: string | null;
  plataforma: string;
  /** Cru da plataforma: pix, credit_card, boleto…; na venda direta link_pagamento, pix, transferencia ou dinheiro. */
  tipo_pagamento: string | null;
  parcelas: number | null;
  /** O que a cliente pagou, com os juros do parcelamento. */
  valor: number;
  /** O que chega à Ester; null enquanto a plataforma não informou. */
  valor_repasse: number | null;
}

export class ErpErro extends Error {}

async function erp<T>(caminho: string): Promise<T | null> {
  // Chave colada com espaço, quebra de linha ou o "Bearer " junto vira 401 no ERP.
  const url = process.env.ERP_URL?.trim();
  const chave = process.env.ERP_API_KEY?.trim().replace(/^Bearer\s+/i, "");
  if (!url || !chave) throw new ErpErro("A integração com o ERP (ERP_URL, ERP_API_KEY) não está configurada.");
  const res = await getDeServidor(url.replace(/\/$/, "") + caminho, { Authorization: `Bearer ${chave}`, Accept: "application/json" });
  if (res.status === 404) return null;
  if (res.status === 401) throw new ErpErro("O ERP não reconheceu a chave do PastaVISA (401). Confira a ERP_API_KEY na Vercel.");
  if (res.status < 200 || res.status >= 300) throw new ErpErro(`O ERP recusou a consulta (${res.status}).`);
  return JSON.parse(res.corpo) as T;
}

/**
 * GET pelo node:https. O fetch do Node manda Sec-Fetch-Mode: cors como um
 * navegador, e o ERP recusa com 401 o que parece vir do navegador, mesmo com a
 * chave certa (o Personalizador caiu no mesmo).
 */
function getDeServidor(url: string, headers: Record<string, string>): Promise<{ status: number; corpo: string }> {
  return new Promise((resolver, rejeitar) => {
    const alvo = new URL(url);
    const req = (alvo.protocol === "http:" ? http : https).get(alvo, { headers, timeout: 15000 }, (res) => {
      let corpo = "";
      res.setEncoding("utf8");
      res.on("data", (parte: string) => (corpo += parte));
      res.on("end", () => resolver({ status: res.statusCode ?? 502, corpo }));
      res.on("error", rejeitar);
    });
    req.on("timeout", () => req.destroy(new ErpErro("O ERP demorou demais para responder.")));
    req.on("error", rejeitar);
  });
}

/** Vendas pagas ligadas à pasta: pelos ids de venda conhecidos e pelos e-mails da compra e da cliente. */
export async function vendasDaPasta(vendaIds: string[], emails: string[]): Promise<VendaErp[]> {
  const respostas = await Promise.all([
    ...vendaIds.map((id) => erp<VendaErp>(`/api/integracao/pastas/${encodeURIComponent(id)}`).then((v) => (v ? [v] : []))),
    ...emails.map((email) =>
      erp<{ itens: VendaErp[] }>(`/api/integracao/pastas?email=${encodeURIComponent(email)}`).then((r) => {
        // A busca sempre existe no ERP: 404 aqui é endereço errado, não "nenhuma venda".
        if (!r) throw new ErpErro(`A busca de vendas não existe em ${process.env.ERP_URL?.trim()} (404). Confira a ERP_URL na Vercel: só o endereço, sem /api no fim.`);
        return r.itens || [];
      })
    ),
  ]);
  const porId = new Map(respostas.flat().map((v) => [v.id, v]));
  return Array.from(porId.values()).filter((v) => v.status === "paga");
}

/** Taxa da tabela da conta na Cakto (04/12/2026), para quando o repasse ainda não veio. */
export function taxaEstimada(tipo: string | null, valor: number): number {
  if (tipo === "pix") return 2.49;
  if (tipo === "transferencia" || tipo === "dinheiro") return 0;
  return valor * 0.0499 + 2.49;
}

export type Pagamento = { valor: number; taxa: number; estimada: boolean; formas: string };

const NOMES: Record<string, string> = {
  pix: "Pix",
  credit_card: "cartão",
  boleto: "boleto",
  link_pagamento: "link de pagamento",
  transferencia: "transferência",
  dinheiro: "dinheiro",
};

/** Soma das vendas da pasta (a digital e o complemento da impressa comprado depois). */
export function pagamentoDas(vendas: VendaErp[]): Pagamento | null {
  if (!vendas.length) return null;
  const formas = vendas.map((v) => {
    const nome = NOMES[v.tipo_pagamento || ""] || v.tipo_pagamento || "forma não informada";
    return v.parcelas && v.parcelas > 1 ? `${nome} em ${v.parcelas}x` : nome;
  });
  return {
    valor: vendas.reduce((s, v) => s + v.valor, 0),
    taxa: vendas.reduce((s, v) => s + (v.valor_repasse === null ? taxaEstimada(v.tipo_pagamento, v.valor) : v.valor - v.valor_repasse), 0),
    estimada: vendas.some((v) => v.valor_repasse === null),
    formas: Array.from(new Set(formas)).join(" + "),
  };
}
