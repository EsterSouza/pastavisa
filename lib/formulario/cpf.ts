/**
 * CPF de quem comprou a Pasta Personalizada (03/12/2026, pedido da Ester, com
 * cuidado de LGPD).
 *
 * O CPF chega com a compra e nunca é gravado. O banco guarda duas coisas:
 * - a máscara "***.***.*89-**", para a cliente conferir sem o número aparecer
 *   na tela (o link pode ser repassado). Auditoria de 03/12: a máscara do governo
 *   ("***.456.789-**") mostra 6 dos 9 dígitos e, com os verificadores, deixa só
 *   mil CPFs possíveis; esta mostra 2 e deixa dez milhões;
 * - um HMAC-SHA256 com chave secreta do servidor, para conferir o CPF que ela
 *   digita ao pedir para corrigir o formulário já enviado. Sem a chave, quem
 *   copiar a tabela não consegue testar os CPFs possíveis.
 *
 * A chave sai do `PLANNER_SIGNING_SECRET` por HKDF, com rótulo próprio: é outra
 * chave, mas sem uma variável nova na Vercel. Trocar esse segredo invalida a
 * conferência dos links já gerados (a Ester gera outro link com o CPF).
 */

import crypto from "node:crypto";

const ROTULO = "pastavisa:formulario:cpf:v1";

export const soDigitos = (v: unknown) => (typeof v === "string" ? v.replace(/\D/g, "") : "");

/** Confere os dois dígitos verificadores; recusa sequência repetida (111.111.111-11). */
export function cpfValido(valor: unknown): boolean {
  const d = soDigitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (ate: number) => {
    let soma = 0;
    for (let i = 0; i < ate; i++) soma += Number(d[i]) * (ate + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

/** "***.***.*89-**": só dois dígitos, o bastante para a cliente reconhecer o dela. */
export function mascararCpf(valor: unknown): string {
  const d = soDigitos(valor);
  if (d.length !== 11) throw new Error("CPF incompleto");
  return `***.***.*${d.slice(7, 9)}-**`;
}

function chave(segredo = process.env.PLANNER_SIGNING_SECRET?.trim()): Buffer {
  if (!segredo) throw new Error("PLANNER_SIGNING_SECRET não configurado.");
  return Buffer.from(crypto.hkdfSync("sha256", segredo, Buffer.alloc(0), ROTULO, 32));
}

export function hashCpf(valor: unknown, segredo?: string): string {
  const d = soDigitos(valor);
  if (d.length !== 11) throw new Error("CPF incompleto");
  return crypto.createHmac("sha256", chave(segredo)).update(d).digest("hex");
}

/** Compara em tempo constante. CPF mal formado nunca confere. */
export function cpfConfere(digitado: unknown, hashGuardado: string | null | undefined, segredo?: string): boolean {
  if (!hashGuardado || !cpfValido(digitado)) return false;
  const a = Buffer.from(hashCpf(digitado, segredo), "hex");
  const b = Buffer.from(hashGuardado, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** O que a compra grava: máscara e HMAC. O número em si fica só na memória deste pedido. */
export function cpfDaCompra(valor: unknown): { compraCpfHash: string; compraCpfMascara: string } {
  return { compraCpfHash: hashCpf(valor), compraCpfMascara: mascararCpf(valor) };
}
