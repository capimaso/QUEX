# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Compradores** de pescado em Santa Catarina (Florianópolis, Palhoça e região), incluindo pessoas com pouca experiência em compras online, pessoas idosas e quem usa o site apenas pelo celular. A tarefa: encontrar um pescado, entender preço e unidade (kg, unidade, dúzia), adicionar ao carrinho e acompanhar o pedido.
- **Vendedores** (pescadores artesanais e peixarias locais) que anunciam produtos, definem frete por km ou retirada em mãos e respondem perguntas.
- **Administração** (níveis `adm` e `ceo`), que modera anúncios, mensagens e pedidos.

## Product Purpose

QUÉX é um marketplace que conecta quem pesca ou vende pescado diretamente a quem compra, com preço transparente e menos intermediários. O sucesso é uma pessoa sem familiaridade digital concluir uma compra sem dúvida sobre o que está pagando, e o vendedor conseguir anunciar sem ajuda.

## Positioning

A venda direta de vendedores locais identificados (nome e cidade do vendedor em cada anúncio), com perguntas e respostas públicas, sem troca de contatos pessoais (o sistema bloqueia contatos nas mensagens) e com relevância por proximidade ("Perto de mim").

## Operating Context

- Acesso: visitantes sem login caem na tela de login. Só a página de produto (`/product/:id`) é pública. **Decisão confirmada em 2026-11-27: manter essas regras de acesso.**
- Fluxos: cadastro (comprador ou vendedor, com CPF/CNPJ), login com e-mail/senha ou Google, marketplace com busca, filtros (espécie, espinha, tipo de água) e ordenação, detalhe do produto, carrinho, checkout (Pix ou cartão, frete por km ou retirada), pedidos, chat do pedido, avaliações, denúncias, suporte (widget flutuante), painel do vendedor e painel administrativo.
- Preferências locais de acessibilidade em Configurações: modo escuro, tamanho da fonte (pequena/normal/grande) e alto contraste.
- Stack: React 18 + Vite + Tailwind 3, Supabase (auth), funções serverless em `/api` (Vercel), Express local em `server.js`.

## Capabilities and Constraints

- Não alterar banco, APIs, autenticação, regras de negócio, pagamentos, rotas públicas nem dados reais.
- Fotos de produto são enviadas pelos vendedores (URLs externas). Quando não há foto, usa-se uma imagem padrão do Unsplash (`src/api/data.js`, `fallbackImage`).
- Unidades de venda: `kg`, `unidade`, `duzia`.

## Brand Commitments

- Nome **QUÉX** (com acento), escrito em Playfair Display, ao lado de um selo azul-marinho com o ícone de peixe.
- Cores incumbentes: azul-marinho `#0D1273`, índigo `#5A5FBF`, laranja `#F29E38`, coral `#F2541B`.
- Rodapé: "© Cerne. Todos os direitos reservados." Cerne é a empresa ou equipe responsável (confirmado em 2026-11-27).
- Voz: português brasileiro direto e coloquial ("Confere sua caixa de entrada", "Espera um pouquinho").

## Evidence on Hand

- Foto do hero: `public/assets/images/hero/hero-default.jpg`, crédito "Foto: Gaby Barathieu / Ocean Image Bank". Não há link nem licença registrados no projeto, e nenhum link deve ser inventado. O inventário de fotos está em `docs/FOTOGRAFIAS.md`.
- Ícone de carregamento: `public/assets/images/loading/loading-fish.svg`.
- Não existem depoimentos, números de clientes, selos ou avaliações de marketing, e nada disso deve ser fabricado.

## Product Principles

1. Clareza antes de sofisticação: preço, unidade, vendedor e ação principal sempre legíveis.
2. Nada de manipulação: sem urgência falsa, sem avaliações inventadas.
3. As fotos reais lideram, e todo crédito acompanha a sua foto.
4. Padrões familiares ao público brasileiro (R$ com vírgula, rótulos em texto, botões reconhecíveis).

## Accessibility & Inclusion

Meta WCAG 2.2 AA. Público com pouca experiência digital e pessoas idosas: alvos de toque de 44px ou mais, rótulos em texto ao lado dos ícones, foco visível, suporte a `prefers-reduced-motion` e às preferências de fonte, contraste e tema já existentes.
