# Spec: menu lateral no estilo editorial

Branch `feat/visual-sidebar` (a partir de `b3325e1`). Continuação de `SPEC_VISUAL_EDITORIAL.md` (Dashboard) e
`SPEC_VISUAL_EDITORIAL_CICLO.md` (Painel do Ciclo).

## Objetivo

O menu é a única peça presente em todas as telas. Ele precisa falar a mesma língua do Dashboard e do Painel do Ciclo
(filetes de 1px, cantos retos, azul principal como único destaque, uma curva de animação) e deixar óbvio
**onde a pessoa está** e **qual é o passo** do trimestre.

## O que muda (só classes, em `src/components/layout/Sidebar.tsx` e no cabeçalho do celular em `Layout.tsx`)

| Peça | Antes | Depois |
|---|---|---|
| Bordas e divisões | `border-white/[0.06]` | `border-linha` / `bg-linha` (token do estilo, nos dois temas) |
| Item ativo | fundo + ícone na cor do módulo (`moduleColor`) + bolinha azul | filete azul de 2px à esquerda, fundo leve, ícone em `text-primaria`, número em `text-acento-texto` |
| Hover | fundo azul translúcido | fundo neutro leve + filete pela metade (240ms, `ease-editorial`; `motion-reduce` desliga) |
| Número do passo | `1…9` em sans | `01…09` em Geist Mono, como a trilha do Ciclo; coluna reservada também nos itens sem número, para os ícones ficarem alinhados |
| Título do grupo | sans semibold | Geist Mono pequeno, **letra normal** (sem caixa alta), com filete até a borda |
| Marca | Public Sans bold | Archivo extrabold (`font-display`) |
| Rodapé | bloco com botões arredondados | duas faixas separadas por filete; avatar quadrado **sem preenchimento** (contorno `linha-forte`, inicial na tinta do tema) |
| Gaveta no celular | sombra azul, véu com desfoque, 300ms | sem sombra e sem desfoque (o véu escuro já separa), 240ms `ease-editorial`, `motion-reduce` desliga |
| Cabeçalho do celular (`Layout.tsx`) | `border-white/[0.06]`, botão `rounded-lg` | `border-linha`, botão reto, `duration-160 ease-editorial` |
| Botão de tema | `aria-pressed` e texto que muda | só o texto que muda ("Usar tema claro/escuro"); sem `aria-pressed`, que fazia o leitor de tela dizer "pressionado" |
| Foco pelo teclado | contorno com canto de 6px fora do item (cortado pela rolagem do menu) | contorno reto, por dentro do item (`outline-offset` negativo) |

## O que NÃO muda

- Rotas, ordem e grupos do menu (`modulos.ts`, `utils/etapasDoCiclo.ts`).
- Textos, `title` com a dica da sigla, `sr-only` "Passo", `aria-label`, `aria-current` do `NavLink`.
- Comportamento da gaveta (abrir, fechar no véu, no X, no Esc e ao escolher um item).
- `src/index.css` e os tokens. Nenhuma cor nova.
- A faixa com as três cores da ARPE no topo do menu: fica (decidido; é identidade, não enfeite).

## Critérios de aceite

1. Escuro e claro: o item ativo é reconhecível sem depender só da cor (filete + fundo + peso do texto).
2. Contraste AA: texto pequeno nunca usa `text-primaria` no claro (3,3:1); número ativo usa `text-acento-texto` (4,6:1).
   Ícones (não texto) ficam ≥ 3:1.
3. Nenhum canto arredondado, sombra, gradiente ou cor por módulo no menu.
4. Rótulos sem caixa alta; mono só em números e rótulos curtos (títulos de grupo, e-mail).
5. Ícones de todos os itens na mesma coluna.
6. Celular (< `lg`): gaveta abre e fecha com a mesma curva; com "reduzir movimento" ligado, sem animação.
7. `tsc`, `eslint src/components/layout` e `vitest run` passando.

## Fica para decisão

- Conferência visual no navegador (escuro, claro, hover e gaveta do celular): pendente até haver um token válido para a prévia.
