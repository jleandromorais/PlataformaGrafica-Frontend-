# Spec — Visual editorial: piloto na faixa de KPIs do Dashboard

> Branch `feat/visual-editorial` (worktree `Front_end-visual`, a partir de `1495729`).
> Escopo aprovado: **só o piloto** (os 6 indicadores do topo da Visão geral). Nada de cálculo muda;
> os números continuam vindo de `GET /dashboard` (`ultimo_mes`, `historico`).
> Referência estudada: estilo "editorial" (Archivo 900 + Geist Mono em maiúsculas, quase monocromático,
> filetes de 1px, sem cards nem sombras, uma curva de animação só).

## 0. Veredito

O estilo serve bem a **uma faixa de 6 números de leitura rápida** e serve mal a tabelas. Por isso o piloto
fica restrito à faixa de KPIs do Dashboard, e quatro coisas da referência **não** vêm: número que "conta"
até o valor, número cortado com "…", rótulo em maiúsculas que altera unidade (m³ → M³) e cinza da
referência no tema claro (reprova AA).

## 1. Estado atual do piloto (o que existe e o que está errado)

| Onde | Hoje | Problema | Severidade |
|---|---|---|---|
| `src/pages/Dashboard/index.tsx:55-67` | Ordem CGR, RET, CGF, RP, RPV, SCG | Não segue a cadeia da fórmula (CGR → CGF → RPV → RET → RP → SCG). O analista lê RPV antes de ver as duas parcelas que o formam. | Confunde |
| `src/components/ui/KpiCard.tsx:82` | Valor com `truncate` | Valor monetário pode virar "R$ 12.345.6…" sem aviso. Esconder dígito de um número da Conta Gráfica é inaceitável. Com número maior, o risco aumenta. | Bloqueia |
| `src/components/ui/estilosCard.ts:13` + `src/index.css:344-363` | `card-hover`: fundo azul, anel, sombra e sobe 2px no hover | O card **não é clicável** (não é link nem botão). O efeito promete uma ação que não existe. | Confunde |
| `src/components/ui/KpiCard.tsx:63-66` | Chip colorido com ícone por indicador | 6 cores + 6 ícones competem com o número. A ligação com o gráfico (mesma cor da série) é útil e deve ficar, mas com menos tinta. | Polimento |
| `src/pages/Dashboard/index.tsx:386-388` e `:434-449` | O mês dos cards está só na descrição do cabeçalho e no aviso de incompletos | A faixa não diz de que mês são os números. "Onde estou?" exige ler o parágrafo de cima. | Confunde |
| `src/pages/Dashboard/index.tsx:208` | Zero em `text-zinc-600` | No escuro, `#70707a` sobre `#0b0e14` = 3,94:1. Só passa porque o número é grande (≥ 24px = texto grande, mínimo 3:1). Se o tamanho cair, reprova. | Polimento |

## 2. O que o piloto entrega (comportamento)

Uma **faixa** (não 6 cards) com os 6 indicadores do último mês completo:

```
ÚLTIMO MÊS COMPLETO · SET/2026                                      (rótulo da faixa, mono)
──────────────────────────────────────────────────────────────────────────────────────── 1px
 R$ 98.765.432,10   │ R$ 91.234.567,89   │ R$ 7.530.864,21
 ■ CGR · CUSTO DO GÁS RECEBIDO │ ■ CGF · ...  │ ■ RPV · ...
 ↗ +R$ 1,2 mi vs ago/2026      │ ...          │ ...
──────────────────────────────────────────────────────────────────────────────────────── 1px
 RET               │ RP                 │ = SCG
──────────────────────────────────────────────────────────────────────────────────────── 1px
```

1. **Ordem da fórmula:** CGR, CGF, RPV, RET, RP, SCG (mudar só o array `KPI_CAMPOS`, `index.tsx:60-67`).
   O rótulo do SCG começa com "= " (texto, não ícone), lembrando que ele é o resultado.
   As cores de série de cada sigla **não mudam** (são as do gráfico abaixo).
