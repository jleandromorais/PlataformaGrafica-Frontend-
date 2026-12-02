import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

/** Erro de validação do FastAPI/Pydantic: `detail` vem como lista. */
interface ErroValidacao { loc?: (string | number)[]; msg?: string; type?: string }

const NOMES_CAMPOS: Record<string, string> = {
  email: "E-mail", senha: "Senha", confirmar_senha: "Repita a senha", nome: "Nome",
  arquivo: "Arquivo", periodos: "Meses do trimestre",
};

/** Tipos de erro do Pydantic em pt-BR (o `msg` original vem em inglês). */
const TIPOS_VALIDACAO: Record<string, string> = {
  missing: "obrigatório",
  string_type: "precisa ser texto",
  string_too_short: "curto demais",
  string_too_long: "longo demais",
  int_parsing: "precisa ser um número inteiro",
  float_parsing: "precisa ser um número",
  json_invalid: "dados enviados em formato inválido",
};

function textoValidacao(itens: unknown[]): string {
  return itens
    .map((item) => {
      if (typeof item === "string") return item;
      if (!item || typeof item !== "object") return "valor inválido";
      const e = item as ErroValidacao;
      // Campo = último nome conhecido no caminho (ignora "body" e índices de lista).
      const campo = [...(e.loc ?? [])].reverse().find((x) => typeof x === "string" && x in NOMES_CAMPOS);
      const msg = (e.type && TIPOS_VALIDACAO[e.type]) ?? "valor inválido";
      return `• ${campo ? `${NOMES_CAMPOS[campo as string]}: ${msg}` : msg}`;
    })
    .join("\n");
}

/** Separa a mensagem para o usuário dos detalhes técnicos; o <Alert> mostra
 * os detalhes recolhidos em "Detalhes técnicos" (para mandar ao suporte). */
export const SEPARADOR_DETALHE = "\n\u2063";

/** Nome do erro de prazo esgotado (pasta ou arquivo que o navegador n\u00e3o terminou de ler). */
export const NOME_PRAZO_ESGOTADO = "PrazoEsgotado";

/** Para `.catch`: s\u00f3 "n\u00e3o existe" (404) vira `padrao`; rede fora, 500 etc. continuam como erro. */
export const vazioSe404 = <T,>(padrao: T) => (erro: unknown): T => {
  if (axios.isAxiosError(erro) && erro.response?.status === 404) return padrao;
  throw erro;
};

