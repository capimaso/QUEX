import {
  deleteWhere,
  insertOne,
  selectOne,
  supabaseRequest,
  updateOne,
} from './_lib/db.js'
import { requireUser } from './_lib/auth.js'
import {
  badRequest,
  forbidden,
  notFound,
  ok,
  readBody,
  serverError,
} from './_lib/http.js'
import {
  listActiveSpecies,
  resolveSpecies,
} from './_lib/species.js'
import {
  deletePhotoFiles,
  parsePhotoRefs,
  photoUrl,
  serializePhotoRefs,
  validatePhotoRefs,
} from './_lib/photos.js'
import {
  normalizeSearchTerm,
  normalizeText,
} from './_lib/text.js'
import {
  activePromotion,
  effectivePrice,
  promotionPayload,
} from './_lib/pricing.js'
import {
  buildSellerRelevance,
  sortByRelevance,
} from './_lib/relevance.js'

const fallbackImage =
  'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=900&h=680&fit=crop'

const cleanText = value =>
  String(value ?? '').trim()

function normalizeUnit(value) {
  const normalized = normalizeText(value)

  if (
    normalized === 'unit' ||
    normalized === 'unidade'
  ) {
    return 'unidade'
  }

  if (
    normalized === 'dozen' ||
    normalized === 'duzia'
  ) {
    return 'duzia'
  }

  return 'kg'
}

function mapProduct(
  row,
  seller = null,
  sellerUser = null
) {
  const photoRefs =
    parsePhotoRefs(row.fotos_url)

  const photos = photoRefs.map(ref => ({
    ref,
    url: photoUrl(ref),
  }))

  const images =
    photoRefs.map(photoUrl)

  const promotionActive =
    activePromotion(row)

  const promotionalPrice =
    promotionActive
      ? Number(
          row.preco_promocional
        )
      : null

  const originalPrice =
    Number(row.preco || 0)

  const discountPercent =
    promotionActive
      ? Math.round(
          ((originalPrice -
            promotionalPrice) /
            originalPrice) *
            100
        )
      : 0

  return {
    id: Number(row.id),
    seller_id: Number(
      row.vendedor_id
    ),
    seller_name:
      seller?.comercial ||
      sellerUser?.nome ||
      'Pescador local',
    seller_location:
      sellerUser?.cidade &&
      sellerUser?.uf
        ? `${sellerUser.cidade} - ${sellerUser.uf}`
        : '',
    name: row.nome || '',
    species: row.especie || '',
    description:
      row.descricao || '',
    price: originalPrice,
    promotional_price:
      promotionalPrice,
    promotion_expires_at:
      promotionActive
        ? row.promocao_expira_em
        : null,
    promotion_active:
      promotionActive,
    effective_price:
      effectivePrice(row),
    discount_percent:
      discountPercent,
    quantity: Number(
      row.quantidade || 0
    ),
    unit: normalizeUnit(
      row.unidade
    ),
    active: Boolean(row.ativo),
    species_id:
      row.especie_id == null
        ? null
        : Number(row.especie_id),
    photos,
    images,
    image_url:
      images[0] || fallbackImage,
    has_bones: Boolean(
      row.tem_espinha
    ),
    for_sushi: Boolean(row.para_sushi),
    water_type:
      row.tipo_agua || 'doce',
  }
}

async function decorateProducts(rows) {
  if (!rows?.length) return []

  const ids = [
    ...new Set(
      rows
        .map(row =>
          Number(row.vendedor_id)
        )
        .filter(Boolean)
    ),
  ]

  const idFilter =
    `id=in.(${ids.join(',')})`

  const sellers = ids.length
    ? await supabaseRequest(
        `/vendedor?select=id,comercial,entrega_propria&${idFilter}`
      )
    : []

  const users = ids.length
    ? await supabaseRequest(
        `/usuario?select=id,nome,cidade,uf&${idFilter}`
      )
    : []

  const sellerMap =
    new Map(
      (sellers || []).map(
        seller => [
          Number(seller.id),
          seller,
        ]
      )
    )

  const userMap =
    new Map(
      (users || []).map(user => [
        Number(user.id),
        user,
      ])
    )

  const productIds = rows
    .map(row => Number(row.id))
    .filter(Boolean)
  const sushiRows = productIds.length
    ? await supabaseRequest(
        `/produto?select=id,para_sushi&id=in.(${productIds.join(',')})`
      ).catch(() => [])
    : []
  const sushiMap = new Map(
    (sushiRows || []).map(item => [Number(item.id), Boolean(item.para_sushi)])
  )

  return rows.map(row =>
    mapProduct(
      { ...row, para_sushi: row.para_sushi ?? sushiMap.get(Number(row.id)) },
      sellerMap.get(
        Number(row.vendedor_id)
      ),
      userMap.get(
        Number(row.vendedor_id)
      )
    )
  )
}

