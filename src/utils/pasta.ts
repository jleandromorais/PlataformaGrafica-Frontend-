import type { ArquivoDaPasta } from "../api";
import { NOME_PRAZO_ESGOTADO } from "../api/client";

/** Arquivos de uma pasta escolhida no navegador (input com webkitdirectory),
 * com o caminho relativo SEM a pasta raiz. `extensoes` sem ponto, minúsculas. */
export function lerPasta(lista: FileList, extensoes: string[]): { raiz: string; arquivos: ArquivoDaPasta[] } {
  let raiz = "";
  const arquivos: ArquivoDaPasta[] = [];
  Array.from(lista).forEach((f) => {
    const partes = (f.webkitRelativePath || f.name).split("/");
    raiz = partes.length > 1 ? partes[0] : raiz;
    const ext = f.name.toLowerCase().split(".").pop() ?? "";
    if (!extensoes.includes(ext)) return;
    arquivos.push({ arquivo: f, caminho: partes.length > 1 ? partes.slice(1).join("/") : f.name });
  });
  return { raiz, arquivos };
}

// ── Pasta que o navegador lembra (Chrome/Edge) ───────────────────────────────
// Ao ARRASTAR a pasta (utils/soltarPasta), o Chrome/Edge entrega também uma "chave"
// (getAsFileSystemHandle) que pode ser guardada (utils/lembrar) e relida depois de
// recarregar, SE o navegador ainda der a permissão sem perguntar. O Painel do Ciclo não
// usa mais o showDirectoryPicker nem pede permissão: os dois mostram o aviso do Chrome
// "Permitir que este site veja e copie arquivos?". Os tipos não estão no TS.

type Permissao = "granted" | "denied" | "prompt";
export interface ChavePasta {
  kind: "directory";
  name: string;
  values(): AsyncIterable<ChavePasta | { kind: "file"; name: string; getFile(): Promise<File> }>;
  queryPermission(o: { mode: "read" }): Promise<Permissao>;
  requestPermission(o: { mode: "read" }): Promise<Permissao>;
}

/** Um arquivo da pasta: já aberto (input comum) ou só a "alça", aberta na hora de enviar. */
export type ArquivoDaPastaCiclo = File | { getFile(): Promise<File> };

/** Arquivos da pasta: caminho sem a pasta raiz → arquivo (como o input com webkitdirectory). */
export interface PastaLida { raiz: string; arquivos: Map<string, ArquivoDaPastaCiclo> }

/** Pasta grande, no OneDrive ou em rede pode travar a leitura no navegador sem nunca dar erro. */
export const PRAZO_LEITURA_MS = 60_000;
const DICA_PRAZO = "Se a pasta está no OneDrive ou na rede, copie-a para o disco local (ex.: C:\\Notas) "
  + "ou use o .zip da pasta, e tente de novo.";

/** Espera `p` até `ms`; passou do prazo → erro com a mensagem (o que travou e o que fazer). */
export function comPrazo<T>(p: Promise<T>, ms: number, mensagem: string): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const prazo = new Promise<never>((_, rejeitar) => {
    t = setTimeout(() => rejeitar(Object.assign(new Error(mensagem), { name: NOME_PRAZO_ESGOTADO })), ms);
  });
  return Promise.race([p, prazo]).finally(() => clearTimeout(t));
}

export const abrirArquivo = (a: ArquivoDaPastaCiclo): Promise<File> => (a instanceof File
  ? Promise.resolve(a)
  : comPrazo(a.getFile(), PRAZO_LEITURA_MS, `o navegador não conseguiu abrir um arquivo da pasta em 1 minuto. ${DICA_PRAZO}`));

/** Mesma espera, para listar a pasta arrastada ou o .zip. */
export const lerComPrazo = <T,>(p: Promise<T>): Promise<T> =>
  comPrazo(p, PRAZO_LEITURA_MS, `A leitura da pasta passou de 1 minuto e foi interrompida. ${DICA_PRAZO}`);

// Só lista os nomes: abrir cada arquivo (getFile) com milhares deles, em OneDrive ou
// rede, levava minutos. O mapa só precisa dos nomes; o Processar abre na hora de enviar.
async function lerChave(chave: ChavePasta, prefixo = "", saida = new Map<string, ArquivoDaPastaCiclo>()) {
  const filhos: Promise<unknown>[] = [];
  for await (const item of chave.values()) {
    const caminho = prefixo + item.name;
    if (item.kind === "file") saida.set(caminho, item);
    else filhos.push(lerChave(item, `${caminho}/`, saida));
  }
  await Promise.all(filhos);
  return saida;
}

/** Lê todos os arquivos da pasta (é a parte demorada: pastas grandes têm milhares). */
export async function lerPastaDaChave(chave: ChavePasta): Promise<PastaLida> {
  return { raiz: chave.name, arquivos: await lerChave(chave) };
}

/** Relê uma pasta guardada só se o navegador ainda der a permissão SEM perguntar
 * (queryPermission não mostra aviso). Precisaria perguntar → null: arraste de novo. */
export async function reabrirPasta(chave: ChavePasta, prazoMs = 10_000): Promise<PastaLida | null> {
  if (typeof chave?.queryPermission !== "function") return null;
  // Pasta grande, no OneDrive ou em rede pode travar a listagem: passou do prazo → null (arraste de novo).
  const prazo = new Promise<null>((r) => setTimeout(() => r(null), prazoMs));
  const ler = (async () => {
    if ((await chave.queryPermission({ mode: "read" })) !== "granted") return null;
    return lerPastaDaChave(chave);
  })();
  return Promise.race([ler, prazo]);
}

/** Copia cada arquivo para a memória antes do envio. Pasta em rede/OneDrive pode falhar
 * na leitura (o Chrome só avisa na hora do upload, como "Network Error"); aqui o erro
 * aponta o arquivo e há novas tentativas para oscilações. */
export async function carregarNaMemoria(
  arquivos: ArquivoDaPasta[],
  progresso?: (feitos: number, total: number) => void,
): Promise<ArquivoDaPasta[]> {
  const saida: ArquivoDaPasta[] = [];
  for (let i = 0; i < arquivos.length; i++) {
    const { arquivo, caminho } = arquivos[i];
    let dados: ArrayBuffer | null = null;
    for (let tentativa = 1; tentativa <= 3 && !dados; tentativa++) {
      try {
        dados = await arquivo.arrayBuffer();
      } catch {
        if (tentativa < 3) await new Promise((r) => setTimeout(r, 500 * tentativa));
      }
    }
    if (!dados) {
      throw new Error(
        `Não consegui ler o arquivo "${caminho}". Se a pasta está em rede ou no OneDrive, copie-a para o disco local (ex.: C:\\Notas), escolha a pasta de novo e tente outra vez.`,
      );
    }
    saida.push({ arquivo: new File([dados], arquivo.name, { type: arquivo.type }), caminho });
    progresso?.(i + 1, arquivos.length);
  }
  return saida;
}
