# QUÉX — Relatório do redesign de UI/UX

Branch: `feat/redesign-ui` (a partir de `main`, sem commit, push ou deploy). Data: 2026-11-27.

## Como ver

```powershell
npm run dev:design
```

Abre em `http://localhost:5180` com um usuário de demonstração e produtos reais lidos da API publicada (somente GET; qualquer escrita é bloqueada). Use `?guest=1` para ver como visitante (ex.: `/login?guest=1`, `/product/4?guest=1`).

---

## 1. Problemas encontrados no site original

Evidências em `docs/redesign/antes/` (`publicado-*` = quexpescados.com.br; o resto = código local da `main`). O CSS do build da `main` tem o mesmo hash do CSS publicado (`index-BKGSY5-9.css`), então o código local corresponde ao site no ar.

**Bugs e riscos**
- **Carrinho quebrava** (`Cart.jsx`): `useEffect(load, [])` devolvia uma Promise como função de limpeza. A página caía na tela de erro ao desmontar (e em dev logo ao abrir). Evidência: `antes/local-carrinho-erro-api.jpg`.
- **Foto genérica e sem crédito em produtos sem foto:** a imagem padrão do Unsplash mostra um mergulhador entre peixes. Ela aparecia em "camarão" e "Ostra" como se fosse o produto.
- **Foto do hero com 18 MB** (7000 × 4667 px) carregada inteira em qualquer celular.
- **Visitante sem ação na página de produto:** quem chegava sem login não via botão nenhum para comprar.

**Acessibilidade** (axe-core, WCAG A/AA, 4 rotas): **33 violações**. Foram 31 de contraste e 2 botões críticos sem nome.
- Botão principal em degradê laranja→coral com texto branco: 2,2:1 a 3,5:1 (mínimo 4,5:1).
- `text-gray-400` (2,5:1) usado em preço por unidade, vendedor, dicas, rótulo de conta e rodapé.
- Bordas de campo com 1,2:1, quase invisíveis.
- Setas da galeria e botões de quantidade sem nome acessível; vários alvos com menos de 44px (ex.: 36px).
- Textos de 10px; o parallax ignorava `prefers-reduced-motion` de propósito.

**UX para quem tem pouca experiência digital**
- Preço "R$ 15.00" (ponto americano) no card e no produto, e "R$ 15,00" no checkout.
- Abreviações "/unid.", ícone de localização ao lado do nome do vendedor, e a cidade do vendedor (existente na API) não aparecia no card.
- Menu mobile com só 2 links: pedidos, perfil e "Sair" ficavam escondidos no avatar.
- Menu da conta abrindo por hover, o que gera abertura acidental.
- "Perto de mim" desativado explicado apenas por um tooltip (`title`), invisível no celular.
- Botão de suporte só com ícone.
- Tela de login (a primeira tela de todo visitante) sem dizer o que é a QUÉX.
- No celular, "Ver todos" ficava escondido na Home.

**Aparência genérica**
- Selo em formato de cápsula acima do título do hero, texto em degradê e glass no header.
- Três cards iguais de ícone + título + texto.
- `shadow-xl` no hover e excesso de pílulas por card (espécie, espinha, água).

**O que já funcionava e foi preservado:** paleta e marca (navy, laranja, coral, Playfair), foto real do recife com crédito, preferências de acessibilidade (modo escuro, tamanho de fonte, alto contraste), peixe de carregamento, perguntas e respostas públicas, moderação de contatos e a estrutura de rotas.

---

## 2. Direção visual

**Evolução, não troca.** Mesma marca e mesmas cores, com três ajustes de sistema:

1. **Cor com função.** O azul-marinho é marca e texto. O coral escurecido (`#BF3C0C`, 5,4:1) é o único tom de ação, sólido e sem degradê (decisão confirmada por você). O laranja aparece só sobre fundo escuro ("direto do pescador"). Os neutros levemente azulados foram recalibrados para que todo cinza de texto passe no AA.
2. **Tipografia com papéis claros.** Playfair só na marca e nos títulos; Inter em todo o resto, com escala fixa em `rem` (respeita a preferência de tamanho de fonte) e números tabulares nos preços.
3. **Foto em primeiro lugar, sem enfeite.** Sem glass, sem degradê de texto e sem selos decorativos. Quando falta foto, o card diz isso com honestidade.

