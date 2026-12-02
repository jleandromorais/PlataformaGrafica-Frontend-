import { dicaDe } from "../../utils/glossario";
import { NavLink } from "react-router-dom";
import { X, LogOut, Moon, Sun } from "lucide-react";
import { useTema } from "../../utils/tema";
import { useAuth } from "../../auth/AuthContext";
import { numeroDoModulo, etapaDoModulo } from "../../utils/etapasDoCiclo";
import { GRUPOS_DO_MENU, MODULOS } from "./modulos";
import { LogoEquilibrium } from "../ui/LogoEquilibrium";

/* Estilo "editorial técnico" (docs/specs/SPEC_VISUAL_EDITORIAL.md): filetes de 1px no lugar de
   caixas, cantos arredondados, o azul principal como único destaque e uma curva de animação só. */

/** "1" → "01", como a trilha do Painel do Ciclo. */
const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoEquilibrium className={`shrink-0 text-white ${compact ? "h-6 w-auto" : "h-7 w-auto"}`} />
      <div className="flex flex-col">
        <span className="font-display text-[0.98rem] font-extrabold leading-tight tracking-[-0.01em] text-white">
          Equilibrium ARPE
        </span>
        {!compact && (
          <span className="mt-0.5 text-[0.68rem] leading-tight text-zinc-500">Conta Gráfica · Agência de Regulação de Pernambuco</span>
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  aberto: boolean;
  onFechar: () => void;
}

export function Sidebar({ aberto, onFechar }: SidebarProps) {
  const { usuario, sair } = useAuth();
  const { tema, alternar } = useTema();
  return (
    <>
      {/* Véu da gaveta no mobile */}
      <div
        onClick={onFechar}
        aria-hidden
        className={`fixed inset-0 z-30 bg-black/60 transition-opacity duration-240 ease-editorial motion-reduce:transition-none lg:hidden ${
          aberto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[16.5rem] shrink-0 flex-col border-r border-linha bg-rail text-zinc-300
          transition-transform duration-240 ease-editorial motion-reduce:transition-none
          lg:static lg:z-auto lg:translate-x-0
          ${aberto ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Faixa com as três cores do símbolo da ARPE */}
        <div className="flex h-1 shrink-0" aria-hidden>
          <span className="flex-1 bg-arpe-amarelo" /><span className="flex-1 bg-arpe-vermelho" /><span className="flex-1 bg-arpe-verde" />
        </div>
        <div className="flex h-16 items-center justify-between border-b border-linha px-5 lg:h-20 lg:px-5">
          <Brand />
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar menu"
            className="p-1.5 text-zinc-500 transition-colors duration-160 ease-editorial hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Módulos" className="flex-1 overflow-y-auto px-3 py-4">
          {GRUPOS_DO_MENU.map((g, gi) => (
            <div key={g.titulo ?? gi} className={gi > 0 ? "mt-5" : ""}>
              {g.titulo && (
                <div className="mb-1.5 flex items-center gap-2 px-3">
                  <span className="font-rotulo text-(length:--text-rotulo) leading-4 tracking-rotulo text-rotulo">
                    {g.titulo}
                  </span>
                  <span className="h-px flex-1 bg-linha" aria-hidden />
                </div>
              )}
              <ul>
                {g.itens.map((key) => {
                  const { to, icon: Icon, nome, sigla } = MODULOS[key];
                  const numero = numeroDoModulo(key);
                  const automatico = etapaDoModulo(key)?.tipo === "automatico";
                  return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      title={sigla ? dicaDe(sigla) : undefined}
                      onClick={onFechar}
                      className={({ isActive }) =>
                        `group relative flex items-start gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-160 ease-editorial focus-visible:outline-offset-[-2px] ${
                          isActive
                            ? "bg-white/[0.05] text-white"
                            : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {/* Filete azul à esquerda: inteiro na tela aberta, pela metade no hover. */}
                          <span
                            aria-hidden
                            className={`absolute inset-y-2 left-0 w-0.5 origin-center rounded-full bg-primaria transition-transform duration-240 ease-editorial motion-reduce:transition-none ${
                              isActive ? "scale-y-100" : "scale-y-0 group-hover:scale-y-50"
                            }`}
                          />
                          {/* Coluna do número: vazia nos itens sem passo, para os ícones ficarem alinhados. */}
                          {numero === null ? (
                            <span aria-hidden className="w-4 shrink-0" />
                          ) : (
                            <span
                              className={`mt-[0.2rem] w-4 shrink-0 font-rotulo text-(length:--text-rotulo) leading-4 tabular-nums transition-colors duration-160 ease-editorial ${
                                isActive ? "text-acento-texto" : "text-rotulo"
                              }`}
                            >
                              <span className="sr-only">Passo </span>{doisDigitos(numero)}
                            </span>
                          )}
                          <Icon
                            size={16}
                            className={`mt-0.5 shrink-0 transition-colors duration-160 ease-editorial ${
                              isActive ? "text-primaria" : "text-zinc-600 group-hover:text-zinc-400"
                            }`}
                          />
                          {sigla ? (
                            <span className="min-w-0 leading-tight">
                              <span className="block font-semibold">
                                {sigla}
                                {automatico && <span className="ml-1.5 text-[0.68rem] font-normal text-zinc-500">calculado sozinho</span>}
                              </span>
                              <span className={`block text-[0.72rem] font-normal ${isActive ? "text-zinc-300" : "text-zinc-500 group-hover:text-zinc-400"}`}>
                                {nome}
                              </span>
                            </span>
                          ) : (
                            <span className="min-w-0 leading-tight">{nome}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-1 border-t border-linha p-3">
          <button
            type="button"
            onClick={alternar}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-400 transition-colors duration-160 ease-editorial hover:bg-white/[0.03] hover:text-white focus-visible:outline-offset-[-2px]"
          >
            {tema === "escuro" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
            {tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
          </button>
          {usuario && (
            <div className="flex items-center gap-2.5 rounded-lg border border-linha px-3 py-2.5">
              <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-linha-forte font-display text-xs font-extrabold uppercase text-white">
                {usuario.nome.trim().charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-200">{usuario.nome}</p>
                <p className="truncate font-rotulo text-[0.66rem] text-zinc-500">{usuario.email}</p>
              </div>
              <button
                type="button"
                onClick={sair}
                aria-label="Sair"
                title="Sair"
                className="p-1.5 text-zinc-500 transition-colors duration-160 ease-editorial hover:text-white"
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
