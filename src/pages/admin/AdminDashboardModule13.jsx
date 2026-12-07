import React from 'react'
import PlatformConfigPanel from '@/pages/admin/PlatformConfigPanel'
import AdminDashboard from '@/pages/admin/AdminDashboard'

// Usuários, denúncias, anúncios e pedidos ficam todos no Painel Administrativo.
export default function AdminDashboardModule13() {
  return (
    <>
      <PlatformConfigPanel />
      <AdminDashboard />
    </>
  )
}
