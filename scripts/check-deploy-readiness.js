const fs = require("fs");
const path = require("path");

const root = process.cwd();

function ok(message) {
  console.log(`OK  ${message}`);
}

function warn(message) {
  console.warn(`WARN ${message}`);
}

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
}

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function checkPackage() {
  const pkg = JSON.parse(read("package.json"));
  if (pkg.scripts?.postinstall?.includes("prisma")) ok("postinstall gera o Prisma Client");
  else fail("adicione postinstall com prisma generate");

  for (const script of ["backup:local", "migrate:local-to-supabase", "migrate:storage-to-supabase"]) {
    if (pkg.scripts?.[script]) ok(`script ${script} existe`);
    else fail(`script ${script} ausente`);
  }

  for (const dependency of [
    "@supabase/ssr",
    "@supabase/supabase-js",
    "@aws-sdk/client-s3",
    "@aws-sdk/s3-request-presigner",
    "jose",
    "@prisma/adapter-pg",
    "pg",
  ]) {
    if (pkg.dependencies?.[dependency]) ok(`dependencia ${dependency} existe`);
    else fail(`dependencia ${dependency} ausente`);
  }
}

function checkGitignore() {
  const gitignore = read(".gitignore");
  for (const pattern of ["/backups/", ".env", "/prisma/dev.db", "/storage/output/", "/storage/uploads/", "/storage/logos/"]) {
    if (gitignore.includes(pattern)) ok(`.gitignore protege ${pattern}`);
    else fail(`.gitignore nao protege ${pattern}`);
  }
}

function routeFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...routeFiles(full));
    if (entry.isFile() && entry.name === "route.ts") files.push(full);
  }
  return files;
}

