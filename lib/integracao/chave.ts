import crypto from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Confere a chave de outro sistema em `Authorization: Bearer` (só servidor a
 * servidor). Compara os sha256 em tempo constante; sem a variável configurada,
 * a rota fica fechada. Devolve a resposta de erro, ou null se a chave confere.
 */
export function conferirChaveIntegracao(req: Request, variavel: string): NextResponse | null {
  const esperada = process.env[variavel]?.trim();
  if (!esperada) return NextResponse.json({ error: "Integração não configurada." }, { status: 503 });
  const recebida = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const a = crypto.createHash("sha256").update(recebida).digest();
  const b = crypto.createHash("sha256").update(esperada).digest();
  if (!recebida || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Chave inválida." }, { status: 401 });
  }
  return null;
}
