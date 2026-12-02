import { dicaDe } from "../../utils/glossario";
import { NavLink } from "react-router-dom";
import { X, LogOut, Moon, Sun } from "lucide-react";
import { useTema } from "../../utils/tema";
import { moduleColor } from "../../theme";
import { useAuth } from "../../auth/AuthContext";
import { numeroDoModulo, etapaDoModulo } from "../../utils/etapasDoCiclo";
import { GRUPOS_DO_MENU, MODULOS } from "./modulos";
import { LogoEquilibrium } from "../ui/LogoEquilibrium";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoEquilibrium className={`shrink-0 text-white ${compact ? "h-6 w-auto" : "h-7 w-auto"}`} />
      <div className="flex flex-col">
        <span className="font-display text-[0.95rem] font-extrabold leading-tight tracking-[-0.01em] text-white">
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
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
          aberto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[16.5rem] shrink-0 flex-col border-r border-linha bg-rail text-zinc-300
          transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          lg:static lg:z-auto lg:translate-x-0
          ${aberto ? "translate-x-0 shadow-[8px_0_32px_rgba(16,39,89,0.2)]" : "-translate-x-full"}`}
      >
        {/* Faixa com as três cores do símbolo da ARPE */}
        <div className="flex h-0.5 shrink-0" aria-hidden>
          <span className="flex-1 bg-arpe-amarelo" /><span className="flex-1 bg-arpe-vermelho" /><span className="flex-1 bg-arpe-verde" />
        </div>
        <div className="flex h-16 items-center justify-between border-b border-linha px-5 lg:h-20 lg:px-5">
          <Brand />
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar menu"
            className="p-1.5 text-rotulo transition-colors duration-160 ease-editorial hover:bg-white/[0.05] hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Módulos" className="flex-1 overflow-y-auto px-2.5 py-4">
          {GRUPOS_DO_MENU.map((g, gi) => (
            <div key={g.titulo ?? gi} className={gi > 0 ? "mt-5" : ""}>
              {g.titulo && (
                <div className="mb-2 flex items-center gap-2 px-3">
                  <span className="font-rotulo text-[0.6875rem] font-medium text-rotulo">
                    {g.titulo}
                  </span>
                  <span className="h-px flex-1 bg-linha" aria-hidden />
                </div>
              )}
              <ul className="space-y-0.5">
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
                        `group relative flex items-start gap-2.5 px-3 py-2 text-sm font-medium transition-colors duration-160 ease-editorial ${
                          isActive
                            ? "bg-white/[0.05] text-white before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primaria"
                            : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-100"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {numero !== null && (
                            <span className={`mt-0.5 w-4 shrink-0 font-rotulo text-[0.6875rem] font-medium tabular-nums ${
                              isActive ? "text-acento-texto" : "text-rotulo"
                            }`}>
                              <span className="sr-only">Passo </span>{String(numero).padStart(2, "0")}
                            </span>
                          )}
                          <Icon
                            size={15}
                            className={`mt-0.5 shrink-0 transition-colors duration-160 ease-editorial ${
                              isActive ? moduleColor[key] : "text-rotulo group-hover:text-zinc-300"
                            }`}
                          />
                          {sigla ? (
                            <span className="min-w-0 leading-tight">
                              <span className="block font-display text-[0.84rem] font-bold tracking-[-0.01em]">
                                {sigla}
                                {automatico && <span className="ml-1.5 font-rotulo text-[0.65rem] font-normal text-rotulo">auto</span>}
                              </span>
                              <span className={`block text-[0.72rem] font-normal ${isActive ? "text-zinc-300" : "text-rotulo group-hover:text-zinc-300"}`}>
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

        <div className="space-y-2.5 border-t border-linha p-3.5">
          <button
            type="button"
            onClick={alternar}
            aria-pressed={tema === "escuro"}
            className="flex w-full items-center justify-between border border-linha bg-white/[0.02] px-3 py-2 font-rotulo text-xs font-medium text-zinc-300 transition-colors duration-160 ease-editorial hover:border-linha-forte hover:bg-white/[0.05] hover:text-white"
          >
            <span className="flex items-center gap-2">
              {tema === "escuro" ? <Sun size={14} aria-hidden /> : <Moon size={14} aria-hidden />}
              {tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            </span>
            <span className="text-[0.65rem] text-rotulo" aria-hidden>{tema === "escuro" ? "Escuro" : "Claro"}</span>
          </button>
          {usuario && (
            <div className="flex items-center gap-2.5 border border-linha bg-white/[0.02] px-3 py-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-primaria font-display text-xs font-extrabold uppercase text-paper">
                {usuario.nome.trim().charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-100">{usuario.nome}</p>
                <p className="truncate font-rotulo text-[0.65rem] text-rotulo">{usuario.email}</p>
              </div>
              <button
                type="button"
                onClick={sair}
                aria-label="Sair"
                title="Sair"
                className="p-1.5 text-rotulo transition-colors duration-160 ease-editorial hover:bg-white/[0.06] hover:text-white"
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
