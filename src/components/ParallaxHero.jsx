import React, { useEffect, useRef } from 'react'
import PhotoCredit from '@/components/PhotoCredit'
import { HERO_PHOTO, srcSet } from '@/lib/photos'

/*
  Hero com a foto real do recife (crédito sempre visível).
  O leve deslocamento com o mouse só existe em dispositivos com
  mouse e quando a pessoa não pediu redução de movimento.
*/
export default function ParallaxHero({
  children,
  className = '',
  photo = HERO_PHOTO,
}) {
  const heroRef = useRef(null)
  const imageRef = useRef(null)
  const animationRef = useRef(null)

  useEffect(() => {
    const hero = heroRef.current
    const image = imageRef.current
    if (!hero || !image) return

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!finePointer.matches || reduceMotion.matches) return

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let running = false

    const apply = () => {
      image.style.transform =
        `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.04)`
    }

    const render = () => {
      currentX += (targetX - currentX) * 0.12
      currentY += (targetY - currentY) * 0.12
      apply()

      if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.05) {
        animationRef.current = requestAnimationFrame(render)
      } else {
        currentX = targetX
        currentY = targetY
        apply()
        running = false
        animationRef.current = null
      }
    }

    const requestRender = () => {
      if (running) return
      running = true
      animationRef.current = requestAnimationFrame(render)
    }

    const handlePointerMove = event => {
      if (event.pointerType === 'touch') return
      const rect = hero.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const normalizedX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      const normalizedY = ((event.clientY - rect.top) / rect.height - 0.5) * 2

      // Discreto: no máximo 12px na horizontal e 8px na vertical.
      targetX = normalizedX * -12
      targetY = normalizedY * -8
      requestRender()
    }

    const handlePointerLeave = () => {
      targetX = 0
      targetY = 0
      requestRender()
    }

    hero.addEventListener('pointermove', handlePointerMove, { passive: true })
    hero.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      hero.removeEventListener('pointermove', handlePointerMove)
      hero.removeEventListener('pointerleave', handlePointerLeave)
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [])

  return (
    <section
      ref={heroRef}
      className={`quex-parallax-hero relative overflow-hidden text-white ${className}`}
    >
      <picture>
        <source type="image/webp" srcSet={srcSet(photo.webp)} sizes="100vw" />
        <img
          ref={imageRef}
          src={photo.fallback}
          srcSet={srcSet(photo.jpg)}
          sizes="100vw"
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          fetchPriority="high"
          decoding="async"
          draggable="false"
          className="quex-parallax-image pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-[70%_center]"
        />
      </picture>

      <div aria-hidden="true" className="quex-parallax-overlay pointer-events-none absolute inset-0" />

      <div className="relative z-10">{children}</div>

      <div className="absolute bottom-3 right-3 z-20 sm:bottom-4 sm:right-4">
        <PhotoCredit photo={photo} />
      </div>
    </section>
  )
}
