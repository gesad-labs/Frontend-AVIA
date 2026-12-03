/* ── AVIA API Client ─────────────────────────────────────────────────
   Spring Boot backend: http://localhost:8080
   Auth: Bearer JWT in localStorage key 'avia_token'

   ⚠️  CORS must be configured on the backend before browser requests work.
   See SecurityConfig.java — add CorsConfigurationSource bean
   allowing origin http://localhost:5173.
   ─────────────────────────────────────────────────────────────────── */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

/* WebSocket (STOMP) fica no mesmo host da API: http→ws e https→wss.
   Assim homologação/produção usam wss://<api>/ws em vez de localhost. */
export const WS_URL = `${BASE_URL.replace(/\/+$/, '').replace(/^http/, 'ws')}/ws`
const TOKEN_KEY = 'avia_token'

/* ── Token helpers ── */
export function getToken()   { return localStorage.getItem(TOKEN_KEY) }
export function setToken(t)  { localStorage.setItem(TOKEN_KEY, t) }
export function clearToken() { localStorage.removeItem(TOKEN_KEY) }

/* ── Parse JWT payload (base64url → JSON, client-side only) ── */
export function parseJwt(token) {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(b64))
  } catch {
    return null
  }
}

/* ── Core fetch wrapper ── */
async function request(path, options = {}) {
  const token = getToken()

  // Never attach a stale Authorization header on public /auth/* routes
  // (login, cadastro, recuperacao-senha, redefinicao-senha) — a leftover
  // token from a prior session would otherwise make Spring Security's
  // filter chain reject these unauthenticated requests with a spurious 401.
  const isPublicAuthRoute = path.startsWith('/auth/')

  // Upload (FormData): NÃO definir Content-Type — o navegador monta o multipart com o
  // "boundary" correto. Forçar application/json aqui quebraria o envio de arquivos.
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData

  const headers = {
    ...(!isForm && { 'Content-Type': 'application/json' }),
    ...(token && !isPublicAuthRoute && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  // 204 No Content — return null without trying to parse JSON
  if (res.status === 204) return null

  const body = await res.json().catch(() => ({}))

  if (!res.ok) throw { status: res.status, body }

  return body
}

async function download(path) {
  const token = getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw { status: res.status, body }
  }
  return res.blob()
}

/* ── HTTP methods ── */
const corpo = data => (typeof FormData !== 'undefined' && data instanceof FormData ? data : JSON.stringify(data))

export const api = {
  post:   (path, data) => request(path, { method: 'POST',   body: corpo(data) }),
  get:    (path)       => request(path, { method: 'GET' }),
  put:    (path, data) => request(path, { method: 'PUT',    body: JSON.stringify(data) }),
  patch:  (path, data) => request(path, { method: 'PATCH',  body: JSON.stringify(data) }),
  delete: (path, data) => request(path, { method: 'DELETE', ...(data !== undefined && { body: JSON.stringify(data) }) }),
  download,
}