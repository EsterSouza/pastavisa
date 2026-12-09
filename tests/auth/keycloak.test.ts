import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  updateSession: vi.fn(),
  getUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  cookie: { value: undefined as string | undefined },
}));

// Com o Keycloak ativo, nada do Supabase pode ser chamado: os dublês provam isso.
vi.mock("@/lib/supabase/middleware", () => ({ updateSession: mocks.updateSession }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mocks.getUser, signInWithPassword: mocks.signInWithPassword, signOut: mocks.signOut },
  })),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (mocks.cookie.value ? { value: mocks.cookie.value } : undefined) }),
}));

import { GET as callback } from "@/app/api/auth/callback/route";
import { GET as loginGet, POST as loginPost } from "@/app/api/auth/login/route";
import { GET as logoutGet } from "@/app/api/auth/logout/route";
import { getSessionUser, requireAdmin, requireRole } from "@/lib/auth/authorization";
import { OIDC_FLOW_COOKIE, SESSION_COOKIE, readFlow, readSession, signSession } from "@/lib/auth/session";
import { middleware } from "@/middleware";

const ID = "6f1c7a0e-0000-4000-8000-000000000001";

function request(path: string, cookies: Record<string, string> = {}) {
  const req = new NextRequest(`https://pastavisa.example.test${path}`);
  Object.entries(cookies).forEach(([name, value]) => req.cookies.set(name, value));
  return req;
}

function keycloak() {
  vi.stubEnv("AUTH_PROVIDER", "keycloak");
  vi.stubEnv("OIDC_ISSUER", "https://login.example.test/realms/treinavisa");
  vi.stubEnv("OIDC_CLIENT_ID", "pastavisa");
  vi.stubEnv("OIDC_CLIENT_SECRET", "segredo-de-teste");
  vi.stubEnv("APP_URL", "https://pastavisa.example.test");
  vi.stubEnv("SESSION_SECRET", "segredo-de-sessao-de-teste-com-32+");
}