Referências como princípio, não como cópia: hierarquia e acabamento (Apple e Linear), clareza de navegação (Airbnb) e familiaridade de comércio brasileiro (Mercado Livre): card horizontal no celular, R$ com vírgula e rótulos em texto.

Sistema completo em `DESIGN.md`.

---

## 3. Melhorias implementadas

**Sistema**
- Tokens semânticos com variáveis CSS (`canvas`, `surface`, `ink`, `line`, `brand`, `accent`…) que seguem modo escuro e alto contraste.
- Escala de cinzas acessível, sombras tingidas e tokens de movimento.
- `Button` com variantes `primary`, `secondary`, `outline`, `ghost` e `danger`, altura mínima de 44px e retorno de toque.
- Campos de 48px com borda 3:1; foco visível global; seleção e cursor de texto com as cores da marca.
- `formatBRL`, `unitPhrase` e `quantityLabel` (`src/lib/format.js`).
- `BrandMark` como fonte única do logotipo.

**Header e navegação**
- Links "Produtos" e "Vendedores" com indicador de página ativa.
- Carrinho com texto e contador que pulsa ao mudar.
- Menu da conta só por clique, com Esc e foco devolvido.
- Menu mobile completo (todos os itens da conta, carrinho e sair), com fundo que fecha ao tocar fora.
- Link "Pular para o conteúdo".

**Home**
- Hero mais baixo, com busca direta ("O que você procura?" leva ao Marketplace já filtrado).
- Foto responsiva (WebP 58–573 KB) com crédito legível sobre fundo escuro.
- Produtos logo abaixo, com "Ver todos" visível também no celular.
- "Como comprar no QUÉX" em 3 passos factuais no lugar dos 3 cards genéricos, mais uma indicação de onde pedir ajuda.

**Marketplace ("Produtos")**
- Busca com botão de limpar.
- Espécies como atalhos de categoria.
- Painel de filtros com contador e animação de entrada.
- Filtros ativos removíveis um a um, mais "Limpar tudo".
- Contagem com `aria-live`.
- Esqueletos no lugar do spinner.
- Estados vazio e de erro que dizem o que fazer.
- Explicação visível de como ativar "Perto de mim".

**Card de produto**
- Celular: linha horizontal com foto à esquerda. Desktop: card vertical.
- Hierarquia: foto → nome → "Sem espinha · Água salgada" → **R$ 15,00 por unidade** → vendedor e cidade.

**Produto**
- Bloco de compra com preço grande e unidade por extenso.
- "645 disponíveis" e informação de entrega junto do preço.
- "Quantidade (kg / unidades / dúzias)" com botões de 48px nomeados e total calculado.
- Visitante vê "Entrar para comprar" (volta ao produto depois do login) e "Criar conta".
- Galeria com setas de 44px e aviso honesto quando não há foto.

**Carrinho**
- Bug corrigido; valores em R$.
- Miniatura honesta quando não há foto.
- Quantidade e remover com nome acessível; resumo diz que o frete vem na próxima etapa.

**Acesso (login, cadastro, senha)**
- Desktop: painel com a foto real e o que é a QUÉX.
- Celular: marca e uma frase de contexto.
- Rótulos ligados aos campos, alertas com `role`, botões de mostrar senha com 44px.

**Outros**
- 404 com marca e duas saídas.
- Botão "Ajuda" com texto.
- Toasts centralizados abaixo do header e com tokens.
- Notificações em painel que não estoura a tela do celular.
- Fontes reduzidas de 13 para 6 pesos.
- Divisão do bundle por rota (`React.lazy`).

