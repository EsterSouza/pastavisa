import { afterEach, describe, expect, it, vi } from "vitest";
import { clientRoles, isOidcConfigured, roleFromRoles } from "@/lib/auth/oidc";
import { authProvider } from "@/lib/auth/provider";

afterEach(() => vi.unstubAllEnvs());

describe("escolha do provedor de login por env", () => {
  it("sem a env é supabase (produção de hoje)", () => {
    vi.stubEnv("AUTH_PROVIDER", "");
    expect(authProvider()).toBe("supabase");
  });

  it("AUTH_PROVIDER=supabase é supabase", () => {
    vi.stubEnv("AUTH_PROVIDER", "supabase");
    expect(authProvider()).toBe("supabase");
  });

  it("AUTH_PROVIDER=keycloak é keycloak", () => {
    vi.stubEnv("AUTH_PROVIDER", " Keycloak ");
    expect(authProvider()).toBe("keycloak");
  });

  it("valor desconhecido não troca o provedor", () => {
    vi.stubEnv("AUTH_PROVIDER", "oidc");
    expect(authProvider()).toBe("supabase");
  });

  it("as envs do Keycloak sozinhas não trocam o provedor", () => {
    vi.stubEnv("AUTH_PROVIDER", "");
    vi.stubEnv("OIDC_ISSUER", "https://login.example.test/realms/treinavisa");
    vi.stubEnv("OIDC_CLIENT_ID", "pastavisa");
    vi.stubEnv("OIDC_CLIENT_SECRET", "segredo-de-teste");
    vi.stubEnv("APP_URL", "https://pastavisa.example.test");
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    expect(isOidcConfigured()).toBe(true);
    expect(authProvider()).toBe("supabase");
  });
});

describe("papel vindo do Keycloak", () => {
  const access = {
    realm_access: { roles: ["admin", "offline_access"] },
    resource_access: {
      pastavisa: { roles: ["operador", "outro"] },
      formularios: { roles: ["admin"] },
      account: { roles: ["manage-account"] },
    },
  };

  it("lê só os papéis do client pastavisa, não os do realm nem os de outro client", () => {
    expect(clientRoles(access, "pastavisa")).toEqual(["operador", "outro"]);
    expect(clientRoles(access, "inexistente")).toEqual([]);
    expect(clientRoles({}, "pastavisa")).toEqual([]);
    expect(clientRoles({ resource_access: { pastavisa: { roles: "admin" } } }, "pastavisa")).toEqual([]);
  });

  it("mapeia para os papéis do app: admin, operador ou nenhum", () => {
    expect(roleFromRoles(["admin"])).toBe("admin");
    expect(roleFromRoles(["operador"])).toBe("operador");
    expect(roleFromRoles(["operador", "admin"])).toBe("admin");
    expect(roleFromRoles(["outro", "operador"])).toBe("operador");
    expect(roleFromRoles(["Admin", "administrador", "offline_access"])).toBeNull();
    expect(roleFromRoles([])).toBeNull();
    expect(roleFromRoles(clientRoles(access, "pastavisa"))).toBe("operador");
  });

  it("isOidcConfigured exige todas as envs e segredo de sessão de 32+", () => {
    vi.stubEnv("OIDC_ISSUER", "https://login.example.test/realms/treinavisa");
    vi.stubEnv("OIDC_CLIENT_ID", "pastavisa");
    vi.stubEnv("OIDC_CLIENT_SECRET", "segredo-de-teste");
    vi.stubEnv("APP_URL", "https://pastavisa.example.test");
    vi.stubEnv("SESSION_SECRET", "curto");
    expect(isOidcConfigured()).toBe(false);
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    expect(isOidcConfigured()).toBe(true);
    vi.stubEnv("APP_URL", "");
    expect(isOidcConfigured()).toBe(false);
  });
});
