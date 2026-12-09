import { NextRequest, NextResponse } from "next/server";
import { isOidcConfigured, logoutUrl } from "@/lib/auth/oidc";
import { authProvider } from "@/lib/auth/provider";
import { ID_TOKEN_COOKIE, OIDC_FLOW_COOKIE, SESSION_COOKIE } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function signOut(response: NextResponse) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // A missing or expired session is already logged out from the app's perspective.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function clearKeycloakSession(response: NextResponse) {
  for (const name of [SESSION_COOKIE, ID_TOKEN_COOKIE, OIDC_FLOW_COOKIE]) response.cookies.delete(name);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/** Sai também da sessão do Keycloak; senão o próximo "Entrar" volta logado. */
function keycloakDestination(req: Request, idToken?: string): string {
  if (!isOidcConfigured()) return new URL("/login", req.url).toString();
  return logoutUrl(idToken);
}

export async function POST(req: NextRequest) {
  if (authProvider() === "keycloak") {
    return clearKeycloakSession(
      NextResponse.json({ ok: true, logoutUrl: keycloakDestination(req, req.cookies.get(ID_TOKEN_COOKIE)?.value) })
    );
  }
  return signOut(NextResponse.json({ ok: true }));
}

export async function GET(req: NextRequest) {
  if (authProvider() === "keycloak") {
    return clearKeycloakSession(
      NextResponse.redirect(keycloakDestination(req, req.cookies.get(ID_TOKEN_COOKIE)?.value))
    );
  }
  return signOut(NextResponse.redirect(new URL("/login", req.url)));
}
