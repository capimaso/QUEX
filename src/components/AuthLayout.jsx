import React from 'react'
import BrandMark from '@/components/BrandMark'
import PhotoCredit from '@/components/PhotoCredit'
import { HERO_PHOTO, srcSet } from '@/lib/photos'

/*
  Layout das telas de acesso (login, cadastro, senha).
  É a primeira tela de quem chega ao site, então explica o que é o QUÉX.
  Desktop: painel com a foto real (crédito visível) + formulário.
  Celular: marca e uma frase de contexto acima do formulário, sem foto pesada.
  A prop `icon` continua aceita por compatibilidade, mas a marca substitui o ícone.
*/
export default function AuthLayout({ icon: _Icon, title, subtitle, footer, children }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* overflow-clip (e não hidden) para a foto continuar presa na tela ao rolar;
          o fundo inline repete o fim do degradê e não sofre a troca do modo escuro. */}
      <aside
        className="relative hidden overflow-clip text-white lg:block"
        style={{ backgroundColor: '#070A2E' }}
      >
        <div className="sticky top-0 h-screen">
          <picture>
            <source type="image/webp" srcSet={srcSet(HERO_PHOTO.webp)} sizes="45vw" />
            <img
              src={HERO_PHOTO.fallback}
              srcSet={srcSet(HERO_PHOTO.jpg)}
              sizes="45vw"
              alt={HERO_PHOTO.alt}
              className="absolute inset-0 h-full w-full object-cover object-[65%_center]"
            />
          </picture>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,40,0.55)_0%,rgba(5,8,40,0.35)_40%,rgba(5,8,40,0.85)_100%)]"
          />

          <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
            <BrandMark size="lg" inverted />

            <div className="max-w-md pb-6">
              <p className="font-heading text-[2.5rem] font-bold leading-[1.1]">
                Compre pescado fresco
                <span className="block text-quex-orange">direto do pescador</span>
              </p>
              <p className="mt-4 text-lg leading-relaxed text-white/90">
                O QUÉX conecta você a pescadores artesanais locais. Encontre peixes
                e iguarias frescas com preços transparentes.
              </p>
            </div>
          </div>

          <div className="absolute bottom-4 right-4">
            <PhotoCredit photo={HERO_PHOTO} />
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto mb-8 w-full max-w-md lg:hidden">
          <BrandMark />
          <p className="mt-2 text-[0.9375rem] text-gray-600">
            Pescado fresco de vendedores locais, direto de quem pesca.
          </p>
        </div>

        <div className="quex-page-in mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-16 lg:pb-8">
          <div className="mb-6">
            <h1 className="font-heading text-[2rem] font-bold leading-tight text-brand">
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-gray-600">{subtitle}</p>}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            {children}
          </div>

          {footer && (
            <p className="mt-6 text-center text-[0.9375rem] text-gray-600">
              {footer}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