/** Detalhe técnico curto: "HTTP 422 · POST /pmpv/importar-memoria". */
function linhaTecnica(erro: { config?: { method?: string; url?: string } }, status?: number): string {
  const metodo = (erro.config?.method ?? "").toUpperCase();
  const rota = (erro.config?.url ?? "").split(/[?#]/)[0]; // sem query: pode ter dados do usuário
  const onde = [metodo, rota].filter(Boolean).join(" ");
  const qual = status ? `HTTP ${status}` : "sem resposta do servidor";
  return [qual, onde].filter(Boolean).join(" · ");
}

/** "Não foi possível salvar o PR." + "Sem PMPV…" → "Não foi possível salvar o PR: sem PMPV…". */
function juntar(acao: string, motivo: string): string {
  const a = acao.trim().replace(/[.:]$/, "");
  if (!a) return motivo;
  // Mantém maiúscula de sigla no início do motivo (ex.: "PMPV zerado…").
  const inicio = /^[A-ZÀ-Ú]{2}/.test(motivo) ? motivo : motivo.charAt(0).toLowerCase() + motivo.slice(1);
  return `${a}: ${inicio}`;
}

/** Mensagem para mostrar ao usuário a partir de um erro da API.
 *
 * Sempre no formato "o que não deu certo: por quê e o que fazer". `padrao` é a
 * ação que falhou (ex.: "Não foi possível salvar o PR."); o motivo vem do
 * servidor quando ele explica, senão de uma frase por tipo de falha. Status e
 * rota vão depois de SEPARADOR_DETALHE, fora do texto principal.
 */
/** Erro que nasceu no navegador (não veio da API): o motivo para o usuário e o detalhe técnico.
 * Antes voltava só o texto padrão, sem dizer por quê (ex.: o RP de Out/2026 em 26/11). */
export function motivoDoNavegador(erro: unknown): { motivo: string; tecnico: string } | null {
  if (!(erro instanceof Error) && !(typeof DOMException !== "undefined" && erro instanceof DOMException)) return null;
  const { name, message } = erro as Error;
  const tecnico = `erro no navegador · ${name}${message ? `: ${message}` : ""}`;
  // Prazo esgotado ao ler pasta/arquivo (utils/pasta.ts): a própria mensagem já diz o que fazer.
  if (name === NOME_PRAZO_ESGOTADO) return { motivo: message, tecnico };
  if (name === "NotFoundError" || name === "NotReadableError") {
    return {
      motivo: "não consegui abrir um arquivo da pasta no seu computador. Ele pode ter sido movido, renomeado ou alterado "
        + "depois que a pasta foi carregada. Carregue a pasta de novo e processe outra vez.",
      tecnico,
    };
  }
  if (name === "NotAllowedError" || name === "SecurityError") {
    return { motivo: "o navegador não deu permissão para ler a pasta. Carregue a pasta de novo e aceite o pedido de acesso.", tecnico };
  }
  return { motivo: "aconteceu um erro aqui no navegador. Recarregue a página e tente de novo; se continuar, mande um print desta mensagem para o suporte.", tecnico };
}

export function mensagemDeErro(erro: unknown, padrao: string): string {
  if (axios.isCancel(erro)) return ""; // cancelada pela própria tela: nada a mostrar
  if (!axios.isAxiosError(erro)) {
    const local = motivoDoNavegador(erro);
    return local ? juntar(padrao, local.motivo) + SEPARADOR_DETALHE + local.tecnico : padrao;
  }

  const status = erro.response?.status;
  const detalhe = SEPARADOR_DETALHE + linhaTecnica(erro, status);
  if (!erro.response) {
    const motivo = erro.code === "ECONNABORTED" || erro.code === "ETIMEDOUT"
      ? "o servidor demorou demais para responder. Tente de novo; com arquivos grandes, pode levar alguns minutos."
      : "sem conexão com o servidor. Verifique sua internet e tente de novo. Se a internet estiver normal, "
        + "o sistema pode estar sendo atualizado: aguarde 1 a 2 minutos e tente outra vez.";
    return juntar(padrao, motivo) + detalhe;
  }

  const corpo = erro.response.data as { detail?: unknown; codigo?: string } | undefined;
  const detail = corpo?.detail;
  let motivo: string;
  if (typeof detail === "string" && detail.trim()) motivo = detail.trim();
  else if (Array.isArray(detail) && detail.length) motivo = `alguns campos estão inválidos:\n${textoValidacao(detail)}`;
  else if (status === 401) motivo = "sua sessão expirou. Entre novamente para continuar.";
  else if (status === 403) motivo = "você não tem permissão para fazer isso. Peça acesso a um administrador.";
  else if (status === 404) motivo = "o item pedido não foi encontrado (pode ter sido apagado). Recarregue a página e tente de novo.";
  else if (status === 413) motivo = "o arquivo é grande demais para o servidor. Envie um arquivo menor ou divida em partes.";
  else if (status && status >= 500) motivo = "aconteceu um erro inesperado no servidor. Tente de novo em instantes; "
    + "se continuar, mande um print desta mensagem para o suporte.";
  else motivo = "tente de novo; se continuar, mande um print desta mensagem para o suporte.";
  const codigo = corpo?.codigo ? ` · código ${corpo.codigo}` : "";
  return juntar(padrao, motivo) + detalhe + codigo;
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    // Downloads (Word, NT, Excel) pedem `blob`: o erro JSON do back chega dentro do Blob e o
    // motivo/código se perdiam. Lê o texto e devolve como objeto, igual às outras rotas.
    const dados = err.response?.data;
    if (typeof Blob !== "undefined" && dados instanceof Blob && dados.type.includes("json")) {
      try { err.response.data = JSON.parse(await dados.text()); } catch { /* mantém o Blob */ }
    }
    console.error("[API Error]", err.config?.method?.toUpperCase(), err.config?.url, err.response?.status, err.response?.data ?? err.message);
    return Promise.reject(err);
  }
);