beforeEach(() => {
  mocks.cookie.value = undefined;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("AUTH_PROVIDER=keycloak", () => {
  beforeEach(keycloak);

  it("a sessão do app guarda id, papel e e-mail, e não aceita cookie adulterado", async () => {
    const token = await signSession({ sub: ID, role: "operador", email: "qa@example.test" });
    expect(await readSession(token)).toEqual({ sub: ID, role: "operador", email: "qa@example.test", name: undefined });
    expect(await readSession(`${token}x`)).toBeNull();
    expect(await readSession(undefined)).toBeNull();

    vi.stubEnv("SESSION_SECRET", "outro-segredo-de-sessao-de-teste-32+");
    expect(await readSession(token)).toBeNull();
  });

  it("middleware: sem sessão, 401 na API e login na página, sem consultar o Supabase", async () => {
    expect((await middleware(request("/api/pastas"))).status).toBe(401);
    const pagina = await middleware(request("/pasta/123?tab=documentos"));
    expect(pagina.status).toBe(307);
    expect(pagina.headers.get("location")).toContain("/login?next=%2Fpasta%2F123%3Ftab%3Ddocumentos");
    expect(mocks.updateSession).not.toHaveBeenCalled();
  });

  it("middleware: operador entra nas pastas e leva 403 na administração; admin entra", async () => {
    const operador = { [SESSION_COOKIE]: await signSession({ sub: ID, role: "operador" }) };
    const admin = { [SESSION_COOKIE]: await signSession({ sub: ID, role: "admin" }) };
    expect((await middleware(request("/api/pastas/123/uploads-corrigidos", operador))).status).toBe(200);
    expect((await middleware(request("/api/templates", operador))).status).toBe(403);
    expect((await middleware(request("/api/templates", admin))).status).toBe(200);
    expect(mocks.updateSession).not.toHaveBeenCalled();
  });

  it("middleware: sem SESSION_SECRET responde 503 em vez de abrir", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    expect((await middleware(request("/api/pastas"))).status).toBe(503);
  });

  it("um cookie de sessão do Supabase não vale como sessão", async () => {
    const response = await middleware(request("/api/pastas", { "sb-projeto-auth-token": "qualquer" }));
    expect(response.status).toBe(401);
  });

  it("requireRole lê a mesma sessão nas rotas", async () => {
    expect((await requireRole())?.status).toBe(401);

    mocks.cookie.value = await signSession({ sub: ID, role: "operador", email: "qa@example.test" });
    expect(await requireRole()).toBeNull();
    expect((await requireAdmin())?.status).toBe(403);
    expect(await getSessionUser()).toEqual({ id: ID, role: "operador", email: "qa@example.test", name: undefined });

    mocks.cookie.value = await signSession({ sub: ID, role: "admin" });
    expect(await requireAdmin()).toBeNull();
    expect(mocks.getUser).not.toHaveBeenCalled();
  });

  it("login: GET manda ao Keycloak com PKCE S256 e guarda o fluxo; POST de senha não existe", async () => {
    const response = await loginGet(request("/api/auth/login?next=%2Fpasta%2F1"));
    expect(response.status).toBe(307);
    const destino = new URL(response.headers.get("location")!);
    expect(destino.origin + destino.pathname).toBe(
      "https://login.example.test/realms/treinavisa/protocol/openid-connect/auth"
    );
    expect(destino.searchParams.get("client_id")).toBe("pastavisa");
    expect(destino.searchParams.get("redirect_uri")).toBe("https://pastavisa.example.test/api/auth/callback");
    expect(destino.searchParams.get("code_challenge_method")).toBe("S256");
    expect(destino.searchParams.get("code_challenge")).toBeTruthy();
    expect(response.headers.get("location")).not.toContain("segredo-de-teste");

    const fluxo = await readFlow(response.cookies.get(OIDC_FLOW_COOKIE)?.value);
    expect(fluxo?.next).toBe("/pasta/1");
    expect(fluxo?.state).toBe(destino.searchParams.get("state"));

    expect((await loginPost(request("/api/auth/login"))).status).toBe(410);
    expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  });

  it("login: o next nunca sai do app", async () => {
    const response = await loginGet(request("/api/auth/login?next=https%3A%2F%2Fevil.example.test"));
    expect((await readFlow(response.cookies.get(OIDC_FLOW_COOKIE)?.value))?.next).toBe("/");
  });

  it("callback: sem fluxo ou com state trocado volta ao login sem abrir sessão", async () => {
    const semFluxo = await callback(request("/api/auth/callback?code=c&state=s"));
    expect(semFluxo.headers.get("location")).toContain("/login?erro=expirado");
    expect(semFluxo.cookies.get(SESSION_COOKIE)?.value).toBeFalsy();

    const login = await loginGet(request("/api/auth/login"));
    const fluxo = login.cookies.get(OIDC_FLOW_COOKIE)!.value;
    const trocado = await callback(request("/api/auth/callback?code=c&state=outro", { [OIDC_FLOW_COOKIE]: fluxo }));
    expect(trocado.headers.get("location")).toContain("/login?erro=expirado");
    expect(trocado.cookies.get(SESSION_COOKIE)?.value).toBeFalsy();
  });

  it("logout: limpa a sessão do app e sai também do Keycloak", async () => {
    const response = await logoutGet(request("/api/auth/logout", { [SESSION_COOKIE]: "x" }));
    expect(response.headers.get("location")).toContain(
      "https://login.example.test/realms/treinavisa/protocol/openid-connect/logout"
    );
    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("");
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});

describe("sem AUTH_PROVIDER (Supabase, como hoje)", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_PROVIDER", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://projeto.supabase.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "chave-publica-de-teste");
  });

  it("as rotas do Keycloak não existem", async () => {
    expect((await loginGet(request("/api/auth/login"))).status).toBe(405);
    expect((await callback(request("/api/auth/callback?code=c&state=s"))).status).toBe(404);
  });

  it("um cookie de sessão do Keycloak não vale: quem decide é o Supabase", async () => {
    vi.stubEnv("SESSION_SECRET", "segredo-de-sessao-de-teste-com-32+");
    const cookie = { [SESSION_COOKIE]: await signSession({ sub: ID, role: "admin" }) };
    mocks.updateSession.mockImplementation(async () => ({ response: (await import("next/server")).NextResponse.next(), user: null }));
    expect((await middleware(request("/api/templates", cookie))).status).toBe(401);
    expect(mocks.updateSession).toHaveBeenCalledOnce();

    mocks.cookie.value = cookie[SESSION_COOKIE];
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new Error("sem sessao") });
    expect((await requireAdmin())?.status).toBe(401);
  });

  it("getSessionUser devolve id, e-mail e papel do Supabase", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: ID, email: "qa@example.test", app_metadata: { role: "admin" }, user_metadata: {} } },
      error: null,
    });
    expect(await getSessionUser()).toEqual({ id: ID, email: "qa@example.test", name: undefined, role: "admin" });
  });
});