// RF10: "próprio para sushi" depende da migration modulo16. Enquanto ela não
// for aplicada, grava o produto sem esse campo em vez de falhar.
async function withoutMissingSushi(fn, table, ...args) {
  try {
    return await fn(table, ...args)
  } catch (error) {
    const payload = args[args.length - 1]
    if (!String(error?.message || '').includes('para_sushi') || !payload || !('para_sushi' in payload)) {
      throw error
    }
    const { para_sushi: _ignored, ...rest } = payload
    return fn(table, ...args.slice(0, -1), rest)
  }
}

const validPoint = (lat, lng) =>
  lat !== null &&
  lng !== null &&
  lat !== '' &&
  lng !== '' &&
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng)) &&
  Math.abs(Number(lat)) <= 90 &&
  Math.abs(Number(lng)) <= 180

function straightLineKm(from, to) {
  const rad = value => (Number(value) * Math.PI) / 180
  const dLat = rad(to.lat - from.lat)
  const dLng = rad(to.lng - from.lng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.lat)) *
      Math.cos(rad(to.lat)) *
      Math.sin(dLng / 2) ** 2

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const DISTANCE_BUCKETS_KM = [5, 10, 25, 50, 100]

// Devolve o limite da faixa (ex.: 10 = "até 10 km") ou null acima de 100 km.
const distanceBucket = km =>
  DISTANCE_BUCKETS_KM.find(limit => km <= limit) ?? null

async function withDistance(products, viewer) {
  if (
    !products.length ||
    !validPoint(viewer?.lat, viewer?.lng)
  ) {
    return products
  }

  const ids = [
    ...new Set(products.map(product => product.seller_id).filter(Boolean)),
  ]

  let rows = []

  try {
    rows = await supabaseRequest(
      `/usuario?select=id,lat,lng&id=in.(${ids.join(',')})`
    )
  } catch {
    return products
  }

  const origin = {
    lat: Number(viewer.lat),
    lng: Number(viewer.lng),
  }

  const distances = new Map(
    (rows || [])
      .filter(row => validPoint(row.lat, row.lng))
      .map(row => [
        Number(row.id),
        distanceBucket(
          straightLineKm(origin, {
            lat: Number(row.lat),
            lng: Number(row.lng),
          })
        ),
      ])
  )

  return products.map(product => ({
    ...product,
    distance_km: distances.get(product.seller_id) ?? null,
  }))
}

async function sellerExists(userId) {
  return Boolean(
    await selectOne(
      'vendedor',
      `id=eq.${encodeURIComponent(userId)}`
    )
  )
}

async function getOwnedProduct(
  userId,
  id
) {
  return selectOne(
    'produto',
    `id=eq.${encodeURIComponent(id)}&vendedor_id=eq.${encodeURIComponent(userId)}`
  )
}

function productMatchesSearch(
  product,
  search
) {
  if (!search) return true

  return [
    product.name,
    product.species,
    product.description,
    product.seller_name,
  ].some(value =>
    normalizeText(value).includes(
      search
    )
  )
}

