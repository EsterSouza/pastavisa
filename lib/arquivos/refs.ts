/**
 * (A pasta se chama `arquivos`, e não `storage`, porque o `.vercelignore` tira do
 * build da Vercel qualquer pasta chamada `storage/`.)
 *
 * Driver de arquivos e referências gravadas no banco. Sem dependências, para
 * poder ser testado e usado em qualquer lugar.
 *
 * Driver, por env:
 *   FILE_STORAGE_DRIVER=supabase  Supabase Storage (bucket `pasta-visa`).
 *   FILE_STORAGE_DRIVER=s3        S3 da infra (Garage, bucket `pastavisa`).
 *   sem a env                     como sempre foi: `supabase` na Vercel com as
 *                                 envs do Supabase, senão `local` (disco).
 *
 * Referências: `supabase://<bucket>/<chave>` e `s3://<bucket>/<chave>`. As chaves
 * são as mesmas nos dois mundos, então o app lê as duas formas e grava na forma
 * do driver ativo.
 */

export type RemoteStorageDriver = "supabase" | "s3";
export type StorageDriver = "local" | RemoteStorageDriver;

export interface StorageRef {
  /** O driver que gravou a referência. */
  scheme: RemoteStorageDriver;
  bucket: string;
  key: string;
}

export function storageDriver(): StorageDriver {
  const configured = (process.env.FILE_STORAGE_DRIVER || "").trim().toLowerCase();
  if (configured === "supabase") return "supabase";
  if (configured === "s3") return "s3";

  const hasSupabaseStorage =
    !!(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    !!process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (process.env.VERCEL && hasSupabaseStorage) return "supabase";

  return "local";
}

/** O bucket de cada driver neste ambiente. */
export function driverBucket(driver: RemoteStorageDriver): string {
  return driver === "s3"
    ? process.env.S3_BUCKET || "pastavisa"
    : process.env.SUPABASE_STORAGE_BUCKET || "pasta-visa";
}

const REMOTE_REF = /^(supabase|s3):\/\//i;

export function isRemoteReference(ref?: string | null): boolean {
  return !!ref && REMOTE_REF.test(ref);
}

/** Lê `supabase://bucket/chave` ou `s3://bucket/chave`. Nulo se não for uma das duas. */
export function parseStorageRef(ref?: string | null): StorageRef | null {
  const match = ref ? REMOTE_REF.exec(ref) : null;
  if (!ref || !match) return null;

  const rest = ref.slice(match[0].length);
  const slashIndex = rest.indexOf("/");
  if (slashIndex <= 0 || slashIndex === rest.length - 1) return null;

  return {
    scheme: match[1].toLowerCase() as RemoteStorageDriver,
    bucket: rest.slice(0, slashIndex),
    key: rest.slice(slashIndex + 1),
  };
}

export function formatStorageRef(driver: RemoteStorageDriver, bucket: string, key: string): string {
  return `${driver}://${bucket}/${key}`;
}

/**
 * Onde o arquivo de uma referência está de fato.
 * - Com driver remoto ativo, é nele: uma referência `supabase://pasta-visa/x`
 *   lida com o S3 ativo é o objeto `x` do bucket do S3 (mesma chave), e vice-versa.
 *   Assim nenhuma referência antiga quebra se escapar da troca feita no banco.
 * - Com driver `local` (desenvolvimento), vale o driver que gravou a referência.
 * O bucket da referência só é respeitado quando ela é do próprio driver.
 */
export function resolveStorageRef(ref: string): { driver: RemoteStorageDriver; bucket: string; key: string } {
  const parsed = parseStorageRef(ref);
  if (!parsed) throw new Error("Referencia de arquivo invalida");

  const active = storageDriver();
  const driver = active === "local" ? parsed.scheme : active;
  return {
    driver,
    bucket: driver === parsed.scheme ? parsed.bucket : driverBucket(driver),
    key: parsed.key,
  };
}

/**
 * A referência aponta para dentro de `storage/<folder>/` no bucket do driver que
 * a gravou? É a trava de área: usada antes de ler o que o navegador mandou e
 * antes de apagar.
 */
export function isManagedRef(ref: string | null | undefined, folder: string): boolean {
  const parsed = parseStorageRef(ref);
  if (!parsed) return false;
  if (parsed.key.split("/").includes("..")) return false;
  return parsed.bucket === driverBucket(parsed.scheme) && parsed.key.startsWith(`storage/${folder}/`);
}
