# QUÉX — instruções para agentes

Marketplace de pescados (React 18 + Vite + Tailwind 3 + Supabase, funções em `/api`). Produto e público: `PRODUCT.md`. Design: `DESIGN.md`.

## Regras permanentes de design

- Siga `DESIGN.md`. Use os tokens (`bg-surface`, `text-brand`, `text-ink-muted`, `border-line`, `bg-navy-50`, `coral-700`, `btn-accent`) em vez de valores soltos.
- **Modo escuro legado:** `src/index.css` sobrescreve classes por seletor de atributo (`[class*='bg-white']`, `[class*='bg-[#0D1273]']`…). Por isso, nunca use `hover:bg-[#hex]`, `after:bg-[#hex]` ou `focus:bg-[#hex]` com hex da lista; use os tokens. Teste toda tela nova em modo escuro, alto contraste e fonte grande (Configurações).
- Ação principal = coral sólido (`btn-accent` / `Button variant="primary"`). Não use degradê com texto branco.
- Preços sempre com `formatBRL()` e unidade com `unitPhrase()` (`src/lib/format.js`).
- Alvos de toque de 44px ou mais; ícones sozinhos sempre com `aria-label`; ícones decorativos com `aria-hidden`.
- Texto de apoio em `gray-500`/`gray-600` (`gray-400` é o mínimo para texto).
- Movimento: só `transform`/`opacity`, tokens de `--ease-out`/`--dur-*`, hover dentro de `@media (hover:hover)`, respeito a `prefers-reduced-motion`. Nunca `animation-fill-mode: both` em wrappers de página (quebra modais `fixed`).

## Fotografias (regra absoluta)

- Proibido usar imagem gerada por IA.
- Toda foto da interface fica em `src/lib/photos.js` e é exibida com `<PhotoCredit>`. Não invente autor, link ou licença.
- Mantenha `docs/FOTOGRAFIAS.md` atualizado.
- Sem foto do vendedor, mostre `ProductImage` (aviso honesto) e nunca uma imagem genérica.

## Desenvolvimento

- `npm run dev:design`: visualização local sem credenciais (usuário de demonstração; `/api` só GET, encaminhado para a API publicada; escrita bloqueada). Use `?guest=1` para ver como visitante. Configuração em `scripts/design-preview/`.
- `npm run build` e `npm run check` antes de entregar.
- Não altere banco, APIs, autenticação, regras de negócio nem rotas públicas como parte de trabalho visual.
