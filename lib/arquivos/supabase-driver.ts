import path from "path";
import { createClient } from "@supabase/supabase-js";
import type { RemoteStorage } from "./driver";

/** Supabase Storage (FILE_STORAGE_DRIVER=supabase). É o comportamento de sempre, só mudou de arquivo. */

function supabaseAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para usar Supabase Storage");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function supabaseStorageErrorMessage(prefix: string, error: unknown): string {
  if (!error || typeof error !== "object") return prefix;

  const details = error as {
    message?: string;
    statusCode?: string | number;
    status?: string | number;
    code?: string;
    name?: string;
    error?: string;
  };
  const extras = [
    details.statusCode || details.status ? `status ${details.statusCode || details.status}` : "",
    details.code ? `code ${details.code}` : "",
    details.error && details.error !== details.message ? details.error : "",
  ].filter(Boolean);
  const suffix = extras.length > 0 ? ` (${extras.join(", ")})` : "";

  return `${prefix}: ${details.message || details.name || "erro desconhecido"}${suffix}`;
}

export const supabaseStorage: RemoteStorage = {
  name: "supabase",

  async put(bucket, key, body, contentType) {
    const supabase = supabaseAdminClient();
    const { error } = await supabase.storage.from(bucket).upload(key, body, { contentType, upsert: true });
    if (error) throw new Error(supabaseStorageErrorMessage("Falha ao enviar arquivo ao Supabase Storage", error));
  },

  async get(bucket, key) {
    const supabase = supabaseAdminClient();
    const { data, error } = await supabase.storage.from(bucket).download(key);
    if (error) throw new Error(`Arquivo nao encontrado no Supabase Storage: ${error.message}`);
    return Buffer.from(await data.arrayBuffer());
  },

  async exists(bucket, key) {
    const supabase = supabaseAdminClient();
    const { data, error } = await supabase.storage.from(bucket).list(path.posix.dirname(key), {
      search: path.posix.basename(key),
      limit: 1,
    });
    return !error && !!data?.some((item) => item.name === path.posix.basename(key));
  },

  async remove(bucket, key) {
    const supabase = supabaseAdminClient();
    const { error } = await supabase.storage.from(bucket).remove([key]);
    if (error) throw new Error(supabaseStorageErrorMessage("Falha ao remover arquivo do Supabase Storage", error));
  },

  async signUpload(bucket, key) {
    const supabase = supabaseAdminClient();
    const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(key);
    if (error || !data?.token) {
      throw new Error(
        error
          ? supabaseStorageErrorMessage("Falha ao preparar upload no Supabase Storage", error)
          : "Falha ao preparar upload no Supabase Storage: token ausente"
      );
    }
    return { token: data.token };
  },

  async signDownload(bucket, key, expiresInSeconds) {
    const supabase = supabaseAdminClient();
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(key, expiresInSeconds);
    if (error || !data?.signedUrl) {
      throw new Error(
        error
          ? supabaseStorageErrorMessage("Falha ao assinar download no Supabase Storage", error)
          : "Falha ao assinar download no Supabase Storage: URL ausente"
      );
    }
    return data.signedUrl;
  },
};
