# Spec — Visual editorial: Painel do Ciclo

> Branch `feat/visual-editorial` (worktree `Front_end-visual`, sem merge com `feat-animacoes` nesta etapa).
> Escopo: **somente a tela do Painel do Ciclo** (`src/pages/Ciclo/*`).
> Nenhuma fórmula, rota, texto de tela, cálculo, campo de API ou componente compartilhado (`PageHeader`, `KpiCard`, `Button`, `Alert`, `index.css`) é alterado.
> Referência: o estilo editorial inspirado em `asklionel.tech` já aprovado no Dashboard (`SPEC_VISUAL_EDITORIAL.md`), respeitando a preferência do usuário por **rótulos em letra normal (sem CAIXA ALTA espaçada)** e destaque no **azul principal** (`--color-primaria`).

## 1. O que muda (e o que NÃO muda)

| Bloco | Antes | Depois (editorial) |
|---|---|---|
| Cabeçalho | `PageHeader` com quadradinho de ícone arredondado | Cabeçalho editorial (`Archivo` extrabold 3xl, sem ícone decorativo), mantendo exatamente o título e a descrição de `MODULOS.ciclo`. |
| Seletor de trimestre | Card arredondado `rounded-xl` com pílulas azuis | Faixa horizontal entre filetes de 1px (`border-y border-linha-forte`), ano em `Archivo` tabular, trimestres retos com filete inferior de 2px em `--color-primaria` no trimestre selecionado, andamento em `Geist Mono` tabular (letra normal). |
| Próximo passo (`ProximoPassoBloco`) | Card `rounded-xl` com `border-l-4` | Bloco reto `border border-linha border-l-2 bg-panel`, borda esquerda em `--color-primaria` (ação principal) ou cor semântica (verde/âmbar/vermelho), título em `Archivo`, subtítulo em `Geist Mono` (letra normal), botão reto (`rounded-none!`). |
| Trilha dos 9 passos (`sticky`) | Card `rounded-xl shadow-lg` com `border-t-4` | Faixa editorial fixa entre filetes (`border-y border-linha-forte bg-canvas/95 backdrop-blur-sm`), divisores de 1px (`divide-linha`), índices `01`–`09` em `Geist Mono` tabular, sigla em `Archivo`, subtítulo em `Geist Mono`, filete superior de 2px em `--color-primaria` no passo aberto e verde sutil nos concluídos, selo `Próximo` reto. |
| Resumo dos 9 passos | 9 cards `rounded-xl` separados | Seções editoriais separadas por filete superior de 1px (`border-t border-linha-forte pt-5 sm:pt-6`), índice `01`–`09` em `Geist Mono`, título em `Archivo`, chips de meses retos (`border-linha` / semântica) em `Geist Mono` tabular, botões retos. |
| Blocos de trabalho (`Processar a pasta`, `SubpassoRecolhivel`, `SR`, `PR`, `PV`, `AoFechar`, `MapaPasta`) | Cards `rounded-xl` com bordas genéricas | Blocos retos com filetes `border-linha`/`border-linha-forte`, títulos em `Archivo`, botões retos (`rounded-none!`), valores finais de PR/PV/Tarifa média em `Archivo` tabular (sem truncar e mantendo as 4 casas e `m³`). |
| Tabelas internas (`SR`, `PR`, `Processar`, `MapaPasta`) | `Public Sans`, `tabular-nums`, densidade atual | **Mantidas intactas** em `Public Sans` e `tabular-nums` (conforme regra da spec do Dashboard: tabelas não recebem tipografia display nem `uppercase`). |

## 2. Regras de segurança e acessibilidade

1. **Zero cálculo novo e zero mudança de texto/rota:** todas as props, `id`s de rolagem (`ID_PASTA`, `ID_SR`, `ID_PR`, `ID_PV`, `ID_ENTREGAS`, `ID_COMPARAR`, `ID_APROVACAO`, `ID_PROCESSAR`), `aria-label`, `aria-current`, `aria-checked`, `role` e handlers permanecem iguais.
2. **Sem CAIXA ALTA espaçada:** rótulos em `Geist Mono` (`font-rotulo`) ficam em caixa normal — evita "cara de IA" e protege unidades como `m³` e `R$/m³`.
3. **Dois temas (claro e escuro):** usa apenas os tokens já validados em `src/index.css` (`--color-linha`, `--color-linha-forte`, `--color-rotulo`, `--color-primaria`, `--font-display`, `--font-rotulo`, `--ease-editorial`, `--animate-entrada`), sem adicionar nada em `src/index.css`.
4. **Movimento reduzido:** a entrada em cascata (`animate-entrada`) só roda nos blocos do topo na 1ª montagem e já é zerada por `prefers-reduced-motion: reduce` e `:root[data-reduce-motion="true"]`.

## 3. Arquivos tocados (apenas em `src/pages/Ciclo/`)

- `src/pages/Ciclo/index.tsx`
- `src/pages/Ciclo/ProximoPassoBloco.tsx`
- `src/pages/Ciclo/SubpassoRecolhivel.tsx`
- `src/pages/Ciclo/DetalheDoPMPV.tsx`
- `src/pages/Ciclo/SRDoTrimestre.tsx`
- `src/pages/Ciclo/PRDoTrimestre.tsx`
- `src/pages/Ciclo/PVDoTrimestre.tsx`
- `src/pages/Ciclo/AoFechar.tsx`
- `src/pages/Ciclo/CartaoTarifaMedia.tsx`
- `src/pages/Ciclo/AguardandoAprovacao.tsx`
- `src/pages/Ciclo/MapaPasta.tsx`

## 4. Critérios de aceite

- `tsc -b`, `npm run lint`, `npm test` (470 testes) e `npm run build` passam com zero erros.
- Nenhum arquivo fora de `src/pages/Ciclo/` e `docs/specs/` é modificado.
- Visual consistente com o Dashboard editorial aprovado nos temas claro e escuro, sem números truncados e sem alteração de nenhuma regra do ciclo.
