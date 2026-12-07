import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Mail, Loader2, AlertTriangle } from 'lucide-react'
import AuthLayout from '@/components/AuthLayout'
import GoogleButton, { OrDivider } from '@/components/GoogleButton'
import PasswordInput from '@/components/PasswordInput'
import { Button, Input, Label } from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import { playLoginSplash } from '@/components/BrandSplash'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, needsProfile, login, configured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const from = location.state?.from?.pathname || '/'

  if (needsProfile) return <Navigate to="/complete-profile" replace />
  if (user) return <Navigate to={from} replace />

  const submit = async event => {
    event.preventDefault()
    setError('')
    setUnconfirmed(false)
    setLoading(true)

    try {
      await login(email.trim().toLowerCase(), password)
      playLoginSplash()
      navigate(from, { replace: true })
    } catch (err) {
      setUnconfirmed(err.code === 'email_not_confirmed')
      setError(err.message || 'E-mail ou senha inválidos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      icon={LogIn}
      title="Bem-vindo de volta"
      subtitle="Entre na sua conta"
      footer={
        <>
          <span>Não tem uma conta? </span>
          <Link
            to="/register"
            className="font-medium text-[#0D1273] hover:underline"
          >
            Criar conta
          </Link>
        </>
      }
    >
      {!configured && (
        <div role="status" className="mb-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-[0.9375rem] text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Configure as variáveis do Supabase e verifique o deploy.
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-[0.9375rem] text-red-800">
          {error}
          {unconfirmed && (
            <>
              {' '}
              <Link
                to="/verify-email"
                state={{ email: email.trim().toLowerCase() }}
                className="font-medium underline"
              >
                Reenviar e-mail de confirmação
              </Link>
            </>
          )}
        </div>
      )}

      <GoogleButton onError={setError} />
      <OrDivider />

      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">E-mail</Label>
          <div className="relative">
            <Mail aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400" />
            <Input
              id="login-email"
              className="pl-10"
              type="email"
              required
              autoComplete="email"
              spellCheck={false}
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="voce@exemplo.com"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-senha">Senha</Label>
            <Link
              to="/forgot-password"
              className="inline-flex min-h-11 items-center text-sm font-medium text-[#0D1273] underline-offset-2 hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>

          <PasswordInput
            id="login-senha"
            withLockIcon
            required
            autoComplete="current-password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Sua senha"
          />
        </div>

        <Button className="h-12 w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Entrando…
            </>
          ) : (
            'Entrar'
          )}
        </Button>
      </form>
    </AuthLayout>
  )
}
