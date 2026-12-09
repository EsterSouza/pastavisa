/**
 * Quem faz o login, escolhido por env:
 *   AUTH_PROVIDER=supabase  Supabase Auth (senha no próprio app). É o padrão:
 *                           sem a env, ou com valor desconhecido, nada muda.
 *   AUTH_PROVIDER=keycloak  Keycloak por OIDC (ver lib/auth/oidc.ts).
 * Sem dependências: roda no middleware (Edge), nas rotas e na página de login.
 */
export type AuthProvider = "supabase" | "keycloak";

export function authProvider(): AuthProvider {
  return (process.env.AUTH_PROVIDER || "").trim().toLowerCase() === "keycloak" ? "keycloak" : "supabase";
}
