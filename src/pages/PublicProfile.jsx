import React, { useEffect, useState } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  ArrowLeft,
  Fish,
  Flag,
  MapPin,
  Pencil,
} from 'lucide-react'
import Avatar from '@/components/Avatar'
import LoadingFish from '@/components/LoadingFish'
import StarRating from '@/components/StarRating'
import RatingBars from '@/components/RatingBars'
import ProductCard from '@/components/products/ProductCard'
import ReportModal from '@/components/ReportModal'
import SellerReviews from '@/components/SellerReviews'
import { Badge, Button } from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import { getPerson, listProducts } from '@/api/data'

export default function PublicProfile() {
  const { id } = useParams()
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const { user } = useAuth()
  const [person, setPerson] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [tab, setTab] = useState('products')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setPerson(null)
    setProducts([])
    setTab('products')

    getPerson(id)
      .then(async item => {
        if (!active) return
        setPerson(item)

        if (item.role === 'seller') {
          const list = await listProducts({
            sellerId: item.id,
          }).catch(() => [])

          if (active) setProducts(list)
        }
      })
      .catch(errorValue => {
        if (active) {
          setError(
            errorValue.status === 404
              ? 'Perfil não encontrado.'
              : errorValue.status === 401
                ? 'Entre na sua conta para ver este perfil.'
                : errorValue.message ||
                'Não foi possível carregar o perfil.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="flex justify-center py-28">
        <LoadingFish
          size="lg"
          label="Carregando perfil..."
        />
      </div>
    )
  }

  if (error || !person) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-gray-500">
        {error || 'Perfil não encontrado.'}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
          {!user && (
            <Link
              to="/login"
              state={{ from: location }}
              className="btn-accent inline-flex min-h-11 items-center rounded-[10px] px-4"
            >
              Entrar
            </Link>
          )}
          <Link
            to="/sellers"
            className="font-medium text-[#0D1273] hover:underline"
          >
            Ver vendedores
          </Link>
        </div>
      </div>
    )
  }

  const isSeller = person.role === 'seller'
  const expected = `/${isSeller ? 'sellers' : 'buyers'}/${person.id}`

  if (!pathname.startsWith(expected)) {
    return <Navigate to={expected} replace />
  }

  const mine = Number(user?.id) === Number(person.id)

  return (
    <>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/sellers"
          className="mb-6 inline-flex items-center text-sm text-gray-500 hover:text-[#0D1273]"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Vendedores
        </Link>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar
              src={person.foto_url}
              name={person.name}
              size={112}
            />

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-2xl font-heading font-bold text-[#0D1273] md:text-3xl">
                  {person.name}
                </h1>

                <Badge className="bg-[#5A5FBF]/10 text-[#0D1273]">
                  {isSeller ? 'Vendedor' : 'Comprador'}
                </Badge>
              </div>

              {person.responsible && (
                <p className="text-sm text-gray-500">
                  Responsável: {person.responsible}
                </p>
              )}

              {person.localizacao && (
                <p className="flex items-center gap-1 text-gray-500">
                  <MapPin className="h-4 w-4" />
                  {person.localizacao}
                </p>
              )}

              <StarRating
                average={person.rating.average}
                count={person.rating.count}
                size={18}
              />

              {person.rating.count > 0 && (
                <RatingBars
                  distribution={person.rating.distribution}
                  count={person.rating.count}
                />
              )}
            </div>

            {mine ? (
              <Link to="/profile">
                <Button variant="outline" size="sm">
                  <Pencil className="mr-2 h-4 w-4" />
                  Editar perfil
                </Button>
              </Link>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  user
                    ? setReportOpen(true)
                    : navigate('/login', { state: { from: location } })
                }
                className="text-red-600 hover:bg-red-50"
              >
                <Flag className="mr-2 h-4 w-4" />
                Denunciar
              </Button>
            )}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-6">
            <h2 className="mb-2 font-semibold text-[#0D1273]">
              Sobre
            </h2>
            <p className="whitespace-pre-line text-gray-600">
              {person.bio ||
                (mine
                  ? 'Você ainda não escreveu uma biografia.'
                  : 'Ainda sem biografia.')}
            </p>
          </div>
        </div>

        {isSeller && (
          <div className="mt-8">
            <div role="tablist" aria-label="Conteúdo do vendedor" className="mb-4 flex gap-2 border-b border-line">
              {[
                { key: 'products', label: 'Produtos', count: products.length },
                { key: 'reviews', label: 'Avaliações', count: person.rating.count },
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  id={`seller-tab-${item.key}`}
                  aria-selected={tab === item.key}
                  aria-controls={`seller-panel-${item.key}`}
                  onClick={() => setTab(item.key)}
                  className={`-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 font-heading text-lg font-bold transition-colors ${
                    tab === item.key
                      ? 'border-brand text-brand'
                      : 'border-transparent text-gray-500 hover:text-brand'
                  }`}
                >
                  {item.label}
                  <span className="rounded-full bg-navy-50 px-2 py-0.5 font-body text-xs font-semibold text-brand">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              id={`seller-panel-${tab}`}
              aria-labelledby={`seller-tab-${tab}`}
            >
              {tab === 'reviews' ? (
                <SellerReviews sellerId={person.id} />
              ) : products.length === 0 ? (
                <div className="rounded-2xl border border-gray-100 bg-white py-12 text-center text-gray-400">
                  <Fish className="mx-auto mb-2 h-8 w-8" />
                  <p>Nenhum produto à venda no momento.</p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        reporterId={user?.id}
        reportedUserId={person.id}
        contextLabel={`Perfil: ${person.name}`}
      />
    </>
  )
}
