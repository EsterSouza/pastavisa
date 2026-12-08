import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const banco = vi.hoisted(() => {
  const linhas = new Map<string, Record<string, unknown>>();
  let seq = 0;
  return {
    linhas,
    pasta: {
      findMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.map((id) => ({ id, versaoPasta: id === "pasta_1" ? "Digital + Colorida" : null }))
      ),
    },
    respostaFormulario: {
      findUnique: vi.fn(async ({ where }: { where: { origemId: string } }) => {
        const l = Array.from(linhas.values()).find((x) => x.origemId === where.origemId);
        return l ? { ...l } : null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const l = { id: `r${++seq}`, pastaId: null, ...data };
        linhas.set(l.id, l);
        return { id: l.id };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        Object.assign(linhas.get(where.id)!, data);
        return { id: where.id };
      }),
      findMany: vi.fn(async ({ where }: { where: { origemId: { in: string[] } } }) =>
        Array.from(linhas.values())
          .filter((x) => where.origemId.in.includes(x.origemId as string) && x.pastaId)
          .map((x) => ({ origemId: x.origemId, pastaId: x.pastaId }))
      ),
    },
  };
});
vi.mock("@/lib/prisma", () => ({ prisma: { respostaFormulario: banco.respostaFormulario, pasta: banco.pasta } }));

import { GET as consultar, POST as receber } from "@/app/api/integracao/formularios/route";

const CHAVE = "chave-de-teste-integracao";
const corpo = (extra: Record<string, unknown> = {}) => ({
  origemId: "resp_1",
  formulario: "pasta-personalizada",
  enviadaEm: "2026-12-03T12:00:00.000Z",
  compra: { nome: "Cliente", email: "c@exemplo.test", versao: "Pasta digital" },
  dados: { cad: { cnpj: "00000000000000" } },
  arquivos: { logo: [{ nome: "logo.png", tipo: "image/png", tamanho: 10, ref: "supabase://formularios/formularios/resp_1/logo.png" }] },
  ...extra,
});
const pedir = (body: unknown, chave: string | null = CHAVE) =>
  receber(
    new NextRequest("http://localhost/api/integracao/formularios", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(chave === null ? {} : { Authorization: `Bearer ${chave}` }) },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );

describe("integração: resposta do app Formulários chega ao PastaVISA", () => {
  beforeEach(() => {
    banco.linhas.clear();
    vi.clearAllMocks();
    vi.stubEnv("FORMULARIOS_INTEGRACAO_CHAVE", CHAVE);
  });

  it("sem a variável configurada, a rota fica fechada", async () => {
    vi.stubEnv("FORMULARIOS_INTEGRACAO_CHAVE", "");
    expect((await pedir(corpo())).status).toBe(503);
    expect(banco.respostaFormulario.create).not.toHaveBeenCalled();
  });

  it("chave ausente ou errada não grava nada", async () => {
    for (const chave of [null, "", "errada", `${CHAVE}x`]) expect((await pedir(corpo(), chave)).status).toBe(401);
    expect(banco.linhas.size).toBe(0);
  });

  it("guarda a leitura legível quando vem, e ignora a leitura fora do formato", async () => {
    const leitura = { secoes: [{ titulo: "Cadastro", linhas: [["CNPJ", "00000000000000"]] }], arquivos: { logo: "Logo" } };
    expect((await pedir(corpo({ leitura }))).status).toBe(201);
    expect(JSON.parse(Array.from(banco.linhas.values())[0].leitura as string)).toEqual(leitura);
    banco.linhas.clear();
    expect((await pedir(corpo({ leitura: { secoes: "ruim" } }))).status).toBe(201);
    expect(Array.from(banco.linhas.values())[0].leitura).toBeNull();
  });

  it("grava a resposta e o reenvio da mesma resposta atualiza a linha", async () => {
    const res = await pedir(corpo());
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const [linha] = Array.from(banco.linhas.values());
    expect(linha).toMatchObject({ origemId: "resp_1", formulario: "pasta-personalizada", compraNome: "Cliente", compraVersao: "Pasta digital" });
    expect(JSON.parse(linha.dados as string)).toEqual({ cad: { cnpj: "00000000000000" } });

    const de_novo = await pedir(corpo({ dados: { cad: { cnpj: "11111111111111" } } }));
    expect(de_novo.status).toBe(200);
    expect(banco.linhas.size).toBe(1);
    expect(JSON.parse(Array.from(banco.linhas.values())[0].dados as string).cad.cnpj).toBe("11111111111111");
  });

  it("depois que a pasta entrou em produção, a resposta não muda mais", async () => {
    await pedir(corpo());
    Array.from(banco.linhas.values())[0].pastaId = "pasta-1";
    expect((await pedir(corpo({ dados: { mudou: true } }))).status).toBe(409);
    expect(JSON.parse(Array.from(banco.linhas.values())[0].dados as string)).toEqual({ cad: { cnpj: "00000000000000" } });
  });

  it("recusa corpo mal formado e arquivo fora da pasta do formulário", async () => {
    const arq = (ref: string) => corpo({ arquivos: { logo: [{ nome: "x", tipo: "image/png", tamanho: 1, ref }] } });
    for (const ruim of [
      "não é json",
      corpo({ origemId: "" }),
      corpo({ origemId: "a/b" }),
      corpo({ enviadaEm: "ontem" }),
      corpo({ dados: "texto" }),
      arq("supabase://pasta-visa/storage/pastas/outra-cliente/doc.docx"),
      arq("supabase://formularios/formularios/../pastas/doc.docx"),
      arq("https://exemplo.test/formularios/x.png"),
      corpo({ arquivos: { "../x": [] } }),
    ]) {
      expect((await pedir(ruim)).status).toBe(400);
    }
    expect(banco.linhas.size).toBe(0);
  });

  it("recusa corpo grande demais", async () => {
    expect((await pedir(corpo({ dados: { texto: "x".repeat(1_000_001) } }))).status).toBe(413);
  });
});

describe("integração: o FichaVISA pergunta o que já está em produção", () => {
  const perguntar = (ids: string, chave: string | null = CHAVE) =>
    consultar(
      new NextRequest(`http://localhost/api/integracao/formularios?ids=${ids}`, {
        headers: chave === null ? {} : { Authorization: `Bearer ${chave}` },
      })
    );

  beforeEach(() => {
    banco.linhas.clear();
    vi.clearAllMocks();
    vi.stubEnv("FORMULARIOS_INTEGRACAO_CHAVE", CHAVE);
  });

  it("sem chave ou com chave errada, não responde", async () => {
    expect((await perguntar("resp_1", null)).status).toBe(401);
    expect((await perguntar("resp_1", "errada")).status).toBe(401);
    expect(banco.respostaFormulario.findMany).not.toHaveBeenCalled();
  });

  it("devolve só os ids que já viraram pasta, com a versão marcada nela", async () => {
    await pedir(corpo());
    await pedir(corpo({ origemId: "resp_2" }));
    Array.from(banco.linhas.values()).find((l) => l.origemId === "resp_2")!.pastaId = "pasta_1";
    const res = await perguntar("resp_1,resp_2,resp_3");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ emProducao: ["resp_2"], versoes: { resp_2: "Digital + Colorida" } });
  });

  it("recusa id fora do formato", async () => {
    expect((await perguntar("resp_1,a%20b")).status).toBe(400);
  });
});
