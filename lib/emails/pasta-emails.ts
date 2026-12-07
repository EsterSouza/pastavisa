import { LOGO_TREINAVISA_PNG_BASE64 } from "./logo-treinavisa";
import { MODELOS_HTML } from "./modelos-html";

/**
 * Os 4 e-mails da pasta para a cliente, montados como nos modelos HTML da Ester:
 * cada {{CAMPO}} do modelo é trocado pelo valor do formulário. Roda no navegador
 * (prévia) e no servidor (envio); só muda a logo, que no envio vai como anexo
 * embutido (cid) porque o Gmail não mostra data:image.
 */

export type TipoEmail = keyof typeof MODELOS_HTML;

export type CampoEmail = {
  chave: string;
  rotulo: string;
  dica?: string;
  numero?: boolean;
  link?: boolean;
};

export type DefinicaoEmail = {
  tipo: TipoEmail;
  titulo: string;
  quando: string;
  assunto: string;
  campos: CampoEmail[];
  /** Os parágrafos depois da saudação viram um texto que a Ester edita antes de enviar. */
  abertura?: boolean;
};

const NOME: CampoEmail = { chave: "NOME_CLIENTE", rotulo: "Nome da cliente" };
const SAUDACAO: CampoEmail = { chave: "SAUDACAO", rotulo: "Saudação", dica: "Ex.: Prezada, Prezada Dra." };
const NUM_DOCUMENTOS: CampoEmail = { chave: "NUM_DOCUMENTOS", rotulo: "Quantidade de documentos", numero: true };
const LINK_DRIVE: CampoEmail = { chave: "LINK_PASTA", rotulo: "Link da pasta digital (Drive)", link: true };

export const EMAILS: DefinicaoEmail[] = [
  {
    tipo: "boas-vindas",
    titulo: "Boas-vindas",
    quando: "No início do projeto, com o acesso à pasta digital.",
    assunto: "Pasta Sanitária Personalizada",
    campos: [
      NOME,
      { chave: "NOME_ESTABELECIMENTO", rotulo: "Nome do estabelecimento" },
      { chave: "DATA_INICIO", rotulo: "Data de início do projeto" },
      { chave: "MUNICIPIO_UF", rotulo: "Município e UF" },
      { chave: "EMAIL_LEITOR", rotulo: "E-mail com acesso de leitor" },
      LINK_DRIVE,
    ],
  },
  {
    tipo: "apreciacao",
    titulo: "Período de apreciação",
    quando: "Quando os PDFs estão prontos para a cliente revisar.",
    assunto: "Período de Apreciação da Pasta Sanitária",
    campos: [
      SAUDACAO,
      NOME,
      { chave: "LINK_PASTA", rotulo: "Link para visualização (OneDrive)", link: true },
      { chave: "SENHA", rotulo: "Senha de acesso" },
      { chave: "PRAZO_DIAS", rotulo: "Prazo (dias úteis)", dica: "Ex.: 03 (três)" },
    ],
  },
  {
    tipo: "entrega-fisica",
    titulo: "Entrega: digital + pasta física",
    quando: "Na entrega final de quem contratou a pasta impressa.",
    assunto: "Entrega da Pasta Sanitária Personalizada",
    campos: [SAUDACAO, NOME, NUM_DOCUMENTOS, LINK_DRIVE],
    abertura: true,
  },
  {
    tipo: "entrega-digital",
    titulo: "Entrega final: pasta digital",
    quando: "Na entrega final de quem contratou só a versão digital.",
    assunto: "Entrega da Pasta Sanitária Personalizada",
    campos: [SAUDACAO, NOME, NUM_DOCUMENTOS, LINK_DRIVE],
    abertura: true,
  },
];

/** Chave do texto de abertura em `valores`. Não é campo de linha única: aceita parágrafos. */
export const ABERTURA = "ABERTURA";
const ABERTURA_MAXIMA = 4000;

/**
 * Texto de abertura dos e-mails de entrega, igual ao dos modelos. `semRetorno` troca o
 * primeiro parágrafo pela justificativa de quem não respondeu a apreciação.
 * Linha em branco separa parágrafos; **texto** sai em negrito.
 */
