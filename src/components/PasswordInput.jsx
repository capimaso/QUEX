import React, { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { Input } from '@/components/ui'

export default function PasswordInput({
  className = '',
  withLockIcon = false,
  ...props
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      {withLockIcon && (
        <Lock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400" />
      )}

      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`${withLockIcon ? 'pl-10 ' : ''}pr-12 ${className}`}
      />

      <button
        type="button"
        onClick={() => setVisible(value => !value)}
        className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 transition-colors duration-fast hover:bg-gray-100 hover:text-[#0D1273]"
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        title={visible ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {visible ? (
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Eye className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}