function checkRoutes() {
  const files = routeFiles(path.join(root, "app", "api"));
  for (const file of files) {
    const rel = path.relative(root, file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");
    if (content.includes('runtime = "nodejs"')) ok(`${rel} usa runtime nodejs`);
    else warn(`${rel} sem runtime nodejs explicito`);

    if (content.includes('dynamic = "force-dynamic"')) ok(`${rel} e dinamica`);
    else warn(`${rel} sem dynamic force-dynamic`);
  }
}

function checkEnvExample() {
  const env = read(".env.example");
  for (const key of [
    "ANTHROPIC_API_KEY",
    "PLANNER_SIGNING_SECRET",
    "DATABASE_URL",
    "FILE_STORAGE_DRIVER",
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_STORAGE_BUCKET",
    "AUTH_PROVIDER",
    "S3_ENDPOINT",
    "S3_BUCKET",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_ACCESS_KEY",
    "OIDC_ISSUER",
    "OIDC_CLIENT_ID",
    "OIDC_CLIENT_SECRET",
    "APP_URL",
    "SESSION_SECRET",
  ]) {
    if (env.includes(key)) ok(`.env.example contem ${key}`);
    else fail(`.env.example nao contem ${key}`);
  }
}

function checkPublicPlanner() {
  for (const file of [
    "app/api/planejamento-comercial/analisar/route.ts",
    "app/api/planejamento-comercial/pdf/route.ts",
    "app/(public)/planner/page.tsx",
    "lib/commercial-planner/pricing.ts",
    "lib/commercial-planner/signed-plan.ts",
    "lib/commercial-planner/safe-logging.ts",
    "lib/commercial-planner/withdrawal.ts",
    "lib/commercial-planner/render-pdf.ts",
    "lib/commercial-planner/naming.ts",
    "lib/commercial-planner/baseline.ts",
    "lib/commercial-planner/references.ts",
    "public/brand/treinavisa-logo-print.png",
    "public/brand/fonts/Sora-Medium.ttf",
    "public/brand/fonts/Sora-SemiBold.ttf",
    "public/brand/fonts/SourceSans3-Regular.ttf",
    "public/brand/fonts/SourceSans3-SemiBold.ttf",
    "scripts/planner-firewall-rules.json",
  ]) {
    if (fs.existsSync(path.join(root, file))) ok(`${file} existe`);
    else fail(`${file} ausente`);
  }

  const route = read("app/api/planejamento-comercial/analisar/route.ts");
  const pdfRoute = read("app/api/planejamento-comercial/pdf/route.ts");
  const validation = read("lib/commercial-planner/validation.ts");
  for (const [nome, fonte] of [
    ["analise", route],
    ["PDF", pdfRoute],
  ]) {
    if (
      fonte.includes('"Cache-Control": "no-store"') &&
      fonte.includes("export async function POST") &&
      !/export async function (GET|PUT|PATCH|DELETE)/.test(fonte)
    ) {
      ok(`rota publica de ${nome} desabilita cache e aceita somente POST`);
    } else {
      fail(`rota publica de ${nome} deve usar no-store e aceitar somente POST`);
    }

    if (!/@\/lib\/(prisma|file-storage|supabase)/.test(fonte) && !/service.?role/i.test(fonte)) {
      ok(`fronteira publica de ${nome} nao importa persistencia nem service role`);
    } else {
      fail(`fronteira publica de ${nome} nao pode importar Prisma, Storage, Supabase ou service role`);
    }
  }

  if (
    validation.includes("12 * 1024") &&
    validation.includes("8 * 1024") &&
    validation.includes("MAX_PLANNER_PDF_BODY_BYTES") &&
    pdfRoute.includes("MAX_PLANNER_PDF_BODY_BYTES")
  ) {
    ok("limites de 12 KB, 8 KB e do corpo do PDF continuam definidos");
  } else {
    fail("os limites de payload do planner sumiram");
  }

  if (
    pdfRoute.includes("calculatePlannerPrice") &&
    pdfRoute.includes("verifyPlan") &&
    pdfRoute.includes("applyWithdrawal") &&
    !/preco\s*[:=]\s*record\.preco/.test(pdfRoute)
  ) {
    ok("PDF recalcula preco no servidor a partir do token e da retirada");
  } else {
    fail("PDF deve validar o token e recalcular preco no servidor");
  }

  const plan = read("lib/commercial-planner/plan.ts");
  const output = read("lib/commercial-planner/output.ts");
  if (plan.includes("buildBaselineDocuments") && output.includes("officialDocument") && output.includes("procedureDocumentName")) {
    ok("plano traz a base obrigatoria e a saida usa o nome oficial do documento");
  } else {
    fail("plano deve incluir a base obrigatoria e a saida deve nomear pelo documento oficial");
  }

  // Só os arquivos que carregam texto lido pelo cliente. output.ts fica de fora de
  // proposito: os termos aparecem la dentro do filtro que existe para barra-los.
  const publicSources = [
    read("lib/commercial-planner/references.ts"),
    read("lib/commercial-planner/baseline.ts"),
    read("lib/commercial-planner/naming.ts"),
    read("components/commercial-planner/ReviewStep.tsx"),
    read("components/commercial-planner/FormatStep.tsx"),
    read("components/commercial-planner/CommercialPlanner.tsx"),
    read("app/(public)/planner/page.tsx"),
  ].join("\n");
  const vazamentos = [/\btemplate\b/i, /intelig[eê]ncia artificial/i, /\bser[aá]o? gerad/i, /banco de dados/i].filter((termo) =>
    termo.test(publicSources)
  );
  if (vazamentos.length === 0) {
    ok("texto publico do planner nao cita mecanismo interno");
  } else {
    fail(`texto publico do planner cita mecanismo interno: ${vazamentos.map(String).join(", ")}`);
  }

  const nextConfig = read("next.config.mjs");
  if (
    nextConfig.includes("outputFileTracingIncludes") &&
    nextConfig.includes("/api/planejamento-comercial/pdf") &&
    nextConfig.includes("public/brand/fonts/*.ttf")
  ) {
    ok("logo e fontes da marca entram no pacote da rota de PDF");
  } else {
    fail("next.config deve incluir logo e fontes da marca no tracing da rota de PDF");
  }

  const authorization = read("lib/auth/authorization.ts");
  if (
    authorization.includes('pathname === "/api/planejamento-comercial/analisar"') &&
    authorization.includes('pathname === "/api/planejamento-comercial/pdf"') &&
    !authorization.includes('matchesPrefix(pathname, "/api/planejamento-comercial")') &&
    !authorization.includes('matchesPrefix(pathname, "/api/planner")')
  ) {
    ok("middleware libera somente as APIs publicas previstas do planner");
  } else {
    fail("middleware deve liberar somente analisar e PDF, sem prefixo amplo de API");
  }

  const firewall = JSON.parse(read("scripts/planner-firewall-rules.json"));
  const expectedPaths = [
    "/api/planejamento-comercial/analisar",
    "/api/planejamento-comercial/pdf",
  ];
  const validFirewall =
    Array.isArray(firewall.rules) &&
    firewall.rules.length === 1 &&
    JSON.stringify(firewall.rules[0].paths) === JSON.stringify(expectedPaths) &&
    firewall.rules[0].requests === 10 &&
    firewall.rules[0].method === "POST" &&
    firewall.rules[0].windowSeconds === 300 &&
    firewall.rules[0].key === "ip" &&
    firewall.rules[0].action === "rate_limit" &&
    firewall.rules[0].status === 429;
  if (validFirewall) ok("especificacao WAF Hobby limita analise e PDF por IP em uma regra");
  else fail("especificacao WAF do planner esta incompleta");

  const readiness = read("lib/env-readiness.ts");
  if (readiness.includes('name: "planner-signing"') && readiness.includes('hasEnv("PLANNER_SIGNING_SECRET")')) {
    ok("readiness exige assinatura HMAC do planner");
  } else {
    fail("readiness deve exigir PLANNER_SIGNING_SECRET");
  }
}

function checkAuthentication() {
  for (const file of [
    "lib/supabase/browser.ts",
    "lib/supabase/server.ts",
    "lib/supabase/middleware.ts",
    "lib/auth/authorization.ts",
    "lib/auth/provider.ts",
    "lib/auth/middleware-session.ts",
    "lib/auth/session.ts",
    "lib/auth/oidc.ts",
  ]) {
    if (fs.existsSync(path.join(root, file))) ok(`${file} existe`);
    else fail(`${file} ausente`);
  }

  if (!fs.existsSync(path.join(root, "lib/session-auth.ts"))) ok("sessao temporaria removida");
  else fail("remova lib/session-auth.ts");

  const middleware = read("middleware.ts");
  // A sessão vem do provedor ativo (AUTH_PROVIDER): Supabase Auth (updateSession) ou Keycloak.
  const sessao = read("lib/auth/middleware-session.ts");
  if (
    middleware.includes("resolveRequestSession") &&
    middleware.includes("isAdminOnlyPath") &&
    sessao.includes("updateSession") &&
    sessao.includes("readSession")
  ) {
    ok("middleware valida a sessao do provedor ativo e RBAC");
  } else {
    fail("middleware deve validar a sessao (Supabase Auth ou Keycloak) e RBAC");
  }

  for (const file of routeFiles(path.join(root, "app", "api"))) {
    const content = fs.readFileSync(file, "utf8");
    if (!content.includes("export async function DELETE")) continue;
    const rel = path.relative(root, file).replace(/\\/g, "/");
    if (content.includes("requireAdmin")) ok(`${rel} protege DELETE no handler`);
    else fail(`${rel} deve proteger DELETE no handler`);
  }

  const loginSources = [read("app/(public)/login/page.tsx"), read("app/api/auth/login/route.ts")].join("\n");
  if (!/sign\s?up/i.test(loginSources)) ok("cadastro publico ausente");
  else fail("login interno nao pode oferecer cadastro");
}

function checkSupabaseStorageDriver() {
  // A interface fica em lib/file-storage.ts; a escolha do driver e cada driver, em lib/arquivos/.
  const storage = ["lib/file-storage.ts", "lib/arquivos/refs.ts", "lib/arquivos/supabase-driver.ts"].map(read).join("\n");
  const uploadSignRoute = read("app/api/uploads/sign/route.ts");
  const envReadiness = read("lib/env-readiness.ts");
  const supportsSupabase =
    storage.includes('configured === "supabase"') &&
    storage.includes("supabaseStorage") &&
    storage.includes("createSignedStorageUpload") &&
    storage.includes("supabase.storage.from");
  if (supportsSupabase) ok("storage suporta Supabase");
  else fail("storage nao suporta Supabase");

  if (storage.includes("SUPABASE_SERVICE_ROLE_KEY") && !storage.includes("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY")) {
    ok("service role nao usa prefixo publico");
  } else {
    fail("service role deve ficar apenas no servidor");
  }

  if (
    uploadSignRoute.includes("Uploads grandes exigem Supabase Storage em producao") &&
    uploadSignRoute.includes("process.env.VERCEL")
  ) {
    ok("upload grande nao cai em multipart na Vercel");
  } else {
    fail("upload grande em producao deve exigir Supabase Storage antes de chamar /api/extrair");
  }

  if (envReadiness.includes("Storage local nao atende uploads grandes em producao")) {
    ok("health/readiness acusa storage local em producao");
  } else {
    fail("readiness deve reprovar storage local em producao");
  }
}

checkPackage();
checkGitignore();
checkRoutes();
checkEnvExample();
checkSupabaseStorageDriver();
checkAuthentication();
checkPublicPlanner();

if (process.exitCode) {
  console.error("Readiness check encontrou problemas.");
} else {
  console.log("Readiness check concluido sem falhas.");
}