export function aberturaInicial(
  tipo: TipoEmail,
  semRetorno = false,
  apreciacaoEnviadaEm?: string | Date | null
): string {
  const fisica = tipo === "entrega-fisica";
  const liberando = fisica
    ? "estamos concluindo e liberando a etapa digital da sua **Pasta Sanitária Personalizada**"
    : "estamos concluindo e liberando sua **Pasta Sanitária Personalizada Digital**";
  const data = dataBr(apreciacaoEnviadaEm, false);
  const primeiro = semRetorno
    ? `Enviamos sua pasta para apreciação${data ? ` em ${data}` : ""} e não recebemos seu retorno. ` +
      `Por isso, ${liberando} na versão enviada para apreciação, sem modificações.`
    : `Após o período de apreciação e a realização das modificações solicitadas, ${liberando}.`;
  const segundo =
    "A entrega inclui documentos em formatos **editáveis**, para que você possa atualizá-los a qualquer momento; " +
    "arquivos em **PDF**, prontos para impressão sem alteração da formatação; e os **bônus** adicionados à sua pasta" +
    (fisica
      ? " digital. A partir de agora, iniciaremos a impressão e o envio da pasta física."
      : ". Com esta entrega, o serviço de elaboração da pasta digital é finalizado.");
  return `${primeiro}\n\n${segundo}`;
}

export function definicaoEmail(tipo: string): DefinicaoEmail | undefined {
  return EMAILS.find((email) => email.tipo === tipo);
}

/** Pasta impressa (colorida ou preto e branco) recebe o e-mail de entrega com a parte física. */
export function entregaDaVersao(versaoPasta: string | null | undefined): TipoEmail {
  return /colorid|preto|f[íi]sic|impress/i.test(versaoPasta || "") ? "entrega-fisica" : "entrega-digital";
}

export type PastaParaEmail = {
  clienteNomeFantasia?: string | null;
  clienteRazaoSocial?: string | null;
  clienteProprietarioNome?: string | null;
  clienteRtNome?: string | null;
  clienteCidade?: string | null;
  clienteEstado?: string | null;
  clienteEmail?: string | null;
  inicioProjeto?: string | Date | null;
  criadaEm?: string | Date | null;
  linkDrive?: string | null;
  linkOneDrive?: string | null;
  senhaOneDrive?: string | null;
};

function dataBr(value: string | Date | null | undefined, utc: boolean): string {
  if (!value) return "";
  const data = new Date(value);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR", utc ? { timeZone: "UTC" } : undefined);
}

/** Valores iniciais do formulário, tirados da pasta. Tudo continua editável antes do envio. */
export function valoresIniciais(tipo: TipoEmail, pasta: PastaParaEmail, documentosGerados: number): Record<string, string> {
  const cidade = (pasta.clienteCidade || "").trim();
  const uf = (pasta.clienteEstado || "").trim();
  const todos: Record<string, string> = {
    SAUDACAO: "Prezada",
    NOME_CLIENTE: (pasta.clienteProprietarioNome || pasta.clienteRtNome || "").trim(),
    NOME_ESTABELECIMENTO: (pasta.clienteNomeFantasia || pasta.clienteRazaoSocial || "").trim(),
    // inicioProjeto fica ao meio-dia UTC (lib/elaboracao-prazos.ts); criadaEm é um instante local.
    DATA_INICIO: pasta.inicioProjeto ? dataBr(pasta.inicioProjeto, true) : dataBr(pasta.criadaEm, false),
    MUNICIPIO_UF: cidade && uf ? `${cidade} (${uf})` : cidade || uf,
    EMAIL_LEITOR: (pasta.clienteEmail || "").trim(),
    LINK_PASTA: ((tipo === "apreciacao" ? pasta.linkOneDrive : pasta.linkDrive) || "").trim(),
    SENHA: (pasta.senhaOneDrive || "").trim(),
    PRAZO_DIAS: "03 (três)",
    NUM_DOCUMENTOS: documentosGerados > 0 ? String(documentosGerados) : "",
  };
  const definicao = definicaoEmail(tipo);
  const valores: Record<string, string> = Object.fromEntries(
    (definicao?.campos || []).map((campo) => [campo.chave, todos[campo.chave] || ""])
  );
  if (definicao?.abertura) valores[ABERTURA] = aberturaInicial(tipo);
  return valores;
}

