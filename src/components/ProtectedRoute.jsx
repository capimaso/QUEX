import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/AuthContext'
import { POLICY_PATHS } from '@/lib/policies'

// Quem entrou e não aceitou a versão atual das políticas vai para o aceite.
// As páginas das próprias políticas continuam abertas para leitura.
function mustAcceptPolicies(user, pathname) {
  return Boolean(user) && user.policies_accepted === false && !POLICY_PATHS.includes(pathname)
}

export default function ProtectedRoute() {
  const { user, needsProfile } = useAuth()
  const location = useLocation()
  if (needsProfile) return <Navigate to="/complete-profile" replace />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (mustAcceptPolicies(user, location.pathname)) {
    return <Navigate to="/accept-policies" replace state={{ from: location }} />
  }
  return <Outlet />
}

// Telas abertas a visitantes. Quem entrou mas não terminou o cadastro
// continua sendo levado para completar o perfil.
export function PublicRoute() {
  const { user, needsProfile } = useAuth()
  const location = useLocation()
  if (needsProfile) return <Navigate to="/complete-profile" replace />
  if (mustAcceptPolicies(user, location.pathname)) {
    return <Navigate to="/accept-policies" replace state={{ from: location }} />
  }
  return <Outlet />
}