2. **Rótulo da faixa** em mono: `ÚLTIMO MÊS COMPLETO · {ultimoMes.periodo}` (período em maiúsculas, ex.: "SET/2026").
   O `<h2 className="sr-only">` de `KpiCard.tsx:37` vira visível com esse texto.
3. **Célula:** número grande em cima; embaixo, rótulo mono "SIGLA · NOME" com um quadrado de 8px na cor da
   série (substitui o chip com ícone); depois a linha de tendência que já existe (`Tendencia`, `index.tsx:218-234`).
   O nome completo continua no `title` e, se não couber, quebra linha (não corta).
4. **Divisão:** filetes de 1px (`--color-linha`) entre colunas e entre linhas da grade; sem fundo de card,
   sem sombra, sem cantos arredondados, sem hover. Grade: 1 coluna (< sm), 2 (sm), 3 (xl). Não há 6 em linha
   (ver risco R1).
5. **Número:** Archivo, peso 800, `tabular-nums`, tamanho fluido pela largura da célula (container query),
   **nunca** `truncate`. O `Valor` (`src/components/ui/Valor.tsx`) continua: "R$" a 0,6em e centavos a
   0,7em em cor secundária. Negativo segue em `text-red-400` **com** o sinal "−" (`MENOS`, `utils/format.ts:3`):
   a cor nunca é o único sinal.
6. **Animação:** a faixa entra uma única vez, na primeira carga (opacidade 0 → 1 e 4px → 0 em 360ms, curva
   editorial, sem escalonar célula a célula). Troca de ano/recarregar **não** anima a entrada: só a
   opacidade de "atualizando" que já existe (`KpiCard.tsx:36`), agora com 160ms. Proibido contar o número
   de 0 até o valor (mostra valores falsos durante a animação).

### Estados

| Estado | Comportamento |
|---|---|
| Carregando (1ª vez) | Faixa e filetes já desenhados; rótulo "ÚLTIMO MÊS COMPLETO" sem o mês; em cada célula, rótulo e sigla visíveis e o número vira `Skeleton` com a altura exata do número (sem pulo ao chegar). `aria-busy` na seção (já existe). |
| Atualizando (troca de ano) | Faixa a 50% de opacidade (transição 160ms). Números antigos continuam visíveis até chegarem os novos. |
| Vazio (`!ultimoMes && !loading && !erro`) | Mantém o `EmptyState` atual (`index.tsx:455-461`), mas sem o `PANEL` arredondado: um bloco entre dois filetes, com o texto atual. |
| Erro | `Alert variant="error"` atual (`index.tsx:429`); a faixa não é desenhada vazia com zeros. |
| Mês incompleto mais recente | O aviso atual (`index.tsx:434-449`) fica; o rótulo da faixa mostra o mês que os números são, o que resolve a ambiguidade. |
| Valor zero | `text-zinc-600` atual, sem centavos destacados (`index.tsx:206-213`). |
| Sem mês anterior | "Sem comparativo" (atual, `index.tsx:219`). |

## 3. Tokens do piloto (onde mexer)

Todos em `src/index.css`. Padrão do projeto: valor do **tema claro** em `@theme` (linhas 18-112) e
redefinição no **escuro** em `:root[data-theme="dark"]` (linhas 141-229). Nada no `theme.ts`.
Atenção: a raiz é `font-size: 112.5%` (`index.css:251`), então **1rem = 18px** e os breakpoints do
Tailwind v4 (em rem) ficam maiores (xl = 80rem = 1440px).

### 3.1 Fontes

- `index.html:8`: acrescentar Archivo e Geist Mono no mesmo link do Google Fonts (o CSP em `vercel.json`
  já libera `fonts.googleapis.com`/`fonts.gstatic.com`; sem dependência nova no npm):
  `family=Archivo:wght@600..900&family=Geist+Mono:wght@400;500&family=Public+Sans:wght@400;500;600;700&display=swap`
