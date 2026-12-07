import { createContext, useState, useCallback } from 'react'
import { api, setToken, clearToken, parseJwt } from '../services/api'
import { getErrorMessage, mensagemSeguraDoBack } from '../utils/errors'
import { MSG, interpretarErroCadastro } from '../utils/cadastro'

export const AuthContext = createContext(null)

/* localStorage keys */
const USER_KEY = 'avia_user'  // parsed user object { id, name, email, role }
// raw JWT stored separately via services/api.js TOKEN_KEY ('avia_token')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem(USER_KEY)
      return s ? JSON.parse(s) : null
    } catch { return null }
  })
  const [authLoading, setAuthLoading] = useState(false)

  const isAuthenticated = Boolean(user)

  /* ── Login ──────────────────────────────────────────────────────── */
  const login = useCallback(async (email, password) => {
    setAuthLoading(true)
    try {
      // Backend field is 'senha', LoginPage sends 'password'
      const { token } = await api.post('/auth/login', { email, senha: password })
      setToken(token)

      // JWT claims: { sub: email, id: Long, nome: String }
      // Backend has no 'role' claim yet — default to MEMBRO
      // TODO: replace 'MEMBRO' with claims.role when backend adds it to token
      const claims = parseJwt(token)
      const safeUser = {
        id:    String(claims?.id ?? ''),
        name:  claims?.nome ?? '',
        email: claims?.sub  ?? email,
        role:  'MEMBRO',
      }

      setUser(safeUser)
      localStorage.setItem(USER_KEY, JSON.stringify(safeUser))
      return { success: true }
    } catch (err) {
      // 5xx = falha de servidor/banco (MSG013): nunca mostra o texto do erro.
      // 401 no login = credencial inválida, mesmo que o back não mande texto utilizável.
      const msg = err?.status >= 500
        ? MSG.FALHA_LOGIN
        : mensagemSeguraDoBack(err)
          ?? (err?.status === 401 ? 'E-mail ou senha inválidos.' : getErrorMessage(err))
      return { success: false, errors: { detail: msg } }
    } finally {
      setAuthLoading(false)
    }
  }, [])

  /* ── Register ───────────────────────────────────────────────────── */
  const register = useCallback(async (name, email, password) => {
    setAuthLoading(true)
    try {
      // Backend fields: { nome, email, senha } → returns { id, nome, email } 201
      await api.post('/auth/cadastro', { nome: name, email, senha: password })
      return { success: true }
    } catch (err) {
      // `erro` diz à tela o que fazer (campos em vermelho, toast...); `errors.detail` é o texto geral.
      const erro = interpretarErroCadastro(err)
      return { success: false, erro, errors: { detail: erro.mensagem ?? getErrorMessage(err) } }
    } finally {
      setAuthLoading(false)
    }
  }, [])

  /* ── Logout ─────────────────────────────────────────────────────── */
  const logout = useCallback(() => {
    // POST /auth/logout is stateless on backend (no-op)
    // Just clear local token + user state
    setUser(null)
    clearToken()
    localStorage.removeItem(USER_KEY)
  }, [])

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, authLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}