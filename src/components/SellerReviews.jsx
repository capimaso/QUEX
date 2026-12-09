import React, { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageSquareText, Star } from 'lucide-react'
import { Button } from '@/components/ui'
import { listSellerReviews } from '@/api/data'

const PAGE = 10

function Stars({ value }) {
  return (
    <span className="inline-flex" role="img" aria-label={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star
          key={n}
          aria-hidden="true"
          className={`h-4 w-4 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
        />
      ))}
    </span>
  )
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(date)
}

/*
  Avaliações que o vendedor recebeu. Anônimas: mostram nota, comentário,
  data e o que foi comprado, mas nunca quem avaliou.
*/
export default function SellerReviews({ sellerId }) {
  const [reviews, setReviews] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(
    async offset => {
      setLoading(true)
      setError('')
      try {
        const data = await listSellerReviews(sellerId, { offset, limit: PAGE })
        setReviews(list => (offset === 0 ? data.reviews : [...list, ...data.reviews]))
        setHasMore(Boolean(data.has_more))
      } catch {
        setError('Não foi possível carregar as avaliações.')
      } finally {
        setLoading(false)
      }
    },
    [sellerId]
  )

  useEffect(() => {
    setReviews([])
    load(0)
  }, [load])

  if (!loading && !error && reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface py-12 text-center text-gray-500">
        <MessageSquareText className="mx-auto mb-2 h-8 w-8 text-gray-400" aria-hidden="true" />
        <p>Este vendedor ainda não recebeu avaliações.</p>
      </div>
    )
  }

  return (
    <div>
      <p className="mb-3 text-sm text-gray-600">
        Avaliações de quem comprou e recebeu o pedido. Quem avaliou não é identificado.
      </p>

      <ul className="space-y-3">
        {reviews.map(review => (
          <li key={review.id} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars value={review.rating} />
              <span className="text-sm text-gray-500">{formatDate(review.created_at)}</span>
            </div>

            {review.comment ? (
              <p className="mt-2 whitespace-pre-line break-words text-gray-700">{review.comment}</p>
            ) : (
              <p className="mt-2 text-sm italic text-gray-500">Sem comentário.</p>
            )}

            {review.products.length > 0 && (
              <p className="mt-3 text-sm text-gray-600">
                <span className="font-medium text-brand">Comprou:</span>{' '}
                {review.products.join(', ')}
              </p>
            )}
          </li>
        ))}
      </ul>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      {loading && (
        <div className="flex justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-gray-500" aria-label="Carregando avaliações" />
        </div>
      )}

      {!loading && (hasMore || error) && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => load(error && reviews.length === 0 ? 0 : reviews.length)}>
            {error ? 'Tentar de novo' : 'Ver mais avaliações'}
          </Button>
        </div>
      )}
    </div>
  )
}
