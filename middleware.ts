import { NextRequest, NextResponse } from "next/server";
import { isAdminOnlyPath, isAuthConfigured, isPublicPath } from "./lib/auth/authorization";
import { resolveRequestSession } from "./lib/auth/middleware-session";

function unauthorized(req: NextRequest, sessionResponse?: NextResponse) {
  let response: NextResponse;
  if (req.nextUrl.pathname.startsWith("/api/")) {
    response = NextResponse.json({ error: "Authentication required" }, { status: 401 });
  } else {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
    response = NextResponse.redirect(loginUrl);
  }

  sessionResponse?.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

// Desde 16/11/2026 o app atende em pastavisa.treinavisa.com.br; o endereço da
// Vercel só redireciona. O cron fica de fora: a Vercel o chama pelo endereço dela.
const DOMINIO_ANTIGO = "pastavisa.vercel.app";
const DOMINIO = "pastavisa.treinavisa.com.br";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (req.nextUrl.hostname === DOMINIO_ANTIGO && !path.startsWith("/api/cron/")) {
    return NextResponse.redirect(`https://${DOMINIO}${path}${req.nextUrl.search}`, 308);
  }
  if (isPublicPath(path)) {
    const response = NextResponse.next();
    if (path === "/planner" || path.startsWith("/planner/") || path.startsWith("/api/planejamento-comercial/")) {
      response.headers.set("Cache-Control", "no-store");
    }
    return response;
  }

  if (!isAuthConfigured()) {
    if (req.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Application authentication is not configured" }, { status: 503 });
    }
    return new NextResponse("Aplicacao temporariamente indisponivel.", { status: 503 });
  }

  // Supabase Auth ou Keycloak, conforme AUTH_PROVIDER; daqui para baixo é igual.
  const { response, user } = await resolveRequestSession(req);
  if (!user) return unauthorized(req, response);

  const role = user.role;
  if (!role || (isAdminOnlyPath(path) && role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico).*)"],
};
