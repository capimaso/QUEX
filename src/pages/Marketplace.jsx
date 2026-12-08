import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Fish,
  MapPin,
  MapPinned,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import ProductCard from '@/components/products/ProductCard'
import LoadingFish from '@/components/LoadingFish'
import {
  Button,
  InputWithIcon,
  Select,
} from '@/components/ui'
import Avatar from '@/components/Avatar'
import { listProducts, listSellers } from '@/api/data'
import { useAuth } from '@/lib/AuthContext'

const SORT_LABEL = {
  newest: 'Mais recentes',
  oldest: 'Menos recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
  distance: 'Mais perto',
}

export default function Marketplace() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState(() => searchParams.get('busca') || '')
  const [speciesFilter, setSpeciesFilter] = useState('')
  const [boneFilter, setBoneFilter] = useState('')
  const [waterFilter, setWaterFilter] = useState('')
  const [sortBy, setSortBy] = useState('relevance')
  // RF10: localização, faixa de preço e peixe para sushi
  const [cityFilter, setCityFilter] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sushiOnly, setSushiOnly] = useState(false)
  const [maxDistance, setMaxDistance] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [nearMe, setNearMe] = useState(false)

  const canUseNearMe = Boolean(user?.cidade && user?.uf)
  // RF10: a distância só vale quando o endereço do comprador tem coordenadas.
  const canUseDistance =
    Number.isFinite(Number(user?.lat)) &&
    Number.isFinite(Number(user?.lng)) &&
    user?.lat !== null &&
    user?.lng !== null
  const priceRangeInvalid =
    minPrice !== '' &&
    maxPrice !== '' &&
    Number(minPrice) > Number(maxPrice)

  // RF05: a mesma busca também encontra vendedores pelo nome.
  const [sellerMatches, setSellerMatches] = useState([])
  const [sellerState, setSellerState] = useState('idle')
  useEffect(() => {
    const term = search.trim()
    if (term.length < 2) {
      setSellerMatches([])
      setSellerState('idle')
      return undefined
    }
    let active = true
    setSellerState('loading')
    const timer = window.setTimeout(() => {
      listSellers({ search: term, limit: 4 })
        .then(list => {
          if (!active) return
          setSellerMatches(list)
          setSellerState('done')
        })
        .catch(() => {
          if (!active) return
          setSellerMatches([])
          setSellerState('error')
        })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search])

  useEffect(() => {
    let active = true
    setLoading(true)
    setFailed(false)

    const timer = window.setTimeout(
      () => {
        listProducts({
          search,
          nearMe: nearMe && canUseNearMe,
        })
          .then(list => {
            if (active) setProducts(list)
          })
          .catch(error => {
            console.error('[QUÉX] Erro na busca de produtos:', error)
            if (active) setFailed(true)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      },
      search.trim() ? 250 : 0
    )

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search, nearMe, canUseNearMe])

  const species = useMemo(
    () =>
      [...new Set(products.map(product => product.species).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [products]
  )

  const cities = useMemo(
    () =>
      [...new Set(products.map(product => product.seller_location).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [products]
  )

  const filtered = useMemo(
    () =>
      [...products]
        .filter(product => {
          if (speciesFilter && product.species !== speciesFilter) return false
          if (boneFilter && String(product.has_bones) !== boneFilter) return false
          if (waterFilter && product.water_type !== waterFilter) return false
          if (cityFilter && product.seller_location !== cityFilter) return false
          if (sushiOnly && !product.for_sushi) return false
          const value = Number(product.effective_price ?? product.price)
          if (!priceRangeInvalid) {
            if (minPrice !== '' && value < Number(minPrice)) return false
            if (maxPrice !== '' && value > Number(maxPrice)) return false
          }
          if (maxDistance && canUseDistance) {
            if (product.distance_km == null) return false
            if (Number(product.distance_km) > Number(maxDistance)) return false
          }
          return true
        })
        .sort((a, b) => {
          // Sem estoque sempre no fim, em qualquer ordenação.
          const soldOut = item => Number(Number(item.quantity) <= 0)
          const stockDiff = soldOut(a) - soldOut(b)
          if (stockDiff !== 0) return stockDiff

          const price = item => Number(item.effective_price ?? item.price)
          if (sortBy === 'price_asc') return price(a) - price(b)
          if (sortBy === 'price_desc') return price(b) - price(a)
          if (sortBy === 'newest') return b.id - a.id
          if (sortBy === 'oldest') return a.id - b.id
          if (sortBy === 'distance') {
            const km = item => (item.distance_km == null ? Infinity : Number(item.distance_km))
            return km(a) - km(b)
          }
          // relevance: mantém exatamente a ordem calculada pelo backend.
          return 0
        }),
    [products, speciesFilter, boneFilter, waterFilter, sortBy, cityFilter, sushiOnly, minPrice, maxPrice, priceRangeInvalid, maxDistance, canUseDistance]
  )

  const clear = () => {
    setSearch('')
    setSpeciesFilter('')
    setBoneFilter('')
    setWaterFilter('')
    setSortBy('relevance')
    setNearMe(false)
    setCityFilter('')
    setMinPrice('')
    setMaxPrice('')
    setSushiOnly(false)
    setMaxDistance('')
  }

  const activeFilters = [
    speciesFilter && { key: 'species', label: speciesFilter, clear: () => setSpeciesFilter('') },
    boneFilter && {
      key: 'bone',
      label: boneFilter === 'true' ? 'Com espinha' : 'Sem espinha',
      clear: () => setBoneFilter(''),
    },
    waterFilter && {
      key: 'water',
      label: waterFilter === 'doce' ? 'Água doce' : 'Água salgada',
      clear: () => setWaterFilter(''),
    },
    cityFilter && { key: 'city', label: cityFilter, clear: () => setCityFilter('') },
    sushiOnly && { key: 'sushi', label: 'Para sushi', clear: () => setSushiOnly(false) },
    maxDistance && canUseDistance && {
      key: 'distance',
      label: `Até ${maxDistance} km`,
      clear: () => setMaxDistance(''),
    },
    (minPrice !== '' || maxPrice !== '') && {
      key: 'price',
      label: `Preço ${minPrice !== '' ? `de R$ ${minPrice}` : ''}${maxPrice !== '' ? ` até R$ ${maxPrice}` : ''}`.trim(),
      clear: () => { setMinPrice(''); setMaxPrice('') },
    },
    sortBy !== 'relevance' && { key: 'sort', label: SORT_LABEL[sortBy], clear: () => setSortBy('relevance') },
    nearMe && { key: 'near', label: 'Perto de mim', clear: () => setNearMe(false) },
  ].filter(Boolean)

  const panelCount = [boneFilter, waterFilter, sortBy !== 'relevance', cityFilter, sushiOnly, minPrice !== '' || maxPrice !== '', maxDistance && canUseDistance].filter(Boolean).length
  const hasFilters = Boolean(search || activeFilters.length)

  const toggleNearMe = () => {
    if (!canUseNearMe) return
    setNearMe(value => !value)
    setSortBy('relevance')
  }

  const chip = active =>
    `quex-press inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[0.9375rem] font-medium ${
      active
        ? 'border-[#0D1273] bg-[#0D1273] text-white'
        : 'border-gray-300 bg-white text-gray-700 hover:border-navy-300 hover:text-brand'
    }`

  const fieldLabel = 'mb-1.5 block text-sm font-medium text-gray-700'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-[1.75rem] font-bold text-brand md:text-[2.25rem]">
          Produtos
        </h1>
        <p className="mt-1 text-gray-500">
          Os resultados começam pelos anúncios mais relevantes para você.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <InputWithIcon
          icon={Search}
          type="search"
          wrapperClassName="flex-1"
          aria-label="Buscar produtos"
          name="busca"
          autoComplete="off"
          placeholder="Buscar peixe, iguaria, espécie ou vendedor…"
          enterKeyHint="search"
          value={search}
          onChange={event => setSearch(event.target.value)}
          rightElement={
            search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null
          }
        />

        <div className="grid grid-cols-2 gap-2.5 sm:flex">
          <Button
            variant={nearMe ? 'secondary' : 'outline'}
            onClick={toggleNearMe}
            disabled={!canUseNearMe}
            aria-pressed={nearMe}
            className="min-h-12 whitespace-nowrap px-3 max-[359px]:text-sm"
          >
            <MapPinned className="mr-2 h-[18px] w-[18px]" aria-hidden="true" />
            Perto de mim
          </Button>

          <Button
            variant={showFilters ? 'secondary' : 'outline'}
            onClick={() => setShowFilters(value => !value)}
            aria-expanded={showFilters}
            aria-controls="painel-filtros"
            className="min-h-12 whitespace-nowrap px-3 max-[359px]:text-sm"
          >
            <SlidersHorizontal className="mr-2 h-[18px] w-[18px]" aria-hidden="true" />
            Filtros
            {panelCount > 0 && (
              <span className={`ml-2 rounded-full px-1.5 text-xs font-bold leading-5 ${showFilters ? 'bg-white text-brand' : 'bg-[#0D1273] text-white'}`}>
                {panelCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {!canUseNearMe && (
        <p className="mt-2 text-sm text-gray-500">
          {user ? (
            <>
              Para usar “Perto de mim”, informe sua cidade e UF no{' '}
              <Link to="/profile" className="font-medium text-brand underline">
                seu perfil
              </Link>
              .
            </>
          ) : (
            <>
              Para usar “Perto de mim”,{' '}
              <Link to="/login" className="font-medium text-brand underline">
                entre na sua conta
              </Link>
              .
            </>
          )}
        </p>
      )}

      {nearMe && canUseNearMe && (
        <p className="mt-3 rounded-xl bg-navy-50 px-4 py-3 text-[0.9375rem] text-brand">
          Mostrando primeiro os anúncios de{' '}
          <strong>
            {user.cidade} - {user.uf}
          </strong>
          .
        </p>
      )}

      {showFilters && (
        <div
          id="painel-filtros"
          className="quex-panel-in mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-4 sm:grid-cols-3 sm:p-5"
        >
          <div>
            <label htmlFor="filtro-espinha" className={fieldLabel}>Espinha</label>
            <Select id="filtro-espinha" value={boneFilter} onChange={event => setBoneFilter(event.target.value)}>
              <option value="">Tanto faz</option>
              <option value="true">Com espinha</option>
              <option value="false">Sem espinha</option>
            </Select>
          </div>

          <div>
            <label htmlFor="filtro-agua" className={fieldLabel}>Tipo de água</label>
            <Select id="filtro-agua" value={waterFilter} onChange={event => setWaterFilter(event.target.value)}>
              <option value="">Todos</option>
              <option value="doce">Água doce</option>
              <option value="salgada">Água salgada</option>
            </Select>
          </div>

          <div>
            <label htmlFor="filtro-ordem" className={fieldLabel}>Ordenar por</label>
            <Select
              id="filtro-ordem"
              value={sortBy}
              onChange={event => setSortBy(event.target.value)}
              disabled={nearMe}
            >
              <option value="relevance">Mais relevantes</option>
              <option value="newest">Mais recentes</option>
              <option value="oldest">Menos recentes</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              {canUseDistance && <option value="distance">Mais perto</option>}
            </Select>
            {nearMe && (
              <p className="mt-1.5 text-sm text-gray-500">Desative “Perto de mim” para mudar a ordem.</p>
            )}
          </div>

          <div>
            <label htmlFor="filtro-cidade" className={fieldLabel}>Localização do vendedor</label>
            <Select id="filtro-cidade" value={cityFilter} onChange={event => setCityFilter(event.target.value)}>
              <option value="">Todas as cidades</option>
              {cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="filtro-distancia" className={fieldLabel}>Distância até o vendedor</label>
            <Select
              id="filtro-distancia"
              value={canUseDistance ? maxDistance : ''}
              onChange={event => setMaxDistance(event.target.value)}
              disabled={!canUseDistance}
              aria-describedby={canUseDistance ? undefined : 'ajuda-distancia'}
            >
              <option value="">Qualquer distância</option>
              <option value="5">Até 5 km</option>
              <option value="10">Até 10 km</option>
              <option value="25">Até 25 km</option>
              <option value="50">Até 50 km</option>
              <option value="100">Até 100 km</option>
            </Select>
            {!canUseDistance && (
              <p id="ajuda-distancia" className="mt-1.5 text-sm text-gray-500">
                {user ? (
                  <>
                    Salve seu endereço completo no{' '}
                    <Link to="/profile" className="font-medium text-brand underline">seu perfil</Link>{' '}
                    para filtrar por distância.
                  </>
                ) : (
                  <>
                    <Link to="/login" className="font-medium text-brand underline">Entre</Link>{' '}
                    e salve seu endereço para filtrar por distância.
                  </>
                )}
              </p>
            )}
          </div>

          <fieldset>
            <legend className={fieldLabel}>Faixa de preço (R$)</legend>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                aria-label="Preço mínimo"
                placeholder="Mínimo"
                value={minPrice}
                onChange={event => setMinPrice(event.target.value)}
                className="input-base w-full"
              />
              <span className="text-gray-500" aria-hidden="true">até</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                aria-label="Preço máximo"
                placeholder="Máximo"
                value={maxPrice}
                onChange={event => setMaxPrice(event.target.value)}
                className="input-base w-full"
              />
            </div>
            {priceRangeInvalid && (
              <p className="mt-1.5 text-sm font-medium text-red-700" role="alert">
                O preço mínimo não pode ser maior que o máximo.
              </p>
            )}
          </fieldset>

          <label className="flex min-h-12 cursor-pointer items-center gap-3 self-end rounded-xl border border-gray-200 px-4">
            <input
              type="checkbox"
              checked={sushiOnly}
              onChange={event => setSushiOnly(event.target.checked)}
              className="h-5 w-5 accent-[#0D1273]"
            />
            <span className="text-[0.9375rem] font-medium text-gray-700">Só peixe para sushi</span>
          </label>
        </div>
      )}

      {sellerState === 'loading' && (
        <p className="mt-5 text-sm text-gray-500" aria-live="polite">
          Procurando vendedores…
        </p>
      )}

      {sellerState === 'error' && (
        <p className="mt-5 text-sm text-gray-600" role="status">
          Não conseguimos buscar vendedores agora. Os produtos continuam aparecendo abaixo.
        </p>
      )}

      {sellerState === 'done' && sellerMatches.length > 0 && (
        <section aria-labelledby="vendedores-encontrados" className="mt-5 rounded-2xl border border-gray-200 bg-white p-4">
          <h2 id="vendedores-encontrados" className="text-[0.9375rem] font-semibold text-brand">
            Vendedores encontrados
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sellerMatches.map(seller => (
              <li key={seller.id}>
                <Link
                  to={`/sellers/${seller.id}`}
                  className="quex-press flex min-h-14 items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 hover:border-navy-300"
                >
                  <Avatar src={seller.foto_url} name={seller.name} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate text-[0.9375rem] font-semibold text-brand">
                      {seller.name}
                    </span>
                    {seller.responsible && (
                      <span className="block truncate text-sm text-gray-600">
                        Vendedor: {seller.responsible}
                      </span>
                    )}
                    <span className="flex items-center gap-1 truncate text-sm text-gray-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {seller.localizacao || 'Cidade não informada'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {species.length > 1 && (
        <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Filtrar por espécie">
          <div className="flex gap-2">
            <button type="button" className={chip(!speciesFilter)} aria-pressed={!speciesFilter} onClick={() => setSpeciesFilter('')}>
              Todas as espécies
            </button>
            {species.map(item => (
              <button
                key={item}
                type="button"
                className={chip(speciesFilter === item)}
                aria-pressed={speciesFilter === item}
                onClick={() => setSpeciesFilter(current => (current === item ? '' : item))}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex min-h-11 flex-wrap items-center gap-2">
        <p className="mr-2 text-[0.9375rem] text-gray-600" aria-live="polite">
          {loading
            ? 'Buscando pescados…'
            : `${filtered.length} ${filtered.length === 1 ? 'produto encontrado' : 'produtos encontrados'}`}
        </p>

        {activeFilters.map(item => (
          <button
            key={item.key}
            type="button"
            onClick={item.clear}
            className="quex-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-navy-50 pl-3 pr-2 text-sm font-medium text-brand hover:bg-navy-100"
            aria-label={`Remover filtro: ${item.label}`}
          >
            {item.label}
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ))}

        {hasFilters && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex min-h-9 items-center rounded-md px-2 text-sm font-semibold text-red-700 hover:underline"
          >
            Limpar tudo
          </button>
        )}
      </div>

      <div className="mt-3">
        {loading ? (
          <div className="flex justify-center py-16">
            <LoadingFish size="lg" label="Carregando produtos..." />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <Fish className="mx-auto mb-3 h-10 w-10 text-navy-300" aria-hidden="true" />
            <p className="text-lg font-semibold text-brand">
              {failed ? 'Não conseguimos carregar os produtos' : 'Nenhum produto encontrado'}
            </p>
            <p className="mt-1 text-gray-500">
              {failed
                ? 'Confira sua internet e tente de novo.'
                : hasFilters
                  ? 'Tente outra palavra ou remova algum filtro.'
                  : 'Ainda não há anúncios. Volte mais tarde.'}
            </p>
            {hasFilters && !failed && (
              <Button variant="outline" onClick={clear} className="mt-5">
                Limpar busca e filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="quex-stagger grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {filtered.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