**Motion** (Emil Kowalski)
- Curvas `cubic-bezier(0.23, 1, 0.32, 1)` e durações de 140 a 280ms.
- Pressionar com `scale(.97)`; menus que nascem do gatilho; painéis com fade + 6px.
- Troca de página com fade de 240ms em `fill-mode: backwards` (não quebra modais `fixed`).
- Hover só com mouse.
- Parallax reduzido a 12px e desligado no toque e em redução de movimento.
- Nada de animação em todas as seções.

### Revisão independente (Fase E)

Um revisor do Impeccable, sem acesso a esta conversa, auditou as capturas e o código contra o pedido, o `DESIGN.md` e o padrão mínimo de qualidade. Foram duas rodadas de correção:

- Rótulo em caixa alta acima do nome removido do card no celular. A espécie agora abre a linha de atributos: "Tilápia · Sem espinha · Água salgada".
- Página de produto: o título vem primeiro, e espécie e atributos ficam junto do vendedor e da cidade.
- Modo escuro: o link ativo usava um seletor legado e virava uma pílula. Agora é um sublinhado (`after:bg-current`).
- Título do hero em 2 linhas no desktop ("Compre pescado fresco / direto do pescador").
- "Carrinho" com texto a partir de 640px; rodapé sem quebra de rótulo em 768px; passos empilhados no tablet.
- Vitrine da Home nunca deixa card sozinho na última linha: 2 por linha no tablet e 3 no desktop.
- No celular, o botão "Ajuda" sai da frente (fade de 220ms) enquanto o bloco de compra passa por baixo dele, e nunca cobre "Adicionar ao carrinho".
- Fotos de produto mostram um esqueleto enquanto carregam e aparecem com fade de 240ms.
- Aviso de erro do carrinho com `id` fixo: não empilha mais.

**Veredito final do revisor: `ship`.** Ele vale para as correções avaliadas (8 materiais, mais a regressão em 768px e o estado de carregamento das fotos), não para uma revisão nova do site inteiro. O estado de carregamento das fotos e o botão Ajuda em outras posições de rolagem foram confirmados por medição no DOM, não por captura.

> As capturas usam dados reais de produção, incluindo o anúncio de teste "Filézinho de peixe boi" (peixe-boi é espécie protegida). Sinalize isso ou troque o anúncio antes de circular as imagens.

---

## 4. Antes e depois

| Tela | Antes | Depois |
| --- | --- | --- |
| Home desktop | `antes/local-home-desktop.jpg` | `depois/local-home-desktop.jpg`, `depois/local-home-produtos-desktop.jpg` |
| Home celular | `antes/home/390x844-full.jpg` | `depois/local-home-mobile.jpg`, `depois/home/390x844-full.jpg` |
| Produtos desktop | `antes/local-marketplace-desktop.jpg` | `depois/local-marketplace-desktop.jpg` |
| Produtos celular | `antes/local-marketplace-mobile.jpg` | `depois/marketplace/390x844-full.jpg`, `depois/local-filtros-mobile.jpg` |
| Menu celular | `antes/local-menu-mobile.jpg` | `depois/local-menu-mobile.jpg` |
| Produto desktop | `antes/publicado-produto-desktop.jpg` | `depois/local-produto-desktop.jpg` |
| Produto celular | `antes/publicado-produto-mobile.jpg` | `depois/local-produto-mobile.jpg`, `depois/local-produto-mobile-compra.jpg` |
| Produto (visitante) | `antes/produto-visitante/` | `depois/local-produto-visitante-desktop.jpg` |
| Login | `antes/publicado-login-desktop.jpg` | `depois/local-login-desktop.jpg`, `depois/local-login-mobile.jpg` |
| Carrinho | `antes/local-carrinho-erro-api.jpg` | `depois/local-carrinho-vazio.jpg`, `depois/local-carrinho-vazio-mobile.jpg` |
| Home tablet (768) | `antes/home/` | `depois/local-home-produtos-768.jpg`, `depois/home/768x1024-full.jpg` |
| Modo escuro | — | `depois/local-marketplace-escuro.jpg` |
| Larguras | — | `depois/home/` (320, 390, 768, 1440, 1920) e `depois/marketplace/` (320, 390, 768, 1024, 1440, 1920) |

