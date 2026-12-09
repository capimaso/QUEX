import React from 'react'
import PlatformConfigPanel from '@/pages/admin/PlatformConfigPanel'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import PoliciesPanel from '@/pages/admin/PoliciesPanel'

// Taxa, políticas e o Painel Administrativo (usuários, denúncias, anúncios e pedidos).
export default function AdminDashboardModule13() {
  return (
    <>
      <PlatformConfigPanel />
      <PoliciesPanel />
      <AdminDashboard />
    </>
  )
}
