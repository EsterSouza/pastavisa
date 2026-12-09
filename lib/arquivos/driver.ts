import type { RemoteStorageDriver } from "./refs";

/** Para onde o navegador manda o arquivo direto, sem passar pelo app. */
export interface SignedUploadTarget {
  /** Supabase: token do upload assinado (vai com a biblioteca do Supabase). */
  token?: string;
  /** S3: URL pré-assinada; o navegador faz PUT nela. */
  url?: string;
}

/** O que cada driver remoto sabe fazer. Erros saem como `Error` com mensagem em português. */
export interface RemoteStorage {
  readonly name: RemoteStorageDriver;
  put(bucket: string, key: string, body: Buffer, contentType?: string): Promise<void>;
  get(bucket: string, key: string): Promise<Buffer>;
  exists(bucket: string, key: string): Promise<boolean>;
  remove(bucket: string, key: string): Promise<void>;
  signUpload(bucket: string, key: string): Promise<SignedUploadTarget>;
  signDownload(bucket: string, key: string, expiresInSeconds: number): Promise<string>;
}