As capturas de página inteira (`<página>/<largura>-full.jpg`) foram tiradas antes de os produtos terminarem de carregar e mostram os esqueletos. As `local-*.jpg` mostram o estado carregado.

---

## 5. Testes funcionais

Ambiente: `npm run dev:design` e build de produção do mesmo ambiente (`vite build` + `vite preview`), com dados reais lidos da API publicada.

| Fluxo | Resultado |
| --- | --- |
| `npm run build` | ✓ |
| `npm run check` (47 arquivos) | ✓ |
| Home → busca no hero → Produtos com `?busca=` | ✓ |
| Filtros (tipo de água + ordenação por preço): 3 resultados em ordem crescente; chips removíveis; contador no botão | ✓ |
| Atalhos de espécie | ✓ |
| Produto: quantidade + total, aviso de vendedor, "Entrar para comprar" (visitante) | ✓ visual |
| Carrinho abre sem quebrar (antes quebrava) | ✓ |
| Menu da conta: abre, Esc fecha, foco volta ao botão | ✓ |
| Menu mobile: todos os itens, fundo fecha | ✓ |
| Modo escuro, alto contraste e fonte grande | ✓ visual |
| Sem rolagem horizontal em 320, 390, 768, 1024, 1440 e 1920px | ✓ |

**Não testado com dados reais:** adicionar ao carrinho, checkout, pedidos, chat, painéis de vendedor e admin. Essas telas exigem login real no Supabase, e o ambiente de visualização bloqueia escrita de propósito. Elas só receberam os tokens globais (cores, botões, campos e sombras). A lógica não foi alterada.

---

## 6. Acessibilidade

- **axe-core 4.10.2** (WCAG 2.0 A/AA, 2.1 AA, 2.2 AA), build de produção:
  - Antes: 33 violações em `/`, `/marketplace`, `/product/2` e `/login`.
  - Depois: **0** nessas rotas, em `/cart`, no modo escuro e com o menu mobile aberto.
- Verificações manuais:
  - Teclado no header.
  - Foco visível.
  - Alvos de toque varridos no celular (os restantes abaixo de 44px foram corrigidos).
  - Contraste dos tokens calculado por script.
  - Redução de movimento.
- **Isso não equivale a conformidade total com a WCAG 2.2 AA.** O axe cobre só parte dos critérios. Faltam teste com leitor de tela real (NVDA/VoiceOver), zoom de 200% e 400% e auditoria das telas autenticadas.

---

## 7. Performance (laboratório local, não são métricas de usuários reais)

| Item | Antes | Depois |
| --- | --- | --- |
| Foto do hero transferida (desktop 1440px) | **17.876 KB** (JPEG 7000px) | **284 KB** (WebP 1600px) |
| Foto do hero no celular | 17.876 KB | 58–131 KB (WebP 640/1024, conforme a densidade) |
| JS inicial (build de produção) | 708,9 KB (191,2 KB gzip) | 528,8 KB (151,3 KB gzip) |
| CSS | 42,3 KB (8,5 KB gzip) | 55,6 KB (11,7 KB gzip) |
| Fontes | 13 pesos | 6 pesos |
| CLS medido na Home | 0,0000 | 0,0000 |

**Não foi possível medir LCP e INP aqui:** o painel do navegador estava oculto e o Chromium não emite métricas de pintura nesse estado. Como estimativa aritmética, a 1,6 Mbps (3G rápido) a foto antiga levaria cerca de 90 s, e a nova cerca de 1,4 s. Depois do deploy, confirme com PageSpeed Insights ou com o Speed Insights da Vercel.

---

## 8. Fotografias e créditos

