/** Cabeçalho do Dashboard no estilo editorial. É uma versão só desta tela do PageHeader
 * (components/layout/PageHeader.tsx), que as outras telas continuam usando sem mudança.
 * Mesmo título, mesmo texto e mesmas ações; muda só o visual: título em Archivo e sem o
 * quadradinho do ícone (era só enfeite). */
import type { ReactNode } from "react";
import { ENTRADA, atrasoDaEntrada } from "./estiloEditorial";

export function CabecalhoEditorial({ titulo, descricao, acoes }: {
  titulo: string; descricao: ReactNode; acoes: ReactNode;
}) {
  return (
    <header className={`${ENTRADA} flex flex-wrap items-end justify-between gap-x-6 gap-y-4`} style={atrasoDaEntrada(0)}>
      <div className="min-w-0 max-w-3xl flex-1 basis-[26rem]">
        <h1 className="text-balance font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-white">{titulo}</h1>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-zinc-300">{descricao}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>
    </header>
  );
}
