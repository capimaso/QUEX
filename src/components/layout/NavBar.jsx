import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  Link,
  NavLink,
  useLocation,
} from 'react-router-dom'
import {
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Inbox,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  Users,
  X,
} from 'lucide-react'
import Avatar from '@/components/Avatar'
import BrandMark from '@/components/BrandMark'
import NotificationBell from '@/components/NotificationBell'
import { useAuth } from '@/lib/AuthContext'

const PRIMARY_LINKS = [
  { to: '/marketplace', label: 'Produtos', icon: Store },
  { to: '/sellers', label: 'Vendedores', icon: Users },
]

export default function NavBar({
  user,
  cartCount = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const menuButtonRef = useRef(null)

  const {
    logout,
    capabilities,
  } = useAuth()

  const location = useLocation()

  // Barrinha da aba ativa (Produtos / Vendedores): um único elemento que
  // desliza entre as abas com transform, em vez de um traço por link.
  const navRef = useRef(null)
  const [indicator, setIndicator] = useState(null)
  const indicatorShown = useRef(false)

  useLayoutEffect(() => {
    const measure = () => {
      const active = navRef.current?.querySelector('a[aria-current="page"]')
      if (!active || !active.offsetWidth) {
        setIndicator(null)
        return
      }
      setIndicator({
        x: active.offsetLeft + 12,
        w: active.offsetWidth - 24,
      })
    }

    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready?.then(measure)
    return () => window.removeEventListener('resize', measure)
  }, [location.pathname])

  // Na primeira vez que aparece, a barrinha surge no lugar (sem deslizar
  // a partir da esquerda); depois disso desliza entre as abas.
  const indicatorSlides = indicatorShown.current
  useEffect(() => {
    indicatorShown.current = Boolean(indicator)
  }, [indicator])

  const accessLevel = String(
    user?.access_level || 'comum'
  ).toLowerCase()

  const canBuy = Boolean(capabilities?.canBuy)
  const canSell = Boolean(capabilities?.canSell)
  const isAdmin = Boolean(capabilities?.isAdmin)

  const closeAll = () => {
    setMobileOpen(false)
    setUserMenuOpen(false)
  }

  useEffect(() => {
    const onPointerDown = event => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setUserMenuOpen(false)
      }
    }

    const onKeyDown = event => {
      if (event.key !== 'Escape') return
      setUserMenuOpen(open => {
        if (open) menuButtonRef.current?.focus()
        return false
      })
      setMobileOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    closeAll()
  }, [location.pathname])

  const accountLabel =
    canBuy && canSell
      ? 'Comprador e vendedor'
      : isAdmin
        ? accessLevel.toUpperCase()
        : canSell
          ? 'Vendedor'
          : 'Comprador'

  const accountLinks = [
    // Meu perfil abre o perfil público (com o botão Editar perfil); a edição
    // continua em /profile.
    {
      to: user?.id
        ? `/${user?.has_seller_profile ? 'sellers' : 'buyers'}/${user.id}`
        : '/profile',
      label: 'Meu perfil',
      icon: User,
      show: true,
    },
    // Quem compra e vende tem duas listas: o nome deixa claro qual é qual.
    { to: '/orders', label: canSell ? 'Minhas compras' : 'Meus pedidos', icon: Package, show: canBuy },
    {
      to: '/seller/dashboard?aba=pedidos',
      label: 'Pedidos recebidos',
      icon: Inbox,
      show: canSell,
      match: loc => loc.pathname === '/seller/dashboard' && loc.search.includes('aba=pedidos'),
    },
    {
      to: '/seller/dashboard',
      label: 'Painel do vendedor',
      icon: Store,
      show: canSell,
      match: loc => loc.pathname === '/seller/dashboard' && !loc.search.includes('aba=pedidos'),
    },
    { to: '/admin', label: 'Painel administrativo', icon: ShieldCheck, show: isAdmin },
    { to: '/settings', label: 'Configurações', icon: Settings, show: true },
  ].filter(item => item.show)

  const desktopLink = ({ isActive }) =>
    `relative inline-flex min-h-11 items-center rounded-lg px-3 text-[0.9375rem] transition-colors duration-fast ${
      isActive
        ? 'font-semibold text-brand'
        : 'font-medium text-gray-600 hover:bg-navy-50 hover:text-brand'
    }`

  const dropdownLink =
    'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[0.9375rem] text-gray-700 transition-colors duration-fast hover:bg-navy-50 hover:text-brand'

  const mobileLink = ({ isActive }) =>
    `flex min-h-12 items-center gap-3 rounded-xl px-3 text-base transition-colors duration-fast ${
      isActive
        ? 'bg-navy-50 font-semibold text-brand'
        : 'font-medium text-gray-700 hover:bg-navy-50'
    }`

  return (
    <header className="quex-navbar sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-6">
            <BrandMark onClick={closeAll} />

            <nav
              ref={navRef}
              aria-label="Principal"
              className="relative hidden items-center gap-1 md:flex"
            >
              {PRIMARY_LINKS.map(item => (
                <NavLink key={item.to} to={item.to} className={desktopLink}>
                  {item.label}
                </NavLink>
              ))}
              <span
                aria-hidden="true"
                className="quex-nav-indicator"
                data-visible={indicator ? 'true' : 'false'}
                data-slide={indicatorSlides ? 'true' : 'false'}
                style={
                  indicator
                    ? { transform: `translateX(${indicator.x}px) scaleX(${indicator.w / 100})` }
                    : undefined
                }
              />
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {canBuy && (
              <Link
                to="/cart"
                className="quex-press relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] px-2.5 text-[0.9375rem] font-medium text-brand hover:bg-navy-50 sm:px-3"
                aria-label={
                  cartCount > 0
                    ? `Carrinho, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`
                    : 'Carrinho'
                }
              >
                <span className="relative">
                  <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                  {cartCount > 0 && (
                    <span
                      key={cartCount}
                      aria-hidden="true"
                      className="quex-pop absolute -right-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-700 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
                    >
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span className="hidden sm:inline">Carrinho</span>
              </Link>
            )}

            {user && <NotificationBell />}

            {!user && (
              <div className="hidden items-center gap-1.5 md:flex">
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="quex-press inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-[0.9375rem] font-semibold text-brand hover:bg-navy-50"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  Entrar
                </Link>
                <Link
                  to="/register"
                  className="btn-accent quex-press inline-flex min-h-11 items-center rounded-[10px] px-4 text-[0.9375rem]"
                >
                  Criar conta
                </Link>
              </div>
            )}

            {user && (
            <div
              ref={menuRef}
              className="relative hidden md:block"
            >
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() =>
                  setUserMenuOpen(value => !value)
                }
                className="quex-press flex min-h-11 items-center gap-2.5 rounded-[10px] py-1 pl-1.5 pr-2.5 hover:bg-navy-50"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label={`Minha conta: ${user?.full_name || 'Usuário'}`}
              >
                <Avatar
                  src={user?.foto_url}
                  name={user?.full_name}
                  size={32}
                />

                <span className="hidden max-w-40 text-left lg:block">
                  <span className="block truncate text-sm font-semibold text-brand">
                    {user?.full_name || 'Usuário'}
                  </span>
                  <span className="block text-xs text-gray-500">
                    {accountLabel}
                  </span>
                </span>

                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 text-gray-500 transition-transform duration-fast ease-out ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  aria-label="Minha conta"
                  className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-xl"
                >
                  <div className="px-3 pb-2 pt-2 lg:hidden">
                    <p className="truncate text-sm font-semibold text-brand">
                      {user?.full_name || 'Usuário'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {accountLabel}
                    </p>
                  </div>

                  {accountLinks.map(item => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={dropdownLink}
                        role="menuitem"
                      >
                        <Icon className="h-[18px] w-[18px] text-gray-500" aria-hidden="true" />
                        {item.label}
                      </Link>
                    )
                  })}

                  <div className="my-1.5 border-t border-gray-100" />

                  <button
                    type="button"
                    onClick={async () => {
                      closeAll()
                      await logout()
                    }}
                    className={`${dropdownLink} text-red-700 hover:bg-red-50 hover:text-red-800`}
                    role="menuitem"
                  >
                    <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
                    Sair da conta
                  </button>
                </div>
              )}
            </div>
            )}

            <button
              type="button"
              className="quex-press inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-[0.9375rem] font-semibold text-brand hover:bg-navy-50 md:hidden"
              onClick={() => setMobileOpen(value => !value)}
              aria-expanded={mobileOpen}
              aria-controls="quex-mobile-menu"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
              {mobileOpen ? 'Fechar' : 'Menu'}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          tabIndex={-1}
          onClick={() => setMobileOpen(false)}
          className="quex-backdrop fixed inset-x-0 bottom-0 top-16 -z-10 bg-gray-900/30 md:hidden"
        />
      )}

      {mobileOpen && (
        <div
          id="quex-mobile-menu"
          className="quex-panel-in max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-gray-100 bg-white md:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-4 px-4 pb-6 pt-3">
            <nav aria-label="Principal (celular)" className="space-y-1">
              {PRIMARY_LINKS.map(item => {
                const Icon = item.icon
                return (
                  <NavLink key={item.to} to={item.to} onClick={closeAll} className={mobileLink}>
                    <Icon className="h-5 w-5 text-gray-500" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                )
              })}
              {canBuy && (
                <NavLink to="/cart" onClick={closeAll} className={mobileLink}>
                  <ShoppingCart className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  Carrinho
                  {cartCount > 0 && (
                    <span className="ml-auto rounded-full bg-coral-700 px-2 py-0.5 text-sm font-bold text-white">
                      {cartCount}
                    </span>
                  )}
                </NavLink>
              )}
            </nav>

            {!user && (
              <div className="space-y-2 border-t border-gray-100 pt-4">
                <Link
                  to="/register"
                  onClick={closeAll}
                  className="btn-accent flex min-h-12 w-full items-center justify-center rounded-xl text-base"
                >
                  Criar conta
                </Link>
                <Link
                  to="/login"
                  state={{ from: location }}
                  onClick={closeAll}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gray-200 text-base font-semibold text-brand hover:bg-navy-50"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  Entrar
                </Link>
              </div>
            )}

            {user && (
            <div className="border-t border-gray-100 pt-4">
              <div className="mb-2 flex items-center gap-3 px-3">
                <Avatar src={user?.foto_url} name={user?.full_name} size={36} />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-brand">
                    {user?.full_name || 'Usuário'}
                  </p>
                  <p className="text-sm text-gray-500">{accountLabel}</p>
                </div>
              </div>

              <div className="space-y-1">
                {accountLinks.map(item => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={closeAll}
                      className={({ isActive }) =>
                        mobileLink({ isActive: item.match ? item.match(location) : isActive })
                      }
                    >
                      <Icon className="h-5 w-5 text-gray-500" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  )
                })}

                <button
                  type="button"
                  onClick={async () => {
                    closeAll()
                    await logout()
                  }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-base font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                  Sair da conta
                </button>
              </div>
            </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