export function assuntoInicial(tipo: TipoEmail, pasta: PastaParaEmail): string {
  const base = definicaoEmail(tipo)?.assunto || "Pasta Sanitária Personalizada";
  const estabelecimento = (pasta.clienteNomeFantasia || pasta.clienteRazaoSocial || "").trim();
  return estabelecimento ? `${base} · ${estabelecimento}` : base;
}

/** O que falta para poder enviar, como nos avisos dos modelos. Vazio = pode enviar. */
export function problemasDoEmail(tipo: TipoEmail, valores: Record<string, string>): string[] {
  const definicao = definicaoEmail(tipo);
  if (!definicao) return ["Tipo de e-mail desconhecido."];
  const problemas: string[] = [];
  for (const campo of definicao.campos) {
    const valor = (valores[campo.chave] || "").trim();
    if (!valor) {
      problemas.push(`Preencha "${campo.rotulo}".`);
    } else if (campo.numero && !/^\d+$/.test(valor)) {
      problemas.push(`"${campo.rotulo}" aceita só números.`);
    } else if (campo.link) {
      try {
        if (new URL(valor).protocol !== "https:") throw new Error();
      } catch {
        problemas.push(`"${campo.rotulo}" precisa ser um link que começa com https://.`);
      }
    }
  }
  if (definicao.abertura) {
    const abertura = (valores[ABERTURA] || "").trim();
    if (!abertura) problemas.push('Preencha "Texto de abertura".');
    else if (abertura.length > ABERTURA_MAXIMA) problemas.push(`"Texto de abertura" passa de ${ABERTURA_MAXIMA} caracteres.`);
  }
  return problemas;
}

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

const LOGO_CID = "cid:logo-treinavisa";

/** Do fim da saudação até o fim do bloco de abertura, nos modelos de entrega. */
const TRECHO_ABERTURA = /(\{\{NOME_CLIENTE\}\}<\/strong>,<\/p>)[\s\S]*?(\n\s*<\/td>)/;
const ESTILO_PARAGRAFO = "font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.62;color:#16203C;";

function paragrafosDaAbertura(texto: string): string {
  const paragrafos = texto
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragrafos
    .map((p, i) => {
      const margem = i === paragrafos.length - 1 ? 26 : 15;
      const conteudo = esc(p)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");
      return `\n      <p style="margin:0 0 ${margem}px;${ESTILO_PARAGRAFO}">${conteudo}</p>`;
    })
    .join("");
}

/**
 * Aviso fixo dos e-mails de entrega, logo abaixo do botão da pasta: o link é o backup,
 * a cliente edita numa cópia dela.
 */
const AVISO_BACKUP = `<!-- BACKUP -->
  <tr>
    <td class="pad" style="padding:22px 34px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#E8EEFB" style="background-color:#E8EEFB;border-left:4px solid #4A6ED2;">
        <tr><td style="padding:18px 22px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#16203C;">
          <strong>A pasta digital deste link é o seu backup.</strong><br>
          Por isso, a versão original não pode ser modificada direto no link.
          Para editar, faça uma cópia ou baixe a pasta ou o arquivo desejado para a sua nuvem ou o seu dispositivo.
          Não fazemos controle das cópias modificadas por terceiros.
        </td></tr>
      </table>
    </td>
  </tr>

  `;

/** HTML final. "previa" troca a logo pelo data:image para aparecer no iframe do app. */
export function montarEmail(tipo: TipoEmail, valores: Record<string, string>, modo: "envio" | "previa"): string {
  let html: string = MODELOS_HTML[tipo];
  if (definicaoEmail(tipo)?.abertura) {
    const abertura = (valores[ABERTURA] || "").trim() || aberturaInicial(tipo);
    html = html.replace(TRECHO_ABERTURA, (_, saudacao: string, fim: string) => `${saudacao}${paragrafosDaAbertura(abertura)}${fim}`);
    html = html.replace("<!-- GUIA -->", `${AVISO_BACKUP}<!-- GUIA -->`);
  }
  for (const campo of definicaoEmail(tipo)?.campos || []) {
    const valor = (valores[campo.chave] || "").trim();
    const reserva = campo.link ? "#" : `[${campo.rotulo.toLowerCase()}]`;
    html = html.split(`{{${campo.chave}}}`).join(esc(valor || reserva));
  }
  if (modo === "previa") html = html.split(LOGO_CID).join(`data:image/png;base64,${LOGO_TREINAVISA_PNG_BASE64}`);
  return html;
}
