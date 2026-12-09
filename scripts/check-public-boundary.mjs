#!/usr/bin/env node
/**
 * Auditoria da fronteira pública do PastaVISA (PV-012).
 *
 * O planner é a única parte do produto que responde sem login, e as regras que o
 * mantêm seguro são invisíveis no diff: quem acrescenta uma rota ao `isPublicPath`
 * abre a aplicação para a internet sem que nenhum teste de unidade reclame. Este
 * script existe para que essa abertura seja sempre um ato deliberado — a lista
 * abaixo tem de ser editada junto, e o commit passa a mostrar a decisão.
 *
 * Roda sem servidor e sem segredo. Uso: `npm run check:public-boundary`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
let failures = 0;

function ok(message) {
  console.log(`OK   ${message}`);
}

function fail(message, detail) {
  console.error(`FAIL ${message}`);
  if (detail) console.error(`     ${detail}`);
  failures += 1;
}

function note(message) {
  console.log(`--   ${message}`);
}

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function walk(dir, filter) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full, { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(rel, filter);
    return entry.isFile() && filter(entry.name) ? [rel] : [];
  });
}

const isSource = (name) => /\.(ts|tsx|mjs|js|jsx)$/.test(name);

/* ------------------------------------------------------------------ *
 * 1. Superfície pública declarada
 * ------------------------------------------------------------------ */

// Toda entrada aqui responde sem sessão. Acrescentar uma linha é decidir expor
// aquele caminho à internet; o script falha até que a decisão esteja escrita.
const PUBLIC_SURFACE = [
  "/login",
  "/api/auth",
  "/api/health",
  "/planner",
  "/api/planejamento-comercial/analisar",
  "/api/planejamento-comercial/pdf",
  // O cron da Vercel chama sem sessão; cada rota confere o CRON_SECRET.
  "/api/cron",
  // Outros sistemas (app Formulários) chamam sem sessão; cada rota confere a chave
  // Bearer antes de tudo. Conferido por checkIntegracao abaixo.
  "/api/integracao",
  // Formulário da cliente (PV-036): token no caminho, limite de pedidos em cada
  // rota. Conferido em detalhe por checkFormularioPublico abaixo.
  "/api/formulario",
  // Tela do formulário (PV-037): só carrega o que /api/formulario devolve.
  "/formulario",
];

// Caminhos que exigem papel `admin`. Tirar um daqui rebaixa a proteção para
// "qualquer pessoa logada", que inclui o operador.
const ADMIN_SURFACE = ["/templates", "/legislacoes", "/api/templates", "/api/legislacoes", "/api/formularios"];

function checkPublicSurface() {
  const source = read("lib/auth/authorization.ts");
  const start = source.indexOf("export function isPublicPath");
  const body = source.slice(start, source.indexOf("\n}", start));
  const declared = [...body.matchAll(/"([^"]+)"/g)].map((match) => match[1]);

  const extra = declared.filter((entry) => !PUBLIC_SURFACE.includes(entry));
  const missing = PUBLIC_SURFACE.filter((entry) => !declared.includes(entry));

  if (extra.length) {
    fail(
      "isPublicPath expõe caminho que a fronteira não declara",
      `${extra.join(", ")} — se a exposição é intencional, acrescente em PUBLIC_SURFACE neste script.`
    );
  }
  if (missing.length) {
    fail(
      "a fronteira declara caminho público que isPublicPath não tem mais",
      `${missing.join(", ")} — remova de PUBLIC_SURFACE se a rota deixou de existir.`
    );
  }
  if (!extra.length && !missing.length) {
    ok(`superfície pública inalterada (${PUBLIC_SURFACE.length} caminhos)`);
  }

  const adminMatch = source.match(/const ADMIN_PREFIXES = \[([^\]]*)\]/);
  const admin = adminMatch ? [...adminMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
  if (admin.join("|") === ADMIN_SURFACE.join("|")) ok("prefixos de admin inalterados");
  else
    fail(
      "ADMIN_PREFIXES mudou",
      `esperado ${ADMIN_SURFACE.join(", ")}; encontrado ${admin.join(", ") || "(nada)"}`
    );
}

