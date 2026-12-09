import { apiRequest } from './client'

export async function listPolicies() {
  return (await apiRequest('/api/profile?resource=policies')).policies || []
}

export async function getPolicy(type) {
  return (
    await apiRequest(
      `/api/profile?resource=policies&type=${encodeURIComponent(type)}`
    )
  ).policy
}

export async function acceptPolicies() {
  return (
    await apiRequest('/api/profile?resource=accept_policies', {
      method: 'POST',
      body: JSON.stringify({ accept: true }),
    })
  ).user
}

export async function updatePolicy(type, { title, content, requireReaccept }) {
  return (
    await apiRequest(
      `/api/profile?resource=admin_update_policy&type=${encodeURIComponent(type)}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          title,
          content,
          require_reaccept: Boolean(requireReaccept),
        }),
      }
    )
  ).policy
}
