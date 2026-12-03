import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

type Linha = Record<string, unknown> & { id: string; tokenHash: string; atualizadoEm: Date };

const banco = vi.hoisted(() => {
  const linhas = new Map<string, Linha>();
  let seq = 0;
  const achar = (where: Record<string, unknown>) =>
    Array.from(linhas.values()).find((l) => Object.entries(where).every(([k, v]) => l[k] === v)) ?? null;
  const tocar = (l: Linha, data: Record<string, unknown>) => {
    const valores = Object.fromEntries(
      Object.entries(data).map(([k, v]) => {
        const inc = v && typeof v === "object" && "increment" in v ? (v as { increment: number }).increment : null;
        return [k, inc === null ? v : Number(l[k] ?? 0) + inc];
      })
    );
    Object.assign(l, valores, { atualizadoEm: new Date(l.atualizadoEm.getTime() + 1) });
    return { ...l };
  };
  return {
    linhas,
    reset: () => {
      linhas.clear();
      seq = 0;
    },
    formularioCliente: {
      findUnique: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        const l = achar(where);
        return l ? { ...l } : null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const l = {
          id: `f${++seq}`,
          estado: "rascunho",
          resposta: "{}",
          arquivos: "{}",
          pastaId: null,
          pendencias: null,
          enviadoEm: null,
          aceiteEm: null,
          aceiteNome: null,
          autorizaUso: null,
          vendaId: null,
          compraCpfHash: null,
          compraCpfMascara: null,
          compraCpfCifrado: null,
          liberarErros: 0,
          liberarBloqueadoAte: null,
          criadoEm: new Date(),
          atualizadoEm: new Date(),
          ...data,
        } as unknown as Linha;
        linhas.set(l.id, l);
        return { ...l };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const l = linhas.get(where.id);
        if (!l) throw new Error("não existe");
        return tocar(l, data);
      }),
      findMany: vi.fn(async () => Array.from(linhas.values()).map((l) => ({ ...l }))),
      updateMany: vi.fn(async ({ where, data }: { where: Record<string, unknown> & { id: string }; data: Record<string, unknown> }) => {
        const l = linhas.get(where.id);
        const bate = (atual: unknown, v: unknown) => {
          if (v && typeof v === "object" && !(v instanceof Date)) {
            const c = v as { lt?: number | Date; lte?: number | Date };
            if (atual === null || atual === undefined) return false;
            if (c.lt !== undefined) return Number(atual) < Number(c.lt);
            if (c.lte !== undefined) return Number(atual) <= Number(c.lte);
          }
          return (atual ?? null) === (v ?? null);
        };
        if (!l || Object.entries(where).some(([k, v]) => !bate(l[k], v))) return { count: 0 };
        tocar(l, data);
        return { count: 1 };
      }),
    },
  };
});

const storage = vi.hoisted(() => ({
  existentes: new Set<string>(),
  saveStorageBuffer: vi.fn(async (_pasta: string, caminho: string) => `supabase://pasta-visa/storage/formularios/${caminho}`),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { formularioCliente: banco.formularioCliente } }));
const admin = vi.hoisted(() => ({ negar: false }));
vi.mock("@/lib/auth/authorization", () => ({
  requireAdmin: vi.fn(async () => (admin.negar ? new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }) : null)),
}));
vi.mock("@/lib/file-storage", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/file-storage")>();
  return {
    ...real,
    saveStorageBuffer: vi.fn(async (...args: Parameters<typeof storage.saveStorageBuffer>) => {
      const ref = await storage.saveStorageBuffer(...args);
      storage.existentes.add(ref);
      return ref;
    }),
    storageFileExists: vi.fn(async (ref: string) => storage.existentes.has(ref)),
    storageDriver: vi.fn(() => "supabase"),
    createSignedStorageUpload: vi.fn(async (_pasta: string, caminho: string) => ({
      bucket: "pasta-visa",
      path: `storage/formularios/${caminho}`,
      token: "assinatura",
      ref: `supabase://pasta-visa/storage/formularios/${caminho}`,
    })),
    deleteFormularioFile: vi.fn(),
    readStorageBuffer: vi.fn(async (ref: string) => {
      if (!storage.existentes.has(ref)) throw new Error("não existe");
      return Buffer.from([1, 2, 3]);
    }),
  };
});

import { POST as criar } from "@/app/api/formularios/route";
import { POST as novoLink } from "@/app/api/formularios/[id]/link/route";
import { GET as abrir, PUT as salvar } from "@/app/api/formulario/[token]/route";
import { DELETE as apagarArquivo, POST as subir } from "@/app/api/formulario/[token]/arquivo/route";
import { POST as liberar } from "@/app/api/formulario/[token]/liberar/route";
import { POST as liberarInterno } from "@/app/api/formularios/[id]/liberar/route";
import { GET as lerCpf } from "@/app/api/formularios/[id]/cpf/route";
import { GET as listar } from "@/app/api/formularios/route";
import { GET as abrirInterno } from "@/app/api/formularios/[id]/route";
import { GET as abrirArquivo } from "@/app/api/formularios/[id]/arquivo/route";
import { cifrarCpf, cpfConfere, cpfValido, decifrarCpf, hashCpf, mascararCpf } from "@/lib/formulario/cpf";
import { POST as enviar } from "@/app/api/formulario/[token]/enviar/route";
import { zerarLimites } from "@/lib/formulario/acesso";
import { calcularPendencias } from "@/lib/formulario/pendencias";
import { deleteFormularioFile as apagarDeVerdade } from "@/lib/file-storage";

const BASE = "https://pastavisa.test";
let ipSeq = 0;
const pedido = (caminho: string, init: { method?: string; body?: BodyInit; headers?: Record<string, string> } = {}) =>
  new NextRequest(`${BASE}${caminho}`, {
    ...init,
    headers: { "x-forwarded-for": `10.0.0.${++ipSeq % 250}`, ...init.headers },
  });
