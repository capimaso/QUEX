# QUÉX — Design System

Evolução da identidade original da QUÉX (azul-marinho, laranja, coral, Playfair Display + Inter). Nada aqui substitui a marca: as decisões refinam contraste, hierarquia, toque e movimento.

**Fonte da verdade dos tokens:** `tailwind.config.js` (escalas e nomes) e `src/index.css` (variáveis CSS por tema). Movimento: `src/modulo9.css`.

---

## 1. Princípios

1. **Clareza antes de sofisticação.** Preço, unidade, vendedor e ação principal precisam estar sempre legíveis e sempre no mesmo lugar.
2. **Texto junto com ícone.** Ações importantes têm rótulo escrito ("Carrinho", "Menu", "Ajuda", "Entrar para comprar"). Ícone sozinho só em ações secundárias, e sempre com `aria-label`.
3. **As fotos reais lideram.** Nenhum gradiente, ilustração ou imagem genérica no lugar de foto de produto. Sem foto, a interface diz isso ("Vendedor ainda não enviou foto").
4. **Familiar para o público brasileiro.** R$ com vírgula (`formatBRL`), unidades por extenso ("por kg", "por dúzia"), padrões de navegação conhecidos.
5. **Movimento só para explicar estado.** Nada anima por enfeite nem atrasa uma ação.

**Modo de superfície:** todas as telas são de operação (comprar, vender, administrar). Familiaridade vale mais que surpresa, e a identidade aparece nos detalhes: cor, marca, títulos em Playfair e acabamento.

---

## 2. Cor

Estratégia **contida**: neutros levemente azulados + azul-marinho da marca + coral como único tom de ação.

### Marca (preservada)

| Token | Valor | Uso |
| --- | --- | --- |
| `quex-navy` / `navy-800` | `#0D1273` | Marca, títulos, texto de destaque, botões secundários |
| `quex-indigo` / `navy-500` | `#5A5FBF` | Foco, estados selecionados |
| `quex-orange` | `#F29E38` | Destaque **apenas sobre fundo escuro** (ex.: "direto do pescador" no hero; 7,2:1 sobre navy) |
| `quex-coral` / `coral-500` | `#F2541B` | Decorativo; não usar com texto branco (3,5:1, reprova no AA) |

### Ação

| Token | Valor | Contraste |
| --- | --- | --- |
| `accent` / `coral-700` | `#BF3C0C` | Branco sobre ele: **5,4:1** ✓ |
| `accent-hover` / `coral-800` | `#9C310A` | 7,4:1 |

O antigo degradê laranja→coral (2,2:1 a 3,5:1 com texto branco) foi substituído por coral sólido. Decisão confirmada em 2026-11-27. As classes `.gradient-btn`, `.gradient-bg` e `.gradient-text` continuam existindo por compatibilidade e agora renderizam o coral sólido.

### Neutros (escala `gray-*` sobrescrita)

Levemente azulados. **A partir de `gray-400`, todo cinza passa 4,5:1 sobre branco** (`gray-400` = 4,9:1). Use `gray-300` ou mais claro só para bordas e ícones decorativos.

| `50` | `100` | `200` | `300` | `400` | `500` | `600` | `700` | `800` | `900` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#F7F7FA` | `#EFF0F5` | `#E2E4EC` | `#C8CBD8` | `#6B7085` | `#585D72` | `#454A5F` | `#33374B` | `#22253A` | `#141629` |

### Tokens semânticos (mudam com tema e alto contraste)

`canvas` (fundo da página `#F4F5F8`), `surface` (cartões), `surface-muted`, `ink` (texto), `ink-muted`, `ink-subtle`, `line`, `line-strong` (borda de campo, 3:1), `brand`, `accent`, `success`, `danger`, `warning` (+ versões `-soft`). Tons claros da marca (`navy-50/100/200/600`) também são variáveis, para funcionar no modo escuro.

**Regra do modo escuro:** o tema escuro legado sobrescreve classes por seletor de atributo (`[class*='bg-white']`, `[class*='text-[#0D1273]']`…). Esse seletor também casa com `hover:bg-…` e `after:bg-…`. Por isso, **em componentes novos use tokens semânticos** (`bg-surface`, `text-brand`, `bg-navy-50`) e nunca `hover:bg-[#0D1273]` ou `after:bg-[#…]`.

---

## 3. Tipografia

- **Playfair Display (600/700):** só para a marca `QUÉX` e títulos de página/seção (`h1`, `h2`). Nunca em botões, rótulos ou dados.
- **Inter (400/500/600/700):** todo o resto. É a fonte incumbente e funciona bem em telas de operação. (O detector do Impeccable marca a Inter como "fonte saturada". Ela foi mantida de propósito por ser parte da marca existente.)
- Só esses 6 pesos são carregados (antes eram 13).

| Papel | Tamanho | Peso |
| --- | --- | --- |
| Título de página (h1) | 28px → 36px (md) | Playfair 700 |
| Título de seção (h2) | 24px → 28–32px | Playfair 700 |
| Preço em destaque | 36px | Inter 700, `tabular-nums` |
| Preço no card | 20px | Inter 700, `tabular-nums` |
| Corpo | 16px | Inter 400 |
| Rótulo, link de navegação, botão | 15px (`text-[0.9375rem]`) | Inter 500–600 |
| Apoio / metadado | 14px | Inter 400 |
| Mínimo absoluto | 12px | Só selos e créditos |

Nada abaixo de 12px. Tudo em `rem`, então a preferência "Tamanho da fonte" (14/16/18px) escala o site inteiro.