export default async function handler(
  req,
  res
) {
  try {
    if (
      req.method === 'GET' &&
      req.query?.resource ===
        'species'
    ) {
      return ok(res, {
        species:
          await listActiveSpecies(),
      })
    }

    if (req.method === 'GET') {
      const id = req.query?.id
      let activeOnly =
        req.query?.active !==
        'false'
      const sellerId =
        req.query?.seller_id
      const nearMe =
        req.query?.near_me ===
        'true'
      const search =
        normalizeSearchTerm(
          req.query?.search,
          100
        )

      let viewer = null

      try {
        viewer =
          await requireUser(req)
      } catch {
        viewer = null
      }

      if (!activeOnly) {
        if (
          viewer?.tipo !==
          'vendedor'
        ) {
          activeOnly = true
        }

        if (
          sellerId &&
          Number(sellerId) !==
            Number(viewer?.id)
        ) {
          return forbidden(
            res,
            'Não é permitido consultar o catálogo privado de outro vendedor.'
          )
        }
      }

      const conditions = []

      /*
        Consulta privada (active=false) é sempre limitada à própria loja,
        mesmo quando o cliente tenta informar apenas ?id=.
      */
      if (
        !activeOnly &&
        viewer?.tipo ===
          'vendedor'
      ) {
        conditions.push(
          `vendedor_id=eq.${encodeURIComponent(viewer.id)}`
        )
      }

      if (id) {
        conditions.push(
          `id=eq.${encodeURIComponent(id)}`
        )
      }

      if (activeOnly) {
        conditions.push(
          'ativo=eq.true'
        )
      }

      if (sellerId) {
        conditions.push(
          `vendedor_id=eq.${encodeURIComponent(sellerId)}`
        )
      }

      let rows = []
      let usedSearchView = false

      if (search) {
        const searchConditions = [
          ...conditions,
          `busca_normalizada=ilike.${encodeURIComponent(`*${search}*`)}`,
        ]

        const query =
          searchConditions.length
            ? `&${searchConditions.join('&')}`
            : ''

        try {
          rows =
            await supabaseRequest(
              `/produto_busca_v2?select=*&order=id.desc${query}`
            )
          usedSearchView = true
        } catch (error) {
          console.warn(
            '[QUÉX] produto_busca_v2 indisponível; usando fallback em memória.',
            error?.message || error
          )

          const fallbackQuery =
            conditions.length
              ? `&${conditions.join('&')}`
              : ''

          rows =
            await supabaseRequest(
              `/produto?select=*&order=id.desc${fallbackQuery}`
            )
        }
      } else {
        const query =
          conditions.length
            ? `&${conditions.join('&')}`
            : ''

        rows =
          await supabaseRequest(
            `/produto?select=*&order=id.desc${query}`
          )
      }

      let products =
        await decorateProducts(
          rows || []
        )

      if (
        search &&
        !usedSearchView
      ) {
        products =
          products.filter(product =>
            productMatchesSearch(
              product,
              search
            )
          )
      }

      if (id) {
        const product =
          products[0]

        if (!product) {
          return notFound(
            res,
            'Produto não encontrado.'
          )
        }

        return ok(res, {
          product,
        })
      }

      const sellerIds =
        products.map(
          product =>
            product.seller_id
        )

      const relevance =
        await buildSellerRelevance(
          sellerIds,
          viewer,
          nearMe
        )

      products = products.map(
        product => {
          const info =
            relevance.get(
              product.seller_id
            )

          return {
            ...product,
            relevance_score:
              Number(
                info?.score || 0
              ),
            proximity_factor:
              Number(
                info?.proximity ||
                  1
              ),
            completed_sales:
              Number(
                info?.completedSales ||
                  0
              ),
            seller_rating:
              Number(
                info?.rating || 0
              ),
          }
        }
      )

      // RF10: distância do endereço do comprador até o vendedor, devolvida só
      // em faixas (até 5, 10, 25, 50 ou 100 km) para não permitir
      // triangular o endereço do vendedor.
      products = await withDistance(
        products,
        viewer
      )

      products =
        sortByRelevance(
          products,
          relevance,
          product =>
            product.seller_id,
          nearMe
        )

      // Sem estoque sempre no fim da lista; a ordem entre os demais não muda.
      const outOfStock =
        product =>
          Number(product.quantity) <= 0

      products = [
        ...products.filter(product => !outOfStock(product)),
        ...products.filter(outOfStock),
      ]

      return ok(res, {
        products,
      })
    }

    const user =
      await requireUser(req)

    if (!user) {
      return res
        .status(401)
        .json({
          error:
            'Faça login para continuar.',
        })
    }

    if (req.method === 'POST') {
      if (
        user.tipo !==
        'vendedor'
      ) {
        return forbidden(
          res,
          'Somente vendedores podem cadastrar produtos.'
        )
      }

      if (
        !await sellerExists(
          user.id
        )
      ) {
        return forbidden(
          res,
          'Perfil de vendedor não encontrado.'
        )
      }

      const body =
        readBody(req)
      const name =
        cleanText(body.name)
      const price =
        Number(body.price)
      const quantity =
        Number(body.quantity)
      const waterType =
        cleanText(
          body.water_type
        )

      if (!name) {
        return badRequest(
          res,
          'Informe o nome do produto.'
        )
      }

      const resolved =
        await resolveSpecies(body)

      if (resolved.error) {
        return badRequest(
          res,
          resolved.error
        )
      }

      let photoRefs = []

      if (
        body.photos !==
        undefined
      ) {
        const checked =
          await validatePhotoRefs(
            body.photos,
            user.auth_user_id,
            []
          )

        if (checked.error) {
          return badRequest(
            res,
            checked.error
          )
        }

        photoRefs =
          checked.refs
      }

      if (
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return badRequest(
          res,
          'O preço deve ser maior que zero.'
        )
      }

      if (
        !Number.isInteger(
          quantity
        ) ||
        quantity < 0
      ) {
        return badRequest(
          res,
          'A quantidade deve ser um número inteiro não negativo.'
        )
      }

      if (
        ![
          'doce',
          'salgada',
        ].includes(waterType)
      ) {
        return badRequest(
          res,
          'Selecione água doce ou água salgada.'
        )
      }

      if (
        name.length > 150
      ) {
        return badRequest(
          res,
          'O nome do produto é muito longo.'
        )
      }

      const promotion =
        promotionPayload(
          body,
          price
        )

      if (promotion.error) {
        return badRequest(
          res,
          promotion.error
        )
      }

      const row =
        await withoutMissingSushi(insertOne, 'produto', {
            para_sushi: Boolean(body.for_sushi),
            vendedor_id:
              Number(user.id),
            nome: name,
            preco: price,
            descricao:
              cleanText(
                body.description
              ) || null,
            quantidade:
              quantity,
            fotos_url:
              serializePhotoRefs(
                photoRefs
              ),
            especie_id:
              resolved.species.id,
            especie:
              resolved.species.name,
            ativo:
              body.active !==
              false,
            tem_espinha:
              Boolean(
                body.has_bones
              ),
            tipo_agua:
              waterType,
            unidade:
              normalizeUnit(
                body.unit
              ),
            ...promotion,
          }
        )

      const [product] =
        await decorateProducts(
          [row]
        )

      return res
        .status(201)
        .json({ product })
    }

    if (req.method === 'PATCH') {
      if (
        user.tipo !==
        'vendedor'
      ) {
        return forbidden(
          res,
          'Somente vendedores podem editar produtos.'
        )
      }

      const id =
        req.query?.id

      if (!id) {
        return badRequest(
          res,
          'ID do produto é obrigatório.'
        )
      }

      const owned =
        await getOwnedProduct(
          user.id,
          id
        )

      if (!owned) {
        return notFound(
          res,
          'Produto não encontrado ou não pertence à sua loja.'
        )
      }

      const body =
        readBody(req)
      const payload = {}

      if (
        body.name !==
        undefined
      ) {
        payload.nome =
          cleanText(body.name)
      }

      if (
        body.species_id !==
          undefined ||
        body.species !==
          undefined
      ) {
        const resolved =
          await resolveSpecies(body)

        if (resolved.error) {
          return badRequest(
            res,
            resolved.error
          )
        }

        payload.especie_id =
          resolved.species.id
        payload.especie =
          resolved.species.name
      }

      let removedRefs = []

      if (
        body.photos !==
        undefined
      ) {
        const current =
          parsePhotoRefs(
            owned.fotos_url
          )

        const checked =
          await validatePhotoRefs(
            body.photos,
            user.auth_user_id,
            current
          )

        if (checked.error) {
          return badRequest(
            res,
            checked.error
          )
        }

        payload.fotos_url =
          serializePhotoRefs(
            checked.refs
          )

        removedRefs =
          current.filter(
            ref =>
              !checked.refs.includes(
                ref
              )
          )
      }

      if (
        body.description !==
        undefined
      ) {
        payload.descricao =
          cleanText(
            body.description
          ) || null
      }

      if (
        body.price !==
        undefined
      ) {
        payload.preco =
          Number(body.price)
      }

      if (
        body.quantity !==
        undefined
      ) {
        payload.quantidade =
          Number(body.quantity)
      }

      if (
        body.active !==
        undefined
      ) {
        payload.ativo =
          Boolean(body.active)
      }

      if (body.for_sushi !== undefined) {
        payload.para_sushi = Boolean(body.for_sushi)
      }

      if (
        body.has_bones !==
        undefined
      ) {
        payload.tem_espinha =
          Boolean(
            body.has_bones
          )
      }

      if (
        body.water_type !==
        undefined
      ) {
        payload.tipo_agua =
          cleanText(
            body.water_type
          )
      }

      if (
        body.unit !==
        undefined
      ) {
        payload.unidade =
          normalizeUnit(
            body.unit
          )
      }

      if (
        payload.preco !==
          undefined &&
        (
          !Number.isFinite(
            payload.preco
          ) ||
          payload.preco <= 0
        )
      ) {
        return badRequest(
          res,
          'O preço deve ser maior que zero.'
        )
      }

      if (
        payload.quantidade !==
          undefined &&
        (
          !Number.isInteger(
            payload.quantidade
          ) ||
          payload.quantidade < 0
        )
      ) {
        return badRequest(
          res,
          'A quantidade deve ser um inteiro não negativo.'
        )
      }

      if (
        payload.tipo_agua !==
          undefined &&
        ![
          'doce',
          'salgada',
        ].includes(
          payload.tipo_agua
        )
      ) {
        return badRequest(
          res,
          'Tipo de água inválido.'
        )
      }

      if (
        payload.nome === ''
      ) {
        return badRequest(
          res,
          'Informe o nome do produto.'
        )
      }

      const promotionWasSent =
        [
          'promotion_enabled',
          'promotional_price',
          'promotion_expires_at',
        ].some(key =>
          Object.prototype.hasOwnProperty.call(
            body,
            key
          )
        )

      if (promotionWasSent) {
        const promotion =
          promotionPayload(
            body,
            payload.preco !==
              undefined
              ? payload.preco
              : owned.preco
          )

        if (promotion.error) {
          return badRequest(
            res,
            promotion.error
          )
        }

        Object.assign(
          payload,
          promotion
        )
      }

      const row =
        await withoutMissingSushi(
          updateOne,
          'produto',
          `id=eq.${encodeURIComponent(id)}&vendedor_id=eq.${encodeURIComponent(user.id)}`,
          payload
        )

      await deletePhotoFiles(
        removedRefs
      )

      const [product] =
        await decorateProducts(
          [row]
        )

      return ok(res, {
        product,
      })
    }

    if (req.method === 'DELETE') {
      if (
        user.tipo !==
        'vendedor'
      ) {
        return forbidden(
          res,
          'Somente vendedores podem excluir produtos.'
        )
      }

      const id =
        req.query?.id

      if (!id) {
        return badRequest(
          res,
          'ID do produto é obrigatório.'
        )
      }

      const owned =
        await getOwnedProduct(
          user.id,
          id
        )

      if (!owned) {
        return notFound(
          res,
          'Produto não encontrado ou não pertence à sua loja.'
        )
      }

      try {
        await deleteWhere(
          'produto',
          `id=eq.${encodeURIComponent(id)}&vendedor_id=eq.${encodeURIComponent(user.id)}`
        )
      } catch (error) {
        if (
          String(
            error.message || ''
          )
            .toLowerCase()
            .includes(
              'pedido_item'
            ) ||
          error.status === 409
        ) {
          return res
            .status(409)
            .json({
              error:
                'Este produto já participa de um pedido e não pode ser excluído. Desative o anúncio.',
            })
        }

        throw error
      }

      await deletePhotoFiles(
        parsePhotoRefs(
          owned.fotos_url
        )
      )

      return ok(res, {
        ok: true,
      })
    }

    return res
      .status(405)
      .json({
        error:
          'Método não permitido.',
      })
  } catch (error) {
    return serverError(
      res,
      error
    )
  }
}