const json = (corpo: unknown) => ({ body: JSON.stringify(corpo), headers: { "content-type": "application/json" } });
const p = (token: string) => ({ params: { token } });

async function novoFormulario(nome = "Cliente da compra") {
  const res = await criar(pedido("/api/formularios", { method: "POST", ...json({ nome, email: "c@exemplo.test", versao: "Digital" }) }));
  const corpo = await res.json();
  return { id: corpo.id as string, token: (corpo.link as string).split("/formulario/")[1] };
}

async function mandarArquivo(token: string, chave: string, tipo = "image/jpeg", nome = "foto.jpg") {
  const dados = new FormData();
  dados.set("chave", chave);
  dados.set("arquivo", new File([new Uint8Array([1, 2, 3])], nome, { type: tipo }));
  return subir(pedido(`/api/formulario/${token}/arquivo`, { method: "POST", body: dados }), p(token));
}

const RESPOSTA_COMPLETA = {
  cad: { cnpj: "00000000000000", rf: { razao: "X" }, confere: "sim", ativ: "Clínica/Centro de Estética", func: "sim", horario: "seg a sex, 9h às 18h", versao: "Pasta digital" },
  papel: "sozinha",
  eu: { nome: "Profissional", prof: "Biomédica", num: "123", uf: "RJ" },
  semAparelhos: true,
  servicos: [{ proc: "Limpeza de pele", area: ["Facial"], vias: ["Tópica"] }],
  est: {
    amb: ["Sala de atendimento", "Banheiro"],
    salas: "1",
    dml: "Não tem",
    dmlOnde: "Armário da copa",
    res: "Outro",
    resOutro: "Lixeira com tampa na sala",
    nsColeta: true,
    ester: "Todos os materiais são descartáveis",
    refri: "Não",
  },
  terc: [
    { serv: "Dedetização", ns: true },
    { serv: "Limpeza da caixa d'água", ns: true },
  ],
  termos: true,
  rubNome: "Quem Assina",
  autoriza: "Não autorizo",
};

async function prontoParaEnviar(token: string, resposta: Record<string, unknown> = RESPOSTA_COMPLETA) {
  await salvar(pedido(`/api/formulario/${token}`, { method: "PUT", ...json({ resposta }) }), p(token));
  for (const chave of ["espaco", "logo"]) expect((await mandarArquivo(token, chave)).status).toBe(200);
  expect((await mandarArquivo(token, "rubrica", "image/png", "rubrica.png")).status).toBe(200);
}

describe("formulário próprio: link e token (PV-036)", () => {
  beforeEach(() => {
    banco.reset();
    storage.existentes.clear();
    zerarLimites();
    vi.clearAllMocks();
  });

  it("guarda só o hash do token, e o link abre o formulário", async () => {
    const { token } = await novoFormulario();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const [linha] = Array.from(banco.linhas.values());
    expect(JSON.stringify(linha)).not.toContain(token);
    const res = await abrir(pedido(`/api/formulario/${token}`), p(token));
    expect(res.status).toBe(200);
    expect((await res.json()).compra.nome).toBe("Cliente da compra");
  });

  it("token errado, mal formado ou vencido não abre nada", async () => {
    const { token, id } = await novoFormulario();
    const errado = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A");
    for (const t of [errado, "curto", "../../etc/passwd", ""]) {
      expect((await abrir(pedido(`/api/formulario/x`), p(t))).status).toBe(404);
      expect((await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta: {} }) }), p(t))).status).toBe(404);
      expect((await mandarArquivo(t, "logo")).status).toBe(404);
      expect((await enviar(pedido(`/api/formulario/x/enviar`, { method: "POST" }), p(t))).status).toBe(404);
    }
    banco.linhas.get(id)!.expiraEm = new Date(Date.now() - 1000);
    expect((await abrir(pedido(`/api/formulario/x`), p(token))).status).toBe(404);
    expect(banco.formularioCliente.update).not.toHaveBeenCalled();
    expect(banco.formularioCliente.updateMany).not.toHaveBeenCalled();
  });

  it("novo link derruba o anterior e mantém o rascunho", async () => {
    const { token, id } = await novoFormulario();
    await salvar(pedido(`/api/formulario/${token}`, { method: "PUT", ...json({ resposta: { futuros: "x" } }) }), p(token));
    const res = await novoLink(pedido(`/api/formularios/${id}/link`, { method: "POST" }), { params: { id } });
    const novo = (await res.json()).link.split("/formulario/")[1];
    expect((await abrir(pedido(`/api/formulario/x`), p(token))).status).toBe(404);
    expect((await (await abrir(pedido(`/api/formulario/x`), p(novo))).json()).resposta).toMatchObject({ futuros: "x" });
  });

  it("a mesma venda não ganha dois formulários", async () => {
    const corpo = { nome: "A", vendaId: "venda-1" };
    expect((await criar(pedido("/api/formularios", { method: "POST", ...json(corpo) }))).status).toBe(201);
    expect((await criar(pedido("/api/formularios", { method: "POST", ...json(corpo) }))).status).toBe(409);
  });
});