- Nenhuma imagem gerada por IA foi usada ou criada.
- A única foto da interface (recife, Gaby/Gabriel Barathieu, Ocean Image Bank) continua com o crédito original e agora aparece em 2 lugares: hero e painel do login no desktop. O componente `PhotoCredit` exibe o crédito sempre visível, inclusive no celular.
- O arquivo original de 18 MB foi mantido intacto. Os derivados preservam o EXIF de autor e copyright.
- Nenhum crédito, link ou licença foi inventado. O link da página original e a licença não estão registrados no projeto (ver pendência abaixo).
- A imagem padrão do Unsplash (sem crédito, sem relação com os produtos) deixou de ser exibida.
- Inventário: `docs/FOTOGRAFIAS.md`; registro no código: `src/lib/photos.js`.

---

## 9. Principais arquivos

- **Sistema:** `tailwind.config.js`, `src/index.css`, `src/modulo9.css`, `src/lib/format.js`, `src/lib/photos.js`
- **Componentes:** `src/components/ui.jsx`, `BrandMark.jsx`, `PhotoCredit.jsx`, `AuthLayout.jsx`, `ParallaxHero.jsx`, `layout/NavBar.jsx`, `layout/Footer.jsx`, `layout/AppLayout.jsx`, `products/ProductCard.jsx`, `products/ProductImage.jsx`, `products/ProductGallery.jsx`, `NotificationBell.jsx`, `SupportWidget.jsx` (botão e cabeçalho), `PasswordInput.jsx`, `GoogleButton.jsx`
- **Páginas:** `Home.jsx`, `Marketplace.jsx`, `ProductDetail.jsx`, `ProductDetailModule11.jsx`, `ProductDetailModule12.jsx`, `Cart.jsx`, `Login.jsx`, `NotFound.jsx`, `App.jsx` (lazy) e `main.jsx` (toasts)
- **Fotos:** `public/assets/images/hero/hero-recife-*.{webp,jpg}` (novos derivados)
- **Docs:** `PRODUCT.md`, `DESIGN.md`, `CLAUDE.md`, `docs/FOTOGRAFIAS.md`, este relatório
- **Ferramenta de visualização:** `scripts/design-preview/`, `npm run dev:design`, `.claude/launch.json`

Nenhum arquivo de `api/`, `supabase/`, `database/`, `server.js` ou da autenticação foi alterado.

---

## 10. Limitações e pendências

1. **Telas autenticadas não validadas com dados reais:** checkout, pedidos, chat e painéis de vendedor e admin. Elas herdaram só os tokens globais. Recomendo uma passada visual com uma conta de teste.
2. **Crédito do hero sem link e sem licença.** Registre `sourceUrl` e `license` em `src/lib/photos.js` quando tiver a página original do Ocean Image Bank.
3. **Fotos de produto de terceiros:** anúncios em produção usam URLs de lojas e sites de notícias. Os direitos dessas imagens não são verificáveis.
4. **Conteúdo para a moderação:** há um anúncio "Filézinho de peixe boi". O peixe-boi é espécie protegida no Brasil, e esse anúncio pode precisar de revisão.
5. **Filtros não ficam na URL** (só a busca, via `?busca=`). Recarregar a página perde espécie, espinha e ordenação.
6. **Remover item do carrinho é imediato**, sem desfazer. O comportamento original foi mantido.
7. **Arquivos legados não roteados** (`Checkout.jsx`, `Orders.jsx`, `SellerDashboard.jsx`…) ainda usam o formato antigo de preço.
8. **O modo escuro legado usa seletores de atributo**, que casam com `hover:`/`after:`. O padrão novo usa tokens, e a regra está registrada no `CLAUDE.md`.
9. **A Inter foi mantida** mesmo com o alerta de "fonte saturada" do Impeccable, por ser a fonte incumbente da marca.
10. **LCP e INP** precisam ser medidos depois do deploy.
11. **Alertas do detector em telas não editadas:** `AdminDashboardModule13` (paleta roxa) e `PublicProfileModule11` (texto cinza sobre fundo colorido) são anteriores a esta branch e ficaram fora do escopo.
12. **Botão Ajuda flutuante:** além da página de produto, ele ainda passa sobre o conteúdo durante a rolagem em outras telas. É o custo normal de um botão flutuante; o rodapé reserva espaço para o fim da página nunca ficar escondido.