- `@theme`:
  - `--font-display: "Archivo", "Public Sans", system-ui, sans-serif;` → `font-display`
  - `--font-rotulo: "Geist Mono", ui-monospace, "Cascadia Mono", monospace;` → `font-rotulo`
  - **Não** sobrescrever `--font-mono`: ele já é usado em `CardFormula.tsx`, `ComparacaoPlanilha.tsx` (4×),
    `ComoFunciona/AsContas.tsx` e mudaria telas fora do piloto.
  - `--font-sans` (Public Sans, `index.css:104`) continua o texto do app.

### 3.2 Tamanhos, pesos, espaçamento

| Token | Valor | Uso |
|---|---|---|
| `--text-rotulo` | `0.6875rem` (12,4px) / line-height `1rem` | Rótulo mono da célula e da faixa. Nunca menor que isso. |
| `--tracking-rotulo` | `0.04em` | `tracking-rotulo` nos rótulos mono. |
| `--text-kpi` | `clamp(1.5rem, 7cqi, 2.5rem)` (27–45px) / line-height `1.1` | Número. `cqi` exige `@container` (inline-size) em cada célula. |
| Peso do número | 800 | 900 fecha o miolo de 6/8/9 e cola a vírgula nos centavos; testar 900 lado a lado no piloto e só trocar se os critérios C6/C7 continuarem passando. |
| Espaço interno da célula | `py-5 px-5` (sm: `px-6`) | Densidade próxima da atual (`CARD_KPI`, `estilosCard.ts:13`). |

### 3.3 Cores (a ARPE como único acento)

O acento é a cor principal já existente, `--color-primaria` = `oklch(0.6204 0.195 253.83)` (#0485f7,
`index.css:25`). As três cores da marca (`--color-arpe-verde/amarelo/vermelho`, `index.css:35-37`) ficam só
no filete tricolor do menu (`Sidebar.tsx:52-53`), que é assinatura, não acento.
Na faixa, o acento aparece em **um lugar só**: o filete superior da célula do SCG (2px), marcando o
resultado. As cores de série (quadrado de 8px) não são acento: são legenda do gráfico.

| Token novo | Claro (`@theme`) | Escuro (`[data-theme=dark]`) | Contraste medido |
|---|---|---|---|
| `--color-linha` | `oklch(0.88 0 0)` #d7d7d7 | `oklch(0.30 0 0)` #2e2e2e | 1,29:1 / 1,42:1 (decorativo; a faixa não depende do filete para ser entendida) |
| `--color-linha-forte` | `oklch(0.80 0 0)` | `oklch(0.38 0 0)` | Filetes horizontais entre linhas da grade. |
| `--color-rotulo` | `oklch(0.50 0 0)` #636363 | `oklch(0.67 0 0)` #959595 | 5,40:1 sobre `#f4f3ee` / 6,45:1 sobre `#0b0e14` (AA ok) |
| `--color-acento-texto` | `oklch(0.54 0.18 253.83)` #006dd3 | `var(--color-primaria)` | 4,59:1 / 5,25:1 (AA ok) |

