import { afterEach, describe, expect, it, vi } from "vitest";

const supabase = vi.hoisted(() => ({ createClient: vi.fn(), uploadToSignedUrl: vi.fn() }));

vi.mock("@supabase/supabase-js", () => ({ createClient: supabase.createClient }));

import { enviarDireto } from "@/lib/arquivos/upload-direto";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const arquivo = new Blob(["conteudo"], { type: "application/pdf" });

describe("upload direto do navegador", () => {
  it("s3: faz PUT na URL pré-assinada, com o tipo do arquivo", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await enviarDireto({ driver: "s3", bucket: "pastavisa" }, { path: "storage/uploads/a.pdf", url: "https://storage.example.test/pastavisa/a?X-Amz-Signature=x" }, arquivo);

    expect(fetchMock).toHaveBeenCalledWith("https://storage.example.test/pastavisa/a?X-Amz-Signature=x", {
      method: "PUT",
      headers: { "Content-Type": "application/pdf" },
      body: arquivo,
    });
    expect(supabase.createClient).not.toHaveBeenCalled();
  });

  it("s3: recusa do storage vira erro", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 403 })));
    await expect(
      enviarDireto({ driver: "s3", bucket: "pastavisa" }, { path: "a", url: "https://storage.example.test/a" }, arquivo)
    ).rejects.toThrow(/status 403/);
  });

  it("supabase: usa o token do upload assinado, como antes", async () => {
    supabase.uploadToSignedUrl.mockResolvedValue({ error: null });
    supabase.createClient.mockReturnValue({ storage: { from: () => ({ uploadToSignedUrl: supabase.uploadToSignedUrl }) } });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await enviarDireto(
      { bucket: "pasta-visa", supabaseUrl: "https://projeto.supabase.test", supabaseAnonKey: "chave-publica-de-teste" },
      { path: "storage/uploads/a.pdf", token: "tok" },
      arquivo
    );

    expect(supabase.uploadToSignedUrl).toHaveBeenCalledWith("storage/uploads/a.pdf", "tok", arquivo, { contentType: "application/pdf" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("supabase: erro do storage sobe com a mensagem dele", async () => {
    supabase.uploadToSignedUrl.mockResolvedValue({ error: { message: "The resource already exists" } });
    supabase.createClient.mockReturnValue({ storage: { from: () => ({ uploadToSignedUrl: supabase.uploadToSignedUrl }) } });
    await expect(
      enviarDireto({ bucket: "pasta-visa", supabaseUrl: "https://projeto.supabase.test", supabaseAnonKey: "k" }, { path: "a", token: "tok" }, arquivo)
    ).rejects.toThrow("The resource already exists");
  });
});