describe("formulário próprio: rascunho e arquivos (PV-036)", () => {
  beforeEach(() => {
    banco.reset();
    storage.existentes.clear();
    zerarLimites();
    vi.clearAllMocks();
  });

  it("rascunho salvo num aparelho abre em outro pelo mesmo link", async () => {
    const { token } = await novoFormulario();
    const resposta = { cad: { ativ: "ILPI" }, futuros: "Bioestimulador em março" };
    const celular = { "user-agent": "celular", "x-forwarded-for": "200.1.1.1" };
    const computador = { "user-agent": "computador", "x-forwarded-for": "177.2.2.2" };
    const r1 = await salvar(pedido(`/api/formulario/${token}`, { method: "PUT", body: JSON.stringify({ resposta }), headers: celular }), p(token));
    expect(r1.status).toBe(200);
    const r2 = await abrir(pedido(`/api/formulario/${token}`, { headers: computador }), p(token));
    expect((await r2.json()).resposta).toMatchObject(resposta);
  });

  it("resposta e arquivos de um formulário nunca aparecem em outro", async () => {
    const a = await novoFormulario("Cliente A");
    const b = await novoFormulario("Cliente B");
    await prontoParaEnviar(b.token);
    await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta: { futuros: "só da A" } }) }), p(a.token));

    const vistaA = await (await abrir(pedido(`/api/formulario/x`), p(a.token))).json();
    expect(vistaA.compra.nome).toBe("Cliente A");
    expect(vistaA.arquivos).toEqual({});
    const vistaB = await (await abrir(pedido(`/api/formulario/x`), p(b.token))).json();
    expect(vistaB.resposta.futuros).toBeUndefined();
    // Sem referência do Storage para fora.
    expect(JSON.stringify(vistaB)).not.toContain("supabase://");
    const refsB = Object.values(JSON.parse(banco.linhas.get(b.id)!.arquivos as string)).flat() as { ref: string }[];
    refsB.forEach(({ ref }) => expect(ref).toContain(`/storage/formularios/${b.id}/`));
    // A A não envia com as fotos da B.
    expect((await enviar(pedido(`/api/formulario/x/enviar`, { method: "POST" }), p(a.token))).status).toBe(422);
  });

  it("recusa campo inventado, tipo errado e resposta que não é objeto", async () => {
    const { token } = await novoFormulario();
    expect((await mandarArquivo(token, "../../output")).status).toBe(400);
    expect((await mandarArquivo(token, "logo", "application/x-msdownload", "virus.exe")).status).toBe(400);
    expect((await mandarArquivo(token, "rubrica", "image/jpeg")).status).toBe(400);
    expect((await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta: [1] }) }), p(token))).status).toBe(400);
    expect((await salvar(pedido(`/api/formulario/x`, { method: "PUT", body: "{" }), p(token))).status).toBe(400);
  });

  it("arquivo grande recebe upload assinado dentro da área do formulário", async () => {
    vi.stubEnv("SUPABASE_URL", "https://projeto.supabase.test");
    vi.stubEnv("SUPABASE_ANON_KEY", "chave-publica-de-teste");
    const { token, id } = await novoFormulario();
    const res = await subir(
      pedido(`/api/formulario/x/arquivo`, { method: "POST", ...json({ chave: "projeto", nome: "projeto.pdf", tipo: "application/pdf", tamanho: 12_000_000 }) }),
      p(token)
    );
    const corpo = await res.json();
    expect(corpo.mode).toBe("direct");
    expect(corpo.path).toMatch(new RegExp(`^storage/formularios/${id}/projeto/`));
    vi.unstubAllEnvs();
  });

  it("limita pedidos seguidos do mesmo IP", async () => {
    const { token } = await novoFormulario();
    const mesmoIp = { "x-forwarded-for": "9.9.9.9" };
    for (let i = 0; i < 30; i++) expect((await abrir(pedido(`/api/formulario/x`, { headers: mesmoIp }), p(token))).status).toBe(200);
    expect((await abrir(pedido(`/api/formulario/x`, { headers: mesmoIp }), p(token))).status).toBe(429);
  });

  it("depois que a produção começa, a cliente só lê", async () => {
    const { token, id } = await novoFormulario();
    banco.linhas.get(id)!.pastaId = "pasta-1";
    expect((await abrir(pedido(`/api/formulario/x`), p(token))).status).toBe(200);
    expect((await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta: {} }) }), p(token))).status).toBe(409);
    expect((await mandarArquivo(token, "logo")).status).toBe(409);
  });
});

describe("formulário próprio: envio conferido no servidor (PV-036)", () => {
  beforeEach(() => {
    banco.reset();
    storage.existentes.clear();
    zerarLimites();
    vi.clearAllMocks();
  });

  const mandar = (token: string) => enviar(pedido(`/api/formulario/x/enviar`, { method: "POST" }), p(token));

  it("envia completo e grava o aceite", async () => {
    const { token, id } = await novoFormulario();
    await prontoParaEnviar(token);
    const res = await mandar(token);
    expect(res.status).toBe(200);
    const linha = banco.linhas.get(id)!;
    expect(linha.estado).toBe("enviada");
    expect(linha.aceiteNome).toBe("Quem Assina");
    expect(linha.aceiteEm).toBeInstanceOf(Date);
    expect(JSON.parse(linha.pendencias as string).some((x: { bloqueia: boolean }) => x.bloqueia)).toBe(false);
  });

  it.each([
    ["sem fotos do espaço", "espaco", null],
    ["sem logo", "logo", null],
    ["sem rubrica", "rubrica", null],
    ["sem aceite", null, { termos: false }],
  ])("recusa o envio %s", async (_caso, semArquivo, mudanca) => {
    const { token, id } = await novoFormulario();
    await prontoParaEnviar(token, { ...RESPOSTA_COMPLETA, ...(mudanca ?? {}) });
    if (semArquivo) {
      const linha = banco.linhas.get(id)!;
      const arquivos = JSON.parse(linha.arquivos as string);
      delete arquivos[semArquivo];
      linha.arquivos = JSON.stringify(arquivos);
    }
    const res = await mandar(token);
    expect(res.status).toBe(422);
    expect((await res.json()).bloqueios.length).toBeGreaterThan(0);
    expect(banco.linhas.get(id)!.estado).toBe("rascunho");
  });

  it("não aceita foto anotada que não chegou ao Storage", async () => {
    const { token, id } = await novoFormulario();
    await prontoParaEnviar(token);
    const logo = JSON.parse(banco.linhas.get(id)!.arquivos as string).logo[0].ref;
    storage.existentes.delete(logo);
    expect((await mandar(token)).status).toBe(422);
  });

  it("não aceita referência apontando para fora da área do formulário", async () => {
    const { token, id } = await novoFormulario();
    await prontoParaEnviar(token);
    const linha = banco.linhas.get(id)!;
    const arquivos = JSON.parse(linha.arquivos as string);
    const alheio = "supabase://pasta-visa/storage/logos/outra-cliente.png";
    storage.existentes.add(alheio);
    arquivos.logo = [{ ...arquivos.logo[0], ref: alheio }];
    linha.arquivos = JSON.stringify(arquivos);
    expect((await mandar(token)).status).toBe(422);
  });

  it("em obra, o projeto substitui as fotos", async () => {
    const { token } = await novoFormulario();
    const resposta = { ...RESPOSTA_COMPLETA, cad: { ...RESPOSTA_COMPLETA.cad, func: "obra" } };
    await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta }) }), p(token));
    await mandarArquivo(token, "logo");
    await mandarArquivo(token, "rubrica", "image/png", "r.png");
    const semProjeto = await mandar(token);
    expect((await semProjeto.json()).bloqueios).toEqual(["Falta o projeto arquitetônico ou 3D."]);
    await mandarArquivo(token, "projeto", "application/pdf", "projeto.pdf");
    expect((await mandar(token)).status).toBe(200);
  });

});

