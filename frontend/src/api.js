export async function api(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const message = typeof data.detail === 'string' ? data.detail : 'Request failed. Check the fields and try again.'
    throw Object.assign(new Error(message), { status: res.status })
  }
  return res.status === 204 ? null : res.json()
}