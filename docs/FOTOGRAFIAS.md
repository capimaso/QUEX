# Inventário de fotografias e créditos

Atualize este arquivo sempre que uma foto entrar, sair ou mudar de lugar. Regra: **nunca usar imagem gerada por IA, e nunca inventar autor, fonte, link ou licença.**

## Fotos da interface

| ID | Arquivo(s) | Onde aparece | Crédito exibido | Autor (EXIF) | Fonte | Link | Licença |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hero-recife` | Original: `public/assets/images/hero/hero-default.jpg` (7000×4667, 18 MB, mantido intacto). Derivados: `hero-recife-{640,1024,1600,2400}.webp` e `hero-recife-{1024,1600}.jpg` | Hero da página inicial (`ParallaxHero`) e painel lateral das telas de acesso (`AuthLayout`, desktop) | "Foto: Gaby Barathieu / Ocean Image Bank" | Artist e Copyright: "Gabriel BARATHIEU" (Canon EOS 5DS R, 2018-09-19) | Ocean Image Bank (conforme crédito original do site) | **Não registrado no projeto** | **Não registrada no projeto** |

Notas:
- O crédito exibido é exatamente o que o site já usava. O EXIF confirma o autor (Gabriel Barathieu).
- Os derivados foram gerados com Pillow e mantêm as tags EXIF de autor, copyright e descrição.
- Pendência: registrar o link da página original no Ocean Image Bank e a licença em `src/lib/photos.js` (`sourceUrl`, `license`). Assim o crédito vira link automaticamente.

## Logotipo e ícone de carregamento

Arte do logotipo enviada pela equipe do projeto (não é foto nem imagem gerada por IA). Os arquivos foram recortados do original com Pillow, sem redesenho.

| Arquivo | Uso |
| --- | --- |
| `public/assets/images/brand/logo-quex.{webp,png}` | Logotipo em fundo claro (`BrandMark`) |
| `public/assets/images/brand/logo-quex-branca.{webp,png}` | Logotipo sobre foto, fundo escuro e modo escuro (`BrandMark`) |
| `public/assets/images/brand/peixe-quex.{webp,png}` | Peixe inteiro nos ícones de carregamento pequenos (`.animate-spin`) |
| `public/assets/images/brand/peixe-cauda-encaixe.{webp,png}` (cauda com um círculo no cruzamento do "X", para não abrir vão), `peixe-cauda-silhueta.png`, `peixe-corpo-silhueta.png` (interior do peixe, máscara do preenchimento na abertura) e `peixe-corpo.{webp,png}` | Peixe em duas peças para nadar (`SwimmingFish`: carregamento e abertura) |
| `public/assets/images/brand/logo-que.{webp,png}` e `logo-que-branca.{webp,png}` | "Qué" do logotipo, revelado na abertura (`BrandSplash`) |

## Fotos de produto (vendedores)

- São enviadas pelos vendedores e ficam no banco/armazenamento. Não fazem parte deste registro.
- **Imagem padrão retirada da interface:** `https://images.unsplash.com/photo-1544551763-46a013bb70d5` (`fallbackImage` em `src/api/data.js`, `api/products.js`, `api/cart.js`). Ela mostra um mergulhador entre peixes, não tem relação com os produtos e não tinha crédito. A API continua devolvendo essa URL, que não foi alterada, mas o front-end (`ProductImage`) não a exibe mais e mostra "Vendedor ainda não enviou foto".
- Observação para a moderação: alguns anúncios em produção usam URLs de fotos de terceiros, como lojas e sites de notícias. Os direitos dessas imagens não são verificáveis pelo projeto. O ideal é orientar os vendedores a enviar fotos próprias.