describe("CPF da compra e trava depois do envio (LGPD)", () => {
  // CPF de exemplo, válido pelos dígitos verificadores; não é de ninguém do projeto.
  const CPF = "529.982.247-25";
  const CPF_DIGITOS = "52998224725";
  const RESPOSTA_COM_CPF = { ...RESPOSTA_COMPLETA, cad: { ...RESPOSTA_COMPLETA.cad, cpfConfere: "sim" } };

  beforeEach(() => {
    banco.reset();
    storage.existentes.clear();
    zerarLimites();
    vi.stubEnv("PLANNER_SIGNING_SECRET", "segredo-so-dos-testes");
  });

  async function comCpf(cpf: string | null = CPF) {
    const res = await criar(pedido("/api/formularios", { method: "POST", ...json({ nome: "Cliente", email: "c@exemplo.test", versao: "Digital", cpf }) }));
    const corpo = await res.json();
    return { res, corpo, id: corpo.id as string, token: corpo.link ? (corpo.link as string).split("/formulario/")[1] : "" };
  }
  const mandar = (token: string) => enviar(pedido(`/api/formulario/x/enviar`, { method: "POST" }), p(token));
  const pedirLiberacao = (token: string, cpf: unknown) => liberar(pedido(`/api/formulario/x/liberar`, { method: "POST", ...json({ cpf }) }), p(token));
  const salvarAlgo = (token: string) =>
    salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta: { ...RESPOSTA_COM_CPF, adicionais: "corrigido" } }) }), p(token));

  /** Simula que o envio foi há mais de 24 h: aí editar pede o CPF. */
  const passar24h = (id: string) => {
    banco.linhas.get(id)!.enviadoEm = new Date(Date.now() - 25 * 60 * 60 * 1000);
  };

  async function enviado({ recente = false } = {}) {
    const f = await comCpf();
    await prontoParaEnviar(f.token, RESPOSTA_COM_CPF);
    expect((await mandar(f.token)).status).toBe(200);
    if (!recente) passar24h(f.id);
    return f;
  }

  it("nas 24 h depois do envio, editar não pede CPF; depois, pede", async () => {
    const { token, id } = await enviado({ recente: true });
    const vista = await (await abrir(pedido(`/api/formulario/x`), p(token))).json();
    const livreAte = new Date(vista.liberacao.livreAte).getTime();
    expect(livreAte - Date.now()).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect((await salvarAlgo(token)).status).toBe(409);
    const res = await pedirLiberacao(token, undefined);
    expect(res.status).toBe(200);
    expect((await res.json()).estado).toBe("rascunho");
    expect(banco.linhas.get(id)!.liberarErros).toBe(0);
    expect((await salvarAlgo(token)).status).toBe(200);
    expect((await mandar(token)).status).toBe(200);

    passar24h(id);
    const depois = await (await abrir(pedido(`/api/formulario/x`), p(token))).json();
    expect(depois.liberacao.livreAte).toBeNull();
    expect((await pedirLiberacao(token, undefined)).status).toBe(403);
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
  });

  it("o CPF vira máscara e HMAC: o número não fica no banco nem sai na resposta", async () => {
    const { res, corpo, id, token } = await comCpf();
    expect(res.status).toBe(201);
    const linha = banco.linhas.get(id)!;
    expect(linha.compraCpfMascara).toBe("***.***.*47-**");
    expect(linha.compraCpfHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(linha)).not.toContain(CPF_DIGITOS);
    expect(JSON.stringify(linha)).not.toContain(CPF);
    expect(JSON.stringify(corpo)).not.toMatch(/982|cpf/i);

    const vista = await (await abrir(pedido(`/api/formulario/x`), p(token))).json();
    expect(vista.compra.cpf).toBe("***.***.*47-**");
    expect(vista.compra).not.toHaveProperty("email");
    const texto = JSON.stringify(vista);
    expect(texto).not.toContain(linha.compraCpfHash as string);
    expect(texto).not.toContain(linha.compraCpfCifrado as string);
    expect(texto).not.toContain(CPF_DIGITOS);
    expect(texto).not.toContain("c@exemplo.test");
  });

  it("recusa CPF inválido na criação do link e não cria nada", async () => {
    for (const ruim of ["123.456.789-00", "111.111.111-11", "5299822472"]) {
      const { res } = await comCpf(ruim);
      expect(res.status).toBe(400);
    }
    expect(banco.linhas.size).toBe(0);
  });

  it("com CPF na compra, a cliente precisa conferir; dizer que está errado avisa a Ester", () => {
    const pend = (cpfConfere: string) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, cad: { ...RESPOSTA_COMPLETA.cad, cpfConfere } }, {}, { temCpf: true });
    expect(pend("").filter((x) => x.bloqueia).map((x) => x.texto)).toContain("Falta conferir o CPF da compra.");
    expect(pend("nao").some((x) => x.interno && /CPF da compra não é dela/.test(x.texto))).toBe(true);
    expect(pend("nao").some((x) => x.bloqueia && /CPF/.test(x.texto))).toBe(false);
    expect(calcularPendencias(RESPOSTA_COMPLETA, {}, {}).some((x) => /CPF/.test(x.texto))).toBe(false);
  });

  it("depois de enviado, só o link não muda nada: salvar, subir e apagar arquivo ficam trancados", async () => {
    const { token, id } = await enviado();
    const antes = { ...banco.linhas.get(id)! };
    for (const res of [
      await salvarAlgo(token),
      await mandarArquivo(token, "espaco"),
      await apagarArquivo(pedido(`/api/formulario/x/arquivo`, { method: "DELETE", ...json({ chave: "espaco", indice: 0, nome: "foto.jpg" }) }), p(token)),
    ]) {
      expect(res.status).toBe(409);
      expect((await res.json()).enviado).toBe(true);
    }
    const depois = banco.linhas.get(id)!;
    expect(depois.estado).toBe("enviada");
    expect(depois.resposta).toBe(antes.resposta);
    expect(depois.arquivos).toBe(antes.arquivos);
  });

  it("o CPF certo, com ou sem pontuação, libera para corrigir e enviar de novo", async () => {
    const { token, id } = await enviado();
    const res = await pedirLiberacao(token, CPF_DIGITOS);
    expect(res.status).toBe(200);
    expect((await res.json()).estado).toBe("rascunho");
    expect((await salvarAlgo(token)).status).toBe(200);
    expect(banco.linhas.get(id)!.aceiteNome).toBe("Quem Assina");
    expect((await mandar(token)).status).toBe(200);
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
    passar24h(id);
    expect((await pedirLiberacao(token, CPF)).status).toBe(200);
  });

  it("5 erros travam por 24 h, até com o CPF certo; só um link novo da Ester zera", async () => {
    const { token, id } = await enviado();
    for (let i = 1; i <= 4; i++) {
      const res = await pedirLiberacao(token, i % 2 ? "111.444.777-35" : "não é cpf");
      expect(res.status).toBe(403);
      expect((await res.json()).restantes).toBe(5 - i);
    }
    expect((await pedirLiberacao(token, "111.444.777-35")).status).toBe(429);
    expect((await pedirLiberacao(token, CPF)).status).toBe(429);
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
    const bloqueado = banco.linhas.get(id)!.liberarBloqueadoAte as Date;
    expect(bloqueado.getTime() - Date.now()).toBeGreaterThan(23 * 60 * 60 * 1000);

    const novo = (await (await novoLink(pedido(`/api/formularios/${id}/link`, { method: "POST" }), { params: { id } })).json()).link.split("/formulario/")[1];
    expect((await pedirLiberacao(novo, CPF)).status).toBe(200);
  });

  it("sem CPF na compra, só a Ester libera", async () => {
    const { token, id } = await comCpf(null);
    await prontoParaEnviar(token);
    expect((await mandar(token)).status).toBe(200);
    passar24h(id);
    const res = await pedirLiberacao(token, CPF);
    expect(res.status).toBe(409);
    expect((await res.json()).semCpf).toBe(true);
  });

  it("formulário em produção não libera, nem com o CPF certo", async () => {
    const { token, id } = await enviado();
    banco.linhas.get(id)!.pastaId = "pasta-1";
    expect((await pedirLiberacao(token, CPF)).status).toBe(409);
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
  });

  it("20 CPFs errados em paralelo não furam o limite: no máximo 5 são conferidos", async () => {
    const { token, id } = await enviado();
    const respostas = await Promise.all([
      ...Array.from({ length: 20 }, () => pedirLiberacao(token, "111.444.777-35")),
      pedirLiberacao(token, CPF),
    ]);
    const conferidos = respostas.filter((r) => r.status === 403 || r.status === 200).length;
    expect(conferidos).toBeLessThanOrEqual(5);
    expect(Number(banco.linhas.get(id)!.liberarErros)).toBeLessThanOrEqual(5);
    if (!respostas.some((r) => r.status === 200)) expect(banco.linhas.get(id)!.estado).toBe("enviada");
  });

  it("depois de enviado, a tela não mostra mais a máscara do CPF e reenviar sem liberar é recusado", async () => {
    const { token, id } = await enviado();
    const aceite = banco.linhas.get(id)!.aceiteEm;
    const vista = await (await abrir(pedido(`/api/formulario/x`), p(token))).json();
    expect(vista.compra.cpf).toBeNull();
    const res = await mandar(token);
    expect(res.status).toBe(409);
    expect((await res.json()).enviado).toBe(true);
    expect(banco.linhas.get(id)!.aceiteEm).toEqual(aceite);
  });

  it("a Ester libera pela rota interna, com troca de CPF; quem não é administradora não passa", async () => {
    const { token, id } = await enviado();
    const interno = (corpo: unknown) =>
      liberarInterno(pedido(`/api/formularios/${id}/liberar`, { method: "POST", ...json(corpo) }), { params: { id } });
    admin.negar = true;
    try {
      expect((await interno({})).status).toBe(403);
      expect((await criar(pedido("/api/formularios", { method: "POST", ...json({ nome: "X", email: "x@exemplo.test" }) }))).status).toBe(403);
    } finally {
      admin.negar = false;
    }
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
    expect((await interno({ cpf: 52998224725 })).status).toBe(400);
    const res = await interno({ cpf: "111.444.777-35" });
    expect(res.status).toBe(200);
    expect(JSON.stringify(await res.json())).not.toMatch(/111|444|777/);
    const linha = banco.linhas.get(id)!;
    expect(linha.estado).toBe("rascunho");
    expect(linha.compraCpfMascara).toBe("***.***.*77-**");
    expect(JSON.stringify(linha)).not.toContain("11144477735");
    expect((await mandar(token)).status).toBe(200);
    passar24h(id);
    expect((await pedirLiberacao(token, CPF)).status).toBe(403);
    expect((await pedirLiberacao(token, "11144477735")).status).toBe(200);
    linha.pastaId = "pasta-1";
    expect((await interno({})).status).toBe(409);
  });

  it("o CPF inteiro, para a etiqueta, só sai pela rota de administradora", async () => {
    const { id } = await comCpf();
    const linha = banco.linhas.get(id)!;
    expect(linha.compraCpfCifrado).toMatch(/^v1\./);
    expect(linha.compraCpfCifrado).not.toContain(CPF_DIGITOS);
    const ler = () => lerCpf(pedido(`/api/formularios/${id}/cpf`), { params: { id } });
    admin.negar = true;
    try {
      expect((await ler()).status).toBe(403);
    } finally {
      admin.negar = false;
    }
    const res = await ler();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect((await res.json()).cpf).toBe(CPF);

    await liberarInterno(pedido(`/api/formularios/${id}/liberar`, { method: "POST", ...json({ cpf: "111.444.777-35" }) }), { params: { id } });
    expect((await (await ler()).json()).cpf).toBe("111.444.777-35");

    const { id: semCpf } = await comCpf(null);
    expect((await lerCpf(pedido(`/api/formularios/${semCpf}/cpf`), { params: { id: semCpf } })).status).toBe(404);
  });

  it("tela interna: lista sem respostas, formulário inteiro sem CPF nem caminho do Storage, arquivo pela posição", async () => {
    const { id, token } = await enviado();
    const linha = banco.linhas.get(id)!;
    admin.negar = true;
    try {
      expect((await listar()).status).toBe(403);
      expect((await abrirInterno(pedido(`/api/formularios/${id}`), { params: { id } })).status).toBe(403);
      expect((await abrirArquivo(pedido(`/api/formularios/${id}/arquivo?chave=logo&i=0`), { params: { id } })).status).toBe(403);
    } finally {
      admin.negar = false;
    }

    const lista = await (await listar()).json();
    expect(lista.formularios).toHaveLength(1);
    expect(lista.formularios[0]).toMatchObject({ id, nome: "Cliente", situacao: "Enviado" });
    expect(JSON.stringify(lista)).not.toMatch(/Limpeza de pele|Profissional/);

    const res = await abrirInterno(pedido(`/api/formularios/${id}`), { params: { id } });
    expect(res.headers.get("cache-control")).toContain("no-store");
    const f = await res.json();
    expect(f.cpfMascara).toBe("***.***.*47-**");
    const cadastro = f.secoes.find((x: { titulo: string }) => x.titulo === "Cadastro");
    expect(cadastro.linhas).toContainEqual(["Versão da pasta", "Pasta digital"]);
    expect(cadastro.linhas).toContainEqual(["CPF da compra confere?", "Sim"]);
    expect(f.secoes.find((x: { titulo: string }) => x.titulo === "Serviços").linhas[0][0]).toBe("Limpeza de pele");
    expect(f.arquivos.map((g: { titulo: string }) => g.titulo)).toEqual(expect.arrayContaining(["Fotos do espaço", "Logo", "Assinatura"]));
    const texto = JSON.stringify(f);
    for (const segredo of [CPF_DIGITOS, CPF, linha.compraCpfHash, linha.compraCpfCifrado, "supabase://", token]) expect(texto).not.toContain(segredo as string);

    const arq = await abrirArquivo(pedido(`/api/formularios/${id}/arquivo?chave=logo&i=0`), { params: { id } });
    expect(arq.status).toBe(200);
    expect(arq.headers.get("content-type")).toBe("image/jpeg");
    expect(arq.headers.get("x-content-type-options")).toBe("nosniff");
    expect(arq.headers.get("content-disposition")).toMatch(/^inline/);
    for (const ruim of ["chave=logo&i=9", "chave=logo&i=-1", "chave=../x&i=0", "chave=logo&i=0.5", "i=0"]) {
      expect((await abrirArquivo(pedido(`/api/formularios/${id}/arquivo?${ruim}`), { params: { id } })).status).toBe(404);
    }
  });

  it("arquivo que o navegador poderia rodar (SVG, Word) baixa em vez de abrir", async () => {
    const { id, token } = await comCpf();
    expect((await mandarArquivo(token, "logo", "image/svg+xml", "logo.svg")).status).toBe(200);
    const arq = await abrirArquivo(pedido(`/api/formularios/${id}/arquivo?chave=logo&i=0`), { params: { id } });
    expect(arq.headers.get("content-type")).toBe("application/octet-stream");
    expect(arq.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(arq.headers.get("content-security-policy")).toContain("sandbox");
  });

  it("trocar só o CPF não libera o formulário enviado", async () => {
    const { id } = await enviado();
    const interno = (corpo: unknown) =>
      liberarInterno(pedido(`/api/formularios/${id}/liberar`, { method: "POST", ...json(corpo) }), { params: { id } });
    expect((await interno({ soCpf: true })).status).toBe(400);
    expect((await interno({ cpf: "111.444.777-35", soCpf: true })).status).toBe(200);
    expect(banco.linhas.get(id)!.estado).toBe("enviada");
    expect(banco.linhas.get(id)!.compraCpfMascara).toBe("***.***.*77-**");
  });

  it("CPF que não é texto é recusado na criação do link", async () => {
    const { res } = await comCpf(52998224725 as unknown as string);
    expect(res.status).toBe(400);
    expect(banco.linhas.size).toBe(0);
  });
});

