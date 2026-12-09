import { NextRequest, NextResponse } from "next/server";
import { getUserRole } from "@/lib/auth/authorization";
import { safeNextPath } from "@/lib/auth/next-path";
import { authorizationUrl, isOidcConfigured, randomToken } from "@/lib/auth/oidc";
import { authProvider } from "@/lib/auth/provider";
import { OIDC_FLOW_COOKIE, cookieOptions, signFlow } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Keycloak: começa o login, mandando para o Keycloak com state e PKCE guardados
 * num cookie de 10 min. No Supabase o login é o POST abaixo, e GET não existe.
 */
export async function GET(req: NextRequest) {
  if (authProvider() !== "keycloak") {
    return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (!isOidcConfigured()) {
    return NextResponse.json({ error: "Authentication unavailable" }, { status: 503 });
  }

  const next = safeNextPath(req.nextUrl.searchParams.get("next"));
  const state = randomToken();
  const verifier = randomToken(48);

  const response = NextResponse.redirect(await authorizationUrl(state, verifier));
  response.cookies.set(OIDC_FLOW_COOKIE, await signFlow({ state, verifier, next }), cookieOptions(10 * 60));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/** Supabase Auth: e-mail e senha no próprio app. */
export async function POST(req: NextRequest) {
  if (authProvider() === "keycloak") {
    // Com o Keycloak não há senha no app: quem chamar recebe para onde ir.
    return NextResponse.json({ error: "Use o login pelo Keycloak", login: "/api/auth/login" }, { status: 410 });
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Credenciais invalidas" }, { status: 401 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return NextResponse.json({ error: "Credenciais invalidas" }, { status: 401 });
    }

    const role = getUserRole(data.user);
    if (!role) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(
      { ok: true, role },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Authentication unavailable" }, { status: 503 });
  }
}
