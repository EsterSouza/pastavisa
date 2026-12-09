import { afterEach, describe, expect, it, vi } from "vitest";
import {
  driverBucket,
  formatStorageRef,
  isManagedRef,
  isRemoteReference,
  parseStorageRef,
  resolveStorageRef,
  storageDriver,
} from "@/lib/arquivos/refs";

const ENVS = [
  "FILE_STORAGE_DRIVER",
  "VERCEL",
  "SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_STORAGE_BUCKET",
  "S3_BUCKET",
  "S3_ENDPOINT",
];

function env(values: Record<string, string> = {}) {
  ENVS.forEach((name) => vi.stubEnv(name, ""));
  Object.entries(values).forEach(([name, value]) => vi.stubEnv(name, value));
}

afterEach(() => vi.unstubAllEnvs());

describe("escolha do driver de arquivos por env", () => {
  it("sem a env, na Vercel com as envs do Supabase, é supabase (produção de hoje)", () => {
    env({ VERCEL: "1", SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" });
    expect(storageDriver()).toBe("supabase");
  });

  it("as envs do S3 sozinhas não trocam o driver: só FILE_STORAGE_DRIVER=s3 troca", () => {
    env({
      VERCEL: "1",
      SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "k",
      S3_ENDPOINT: "https://storage.example.test",
    });
    expect(storageDriver()).toBe("supabase");
  });

  it("FILE_STORAGE_DRIVER=supabase é supabase em qualquer lugar", () => {
    env({ FILE_STORAGE_DRIVER: "supabase" });
    expect(storageDriver()).toBe("supabase");
  });

  it("FILE_STORAGE_DRIVER=s3 é s3, mesmo com as envs do Supabase presentes", () => {
    env({ FILE_STORAGE_DRIVER: " S3 ", VERCEL: "1", SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" });
    expect(storageDriver()).toBe("s3");
  });

  it("fora da Vercel e sem a env é local, como sempre", () => {
    env();
    expect(storageDriver()).toBe("local");
    env({ FILE_STORAGE_DRIVER: "local", VERCEL: "1" });
    expect(storageDriver()).toBe("local");
  });

  it("cada driver tem o seu bucket", () => {
    env();
    expect(driverBucket("supabase")).toBe("pasta-visa");
    expect(driverBucket("s3")).toBe("pastavisa");
    env({ SUPABASE_STORAGE_BUCKET: "outro", S3_BUCKET: "homolog" });
    expect(driverBucket("supabase")).toBe("outro");
    expect(driverBucket("s3")).toBe("homolog");
  });
});

describe("as duas formas de referência", () => {
  it("lê supabase:// e s3://", () => {
    expect(parseStorageRef("supabase://pasta-visa/storage/uploads/1_forms_a.pdf")).toEqual({
      scheme: "supabase",
      bucket: "pasta-visa",
      key: "storage/uploads/1_forms_a.pdf",
    });
    expect(parseStorageRef("s3://pastavisa/storage/output/p1/doc_v2.docx")).toEqual({
      scheme: "s3",
      bucket: "pastavisa",
      key: "storage/output/p1/doc_v2.docx",
    });
    expect(parseStorageRef("S3://pastavisa/a")?.scheme).toBe("s3");
  });

  it("recusa o que não é referência remota ou está incompleto", () => {
    for (const ref of [null, undefined, "", "storage/uploads/a.pdf", "/tmp/a.pdf", "https://x/y", "s3://", "s3://bucket", "s3://bucket/", "supabase:///chave"]) {
      expect(parseStorageRef(ref)).toBeNull();
    }
    expect(isRemoteReference("storage/uploads/a.pdf")).toBe(false);
    expect(isRemoteReference("supabase://pasta-visa/a")).toBe(true);
    expect(isRemoteReference("s3://pastavisa/a")).toBe(true);
  });

  it("grava na forma do driver", () => {
    expect(formatStorageRef("supabase", "pasta-visa", "storage/logos/a.png")).toBe("supabase://pasta-visa/storage/logos/a.png");
    expect(formatStorageRef("s3", "pastavisa", "storage/logos/a.png")).toBe("s3://pastavisa/storage/logos/a.png");
  });

  it("com o supabase ativo, a referência supabase vai ao bucket que ela diz (como hoje)", () => {
    env({ FILE_STORAGE_DRIVER: "supabase" });
    expect(resolveStorageRef("supabase://bucket-antigo/storage/uploads/a.pdf")).toEqual({
      driver: "supabase",
      bucket: "bucket-antigo",
      key: "storage/uploads/a.pdf",
    });
  });

  it("com o s3 ativo, uma referência supabase que sobrou é a mesma chave no bucket do s3", () => {
    env({ FILE_STORAGE_DRIVER: "s3" });
    expect(resolveStorageRef("supabase://pasta-visa/storage/uploads/a.pdf")).toEqual({
      driver: "s3",
      bucket: "pastavisa",
      key: "storage/uploads/a.pdf",
    });
    expect(resolveStorageRef("s3://pastavisa/storage/uploads/a.pdf").driver).toBe("s3");
  });

  it("com o supabase ativo, uma referência s3 é a mesma chave no bucket do supabase", () => {
    env({ FILE_STORAGE_DRIVER: "supabase" });
    expect(resolveStorageRef("s3://pastavisa/storage/uploads/a.pdf")).toEqual({
      driver: "supabase",
      bucket: "pasta-visa",
      key: "storage/uploads/a.pdf",
    });
  });

  it("no driver local, vale o driver que gravou a referência", () => {
    env();
    expect(resolveStorageRef("s3://pastavisa/storage/uploads/a.pdf").driver).toBe("s3");
    expect(resolveStorageRef("supabase://pasta-visa/storage/uploads/a.pdf").driver).toBe("supabase");
    expect(() => resolveStorageRef("storage/uploads/a.pdf")).toThrow(/invalida/);
  });

  it("a trava de área vale para as duas formas", () => {
    env();
    expect(isManagedRef("supabase://pasta-visa/storage/uploads/a.pdf", "uploads")).toBe(true);
    expect(isManagedRef("s3://pastavisa/storage/uploads/a.pdf", "uploads")).toBe(true);
    expect(isManagedRef("s3://pastavisa/storage/output/a.docx", "uploads")).toBe(false);
    expect(isManagedRef("s3://outro-bucket/storage/uploads/a.pdf", "uploads")).toBe(false);
    expect(isManagedRef("supabase://pastavisa/storage/uploads/a.pdf", "uploads")).toBe(false);
    expect(isManagedRef("s3://pastavisa/storage/uploads/../output/a.docx", "uploads")).toBe(false);
    expect(isManagedRef("s3://pastavisa/storage/uploadsx/a.pdf", "uploads")).toBe(false);
    expect(isManagedRef("storage/uploads/a.pdf", "uploads")).toBe(false);
    expect(isManagedRef(null, "uploads")).toBe(false);
  });
});