---

## 4. Espaço, grid e forma

- Container: `max-w-7xl` (listagens), `max-w-6xl` (produto), `max-w-5xl` (carrinho), `max-w-md` (formulários de acesso). Laterais `px-4 sm:px-6 lg:px-8`.
- Ritmo vertical de seção: `py-12 md:py-16`; mais espaço acima de título do que abaixo.
- Grid de produtos: 1 coluna (card horizontal) < 640px · 2 colunas ≥ 640px · 3 colunas ≥ 1024px. Gap `12px` no celular, `20px` acima.
- Raio: campos e botões `10px`, cards `16px` (`rounded-2xl`), selos `6px` (`rounded-md`), filtros de espécie e contadores `rounded-full`.
- Sombras (tingidas de azul-marinho, com deslocamento e desfoque): `sm`, `DEFAULT`, `md`, `lg` (hover de card), `xl` (menus e popovers). Nada de halo colorido sem deslocamento.

---

## 5. Componentes

| Componente | Arquivo | Regras |
| --- | --- | --- |
| Marca | `components/BrandMark.jsx` | Única fonte do logotipo (`public/assets/images/brand`). `inverted` sobre foto/escuro; no modo escuro troca sozinho para a versão branca. O peixe do logotipo é o carregamento (`LoadingFish` → `SwimmingFish`): sobe e desce girando no meio do corpo, com o nariz na direção do movimento e a cauda abanando. |
| Abertura | `components/BrandSplash.jsx` | Toca em toda entrada no site, em tela branca: peixe nadando no centro enquanto carrega, depois ele nada até o lugar dele e "Qué" sai de trás da cauda; a tela some num fade de 1 s. `playLoginSplash()` toca de novo após o login sem recarregar. Segue o modo escuro (fundo do tema e "Qué" branco). Toca inteira mesmo com redução de movimento (decisão de produto). |
| Botão | `components/ui.jsx` `Button` | `primary` (coral), `secondary` (navy), `outline`, `ghost`, `danger`. Altura mínima de 44px (`md`) e de 48px (`lg`). |
| Campo | `.input-base` | 48px de altura, borda `line-strong` (3:1), foco com borda navy + anel índigo. |
| Card de produto | `components/products/ProductCard.jsx` | Foto → nome → atributos → preço + unidade → vendedor + cidade. Horizontal no celular. |
| Imagem de produto | `components/products/ProductImage.jsx` | Nunca mostra a imagem padrão antiga; sem foto, mostra o aviso. |
| Esqueleto | `ui.jsx` `Skeleton`, `ProductCardSkeleton` | Use no lugar de spinner dentro de listas. |
| Crédito fotográfico | `components/PhotoCredit.jsx` | Obrigatório em toda foto do registro (ver §8). |
| Header | `components/layout/NavBar.jsx` | Links com texto, carrinho com contador, menu de conta só por clique (Esc fecha), menu mobile completo. |
| Ajuda | `components/SupportWidget.jsx` | Botão flutuante com texto "Ajuda". |

### Estados obrigatórios

Todo controle tem: repouso, hover (só com mouse), foco visível (`outline 3px` índigo), pressionado (`scale(.97)`), desabilitado (`opacity .5` + `cursor-not-allowed`) e carregando (texto com "…"). Listas têm: carregando (esqueleto), vazio (explica o próximo passo) e erro (diz o que fazer).

---

## 6. Movimento

| Token | Valor | Uso |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Entradas, respostas a toque |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Movimento na tela |
| `--dur-press` | 140ms | Pressionar botão |
| `--dur-fast` | 180ms | Cor, hover, menus |
| `--dur-base` | 220ms | Cards, painéis |
| `--dur-panel` | 280ms | Modais |

- Menus e popovers nascem do gatilho (`transform-origin` no canto do botão), saindo de `scale(.97)` com `opacity 0`.
- Troca de página: fade + 4px em 240ms com `fill-mode: backwards`. **Nunca `both`/`forwards` em wrappers de página**, porque o `transform` residual quebra modais `position: fixed`.
- Contador do carrinho pulsa uma vez quando muda (`.quex-pop`).
- Hover só dentro de `@media (hover: hover) and (pointer: fine)`.
- Parallax do hero: no máximo 12px, só com mouse e sem redução de movimento.
- `prefers-reduced-motion`: sem deslocamento ou escala; fades curtos continuam.
- Proibido: `transition: all`, animação de entrada em todas as seções, scroll hijacking, cursor customizado, `ease-in` em UI.

---

## 7. Acessibilidade (meta WCAG 2.2 AA)

- Alvos de toque de pelo menos 44 × 44px.
- Link "Pular para o conteúdo" em todo layout.
- Contraste conferido por script (ver §2). Borda de campo ≥ 3:1.
- Preferências existentes (modo escuro, fonte, alto contraste) precisam continuar funcionando em todo componente novo. Teste os três.
- Contagens de resultado, quantidade e total têm `aria-live="polite"`.

---

## 8. Fotografias e créditos

- **Proibido usar imagem gerada por IA.**
- Toda foto da interface vem de `src/lib/photos.js`, com autor, fonte, link e licença (campo desconhecido = `null`, nunca inventado).
- Exiba com `<PhotoCredit photo={…} />` sempre visível, inclusive no celular.
- Derivações (tamanhos/formatos) preservam o EXIF de autor e copyright.
- Inventário: `docs/FOTOGRAFIAS.md`.
- Fotos de produto são do vendedor. Não há imagem substituta: sem foto, aparece o aviso honesto.
