/*
  Registro das fotografias da interface (não inclui fotos enviadas
  por vendedores). Toda foto usada em um componente deve vir daqui,
  para que o crédito acompanhe a imagem onde ela aparecer.
  Inventário completo: docs/FOTOGRAFIAS.md

  Regras:
  - Nunca usar imagem gerada por IA.
  - Nunca inventar autor, fonte, link ou licença. Campo desconhecido = null.
*/

export const HERO_PHOTO = {
  id: 'hero-recife',
  // A foto é decorativa: o texto do hero carrega a mensagem.
  alt: '',
  author: 'Gaby Barathieu',
  source: 'Ocean Image Bank',
  sourceUrl: null,
  license: null,
  // Crédito exatamente como já era exibido no site.
  credit: 'Gaby Barathieu / Ocean Image Bank',
  original: '/assets/images/hero/hero-default.jpg',
  width: 7000,
  height: 4667,
  webp: [
    { src: '/assets/images/hero/hero-recife-640.webp', width: 640 },
    { src: '/assets/images/hero/hero-recife-1024.webp', width: 1024 },
    { src: '/assets/images/hero/hero-recife-1600.webp', width: 1600 },
    { src: '/assets/images/hero/hero-recife-2400.webp', width: 2400 },
  ],
  jpg: [
    { src: '/assets/images/hero/hero-recife-1024.jpg', width: 1024 },
    { src: '/assets/images/hero/hero-recife-1600.jpg', width: 1600 },
  ],
  fallback: '/assets/images/hero/hero-recife-1600.jpg',
}

export const srcSet = list =>
  list.map(item => `${item.src} ${item.width}w`).join(', ')
