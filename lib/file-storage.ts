import fs from "fs";
import os from "os";
import path from "path";
import type { RemoteStorage } from "./arquivos/driver";
import {
  driverBucket,
  formatStorageRef,
  isManagedRef,
  isRemoteReference,
  resolveStorageRef,
  storageDriver,
  type RemoteStorageDriver,
  type StorageDriver,
} from "./arquivos/refs";
import { s3Storage } from "./arquivos/s3-driver";
import { supabaseStorage } from "./arquivos/supabase-driver";
import { resolveProjectPath } from "./storage-paths";

/**
 * Arquivos do app: uma interface só (gravar, ler, conferir, assinar upload,
 * assinar download, apagar) sobre três drivers, escolhidos por env em
 * `storageDriver()` (lib/arquivos/refs.ts):
 *   - `supabase`  Supabase Storage, referências `supabase://pasta-visa/<chave>`;
 *   - `s3`        S3 da infra (Garage), referências `s3://pastavisa/<chave>`;
 *   - `local`     disco, em `./storage/<pasta>/<arquivo>` (desenvolvimento).
 * Lê as duas formas de referência e grava na forma do driver ativo.
 */

type StorageFolder = "uploads" | "templates" | "logos" | "output" | "formularios";

export { isRemoteReference, storageDriver };
export type { StorageDriver };

export interface SignedStorageUpload {
  bucket: string;
  path: string;
  ref: string;
  /** Driver `supabase`: token do upload assinado. */
  token?: string;
  /** Driver `s3`: URL pré-assinada para o navegador fazer PUT. */
  url?: string;
}

const REMOTE: Record<RemoteStorageDriver, RemoteStorage> = { supabase: supabaseStorage, s3: s3Storage };

/** O driver remoto ativo, ou nulo no driver `local`. */
function activeRemote(): RemoteStorage | null {
  const driver = storageDriver();
  return driver === "local" ? null : REMOTE[driver];
}

/** O driver e o objeto de uma referência remota (ver `resolveStorageRef`). */
function remoteOf(ref: string): { remote: RemoteStorage; bucket: string; key: string } {
  const { driver, bucket, key } = resolveStorageRef(ref);
  return { remote: REMOTE[driver], bucket, key };
}

export function safeStorageFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function safeStoragePathName(fileName: string): string {
  return fileName
    .split(/[\\/]+/)
    .filter(Boolean)
    .map(safeStorageFileName)
    .join("/");
}

function localStoragePath(folder: StorageFolder, fileName: string): string {
  return path.join(process.cwd(), "storage", folder, fileName);
}

function storagePath(folder: StorageFolder, fileName: string): string {
  return `storage/${folder}/${fileName}`.replace(/\\/g, "/");
}

export function isManagedStorageReference(
  ref: string | null | undefined,
  folder: StorageFolder
): boolean {
  return isManagedRef(ref, folder);
}

/**
 * O que a rota de assinatura devolve ao navegador junto com os alvos do upload
 * direto. Nulo = o driver ativo não tem como receber upload direto agora
 * (`local`, ou `supabase` sem a chave pública).
 */
export type DirectUploadContext =
  | { driver: "supabase"; supabaseUrl: string; supabaseAnonKey: string }
  | { driver: "s3" };

export function directUploadContext(driver: StorageDriver = storageDriver()): DirectUploadContext | null {
  if (driver === "s3") return { driver: "s3" };
  if (driver !== "supabase") return null;

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return { driver: "supabase", supabaseUrl, supabaseAnonKey };
}

/**
 * Builds a safe `Content-Disposition` header value for a download response.
 * Raw HTTP header values must be Latin-1/ByteString — filenames with
 * characters outside that range (accents are fine, but an em dash "—",
 * curly quotes, etc. are not) throw when the runtime tries to set the header,
 * turning the whole download into a 500. The ASCII fallback keeps older
 * clients working, while `filename*=UTF-8''...` gives modern browsers the
 * real, accented name.
 */
export function contentDispositionHeader(fileName: string): string {
  // eslint-disable-next-line no-control-regex
  const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "'");
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export function fileNameFromStorageRef(ref: string): string {
  try {
    const url = new URL(ref);
    return path.basename(url.pathname);
  } catch {
    return path.basename(ref);
  }
}

