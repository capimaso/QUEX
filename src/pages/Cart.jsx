import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
} from 'react-router-dom'
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  listCart,
  removeCartItem,
  updateCartItem,
} from '@/api/data'
import LoadingFish from '@/components/LoadingFish'
import ProductImage from '@/components/products/ProductImage'
import { Button } from '@/components/ui'
import { formatBRL } from '@/lib/format'
import { catchTitle, goodUntilPhrase } from '@/lib/catches'

export default function Cart() {
  const [data, setData] =
    useState({
      items: [],
      cart: { total: 0 },
    })

  const [loading, setLoading] =
    useState(true)

  const navigate =
    useNavigate()

  const load = () =>
    listCart()
      .then(setData)
      .catch(error =>
        toast.error(
          error.message,
          { id: 'cart-load' }
        )
      )
      .finally(() =>
        setLoading(false)
      )

  // Bloco com chaves: load() devolve uma Promise, que não pode virar a função de limpeza do efeito.
  useEffect(() => {
    load()
  }, [])

  const items =
    data.items || []

  const total =
    useMemo(
      () =>
        items.reduce(
          (sum, item) =>
            sum +
            Number(
              item.subtotal || 0
            ),
          0
        ),
      [items]
    )

  const update = async (
    item,
    delta
  ) => {
    try {
      const result =
        await updateCartItem(
          item.id,
          item.quantity +
            delta
        )

      setData(result)
    } catch (error) {
      toast.error(
        error.message
      )
    }
  }

  const remove =
    async item => {
      try {
        const result =
          await removeCartItem(
            item.id
          )

        setData(result)
        toast.success(
          'Item removido.'
        )
      } catch (error) {
        toast.error(
          error.message
        )
      }
    }

  if (loading) {
    return (
      <div className="flex justify-center py-32">
        <LoadingFish
          size="lg"
          label="Carregando carrinho…"
        />
      </div>
    )
  }

  const stepper =
    'quex-press flex h-11 w-11 items-center justify-center text-brand hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-35'

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-[1.75rem] font-bold text-brand md:text-[2.25rem]">
          Seu carrinho
        </h1>

        <p className="mt-1 text-gray-500">
          Revise seus produtos antes de finalizar o pedido.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-navy-300" aria-hidden="true" />

          <p className="text-lg font-semibold text-brand">
            Seu carrinho está vazio
          </p>
          <p className="mt-1 text-gray-500">
            Escolha um pescado e toque em “Adicionar ao carrinho”.
          </p>

          <Link
            to="/marketplace"
            className="btn-accent mt-6 inline-flex min-h-12 items-center gap-2 rounded-[10px] px-5"
          >
            Ver produtos
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <ul className="space-y-3" aria-label="Produtos no carrinho">
            {items.map(item => (
              <li
                key={item.id}
                className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-4"
              >
                <Link
                  to={`/product/${item.product_id}`}
                  className="shrink-0 rounded-xl"
                  aria-label={`Abrir anúncio de ${item.product_name}`}
                >
                  <ProductImage
                    src={item.product_image}
                    alt=""
                    compact
                    className="h-20 w-20 rounded-xl sm:h-24 sm:w-24"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.product_id}`}
                        className="block font-semibold text-brand hover:underline"
                      >
                        <h3 className="line-clamp-2">
                          {item.product_name}
                        </h3>
                      </Link>

                      <p className="mt-0.5 text-sm text-gray-500">
                        {item.seller_name}
                      </p>

                      {item.catch && (
                        <p className="mt-1 text-sm font-medium text-brand">
                          {catchTitle(item.catch.caught_on)}
                          {item.catch.available && (
                            <span className="font-normal text-gray-600"> · {goodUntilPhrase(item.catch.good_until)}</span>
                          )}
                        </p>
                      )}

                      {item.problem && (
                        <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                          {item.problem}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        remove(item)
                      }
                      className="quex-press -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                      aria-label={`Remover ${item.product_name} do carrinho`}
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      {item.promotion_active && (
                        <p className="text-sm text-gray-500 line-through">
                          {formatBRL(item.original_price)}
                        </p>
                      )}

                      <p
                        className={`${
                          item.promotion_active
                            ? 'text-coral-700'
                            : 'text-gray-700'
                        } text-[0.9375rem] font-medium tabular-nums`}
                      >
                        Preço unitário: {formatBRL(item.product_price)}
                      </p>

                      <p className="mt-0.5 text-[0.9375rem] text-gray-600">
                        Subtotal:{' '}
                        <strong className="font-semibold text-brand tabular-nums">
                          {formatBRL(item.subtotal)}
                        </strong>
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label={`Quantidade de ${item.product_name}`}
                      className="inline-flex items-center overflow-hidden rounded-[10px] border border-gray-300"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          update(
                            item,
                            -1
                          )
                        }
                        disabled={
                          item.quantity <= 1
                        }
                        className={stepper}
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <output aria-live="polite" className="w-10 text-center font-semibold tabular-nums text-brand">
                        {item.quantity}
                      </output>

                      <button
                        type="button"
                        onClick={() =>
                          update(
                            item,
                            1
                          )
                        }
                        disabled={
                          item.product &&
                          item.quantity >=
                            item.product.quantity
                        }
                        className={stepper}
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="h-fit rounded-2xl border border-gray-200 bg-white p-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-brand">
              Resumo do pedido
            </h2>

            <div className="mt-4 flex justify-between text-[0.9375rem]">
              <span className="text-gray-600">
                Produtos
              </span>

              <span className="font-medium tabular-nums">
                {formatBRL(total)}
              </span>
            </div>

            <div className="my-4 border-t border-gray-100" />

            <div className="mb-1 flex items-baseline justify-between">
              <span className="font-semibold text-brand">
                Total
              </span>

              <span className="text-2xl font-bold text-brand tabular-nums">
                {formatBRL(total)}
              </span>
            </div>
            <p className="mb-5 text-sm text-gray-500">
              O frete é calculado na próxima etapa.
            </p>

            {items.some(item => item.problem) && (
              <p role="status" className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                Resolva os avisos dos itens acima para continuar.
              </p>
            )}

            <Button
              size="lg"
              className="w-full"
              disabled={items.some(item => item.problem)}
              onClick={() =>
                navigate(
                  '/checkout'
                )
              }
            >
              Continuar para pagamento
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>

            <p className="mt-4 text-center text-sm text-gray-500">
              Promoções são revalidadas novamente no checkout.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