**Não usar** o cinza `oklch(0.67)` da referência no claro: dá 2,69:1 sobre `--color-canvas` (#f4f3ee).
**Não usar** `--color-primaria` como texto no claro: 3,31:1 (só serve para borda, ícone ou texto ≥ 24px).
Número continua `text-white` (que já vira marinho #102759 no claro, `index.css:39`).

### 3.4 Movimento

| Token | Valor |
|---|---|
| `--ease-editorial` | `cubic-bezier(0.16, 1, 0.3, 1)` → utilitário `ease-editorial` |
| Hover/cor/opacidade | 160ms (`duration-160`) |
| Entrada da faixa | 360ms, uma vez |

No piloto, **não** mudar `--default-transition-*` global (afetaria ~60 transições do app e o
`html { transition: background-color 0.2s ease }` de `index.css:249`). A unificação global fica para depois
do piloto. O bloco `prefers-reduced-motion` (`index.css:316-326`) já zera a entrada; manter.

## 4. Arquivos que o piloto toca (e só estes)

1. `index.html:8` — fontes.
2. `src/index.css` — tokens das seções 3.1-3.4 (apenas acrescentar; não alterar nenhum token existente).
3. `src/components/ui/KpiCard.tsx` — **componente novo** `FaixaKpis` + `KpiFaixa` no mesmo arquivo (ou
   `FaixaKpis.tsx`). `GradeKpis`/`Kpi` ficam intactos: são usados por 8 telas (`Kpis*.tsx` de Auditoria, CGF,
   RP, PV, RET, RPV, SCG, SR e `EsqueletoBlocos.tsx`) que estão fora do piloto.
4. `src/pages/Dashboard/index.tsx:55-67` (ordem e campos) e `:464-484` (trocar `GradeKpis`/`Kpi` pela faixa).

Nenhuma mudança no back, em `src/api`, `src/types` ou em `utils/format.ts`.

## 5. Riscos de UX do piloto

| # | Risco | Mitigação na spec |
|---|---|---|
| R1 | **Número gigante não cabe.** Pior caso realista: `−R$ 123.456.789,01`. A 45px em Archivo 800 isso passa de 330px; com 6 em linha (~175px por célula a 1440px) não cabe de jeito nenhum. | Máximo 3 colunas; tamanho por container query (`--text-kpi`); `whitespace-nowrap` + **sem** `truncate`; teste com o pior caso (C3). |
| R2 | **Archivo pode não ter dígitos tabulares.** Sem `tnum`, "1" é mais estreito e os valores "pulam" ao trocar de ano. | Verificar no piloto (C7). Se falhar, o número usa `font-sans` (Public Sans tem `tnum`) e Archivo fica só no rótulo da faixa. Não aceitar números proporcionais. |
| R3 | **Maiúsculas alteram unidade e sigla.** `uppercase` transforma "m³" em "M³" e "R$/m³" em "R$/M³" (erro de unidade numa Nota Técnica). | No piloto os rótulos não têm unidade. Regra para depois: unidade sempre em `<span className="normal-case">`. Os rótulos em mono são escritos com `uppercase` via CSS (o texto fonte fica em caixa normal, bom para leitor de tela). |
| R4 | **Cor única tira informação.** Sem chip colorido, some a ligação KPI ↔ série do gráfico. | Quadrado de 8px na cor da série ao lado da sigla, mesma marca da legenda do gráfico (`index.tsx:498-501`). |
| R5 | **Contraste no claro.** Cinza e azul da referência reprovam AA no papel #f4f3ee. | Tokens próprios do claro (tabela 3.3). Critério C5 mede os dois temas. |
| R6 | **Filete de 1px some no escuro** (1,42:1). Sem cards, a única separação é o filete. | Aceitável porque cada célula tem sigla própria e a grade é regular; filete horizontal entre linhas usa `--color-linha-forte`. Se no navegador as colunas se confundirem, subir `--color-linha` escuro para 0.34, nunca voltar a sombra. |
| R7 | **Número em peso 800/900 com centavos a 0,7em** pode embolar vírgula e centavos. | `Valor` mantém `mr-[0.25em]` no "R$"; critério C6 verifica a vírgula legível a 100% de zoom. |
| R8 | **Animação diária cansa.** A equipe abre o Dashboard várias vezes por dia. | Entrada só na 1ª carga da sessão da página, 360ms, sem escalonar; nada de contagem. |
| R9 | **Fonte carregando** (troca de Public Sans para Archivo) faz a faixa mudar de largura. | `display=swap` + `size-adjust` não é necessário no piloto; o critério C8 aceita no máximo uma troca de fonte sem mudar a altura da célula (altura fixa pela line-height). |

## 6. Critérios de aceite (verificáveis)

Todos no navegador (Chrome headless isolado, não o Chrome do usuário), tema **escuro e claro**, larguras
**1280, 1440 e 1920px** e **390px**.

- **C1** A faixa mostra, nesta ordem, CGR, CGF, RPV, RET, RP, SCG; o SCG tem "= " antes da sigla e o filete
  superior de 2px em `--color-primaria`. Nenhum outro elemento da faixa usa a cor de acento.
- **C2** O rótulo da faixa mostra o mesmo período de `ultimo_mes.periodo` da resposta de `/dashboard`
  (comparar no Network).
- **C3** Com um valor forçado de `−123456789.01` (mock no teste ou DevTools), o número aparece inteiro em
  todas as larguras e nos dois temas: sem "…", sem rolagem horizontal, sem sobrepor o filete vizinho.
- **C4** Nenhum card, sombra (`box-shadow`) ou canto arredondado na faixa (`border-radius: 0`,
  `box-shadow: none`). Hover **decorativo, não clicável** (decisão do usuário): fundo um tom acima, linha de
  2px na cor da série crescendo na base e número subindo 2px; cursor padrão, sem role/tabindex, sem mudar
  altura/largura; com menos movimento, só a troca de fundo.
- **C5** Contraste (medido com o DevTools): rótulo mono ≥ 4,5:1, tendência ≥ 4,5:1, número ≥ 3:1 (texto
  grande), nos dois temas, sobre `--color-canvas`.
- **C6** A 100% de zoom, em 1280px, a vírgula dos centavos e o sinal "−" são distinguíveis (captura anexada
  à revisão).
- **C7** Trocar o ano no filtro não altera a largura dos dígitos (largura do elemento do número muda só se
  a quantidade de dígitos mudar). Se falhar, aplicar a mitigação de R2.
- **C8** Carregando: altura da célula igual antes e depois de chegar o número (diferença ≤ 1px).
- **C9** Com `prefers-reduced-motion: reduce`, a faixa aparece sem movimento; recarregar/trocar ano nunca
  dispara a animação de entrada.
- **C10** Leitor de tela: a seção tem título visível ligado por `aria-labelledby`; cada célula lê
  "CGR, Custo do Gás Recebido, R$ …, mais R$ 1,2 milhão em relação a ago/2026" (ou equivalente) sem ler o
  quadrado de cor (`aria-hidden`).
- **C11** As 8 telas que usam `GradeKpis`/`Kpi` ficam idênticas (diff zero nesses arquivos).
- **C12** `npm run build`, `npm run lint` e `npm test` passam. Lógica nova de ordem/rótulo, se sair do
  JSX, ganha teste Vitest (ex.: `faixaKpis.test.ts`: ordem da fórmula e texto do rótulo com período nulo).

## 7. Perguntas para o Leandro (uma de cada vez, com recomendação)

1. **Nome:** a tarefa fala em "Conta Gráfica ARPE", mas `PRODUCT.md:56` e `index.html:10` dizem
   "Equilibrium ARPE · Conta Gráfica" desde 27/11. O piloto não mostra o nome, então não bloqueia.
   Recomendação: seguir o `PRODUCT.md`.
2. **Acento:** confirmar que "a cor ARPE" é o azul `--color-primaria` (e não o verde/amarelo/vermelho do logo).
   Recomendação: azul; as três cores ficam só no filete do menu.

## 8. Próximos passos possíveis (fora do piloto, não detalhados)

- Levar a faixa às 8 telas com `Kpis*.tsx` (cuidado: PV/CGF têm R$/m³ com 4 casas, onde as casas 3 e 4 não podem ficar menores nem cinza).
- `PageHeader.tsx:43` em Archivo 700/800 e o selo "Passo X de 9" (`:59`) em mono.
- Títulos de grupo do menu (`Sidebar.tsx:72`) em mono.
- Unificar transições com `--default-transition-*` e trocar os `ease` fixos de `index.css`.
- Gráficos do Dashboard sem gradiente (`index.tsx:521-537`), mantendo a paleta de séries.
- Login (`Auth/AuthShell.tsx`) com título em Archivo.
- Decidir se o card vinho da fórmula (`CARD_VINHO`, `estilosCard.ts:9`) vira bloco neutro (é um 2º acento).
- Tabelas (PMPV, Prova Real, Comparação) **não** recebem o estilo: ficam Public Sans, `tabular-nums`, densidade atual.
