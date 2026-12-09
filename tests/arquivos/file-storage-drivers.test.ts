import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const supabase = vi.hoisted(() => ({
  put: vi.fn(),
  get: vi.fn(),
  exists: vi.fn(),
  remove: vi.fn(),
  signUpload: vi.fn(),
  signDownload: vi.fn(),
}));

// O driver do Supabase é trocado por um dublê; o do S3 é o de verdade, porque
// assinar URL não fala com a rede.
vi.mock("@/lib/arquivos/supabase-driver", () => ({ supabaseStorage: { name: "supabase", ...supabase } }));

import {
  createSignedStorageDownload,
  createSignedStorageUpload,
  deleteUploadedFile,
  directUploadContext,
  readStorageBuffer,
  saveStorageBuffer,
} from "@/lib/file-storage";
import { s3Storage } from "@/lib/arquivos/s3-driver";

const ENVS = [
  "FILE_STORAGE_DRIVER",
  "VERCEL",
  "SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_STORAGE_BUCKET",
  "S3_BUCKET",
  "S3_REGION",
];

function mundoSupabase() {
  vi.stubEnv("FILE_STORAGE_DRIVER", "supabase");
  vi.stubEnv("SUPABASE_URL", "https://projeto.supabase.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "chave-publica-de-teste");
}

function mundoS3() {
  vi.stubEnv("FILE_STORAGE_DRIVER", "s3");
  vi.stubEnv("S3_ENDPOINT", "https://storage.example.test");
  vi.stubEnv("S3_ACCESS_KEY_ID", "chave-de-teste");
  vi.stubEnv("S3_SECRET_ACCESS_KEY", "segredo-de-teste");
}

beforeEach(() => {
  ENVS.forEach((name) => vi.stubEnv(name, ""));
  Object.values(supabase).forEach((fn) => fn.mockReset());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("interface de arquivos no driver supabase (o de hoje)", () => {
  it("grava no bucket pasta-visa e devolve a referência supabase://", async () => {
    mundoSupabase();
    const ref = await saveStorageBuffer("logos", "p1/logo da cliente.png", Buffer.from("x"), "image/png");
    expect(ref).toBe("supabase://pasta-visa/storage/logos/p1/logo_da_cliente.png");
    expect(supabase.put).toHaveBeenCalledWith("pasta-visa", "storage/logos/p1/logo_da_cliente.png", expect.any(Buffer), "image/png");
  });

  it("assina o upload direto com o mesmo formato de resposta de antes", async () => {
    mundoSupabase();
    supabase.signUpload.mockResolvedValue({ token: "tok" });
    expect(await createSignedStorageUpload("uploads", "1_forms_a.pdf")).toEqual({
      bucket: "pasta-visa",
      path: "storage/uploads/1_forms_a.pdf",
      token: "tok",
      ref: "supabase://pasta-visa/storage/uploads/1_forms_a.pdf",
    });
    expect(directUploadContext()).toEqual({
      driver: "supabase",
      supabaseUrl: "https://projeto.supabase.test",
      supabaseAnonKey: "chave-publica-de-teste",
    });
  });

  it("sem a chave pública não há upload direto", () => {
    vi.stubEnv("FILE_STORAGE_DRIVER", "supabase");
    vi.stubEnv("SUPABASE_URL", "https://projeto.supabase.test");
    expect(directUploadContext()).toBeNull();
  });

  it("lê e apaga pelo bucket que a referência diz", async () => {
    mundoSupabase();
    supabase.get.mockResolvedValue(Buffer.from("conteudo"));
    expect((await readStorageBuffer("supabase://pasta-visa/storage/uploads/a.pdf")).toString()).toBe("conteudo");
    expect(supabase.get).toHaveBeenCalledWith("pasta-visa", "storage/uploads/a.pdf");
    await deleteUploadedFile("supabase://pasta-visa/storage/uploads/a.pdf");
    expect(supabase.remove).toHaveBeenCalledWith("pasta-visa", "storage/uploads/a.pdf");
  });
});

describe("interface de arquivos no driver s3", () => {
  it("grava no bucket pastavisa e devolve a referência s3://, sem tocar no Supabase", async () => {
    mundoS3();
    const put = vi.spyOn(s3Storage, "put").mockResolvedValue();
    const ref = await saveStorageBuffer("output", "p1/doc.docx", Buffer.from("x"));
    expect(ref).toBe("s3://pastavisa/storage/output/p1/doc.docx");
    expect(put).toHaveBeenCalledWith("pastavisa", "storage/output/p1/doc.docx", expect.any(Buffer), undefined);
    expect(supabase.put).not.toHaveBeenCalled();
  });

  it("assina o upload direto como URL pré-assinada de PUT, path-style, que só assina o host", async () => {
    mundoS3();
    const assinado = await createSignedStorageUpload("uploads", "1_forms_formulário.pdf");
    expect(assinado.ref).toBe("s3://pastavisa/storage/uploads/1_forms_formul_rio.pdf");
    expect(assinado.path).toBe("storage/uploads/1_forms_formul_rio.pdf");
    expect(assinado.token).toBeUndefined();

    const url = new URL(assinado.url!);
    expect(url.origin).toBe("https://storage.example.test");
    expect(url.pathname).toBe("/pastavisa/storage/uploads/1_forms_formul_rio.pdf");
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    // Só o host assinado: o navegador pode mandar o Content-Type do arquivo sem quebrar a assinatura.
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(url.searchParams.get("X-Amz-Credential")).toContain("/garage/s3/aws4_request");
    expect(assinado.url).not.toContain("segredo-de-teste");
    expect(directUploadContext()).toEqual({ driver: "s3" });
  });

  it("assina download de uma referência", async () => {
    mundoS3();
    const url = new URL(await createSignedStorageDownload("s3://pastavisa/storage/output/p1/doc.docx", 60));
    expect(url.pathname).toBe("/pastavisa/storage/output/p1/doc.docx");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("60");
  });

  it("lê e apaga referência supabase:// antiga pela mesma chave no bucket do s3", async () => {
    mundoS3();
    const get = vi.spyOn(s3Storage, "get").mockResolvedValue(Buffer.from("conteudo"));
    const remove = vi.spyOn(s3Storage, "remove").mockResolvedValue();
    await readStorageBuffer("supabase://pasta-visa/storage/uploads/a.pdf");
    expect(get).toHaveBeenCalledWith("pastavisa", "storage/uploads/a.pdf");
    await deleteUploadedFile("supabase://pasta-visa/storage/uploads/a.pdf");
    expect(remove).toHaveBeenCalledWith("pastavisa", "storage/uploads/a.pdf");
    expect(supabase.get).not.toHaveBeenCalled();
    expect(supabase.remove).not.toHaveBeenCalled();
  });

  it("a trava de área continua valendo no s3", async () => {
    mundoS3();
    const remove = vi.spyOn(s3Storage, "remove").mockResolvedValue();
    await expect(deleteUploadedFile("s3://pastavisa/storage/output/x.docx")).rejects.toThrow(
      /fora do armazenamento permitido \(uploads\)/
    );
    expect(remove).not.toHaveBeenCalled();
  });
});

describe("driver local", () => {
  it("não tem upload direto nem download assinado", async () => {
    vi.stubEnv("FILE_STORAGE_DRIVER", "local");
    expect(directUploadContext()).toBeNull();
    await expect(createSignedStorageUpload("uploads", "a.pdf")).rejects.toThrow(/storage remoto/);
    await expect(createSignedStorageDownload("storage/uploads/a.pdf")).rejects.toThrow(/storage remoto/);
  });
});