describe("lib/formulario/cpf", () => {
  it("valida, mascara e confere em tempo constante, sem o segredo não funciona", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("529.982.247-26")).toBe(false);
    expect(cpfValido("000.000.000-00")).toBe(false);
    expect(cpfValido(52998224725)).toBe(false);
    expect(mascararCpf("52998224725")).toBe("***.***.*47-**");
    const h = hashCpf("529.982.247-25", "a");
    expect(h).toBe(hashCpf("52998224725", "a"));
    expect(h).not.toBe(hashCpf("52998224725", "b"));
    expect(cpfConfere("52998224725", h, "a")).toBe(true);
    expect(cpfConfere("52998224725", h, "b")).toBe(false);
    expect(cpfConfere("5299822472", h, "a")).toBe(false);
    expect(cpfConfere("52998224725", "abc", "a")).toBe(false);
    expect(cpfConfere("52998224725", null, "a")).toBe(false);
    const c1 = cifrarCpf("529.982.247-25", "a");
    expect(c1).not.toBe(cifrarCpf("529.982.247-25", "a"));
    expect(c1).not.toContain("52998224725");
    expect(decifrarCpf(c1, "a")).toBe("52998224725");
    expect(decifrarCpf(c1, "b")).toBeNull();
    const [v, iv, tag, ct] = c1.split(".");
    const trocado = Buffer.from(ct, "base64url");
    trocado[0] ^= 1;
    expect(decifrarCpf([v, iv, tag, trocado.toString("base64url")].join("."), "a")).toBeNull();
    expect(decifrarCpf([v, iv, tag.slice(0, 6), ct].join("."), "a")).toBeNull();
    expect(decifrarCpf("lixo", "a")).toBeNull();
    expect(decifrarCpf(null, "a")).toBeNull();
    vi.stubEnv("PLANNER_SIGNING_SECRET", "");
    expect(() => hashCpf("52998224725")).toThrow(/PLANNER_SIGNING_SECRET/);
    vi.unstubAllEnvs();
  });
});

