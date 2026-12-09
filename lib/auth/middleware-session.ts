import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { sessionUserFromSupabase, type SessionUser } from "./authorization";
import { authProvider } from "./provider";
import { SESSION_COOKIE, readSession } from "./session";

/**
 * A sessão do pedido no middleware, no provedor ativo.
 * - supabase: renova os cookies do Supabase Auth e confirma o usuário (como sempre foi);
 * - keycloak: lê o cookie de sessão assinado pelo app (nada a renovar).
 */
export async function resolveRequestSession(
  request: NextRequest
): Promise<{ response: NextResponse; user: SessionUser | null }> {
  if (authProvider() === "keycloak") {
    const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
    return {
      response: NextResponse.next({ request }),
      user: session ? { id: session.sub, email: session.email, name: session.name, role: session.role } : null,
    };
  }

  const { response, user } = await updateSession(request);
  return { response, user: user ? sessionUserFromSupabase(user) : null };
}
