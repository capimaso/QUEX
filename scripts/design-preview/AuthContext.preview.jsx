/*
  Somente para desenvolvimento visual (npm run dev:design).
  Substitui o AuthContext real por um usuário de demonstração para que as
  telas protegidas possam ser vistas e testadas sem credenciais.
  Nunca é importado pelo build de produção.
*/
import React, { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)

const PREVIEW_USER = {
  id: -1,
  full_name: 'Visualização de Design',
  email: 'preview@localhost.test',
  role: 'buyer',
  tipo: 'comprador',
  access_level: 'comum',
  has_buyer_profile: true,
  has_seller_profile: true,
  cidade: 'Florianópolis',
  uf: 'SC',
  foto_url: null,
}

export function AuthProvider({ children }) {
  const params = new URLSearchParams(window.location.search)
  const [signedIn, setSignedIn] = useState(params.get('guest') !== '1')
  // ?policies=pending simula quem ainda não aceitou as políticas;
  // ?level=ceo (ou adm) abre o painel administrativo.
  const [accepted, setAccepted] = useState(params.get('policies') !== 'pending')
  const level = ['ceo', 'adm'].includes(params.get('level')) ? params.get('level') : 'comum'
  const user = useMemo(
    () => (signedIn ? { ...PREVIEW_USER, access_level: level, policies_accepted: accepted } : null),
    [signedIn, level, accepted]
  )

  const value = useMemo(() => ({
    user,
    needsProfile: false,
    authInfo: null,
    session: null,
    loading: false,
    configured: true,
    capabilities: {
      canBuy: Boolean(user?.has_buyer_profile),
      canSell: Boolean(user?.has_seller_profile),
      isAdmin: level !== 'comum',
    },
    login: async () => { setSignedIn(true); return PREVIEW_USER },
    register: async () => ({}),
    loginWithGoogle: async () => {},
    loginWithGoogleIdToken: async () => { setSignedIn(true) },
    completeProfile: async () => PREVIEW_USER,
    resendConfirmation: async () => {},
    logout: async () => setSignedIn(false),
    refreshUser: async () => { setAccepted(true); return user },
  }), [user, level])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return context
}