describe("pendências do formulário", () => {
  it("fotos do espaço num campo só; rascunho antigo com fotos por ambiente também vale", () => {
    const travas = (arquivos: Record<string, unknown[]>) =>
      calcularPendencias(RESPOSTA_COMPLETA, arquivos as never).filter((x) => x.bloqueia).map((x) => x.texto);
    expect(travas({})).toContain("Faltam as fotos do espaço.");
    expect(travas({ espaco: [{}] })).not.toContain("Faltam as fotos do espaço.");
    expect(travas({ salas: [{}] })).not.toContain("Faltam as fotos do espaço.");
  });

  it("furos de 03/12: aparelhos, logo, Receita e equipe", () => {
    const textos = (mudanca: Record<string, unknown>, arquivos: Record<string, unknown[]> = {}) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, ...mudanca }, arquivos as never);
    const t = (m: Record<string, unknown>, a?: Record<string, unknown[]>) => textos(m, a).map((x) => x.texto);
    expect(t({ semAparelhos: false })).toContain("Falta cadastrar os aparelhos ou marcar que não usa.");
    expect(t({ semAparelhos: true })).not.toContain("Falta cadastrar os aparelhos ou marcar que não usa.");
    expect(textos({}).find((x) => x.texto.startsWith("Falta a logo"))?.bloqueia).toBe(true);
    expect(textos({ semLogo: true }).find((x) => x.texto.includes("ainda não tem logo"))).toMatchObject({ bloqueia: false, interno: true });
    expect(t({ cad: { ...RESPOSTA_COMPLETA.cad, confere: "", rf: { razao: "X", situacao: "BAIXADA" } } })).toEqual(
      expect.arrayContaining(["Aviso interno: CNPJ com situação baixada na Receita Federal.", "Falta confirmar os dados da Receita Federal."])
    );
    expect(t({ papel: "equipe", equipe: [] })).toContain("Falta cadastrar quem atende.");
    expect(t({ papel: "equipe", equipe: [{ nome: "" }] })).toContain("Falta o nome da pessoa 1 da equipe.");
    const interno = textos({ cad: { ...RESPOSTA_COMPLETA.cad, ativ: "Salão/Estúdio de embelezamento" }, servicos: [{ proc: "Toxina botulínica", area: ["Facial"] }] });
    expect(interno.some((x) => x.interno && x.texto.includes("salão de embelezamento"))).toBe(true);
  });

  it("aparelho basta com nome, registro ou foto; alugado pede a empresa", () => {
    const textos = (aparelhos: unknown[], arquivos = {}) => calcularPendencias({ ...RESPOSTA_COMPLETA, aparelhos }, arquivos).map((x) => x.texto);
    const semNada = "Falta o nome, o registro ou a foto do aparelho 1.";
    expect(textos([{ id: "a1" }])).toContain(semNada);
    expect(textos([{ id: "a1", nome: "Laser" }])).not.toContain(semNada);
    expect(textos([{ id: "a1" }], { eta1: [{}] })).not.toContain(semNada);
    expect(textos([{ id: "a1", nome: "Laser", posse: "Alugado" }])).toContain('Falta a empresa que aluga o aparelho "Laser".');
    expect(textos([{ id: "a1", nome: "Laser", posse: "Alugado", nsLoc: true }])).not.toContain('Falta a empresa que aluga o aparelho "Laser".');
    expect(textos([{ id: "a1", nome: "Laser" }])).toContain('Falta escolher em qual serviço você usa o aparelho "Laser".');
  });

  it("aviso de competência é só da Ester e não vai para a tela da cliente", async () => {
    const resposta = {
      ...RESPOSTA_COMPLETA,
      papel: "equipe",
      equipe: [{ nome: "Pessoa", prof: "Esteticista", vinc: "PJ" }],
      servicos: [{ proc: "Toxina botulínica", area: ["Facial"], quem: ["e0"] }],
    };
    const todas = calcularPendencias(resposta, {});
    expect(todas.some((x) => x.interno && /competência/.test(x.texto))).toBe(true);
    expect(todas.map((x) => x.texto)).toContain('Falta o CNPJ da parceira "Pessoa".');

    banco.reset();
    zerarLimites();
    const { token } = await novoFormulario();
    await salvar(pedido(`/api/formulario/x`, { method: "PUT", ...json({ resposta }) }), p(token));
    const vista = await (await abrir(pedido(`/api/formulario/x`), p(token))).json();
    expect(JSON.stringify(vista.pendencias)).not.toMatch(/competência/);
  });

  it("a versão da pasta decide se pede o endereço de entrega", () => {
    const travas = (marcada: string, entrega?: object, daCompra: string | null = null) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, cad: { ...RESPOSTA_COMPLETA.cad, versao: marcada }, entrega }, {}, { versao: daCompra })
        .filter((x) => x.bloqueia)
        .map((x) => x.texto);
    const falta = "Falta o endereço para receber a pasta.";
    expect(travas("")).toContain("Falta escolher a versão da pasta que você comprou.");
    expect(travas("", undefined, "Impressa colorida + digital")).toContain(falta);
    expect(travas("", undefined, "Digital")).not.toContain(falta);
    expect(travas("", undefined, "teste")).toContain("Falta escolher a versão da pasta que você comprou.");
    expect(travas("Impressa colorida + digital")).toContain(falta);
    expect(travas("Impressa em preto e branco + digital", { mesmo: true })).not.toContain(falta);
    expect(travas("Impressa colorida + digital", { endereco: "Rua A, 10, Centro, Niterói, RJ, 24000-000" })).not.toContain(falta);
    expect(travas("Pasta digital", undefined, "Impressa colorida + digital")).not.toContain(falta);
  });

  it("profissão \"Outra\" pede qual é", () => {
    const travas = (eu: object) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, eu: { nome: "Profissional", ...eu } }, {}).filter((x) => x.bloqueia).map((x) => x.texto);
    expect(travas({ prof: "Outra" })).toContain("Falta escrever qual é a sua profissão.");
    expect(travas({ prof: "Outra", profOutra: "Podóloga" }).some((t) => t.includes("profissão"))).toBe(false);
  });

  it("termo vago pede quais procedimentos; laser de luz pulsada e vapor de ozônio passam", () => {
    const travas = (proc: string) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, servicos: [{ proc, area: ["Facial"] }] }, {}).filter((x) => x.bloqueia).map((x) => x.texto);
    const pede = "é muito geral. Escreva quais procedimentos você faz, um em cada serviço.";
    for (const vago of ["Injetáveis", "Injetáveis faciais", "harmonização facial", "Laser", "peeling facial", "Procedimentos estéticos"]) {
      expect(travas(vago)).toContain(`"${vago}" ${pede}`);
    }
    for (const ok of ["Laser de luz pulsada", "Vapor de ozônio", "Harmonização glútea", "toxina botulínica"]) {
      expect(travas(ok).some((t) => t.includes("muito geral"))).toBe(false);
    }
    expect(travas("Toxina, preenchimento etc")).toContain('"Toxina, preenchimento etc" é muito geral. Cadastre um serviço por vez.');
  });

  it("tudo o que falta trava o envio, e \"Não tenho essa informação\" libera com aviso para a Ester", () => {
    const travas = (m: Record<string, unknown>) =>
      calcularPendencias({ ...RESPOSTA_COMPLETA, ...m }, {}).filter((x) => x.bloqueia).map((x) => x.texto);
    expect(travas({ terc: [] })).toEqual(expect.arrayContaining(["Falta a empresa de dedetização.", "Falta a empresa de limpeza da caixa d'água."]));
    expect(travas({ terc: [{ serv: "Dedetização", nome: "Mata Bicho" }, { serv: "Limpeza da caixa d'água", ns: true }] })).toContain(
      "Falta o CNPJ da empresa de dedetização."
    );
    expect(travas({ terc: [{ serv: "Dedetização", nome: "Mata Bicho", cnpj: "11.111.111/1111-12" }, { serv: "Limpeza da caixa d'água", ns: true }] })).toContain(
      "Confira o CNPJ da empresa de dedetização. Esse número não existe."
    );
    expect(travas({ est: { ...RESPOSTA_COMPLETA.est, nsColeta: false } })).toContain("Falta o nome da empresa da coleta de resíduos.");
    expect(travas({ cad: { ...RESPOSTA_COMPLETA.cad, horario: "" } })).toContain("Falta o horário de funcionamento.");
    expect(travas({ autoriza: "" })).toContain("Falta responder à autorização de uso institucional.");
    const equipe = (p: Record<string, unknown>) => travas({ papel: "equipe", equipe: [{ nome: "Ana", vinc: "PJ", prof: "Enfermeira", ...p }], servicos: [{ proc: "Limpeza de pele", quem: ["e0"] }] });
    expect(equipe({})).toEqual(expect.arrayContaining(['Falta o CNPJ da parceira "Ana".', 'Falta o número e a UF do COREN de "Ana".']));
    expect(equipe({ nsCnpj: true, nsNum: true }).filter((t) => t.includes("Ana"))).toEqual([]);
    const todas = calcularPendencias({ ...RESPOSTA_COMPLETA }, {});
    expect(todas.filter((x) => x.interno).map((x) => x.texto)).toEqual(
      expect.arrayContaining(["Aviso interno: a cliente não tem a empresa de dedetização.", "Aviso interno: a cliente não tem a empresa da coleta de resíduos."])
    );
    expect(todas.filter((x) => x.bloqueia).every((x) => typeof x.etapa === "number")).toBe(true);
  });
});

describe("trava de área do Storage (PV-026) para o formulário", () => {
  it("recusa apagar arquivo fora de storage/formularios", async () => {
    const real = await vi.importActual<typeof import("@/lib/file-storage")>("@/lib/file-storage");
    await expect(real.deleteFormularioFile("supabase://pasta-visa/storage/output/doc.docx")).rejects.toThrow(/fora/);
    await expect(real.deleteFormularioFile("storage/logos/logo.png")).rejects.toThrow(/fora/);
    expect(apagarDeVerdade).toBeDefined();
  });
});
