import React from 'react'
import {
  normalizeSearchDisplay,
} from '@/lib/text'

/*
  Componentes básicos do design system (ver DESIGN.md).
  - primary: ação principal (coral sólido, AA)
  - secondary: ação institucional (azul-marinho)
  - outline / ghost / danger
  Todos têm no mínimo 44px de altura no tamanho md.
*/
export function Button({
  className = '',
  variant = 'primary',
  size = 'md',
  children,
  ...props
}) {
  const sizes = {
    sm: 'min-h-9 px-3 text-sm',
    md: 'min-h-11 px-4 text-[0.9375rem]',
    lg: 'min-h-12 px-5 text-base',
  }

  const variants = {
    primary: 'btn-accent',
    secondary:
      'bg-[#0D1273] text-white hover:bg-navy-700',
    outline:
      'border border-line bg-surface text-brand hover:border-navy-300 hover:bg-navy-50',
    ghost:
      'bg-transparent text-brand hover:bg-navy-50',
    danger:
      'bg-danger-soft text-danger hover:bg-red-100',
  }

  return (
    <button
      className={`quex-press inline-flex items-center justify-center gap-0 rounded-[10px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export const Input = React.forwardRef(function Input(
  {
    className = '',
    onChange,
    type = 'text',
    placeholder = '',
    ...props
  },
  ref
) {
  const searchLike =
    type === 'search' ||
    /(buscar|pesquisar|cidade|região)/i.test(
      String(placeholder)
    )

  const handleChange = event => {
    if (searchLike) {
      const normalized =
        normalizeSearchDisplay(
          event.target.value
        )

      if (
        normalized !==
        event.target.value
      ) {
        event.target.value =
          normalized
      }
    }

    onChange?.(event)
  }

  return (
    <input
      ref={ref}
      type={type}
      placeholder={placeholder}
      className={`input-base ${className}`}
      onChange={
        onChange
          ? handleChange
          : undefined
      }
      {...props}
    />
  )
})

export const InputWithIcon =
  React.forwardRef(
    function InputWithIcon(
      {
        icon: Icon,
        className = '',
        wrapperClassName = '',
        iconClassName = '',
        rightElement = null,
        ...props
      },
      ref
    ) {
      return (
        <div
          className={`quex-input-with-icon relative ${wrapperClassName}`}
        >
          {Icon && (
            <Icon
              aria-hidden="true"
              className={`pointer-events-none absolute left-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink-subtle ${iconClassName}`}
            />
          )}

          <Input
            ref={ref}
            className={`${rightElement ? 'pr-12' : ''} ${className}`}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
              {rightElement}
            </div>
          )}
        </div>
      )
    }
  )

export function Textarea({
  className = '',
  ...props
}) {
  return (
    <textarea
      className={`input-base resize-none ${className}`}
      {...props}
    />
  )
}

export function Label({
  className = '',
  children,
  ...props
}) {
  return (
    <label
      className={`block text-[0.9375rem] font-medium text-brand ${className}`}
      {...props}
    >
      {children}
    </label>
  )
}

export function Badge({
  className = '',
  children,
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      {children}
    </span>
  )
}

export function Select({
  className = '',
  children,
  ...props
}) {
  return (
    <select
      className={`input-base ${className}`}
      {...props}
    >
      {children}
    </select>
  )
}

export function Field({
  label,
  children,
  hint,
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && (
        <p className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

// Bloco de carregamento com a forma do conteúdo que vai aparecer.
export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`quex-skeleton rounded-md ${className}`} />
}
