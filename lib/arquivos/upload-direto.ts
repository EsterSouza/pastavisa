/**
 * Lado do navegador do upload direto: manda o arquivo para o alvo que a rota de
 * assinatura devolveu, no driver ativo do servidor. Sem segredo nenhum aqui:
 * o Supabase recebe a chave pública e o token do upload; o S3, só a URL pré-assinada.
 */

/** O que a rota de assinatura devolve além dos alvos (`mode: "direct"`). */
export interface PlanoUploadDireto {
  /** Ausente = `supabase` (resposta de antes de existirem os dois drivers). */
  driver?: "supabase" | "s3";
  bucket: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export interface AlvoUploadDireto {
  path: string;
  ref: string;
  token?: string;
  url?: string;
}

/** Lança `Error` com o motivo se o arquivo não subir. */
export async function enviarDireto(
  plano: PlanoUploadDireto,
  alvo: Pick<AlvoUploadDireto, "path" | "token" | "url">,
  arquivo: Blob,
  contentType?: string
): Promise<void> {
  const tipo = contentType || arquivo.type || undefined;

  if (alvo.url) {
    // S3: PUT na URL pré-assinada.
    const resposta = await fetch(alvo.url, {
      method: "PUT",
      headers: tipo ? { "Content-Type": tipo } : undefined,
      body: arquivo,
    });
    if (!resposta.ok) throw new Error(`o armazenamento recusou o arquivo (status ${resposta.status})`);
    return;
  }

  if (!plano.supabaseUrl || !plano.supabaseAnonKey || !alvo.token) {
    throw new Error("resposta de upload incompleta");
  }
  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(plano.supabaseUrl, plano.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.storage
    .from(plano.bucket)
    .uploadToSignedUrl(alvo.path, alvo.token, arquivo, { contentType: tipo });
  if (error) throw new Error(error.message);
}
