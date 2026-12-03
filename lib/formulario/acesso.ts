/**
 * Porta de entrada pública do formulário (PV-036). Decisão de 03/12/2026: o
 * link é protegido só pelo token, longo e aleatório, e vence em 90 dias (a
 * Ester gera outro quando precisar). O banco guarda o SHA-256 do token, nunca
 * o token: quem lê a tabela não consegue montar o link de ninguém.
 */

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const DIAS_VALIDADE_LINK = 90;
/** 32 bytes em base64url dão 43 caracteres. */
const FORMATO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function gerarToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function validadeDoLink(agora = new Date()): Date {
  return new Date(agora.getTime() + DIAS_VALIDADE_LINK * 24 * 60 * 60 * 1000);
}

/**
 * Devolve o formulário do token, ou null para token mal formado, desconhecido
 * ou vencido. Os três casos respondem igual para quem está do lado de fora.
 */
export async function formularioPorToken(token: string) {
  if (!FORMATO_TOKEN.test(token)) return null;
  const formulario = await prisma.formularioCliente.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!formulario || formulario.expiraEm.getTime() <= Date.now()) return null;
  return formulario;
}

export const naoEncontrado = () =>
  NextResponse.json({ error: "Link inválido ou vencido." }, { status: 404, headers: SEM_CACHE });

export const SEM_CACHE = { "Cache-Control": "no-store" };

/* ------------------------------------------------------------------ *
 * Limite de pedidos por IP
 * ------------------------------------------------------------------ */

// Por instância da função: segura rajada e robô de um IP só, sem prometer mais
// do que isso. Um limite global por IP fica para o firewall da Vercel (ver o
// resultado do PV-036 no handoff).
const LIMITES = {
  abrir: { pedidos: 30, janelaMs: 60_000 },
  salvar: { pedidos: 60, janelaMs: 60_000 },
  arquivo: { pedidos: 40, janelaMs: 60_000 },
  enviar: { pedidos: 10, janelaMs: 60_000 },
  // Busca de aparelho enquanto a cliente digita.
  aparelhos: { pedidos: 60, janelaMs: 60_000 },
  // Conferência do CPF para corrigir depois de enviar; o limite que vale é o do formulário (5 erros).
  liberar: { pedidos: 10, janelaMs: 60_000 },
} as const;

export type AcaoFormulario = keyof typeof LIMITES;

const pedidos = new Map<string, number[]>();

function ipDe(req: Request): string {
  const encaminhado = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return encaminhado || req.headers.get("x-real-ip") || "desconhecido";
}

/** Devolve a resposta 429 quando o IP passou do limite da ação; senão null. */
export function limitar(req: Request, acao: AcaoFormulario, agora = Date.now()): NextResponse | null {
  const { pedidos: maximo, janelaMs } = LIMITES[acao];
  const chave = `${acao}:${ipDe(req)}`;
  const recentes = (pedidos.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (recentes.length >= maximo) {
    pedidos.set(chave, recentes);
    return NextResponse.json(
      { error: "Muitas tentativas seguidas. Espere um minuto e tente de novo." },
      { status: 429, headers: { ...SEM_CACHE, "Retry-After": "60" } }
    );
  }
  recentes.push(agora);
  pedidos.set(chave, recentes);
  if (pedidos.size > 5_000) pedidos.clear();
  return null;
}

/** Só para teste: zera o contador entre um caso e outro. */
export function zerarLimites() {
  pedidos.clear();
}

/**
 * Único log das rotas públicas do formulário: rota, status e o id interno.
 * Nunca o token, nunca o conteúdo da resposta nem o nome de arquivo.
 */
export function logFormulario(rota: string, status: number, erro?: unknown, formularioId?: string) {
  const tipo = erro instanceof Error ? erro.name : erro ? typeof erro : undefined;
  console.error(JSON.stringify({ rota: `formulario/${rota}`, status, formularioId, erro: tipo }));
}
