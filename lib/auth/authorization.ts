import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { authProvider } from "./provider";
import { ROLES, type UserRole } from "./roles";
import { SESSION_COOKIE, isSessionConfigured, readSession } from "./session";

export { ROLES, type UserRole };

/**
 * Quem está logado, igual nos dois provedores (AUTH_PROVIDER). O `id` é o mesmo
 * nos dois mundos: os usuários entram no Keycloak com o id que tinham no Supabase.
 * `role` nulo = conta autenticada sem papel do app (só acontece no Supabase; no
 * Keycloak a sessão nem é aberta sem papel).
 */
export interface SessionUser {
  id: string;
  email?: string;
  name?: string;
  role: UserRole | null;
}

// /api/formularios: criar link com CPF, gerar link novo e liberar formulário enviado (auditoria de 03/12).
const ADMIN_PREFIXES = ["/templates", "/legislacoes", "/api/templates", "/api/legislacoes", "/api/formularios"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function getUserRole(user: Pick<User, "app_metadata"> | null | undefined): UserRole | null {
  const role = user?.app_metadata?.role;
  return ROLES.find((allowed) => allowed === role) ?? null;
}

export function isAdminOnlyPath(pathname: string): boolean {
  return ADMIN_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    matchesPrefix(pathname, "/api/auth") ||
    pathname === "/api/health" ||
    // O cron da Vercel chama sem sessão; a rota confere o CRON_SECRET sozinha.
    matchesPrefix(pathname, "/api/cron") ||
    // Outros sistemas (app Formulários) chamam sem sessão; cada rota confere a chave Bearer.
    matchesPrefix(pathname, "/api/integracao") ||
    matchesPrefix(pathname, "/planner") ||
    pathname === "/api/planejamento-comercial/analisar" ||
    pathname === "/api/planejamento-comercial/pdf" ||
    // Formulário da cliente (PV-036): cada rota confere o token e o limite de
    // pedidos. `/api/formularios` (interno, cria o link) continua com login.
    matchesPrefix(pathname, "/api/formulario") ||
    // A tela do formulário (PV-037): só mostra o que a rota acima devolve.
    matchesPrefix(pathname, "/formulario")
  );
}

export function isSupabaseAuthConfigured(): boolean {
  return !!(
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) &&
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY)
  );
}

/** O mínimo para o middleware conferir uma sessão no provedor ativo. */
export function isAuthConfigured(): boolean {
  return authProvider() === "keycloak" ? isSessionConfigured() : isSupabaseAuthConfigured();
}

type SupabaseUser = Pick<User, "app_metadata"> & Partial<Pick<User, "id" | "email" | "user_metadata">>;

export function sessionUserFromSupabase(user: SupabaseUser): SessionUser {
  const name = user.user_metadata?.name ?? user.user_metadata?.full_name;
  return {
    id: user.id ?? "",
    email: user.email || undefined,
    name: typeof name === "string" ? name : undefined,
    role: getUserRole(user),
  };
}

/** Usuário da sessão nas rotas e nos Server Components. Nulo = não autenticado. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (authProvider() === "keycloak") {
    const store = await cookies();
    const session = await readSession(store.get(SESSION_COOKIE)?.value);
    return session ? { id: session.sub, email: session.email, name: session.name, role: session.role } : null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error || !data.user ? null : sessionUserFromSupabase(data.user);
}

export async function requireRole(allowed: readonly UserRole[] = ROLES) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (!user.role || !allowed.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}

export function requireAdmin() {
  return requireRole(["admin"]);
}