export async function saveStorageBuffer(
  folder: StorageFolder,
  fileName: string,
  buffer: Buffer,
  contentType?: string
): Promise<string> {
  const cleanFileName = safeStoragePathName(fileName);

  const remote = activeRemote();
  if (remote) {
    const bucket = driverBucket(remote.name);
    const key = storagePath(folder, cleanFileName);
    await remote.put(bucket, key, buffer, contentType);
    return formatStorageRef(remote.name, bucket, key);
  }

  const filePath = localStoragePath(folder, cleanFileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

/**
 * Prepara o upload direto do navegador para o storage, sem passar pelo app (na
 * Vercel o corpo do pedido tem limite). Supabase: token de upload assinado.
 * S3: URL pré-assinada de PUT. O navegador usa `enviarDireto` (lib/arquivos/upload-direto.ts).
 */
export async function createSignedStorageUpload(
  folder: StorageFolder,
  fileName: string
): Promise<SignedStorageUpload> {
  const remote = activeRemote();
  if (!remote) {
    throw new Error("Upload direto disponivel apenas com storage remoto (Supabase ou S3)");
  }

  const bucket = driverBucket(remote.name);
  const key = storagePath(folder, safeStoragePathName(fileName));
  const target = await remote.signUpload(bucket, key);

  return { bucket, path: key, ...target, ref: formatStorageRef(remote.name, bucket, key) };
}

/** URL temporária para baixar um arquivo remoto direto do storage. */
export async function createSignedStorageDownload(ref: string, expiresInSeconds = 300): Promise<string> {
  if (!isRemoteReference(ref)) {
    throw new Error("Download assinado disponivel apenas para arquivo em storage remoto");
  }
  const { remote, bucket, key } = remoteOf(ref);
  return remote.signDownload(bucket, key, expiresInSeconds);
}

export async function readStorageBuffer(ref?: string | null): Promise<Buffer> {
  if (!ref) throw new Error("Referencia de arquivo ausente");

  const localPath = resolveProjectPath(ref);
  if (!isRemoteReference(ref) && fs.existsSync(localPath)) {
    return fs.readFileSync(localPath);
  }

  if (isRemoteReference(ref)) {
    const { remote, bucket, key } = remoteOf(ref);
    return remote.get(bucket, key);
  }

  return fs.readFileSync(localPath);
}

export async function storageFileExists(ref?: string | null): Promise<boolean> {
  if (!ref) return false;
  try {
    const localPath = resolveProjectPath(ref);
    if (!isRemoteReference(ref) && fs.existsSync(localPath)) {
      return true;
    }

    if (isRemoteReference(ref)) {
      const { remote, bucket, key } = remoteOf(ref);
      return await remote.exists(bucket, key);
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Remove um arquivo administrado, e só dele: a área é literal no código de quem
 * chama, nunca vem do pedido. Uma referência que aponte para fora da área — por
 * dado corrompido no banco ou por caminho forjado — faz a função lançar em vez
 * de apagar. É a mesma trava que o `deleteGeneratedDocx` já tinha desde o
 * PV-004, agora valendo para todas as áreas.
 */
async function deleteManagedStorageFile(ref: string | null | undefined, folder: StorageFolder): Promise<void> {
  if (!ref) return;

  if (isRemoteReference(ref)) {
    if (!isManagedStorageReference(ref, folder)) {
      throw new Error(`Referência de arquivo fora do armazenamento permitido (${folder})`);
    }
    const { remote, bucket, key } = remoteOf(ref);
    await remote.remove(bucket, key);
    return;
  }

  const folderRoot = path.resolve(process.cwd(), "storage", folder);
  const localPath = path.resolve(resolveProjectPath(ref));
  if (localPath !== folderRoot && !localPath.startsWith(`${folderRoot}${path.sep}`)) {
    throw new Error(`Referência de arquivo fora do diretório permitido (${folder})`);
  }
  if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
}

/** Documento produzido pelo motor: vive em `storage/output`. */
export async function deleteGeneratedDocx(ref?: string | null): Promise<void> {
  return deleteManagedStorageFile(ref, "output");
}

/**
 * Documento que o cliente enviou: vive em `storage/uploads`. Sai junto com a
 * linha que aponta para ele — sem isto, o original sobrevive à exclusão da
 * pasta e ocupa cota para sempre, que é o que o PV-026 mediu em 19/08.
 */
export async function deleteUploadedFile(ref?: string | null): Promise<void> {
  return deleteManagedStorageFile(ref, "uploads");
}

/**
 * Logo do cliente: vive em `storage/logos`. Atenção ao chamar — `duplicar`
 * copia o `clienteLogoPath` para a pasta nova, então o mesmo arquivo pode ter
 * mais de um dono. Confira que ninguém mais aponta para ele antes de remover.
 */
export async function deleteLogoFile(ref?: string | null): Promise<void> {
  return deleteManagedStorageFile(ref, "logos");
}

/**
 * Arquivo que a cliente mandou pelo formulário próprio (PV-036): fotos, logo,
 * rubrica e termos dela. Vive em `storage/formularios/<id do formulário>/`.
 */
export async function deleteFormularioFile(ref?: string | null): Promise<void> {
  return deleteManagedStorageFile(ref, "formularios");
}

export async function materializeStorageFile(ref?: string | null): Promise<string> {
  if (!ref) return "";
  const localPath = resolveProjectPath(ref);
  if (!isRemoteReference(ref) && fs.existsSync(localPath)) {
    return localPath;
  }

  const buffer = await readStorageBuffer(ref);
  const fileName = fileNameFromStorageRef(ref) || `storage-file-${Date.now()}`;
  const filePath = path.join(os.tmpdir(), "pastavirus", fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

export async function saveGeneratedDocx(
  outputDir: string,
  fileName: string,
  buffer: Buffer,
  versionId?: string
): Promise<string> {
  const ext = path.extname(fileName);
  const fileNameForStorage = versionId
    ? `${path.basename(fileName, ext)}_${safeStorageFileName(versionId)}${ext}`
    : fileName;

  if (storageDriver() !== "local") {
    const pastaId = path.basename(outputDir);
    return saveStorageBuffer("output", `${pastaId}/${fileNameForStorage}`, buffer, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  }

  const outputPath = path.join(outputDir, fileNameForStorage);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buffer);
  return outputPath;
}
