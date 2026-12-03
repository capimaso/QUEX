import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Fish,
  MapPinned,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import ProductCard, { ProductCardSkeleton } from '@/components/products/ProductCard'
import {
  Button,
  InputWithIcon,
  Select,
} from '@/components/ui'
import { listProducts, listSellers } from '@/api/data'
import { useAuth } from '@/lib/AuthContext'

const SORT_LABEL = {
  newest: 'Mais recentes',
  oldest: 'Menos recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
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
  const [showFilters, setShowFilters] = useState(false)
  const [nearMe, setNearMe] = useState(false)

  const canUseNearMe = Boolean(user?.cidade && user?.uf)

  // RF05: a mesma busca também encontra vendedores pelo nome.
  const [sellerMatches, setSellerMatches] = useState([])
  useEffect(() => {
    const term = search.trim()
    if (term.length < 2) {
      setSellerMatches([])
      return undefined
    }
    let active = true
    const timer = window.setTimeout(() => {
      listSellers({ search: term, limit: 4 })
        .then(list => active && setSellerMatches(list))
        .catch(() => active && setSellerMatches([]))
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
          if (minPrice !== '' && value < Number(minPrice)) return false
          if (maxPrice !== '' && value > Number(maxPrice)) return false
          return true
        })
        .sort((a, b) => {
          const price = item => Number(item.effective_price ?? item.price)
          if (sortBy === 'price_asc') return price(a) - price(b)
          if (sortBy === 'price_desc') return price(b) - price(a)
          if (sortBy === 'newest') return b.id - a.id
          if (sortBy === 'oldest') return a.id - b.id
          // relevance: mantém exatamente a ordem calculada pelo backend.
          return 0
        }),
    [products, speciesFilter, boneFilter, waterFilter, sortBy, cityFilter, sushiOnly, minPrice, maxPrice]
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
    (minPrice !== '' || maxPrice !== '') && {
      key: 'price',
      label: `Preço ${minPrice !== '' ? `de R$ ${minPrice}` : ''}${maxPrice !== '' ? ` até R$ ${maxPrice}` : ''}`.trim(),
      clear: () => { setMinPrice(''); setMaxPrice('') },
    },
    sortBy !== 'relevance' && { key: 'sort', label: SORT_LABEL[sortBy], clear: () => setSortBy('relevance') },
    nearMe && { key: 'near', label: 'Perto de mim', clear: () => setNearMe(false) },
  ].filter(Boolean)

  const panelCount = [boneFilter, waterFilter, sortBy !== 'relevance', cityFilter, sushiOnly, minPrice !== '' || maxPrice !== ''].filter(Boolean).length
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
          Para usar “Perto de mim”, informe sua cidade e UF no{' '}
          <Link to="/profile" className="font-medium text-brand underline">
            seu perfil
          </Link>
          .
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

      {sellerMatches.length > 0 && (
        <section aria-labelledby="vendedores-encontrados" className="mt-5 rounded-2xl border border-gray-200 bg-white p-4">
          <h2 id="vendedores-encontrados" className="text-[0.9375rem] font-semibold text-brand">
            Vendedores encontrados
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {sellerMatches.map(seller => (
              <li key={seller.id}>
                <Link
                  to={`/sellers/${seller.id}`}
                  className="quex-press inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-300 px-4 text-[0.9375rem] font-medium text-brand"
                >
                  {seller.name}
                  {seller.localizacao && <span className="text-sm font-normal text-gray-500">· {seller.localizacao}</span>}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {filtered.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
