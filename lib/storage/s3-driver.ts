import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { RemoteStorage } from "./driver";

/**
 * S3 da infra (FILE_STORAGE_DRIVER=s3): Garage em https://storage.treinavisa.com.br,
 * bucket `pastavisa`, path-style. Envs: S3_ENDPOINT, S3_REGION (padrão `garage`),
 * S3_BUCKET (padrão `pastavisa`), S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY (só no servidor).
 * O upload direto do navegador é um PUT numa URL pré-assinada; o CORS do bucket é da infra.
 */

/** Validade da URL de upload: o mesmo prazo do upload assinado do Supabase (2 h). */
const UPLOAD_EXPIRES_SECONDS = 2 * 60 * 60;

let cache: { key: string; client: S3Client } | null = null;

function s3Client(): S3Client {
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Configure S3_ENDPOINT, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY para usar o storage S3");
  }
  const region = process.env.S3_REGION || "garage";
  const key = `${endpoint}|${region}|${accessKeyId}`;
  if (cache?.key !== key) {
    cache = {
      key,
      client: new S3Client({
        endpoint,
        region,
        forcePathStyle: true,
        credentials: { accessKeyId, secretAccessKey },
        // O Garage não aceita os checksums que o SDK novo manda por padrão; e uma URL
        // pré-assinada com checksum obrigaria o navegador a calcular o mesmo valor.
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      }),
    };
  }
  return cache.client;
}

function isNotFound(error: unknown): boolean {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return e?.name === "NotFound" || e?.name === "NoSuchKey" || e?.$metadata?.httpStatusCode === 404;
}

function message(error: unknown): string {
  const e = error as { message?: string; name?: string; $metadata?: { httpStatusCode?: number } };
  const status = e?.$metadata?.httpStatusCode ? ` (status ${e.$metadata.httpStatusCode})` : "";
  return `${e?.message || e?.name || "erro desconhecido"}${status}`;
}

export const s3Storage: RemoteStorage = {
  name: "s3",

  async put(bucket, key, body, contentType) {
    try {
      await s3Client().send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    } catch (error) {
      throw new Error(`Falha ao enviar arquivo ao storage S3: ${message(error)}`);
    }
  },

  async get(bucket, key) {
    try {
      const out = await s3Client().send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!out.Body) throw new Error("resposta sem corpo");
      return Buffer.from(await out.Body.transformToByteArray());
    } catch (error) {
      throw new Error(`Arquivo nao encontrado no storage S3: ${message(error)}`);
    }
  },

  async exists(bucket, key) {
    try {
      await s3Client().send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch (error) {
      if (isNotFound(error)) return false;
      throw error;
    }
  },

  async remove(bucket, key) {
    try {
      await s3Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch (error) {
      throw new Error(`Falha ao remover arquivo do storage S3: ${message(error)}`);
    }
  },

  async signUpload(bucket, key) {
    // Sem ContentType no comando: o tipo não entra na assinatura, e o navegador
    // manda o cabeçalho Content-Type do próprio arquivo.
    const url = await getSignedUrl(s3Client(), new PutObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: UPLOAD_EXPIRES_SECONDS,
    });
    return { url };
  },

  async signDownload(bucket, key, expiresInSeconds) {
    return getSignedUrl(s3Client(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: expiresInSeconds,
    });
  },
};