/* ------------------------------------------------------------------ *
 * 2. O planner público não persiste nada
 * ------------------------------------------------------------------ */

function checkNoPersistence() {
  const files = [
    ...walk("app/api/planejamento-comercial", isSource),
    ...walk("lib/commercial-planner", isSource),
  ];
  const writes = [];
  for (const file of files) {
    const source = read(file);
    for (const match of source.matchAll(/prisma\.(\w+)\.(\w+)/g)) {
      // Regra 9 do handoff: o planner não persiste texto, planejamento, PDF,
      // lead ou dado pessoal. Leitura do catálogo é o único acesso permitido.
      if (!["findMany", "findUnique", "findFirst", "count"].includes(match[2])) {
        writes.push(`${file}: ${match[0]}`);
      }
    }
  }
  if (writes.length) fail("o planner público escreve no banco", writes.join("; "));
  else ok(`nenhuma escrita no banco em ${files.length} arquivos do planner`);
}

/* ------------------------------------------------------------------ *
 * 3. As rotas públicas só registram log pela via segura
 * ------------------------------------------------------------------ */

function checkSafeLogging() {
  const offenders = [];
  for (const file of walk("app/api/planejamento-comercial", isSource)) {
    // `logPlannerRequest` publica identificador, duração, status e quantidades.
    // Um `console.*` solto ao lado dele é o caminho por onde o texto do cliente
    // vazaria para o log da Vercel.
    if (/\bconsole\.\w+\(/.test(read(file))) offenders.push(file);
  }
  if (offenders.length) fail("rota pública com console.* fora do log seguro", offenders.join(", "));
  else ok("rotas públicas registram log somente por logPlannerRequest");
}

/* ------------------------------------------------------------------ *
 * 3b. Formulário da cliente (PV-036)
 * ------------------------------------------------------------------ */

// Exceção deliberada às regras 7 a 9 do handoff: o formulário é público e
// guarda a resposta da cliente. Em troca, cada rota pública só alcança a linha
// do próprio token, só escreve na tabela do formulário, não lista nada, passa
// pelo limite de pedidos e só registra log pela via segura.
const FORMULARIO_ROTAS = "app/api/formulario";
const FORMULARIO_LIB = "lib/formulario";
const FORMULARIO_ACOES = { "route.ts": ["GET", "PUT"], "arquivo/route.ts": ["POST", "DELETE"], "enviar/route.ts": ["POST"], "aparelhos/route.ts": ["GET"], "liberar/route.ts": ["POST"] };

/* ------------------------------------------------------------------ *
 * 3c. Integração com outros sistemas: chave antes de tudo
 * ------------------------------------------------------------------ */

function checkIntegracao() {
  const problemas = [];
  for (const file of walk("app/api/integracao", (name) => name === "route.ts")) {
    const source = read(file);
    const handlers = source.split(/export async function /).slice(1);
    if (!handlers.length) problemas.push(`${file}: sem handler`);
    for (const corpo of handlers) {
      const nome = corpo.match(/^\w+/)?.[0];
      const primeira = corpo.split(/\r?\n/).slice(1).find((l) => l.trim());
      if (!/conferirChaveIntegracao\(req, "[A-Z_]+"\)/.test(primeira || "")) {
        problemas.push(`${file} ${nome}: a primeira linha não confere a chave`);
      }
    }
  }
  if (problemas.length) fail("rota de integração sem chave", problemas.join("; "));
  else ok("rotas de integração conferem a chave antes de tudo");
}

function checkFormularioPublico() {
  const rotas = walk(FORMULARIO_ROTAS, (name) => name === "route.ts");
  const esperadas = Object.keys(FORMULARIO_ACOES).map((rel) => path.join(FORMULARIO_ROTAS, "[token]", rel));
  const problemas = [];

  const extras = rotas.filter((file) => !esperadas.includes(file));
  if (extras.length) problemas.push(`rota pública não declarada: ${extras.join(", ")}`);

  for (const [rel, metodos] of Object.entries(FORMULARIO_ACOES)) {
    const file = path.join(FORMULARIO_ROTAS, "[token]", rel);
    if (!fs.existsSync(path.join(root, file))) {
      problemas.push(`${file} não existe`);
      continue;
    }
    const source = read(file);
    const exportados = [...source.matchAll(/export async function (\w+)/g)].map((m) => m[1]);
    const estranhos = exportados.filter((m) => !metodos.includes(m));
    if (estranhos.length) problemas.push(`${file}: método ${estranhos.join(", ")} não previsto`);
    const handlers = source.split(/export async function /).slice(1);
    handlers.forEach((corpo) => {
      const nome = corpo.match(/^\w+/)?.[0];
      if (!/limitar\(req, "/.test(corpo)) problemas.push(`${file} ${nome}: sem limite de pedidos`);
      if (!/formularioPorToken\(params\.token\)/.test(corpo)) problemas.push(`${file} ${nome}: não confere o token`);
    });
  }

  for (const file of [...rotas, ...walk(FORMULARIO_LIB, isSource)]) {
    const source = read(file);
    for (const match of source.matchAll(/prisma\.(\w+)\.(\w+)/g)) {
      if (match[1] !== "formularioCliente") problemas.push(`${file}: acessa ${match[0]}`);
      if (/^(findMany|groupBy|aggregate|count|deleteMany|delete|create|createMany|upsert)$/.test(match[2])) {
        problemas.push(`${file}: ${match[0]} (lista, conta, cria ou apaga)`);
      }
    }
    if (/\bconsole\.\w+\(/.test(source) &&!file.endsWith(path.join("formulario", "acesso.ts"))) {
      problemas.push(`${file}: console.* fora de logFormulario`);
    }
  }

  if (problemas.length) fail("formulário público fora da regra do PV-036", problemas.join("; "));
  else ok(`formulário público: ${rotas.length} rotas com token e limite, só a tabela do formulário`);
}

/* ------------------------------------------------------------------ *
 * 4. Vocabulário da interface pública (regra 8 do handoff)
 * ------------------------------------------------------------------ */

const FORBIDDEN_UI = [
  [/\bintelig[eê]ncia artificial\b/i, "inteligência artificial"],
  [/\bmodelo de linguagem\b/i, "modelo de linguagem"],
  [/\btemplates?\b/i, "template"],
  [/\bprompts?\b/i, "prompt"],
  [/(^|[^A-Za-z])IA([^A-Za-z]|$)/, "IA"],
];

function checkPublicVocabulary() {
  const files = [
    ...walk("app/(public)", isSource),
    ...walk("components/commercial-planner", isSource),
    // Textos que o formulário devolve para a cliente (pendências e erros).
    ...walk(FORMULARIO_ROTAS, isSource),
    ...walk(FORMULARIO_LIB, isSource),
    ...walk("app/(formulario)", isSource),
    ...walk("components/formulario", isSource),
  ];
  const offenders = [];
  for (const file of files) {
    const source = read(file);
    for (const [pattern, label] of FORBIDDEN_UI) {
      if (pattern.test(source)) offenders.push(`${file}: ${label}`);
    }
  }
  if (offenders.length) fail("vocabulário proibido na interface pública", offenders.join("; "));
  else ok(`vocabulário da interface pública limpo em ${files.length} arquivos`);
}

/* ------------------------------------------------------------------ *
 * 5. Nome de variável pública que carrega cara de segredo
 * ------------------------------------------------------------------ */

const SECRET_SHAPED = /NEXT_PUBLIC_\w*(SERVICE_ROLE|SECRET|PASSWORD|PRIVATE|ANTHROPIC|DATABASE|ACCESS_KEY)\w*/;

// Os próprios auditores citam o nome proibido para poder recusá-lo. São a única
// exceção legítima, e ficam nomeados um a um para que a lista não vire escape.
const AUDIT_SCRIPTS = ["check-deploy-readiness.js", "check-public-boundary.mjs"];

function checkPublicEnvNames() {
  const files = [
    ...walk("app", isSource),
    ...walk("components", isSource),
    ...walk("lib", isSource),
    ...walk("scripts", isSource),
    ...walk("tests", isSource),
    ".env.example",
  ];
  const offenders = [];
  for (const file of files) {
    if (AUDIT_SCRIPTS.includes(path.basename(file))) continue;
    const match = read(file).match(SECRET_SHAPED);
    if (match) offenders.push(`${file}: ${match[0]}`);
  }
  if (offenders.length) fail("variável NEXT_PUBLIC_ com nome de segredo", offenders.join("; "));
  else ok("nenhuma variável NEXT_PUBLIC_ com nome de segredo");
}

/* ------------------------------------------------------------------ *
 * 6. Bundle entregue ao navegador
 * ------------------------------------------------------------------ */

// Marcadores do que nunca pode ser servido ao navegador. Cada um é o formato
// literal do segredo, não o nome da variável: é assim que ele apareceria se
// tivesse sido embutido por engano.
const BUNDLE_MARKERS = [
  [/sk-ant-[A-Za-z0-9-]{8}/, "chave da Anthropic"],
  [/postgres(?:ql)?:\/\/[^\s"']+/, "connection string do Postgres"],
  [/sb_secret_[A-Za-z0-9_-]{8}/, "chave secreta do Supabase"],
  [/GK[0-9a-f]{24}/, "chave de acesso do Garage"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "chave privada"],
];

// JWT literal dentro do bundle. A chave service role do Supabase é um JWT cujo
// payload diz `"role":"service_role"` — procurar a palavra solta não serve, ela
// aparece em comentário de documentação do próprio SDK.
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.([A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;

function jwtDeServiceRole(conteudo) {
  for (const match of conteudo.matchAll(JWT)) {
    let payload;
    try {
      payload = Buffer.from(match[1], "base64url").toString("utf8");
    } catch {
      continue;
    }
    if (/"role"\s*:\s*"service_role"/.test(payload)) return true;
  }
  return false;
}

function checkClientBundle() {
  const chunks = walk(path.join(".next", "static"), (name) => name.endsWith(".js"));
  if (!chunks.length) {
    note("bundle do cliente não auditado: rode `npm run build` antes para conferir .next/static");
    return;
  }
  // `next dev` sobrescreve `.next` com bundles de desenvolvimento — não
  // minificados e cheios de comentário do SDK. Auditar isso não diz nada sobre o
  // que produção serve, e dá alarme falso.
  if (fs.existsSync(path.join(root, ".next", "static", "development"))) {
    note("bundle em .next é de desenvolvimento; rode `npm run build` para auditar o que produção serve");
    return;
  }

  const offenders = [];
  for (const chunk of chunks) {
    const source = read(chunk);
    for (const [pattern, label] of BUNDLE_MARKERS) {
      if (pattern.test(source)) offenders.push(`${chunk}: ${label}`);
    }
    if (jwtDeServiceRole(source)) offenders.push(`${chunk}: chave service role do Supabase`);
  }
  if (offenders.length) fail("segredo embutido no bundle do cliente", offenders.join("; "));
  else ok(`bundle do cliente limpo em ${chunks.length} arquivos`);
}

checkPublicSurface();
checkNoPersistence();
checkSafeLogging();
checkFormularioPublico();
checkIntegracao();
checkPublicVocabulary();
checkPublicEnvNames();
checkClientBundle();

if (failures) {
  console.error(`\n${failures} verificacao(oes) de fronteira falharam.`);
  process.exit(1);
}
console.log("\nFronteira publica integra.");
