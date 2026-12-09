import React, { useLayoutEffect, useRef, useState } from 'react'

/*
  Abas com um destaque que desliza até a opção escolhida, no mesmo
  espírito da barrinha de Produtos / Vendedores no topo do site.

  variant="pill": fundo cinza com uma pílula branca que desliza.
  variant="underline": uma linha embaixo que desliza.
  mode="tabs" usa role=tab/aria-selected; mode="toggle" usa aria-pressed.

  O destaque só se move com transform. Na primeira medição ele aparece
  no lugar, sem deslizar a partir da esquerda.
*/
export default function SegmentedControl({
  value,
  onChange,
  options,
  ariaLabel,
  variant = 'pill',
  mode = 'tabs',
  size = 'md',
  fullWidth = false,
  className = '',
}) {
  const listRef = useRef(null)
  const [indicator, setIndicator] = useState(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return undefined

    const measure = () => {
      const active = list.querySelector('[data-active="true"]')
      if (!active || !active.offsetWidth) return
      setIndicator({
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
      })
    }

    measure()
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(list)
    document.fonts?.ready?.then(measure)

    return () => observer?.disconnect()
  }, [value, options.length])

  useLayoutEffect(() => {
    if (indicator && !ready) {
      const id = requestAnimationFrame(() => setReady(true))
      return () => cancelAnimationFrame(id)
    }
    return undefined
  }, [indicator, ready])

  const pill = variant === 'pill'
  const large = size === 'lg'

  const listClass = pill
    ? `relative ${fullWidth ? 'flex w-full' : 'inline-flex max-w-full overflow-x-auto'} gap-1 rounded-xl bg-gray-100 p-1 ${className}`
    : `relative flex max-w-full gap-2 overflow-x-auto border-b border-line ${className}`

  const buttonClass = active => {
    const base = `quex-press relative z-[1] inline-flex items-center justify-center gap-2 transition-colors duration-fast ${
      fullWidth
        ? 'min-w-0 flex-1 px-2 text-center leading-tight sm:whitespace-nowrap sm:px-5'
        : `shrink-0 whitespace-nowrap ${large ? 'px-5' : 'px-4'}`
    } ${large ? 'min-h-12 text-base' : 'min-h-11 text-[0.9375rem]'}`

    if (pill) {
      return `${base} rounded-lg ${
        active ? 'font-semibold text-brand' : 'font-medium text-gray-600 hover:text-brand'
      }`
    }

    return `${base} px-3 font-heading text-lg font-bold ${
      active ? 'text-brand' : 'text-gray-500 hover:text-brand'
    }`
  }

  return (
    <div
      ref={listRef}
      role={mode === 'tabs' ? 'tablist' : 'group'}
      aria-label={ariaLabel}
      className={listClass}
    >
      <span
        aria-hidden="true"
        className={`quex-seg-indicator ${pill ? 'quex-seg-indicator--pill' : 'quex-seg-indicator--line'}`}
        data-visible={indicator ? 'true' : 'false'}
        data-slide={ready ? 'true' : 'false'}
        style={
          indicator
            ? pill
              ? {
                  width: `${indicator.w}px`,
                  height: `${indicator.h}px`,
                  transform: `translate(${indicator.x}px, ${indicator.y}px)`,
                }
              : {
                  width: `${indicator.w}px`,
                  transform: `translateX(${indicator.x}px)`,
                }
            : undefined
        }
      />

      {options.map(option => {
        const active = option.value === value
        const Icon = option.icon
        const a11y =
          mode === 'tabs'
            ? {
                role: 'tab',
                'aria-selected': active,
                id: option.id,
                'aria-controls': option.controls,
              }
            : { 'aria-pressed': active }

        return (
          <button
            key={option.value}
            type="button"
            data-active={active ? 'true' : 'false'}
            onClick={() => onChange(option.value)}
            className={buttonClass(active)}
            {...a11y}
          >
            {Icon && (
              <Icon
                className={`${large ? 'h-5 w-5' : 'h-4 w-4'} shrink-0 ${fullWidth ? 'hidden sm:block' : ''}`}
                aria-hidden="true"
              />
            )}
            {option.label}
            {option.badge != null && option.badge !== '' && (
              <span
                className={`rounded-full px-2 py-0.5 font-body text-xs font-semibold ${
                  option.badgeTone === 'accent'
                    ? 'bg-accent text-white'
                    : 'bg-navy-50 text-brand'
                }`}
              >
                {option.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
