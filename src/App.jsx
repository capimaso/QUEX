import React, { Suspense, lazy } from 'react'
import {
  Route,
  Routes,
} from 'react-router-dom'
import {
  AuthProvider,
  useAuth,
} from '@/lib/AuthContext'
import {
  PreferencesProvider,
} from '@/lib/PreferencesContext'
import AppLayout from '@/components/layout/AppLayout'
import ProtectedRoute, { PublicRoute } from '@/components/ProtectedRoute'
import AdminRoute from '@/components/AdminRoute'
import SupportWidget from '@/components/SupportWidget'
import LoadingFish from '@/components/LoadingFish'
import BrandSplash from '@/components/BrandSplash'
import Login from '@/pages/Login'
import Home from '@/pages/Home'
import Marketplace from '@/pages/Marketplace'
import ProductDetail from '@/pages/ProductDetailModule12'
import NotFound from '@/pages/NotFound'

// Telas menos frequentes carregam sob demanda (bundle inicial menor).
const Register = lazy(() => import('@/pages/Register'))
const ClaimCpf = lazy(() => import('@/pages/ClaimCpf'))
const VerifyEmail = lazy(() => import('@/pages/VerifyEmail'))
const AuthCallback = lazy(() => import('@/pages/AuthCallback'))
const CompleteProfile = lazy(() => import('@/pages/CompleteProfile'))
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/ResetPassword'))
const Cart = lazy(() => import('@/pages/Cart'))
const Checkout = lazy(() => import('@/pages/CheckoutModule11'))
const Orders = lazy(() => import('@/pages/OrdersModule13'))
const OrderDetail = lazy(() => import('@/pages/OrderDetailModule13'))
const ChatPage = lazy(() => import('@/pages/ChatPage'))
const Profile = lazy(() => import('@/pages/ProfileModule11'))
const Settings = lazy(() => import('@/pages/Settings'))
const Sellers = lazy(() => import('@/pages/Sellers'))
const PublicProfile = lazy(() => import('@/pages/PublicProfileModule11'))
const PolicyPage = lazy(() => import('@/pages/PolicyPage'))
const AcceptPolicies = lazy(() => import('@/pages/AcceptPolicies'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboardModule13'))
const SellerDashboard = lazy(() => import('@/pages/seller/SellerDashboardModule13'))
const ProductForm = lazy(() => import('@/pages/seller/ProductForm'))

function Gate() {
  const { loading } = useAuth()

  return (
    <>
      {!loading && <AppRoutes />}
      <BrandSplash loading={loading} />
    </>
  )
}

function AppRoutes() {
  return (
    <Suspense
      fallback={
        <LoadingFish fullscreen size="lg" label="Carregando…" />
      }
    >
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/claim-cpf" element={<ClaimCpf />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/complete-profile" element={<CompleteProfile />} />
      <Route path="/accept-policies" element={<AcceptPolicies />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<AppLayout />}>
        {/* Abertas a visitantes: dá para olhar o site sem conta. */}
        <Route element={<PublicRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/sellers" element={<Sellers />} />
          <Route path="/sellers/:id" element={<PublicProfile />} />
          <Route path="/buyers/:id" element={<PublicProfile />} />
          <Route path="/privacy" element={<PolicyPage type="privacidade" />} />
          <Route path="/terms" element={<PolicyPage type="termos" />} />
          <Route path="/refund" element={<PolicyPage type="reembolso" />} />
        </Route>

        {/* Só com login: o visitante vai para o login e volta depois. */}
        <Route element={<ProtectedRoute />}>
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/chat/:chat_id" element={<ChatPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />

          <Route element={<AdminRoute />}>
            <Route
              path="/admin"
              element={<AdminDashboard />}
            />
          </Route>

          <Route
            path="/seller/dashboard"
            element={<SellerDashboard />}
          />
          <Route
            path="/seller/products"
            element={<SellerDashboard />}
          />
          <Route
            path="/seller/product/:id"
            element={<ProductForm />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  )
}

function AppContent() {
  return (
    <>
      <Gate />
      <SupportWidget />
    </>
  )
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </PreferencesProvider>
  )
}
