import { storageDriver } from "./file-storage";
import { isOidcConfigured } from "./auth/oidc";
import { authProvider } from "./auth/provider";

export interface ReadinessCheck {
  name: string;
  ok: boolean;
  message: string;
}

function hasEnv(name: string): boolean {
  return !!process.env[name]?.trim();
}

function hasSupabaseStorageEnv(): boolean {
  return (
    (hasEnv("SUPABASE_URL") || hasEnv("NEXT_PUBLIC_SUPABASE_URL")) &&
    hasEnv("SUPABASE_SERVICE_ROLE_KEY")
  );
}

function hasS3StorageEnv(): boolean {
  return hasEnv("S3_ENDPOINT") && hasEnv("S3_ACCESS_KEY_ID") && hasEnv("S3_SECRET_ACCESS_KEY");
}

function hasSupabaseAuthEnv(): boolean {
  return (
    (hasEnv("NEXT_PUBLIC_SUPABASE_URL") || hasEnv("SUPABASE_URL")) &&
    (hasEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ||
      hasEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") ||
      hasEnv("SUPABASE_ANON_KEY"))
  );
}

function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || !!process.env.VERCEL;
}

export function getReadinessChecks(): ReadinessCheck[] {
  const driver = storageDriver();
  const keycloak = authProvider() === "keycloak";
  const checks: ReadinessCheck[] = [
    {
      name: "anthropic",
      ok: hasEnv("ANTHROPIC_API_KEY"),
      message: "ANTHROPIC_API_KEY configurada",
    },
    {
      name: "database",
      ok: hasEnv("DATABASE_URL") || process.env.NODE_ENV !== "production",
      message: hasEnv("DATABASE_URL") && process.env.DATABASE_URL?.startsWith("postgres")
        ? "Banco Supabase/Postgres configurado"
        : "Usando banco local; configure DATABASE_URL do Supabase para producao",
    },
    {
      name: "storage",
      ok:
        (driver === "supabase" && hasSupabaseStorageEnv()) ||
        (driver === "s3" && hasS3StorageEnv()) ||
        (driver === "local" && !isProductionRuntime()),
      message: driver === "supabase"
        ? "Supabase Storage configurado"
        : driver === "s3"
        ? "Storage S3 configurado (S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY)"
        : isProductionRuntime()
        ? "Storage local nao atende uploads grandes em producao; configure Supabase Storage"
        : "Usando storage local; configure FILE_STORAGE_DRIVER=supabase para producao",
    },
    {
      name: "authentication",
      ok: keycloak ? isOidcConfigured() : hasSupabaseAuthEnv(),
      message: keycloak
        ? "Login pelo Keycloak configurado (OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, APP_URL, SESSION_SECRET)"
        : "Supabase Auth configurado com chave publicavel ou anon legada",
    },
    {
      name: "planner-signing",
      ok: hasEnv("PLANNER_SIGNING_SECRET"),
      message: "Assinatura temporaria do planner publico configurada",
    },
  ];

  return checks;
}

export function getReadinessSummary() {
  const checks = getReadinessChecks();
  return {
    ok: checks.every((check) => check.ok),
    checks,
  };
}
