import { apiRequest } from './client'
import { supabase } from '@/lib/supabase'
import {
  compressAvatar,
  compressPhoto,
} from '@/lib/image'

export const fallbackImage =
  'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=900&h=680&fit=crop'

export async function listProducts({
  activeOnly = true,
  search = '',
  sellerId,
  nearMe = false,
} = {}) {
  const params =
    new URLSearchParams()

  if (sellerId) {
    params.set(
      'seller_id',
      String(sellerId)
    )
  }

  if (!activeOnly) {
    params.set(
      'active',
      'false'
    )
  }

  if (search.trim()) {
    params.set(
      'search',
      search.trim()
    )
  }

  if (nearMe) {
    params.set(
      'near_me',
      'true'
    )
  }

  const query =
    params.toString()

  const data =
    await apiRequest(
      `/api/products${
        query ? `?${query}` : ''
      }`
    )

  return data.products || []
}

export async function getProduct(
  id,
  includeInactive = false
) {
  const suffix =
    includeInactive
      ? '&active=false'
      : ''

  const data =
    await apiRequest(
      `/api/products?id=${encodeURIComponent(id)}${suffix}`
    )

  return data.product || null
}

export async function saveProduct(
  form,
  _user,
  id = 'new'
) {
  const payload = {
    name: form.name,
    species_id:
      Number(form.species_id),
    description:
      form.description,
    price: Number(form.price),
    unit: form.unit,
    active:
      Boolean(form.active),
    photos: form.photos || [],
    has_bones:
      Boolean(form.has_bones),
    for_sushi:
      Boolean(form.for_sushi),
    water_type:
      form.water_type,
    promotion_enabled:
      Boolean(
        form.promotion_enabled
      ),
    promotional_price:
      form.promotion_enabled
        ? Number(
            form.promotional_price
          )
        : null,
    promotion_expires_at:
      form.promotion_enabled
        ? form.promotion_expires_at
        : null,
  }

  if (id === 'new') {
    // A quantidade vem das pescas; a primeira pode ir junto do cadastro.
    if (Number(form.first_catch?.quantity) > 0) {
      payload.first_catch = {
        caught_on: form.first_catch.caught_on,
        shelf_days: Number(form.first_catch.shelf_days),
        quantity: Number(form.first_catch.quantity),
      }
    }

    return (
      await apiRequest(
        '/api/products',
        {
          method: 'POST',
          body:
            JSON.stringify(
              payload
            ),
        }
      )
    ).product
  }

  return (
    await apiRequest(
      `/api/products?id=${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body:
          JSON.stringify(
            payload
          ),
      }
    )
  ).product
}

export async function listSpecies() {
  return (
    await apiRequest(
      '/api/products?resource=species'
    )
  ).species || []
}

export async function uploadProductPhotos(
  items,
  authUserId
) {
  if (
    items.some(item => item.file) &&
    !authUserId
  ) {
    throw new Error(
      'Sessão expirada. Entre de novo.'
    )
  }

  const uploaded = []
  const refs = []

  try {
    for (const item of items) {
      if (item.ref) {
        refs.push(item.ref)
        continue
      }

      const blob =
        await compressPhoto(
          item.file
        )

      const path =
        `${authUserId}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.jpg`

      const { error } =
        await supabase.storage
          .from('produtos')
          .upload(
            path,
            blob,
            {
              contentType:
                'image/jpeg',
              cacheControl:
                '31536000',
              upsert: false,
            }
          )

      if (error) {
        console.error(
          '[QUÉX] upload da foto do produto falhou:',
          error
        )

        if (
          /bucket not found/i.test(
            error.message || ''
          )
        ) {
          throw new Error(
            'O armazenamento de fotos de produto não foi configurado (falta rodar o modulo4_produtos.sql no Supabase).'
          )
        }

        throw new Error(
          'Não foi possível enviar uma das fotos. Tenta de novo.'
        )
      }

      uploaded.push(path)
      refs.push(path)
    }
  } catch (error) {
    await removeUploadedPhotos(
      uploaded
    )
    throw error
  }

  return {
    refs,
    uploaded,
  }
}

export async function removeUploadedPhotos(
  paths
) {
  if (!paths?.length) return

  await supabase.storage
    .from('produtos')
    .remove(paths)
    .catch(() => {})
}

export async function removeProduct(id) {
  return apiRequest(
    `/api/products?id=${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  )
}

export async function toggleProduct(
  id,
  active
) {
  return (
    await apiRequest(
      `/api/products?id=${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          active,
        }),
      }
    )
  ).product
}

export async function listCart() {
  return apiRequest('/api/cart')
}

export async function addToCart(
  _user,
  product,
  quantity,
  lotId = null
) {
  return apiRequest(
    '/api/cart',
    {
      method: 'POST',
      body: JSON.stringify({
        product_id:
          product.id,
        lot_id: lotId,
        quantity,
      }),
    }
  )
}

// Pescas do vendedor (módulo 20).
export async function addCatch(productId, { caught_on, shelf_days, quantity }) {
  const data = await apiRequest('/api/products?resource=catches', {
    method: 'POST',
    body: JSON.stringify({
      product_id: productId,
      caught_on,
      shelf_days: Number(shelf_days),
      quantity: Number(quantity),
    }),
  })
  return data.catch
}

export async function updateCatch(id, changes) {
  const data = await apiRequest(
    `/api/products?resource=catches&id=${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(changes),
    }
  )
  return data.catch
}

export async function updateCartItem(
  id,
  quantity
) {
  return apiRequest(
    `/api/cart?id=${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        quantity,
      }),
    }
  )
}

export async function removeCartItem(
  id
) {
  return apiRequest(
    `/api/cart?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  )
}

export async function checkout(
  _items,
  _buyer,
  address,
  paymentMethod = 'pix'
) {
  const data =
    await apiRequest(
      '/api/orders?resource=checkout',
      {
        method: 'POST',
        body: JSON.stringify({
          address,
          payment_method:
            paymentMethod,
        }),
      }
    )

  return data.order
}

export async function listBuyerOrders() {
  return (
    await apiRequest(
      '/api/orders'
    )
  ).orders || []
}

export async function listSellerOrders() {
  return (
    await apiRequest(
      '/api/orders'
    )
  ).orders || []
}

export async function submitReview({
  orderId,
  rating,
  comment,
}) {
  const data =
    await apiRequest(
      '/api/orders?resource=review',
      {
        method: 'POST',
        body: JSON.stringify({
          order_id: orderId,
          rating,
          comment,
        }),
      }
    )

  return data.review
}

export async function updateOrderStatus(
  orderId,
  status
) {
  return (
    await apiRequest(
      `/api/orders?id=${encodeURIComponent(orderId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
        }),
      }
    )
  ).order
}

export async function cartCount() {
  const data =
    await apiRequest(
      '/api/cart'
    )

  return data.items?.length || 0
}

export async function updateProfile(
  payload
) {
  return (
    await apiRequest(
      '/api/profile',
      {
        method: 'PUT',
        body:
          JSON.stringify(
            payload
          ),
      }
    )
  ).user
}

export async function changePassword(
  currentPassword,
  newPassword
) {
  const { data } =
    await supabase.auth.getUser()

  const email =
    data.user?.email

  if (!email) {
    throw new Error(
      'Sessão expirada. Entre de novo.'
    )
  }

  if (
    currentPassword !== null
  ) {
    const check =
      await supabase.auth.signInWithPassword(
        {
          email,
          password:
            currentPassword,
        }
      )

    if (check.error) {
      throw new Error(
        'A senha atual está incorreta.'
      )
    }
  }

  const { error } =
    await supabase.auth.updateUser(
      {
        password: newPassword,
      }
    )

  if (error) {
    throw new Error(
      error.message ||
        'Não foi possível alterar a senha.'
    )
  }

  return { ok: true }
}

export async function listSellers({
  search = '',
  location = '',
  limit = 24,
  offset = 0,
  nearMe = false,
} = {}) {
  const params =
    new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    })

  if (search.trim()) {
    params.set(
      'search',
      search.trim()
    )
  }

  if (location.trim()) {
    params.set(
      'location',
      location.trim()
    )
  }

  if (nearMe) {
    params.set(
      'near_me',
      'true'
    )
  }

  return (
    await apiRequest(
      `/api/people?${params}`
    )
  ).people || []
}

// Avaliações recebidas por um vendedor (anônimas).
export async function listSellerReviews(sellerId, { offset = 0, limit = 20 } = {}) {
  return apiRequest(
    `/api/people?resource=reviews&id=${encodeURIComponent(sellerId)}&offset=${offset}&limit=${limit}`
  )
}

export async function getPerson(id) {
  return (
    await apiRequest(
      `/api/people?id=${encodeURIComponent(id)}`
    )
  ).person
}

export async function submitReport({
  reporterId,
  reportedUserId,
  productId = null,
  category,
  description = '',
}) {
  return apiRequest(
    '/api/report',
    {
      method: 'POST',
      body: JSON.stringify({
        denunciante_id:
          Number(reporterId),
        usuario_denunciado_id:
          Number(reportedUserId),
        produto_id:
          productId == null
            ? null
            : Number(
                productId
              ),
        categoria: category,
        descricao:
          description.trim() ||
          null,
      }),
    }
  )
}

export async function createSupportTicket({
  reason,
  message,
}) {
  return apiRequest(
    '/api/support',
    {
      method: 'POST',
      body: JSON.stringify({
        motivo: reason,
        mensagem: message,
      }),
    }
  )
}

export async function submitCpfClaim({
  cpf,
  email,
  phone,
  reason,
}) {
  return apiRequest(
    '/api/support?resource=claim-cpf',
    {
      method: 'POST',
      body: JSON.stringify({
        cpf,
        email,
        telefone: phone,
        motivo: reason,
      }),
    }
  )
}

export async function listMySupportTickets() {
  return (
    await apiRequest(
      '/api/support'
    )
  ).tickets || []
}

export async function getMySupportTicket(
  ticketId
) {
  return apiRequest(
    `/api/support?resource=ticket&id=${encodeURIComponent(ticketId)}`
  )
}

export async function sendSupportMessage(
  ticketId,
  message
) {
  return apiRequest(
    '/api/support?resource=message',
    {
      method: 'POST',
      body: JSON.stringify({
        ticket_id:
          Number(ticketId),
        mensagem:
          message.trim(),
      }),
    }
  )
}

export async function uploadAvatar(
  file,
  authUserId
) {
  const blob =
    await compressAvatar(file)

  const path =
    `${authUserId}/${Date.now()}.jpg`

  const { error } =
    await supabase.storage
      .from('avatars')
      .upload(path, blob, {
        contentType:
          'image/jpeg',
        cacheControl:
          '31536000',
        upsert: false,
      })

  if (error) {
    console.error(
      '[QUÉX] upload da foto falhou:',
      error
    )

    if (
      /bucket not found/i.test(
        error.message || ''
      )
    ) {
      throw new Error(
        'O armazenamento de fotos ainda não foi configurado (falta rodar o modulo3_perfis.sql no Supabase).'
      )
    }

    throw new Error(
      'Não foi possível enviar a foto. Tenta de novo.'
    )
  }

  return (
    await apiRequest(
      '/api/profile',
      {
        method: 'PATCH',
        body: JSON.stringify({
          photo_path: path,
        }),
      }
    )
  ).user
}

export async function removeAvatar() {
  return (
    await apiRequest(
      '/api/profile',
      {
        method: 'PATCH',
        body: JSON.stringify({
          photo_path: null,
        }),
      }
    )
  ).user
}
