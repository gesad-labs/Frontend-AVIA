import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { SENHA_TAMANHO_MAXIMO } from '../../utils/senha'
import { REQUISITOS_SENHA, validarCadastro } from '../../utils/cadastro'
import AlertToast from '../../components/feedback/AlertToast'
import styles from './SignupPage.module.css'
import { MENSAGEM_GENERICA } from '../../utils/errors'

const EyeOpen = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const EyeClosed = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
)

export default function SignupPage() {
  const navigate = useNavigate()
  const { register: registerUser, authLoading } = useAuth()

  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const fecharToast = useCallback(() => setToast(''), [])

  // Depois da 1ª tentativa de envio os campos passam a ser conferidos a cada digitação.
  const [tentou, setTentou] = useState(false)
  // Erros que o back devolveu por campo (ex.: e-mail já cadastrado). Somem quando o campo é editado.
  const [doServidor, setDoServidor] = useState({})

  const locais = tentou ? validarCadastro(form) : {}
  const erros = {
    name:     locais.name     ?? doServidor.name,
    email:    locais.email    ?? doServidor.email,
    password: locais.password ?? doServidor.password,
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    if (doServidor[name]) setDoServidor(prev => { const resto = { ...prev }; delete resto[name]; return resto })
  }

  const requirements = REQUISITOS_SENHA.map(r => ({
    label: r.rotulo,
    met: r.atende(form.password),
    // vira vermelho depois da tentativa de envio, se a senha não é vazia e o requisito falta
    failed: tentou && form.password.trim() !== '' && !r.atende(form.password),
  }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setToast('')
    setTentou(true)

    const invalidos = validarCadastro(form)
    const primeiro = ['name', 'email', 'password'].find(c => invalidos[c])
    if (primeiro) {
      document.getElementById(primeiro)?.focus()
      return
    }

    const result = await registerUser(form.name.trim(), form.email.trim(), form.password)
    if (result.success) {
      navigate('/login')
      return
    }

    const erro = result.erro
    if (erro?.campos) setDoServidor(erro.campos)
    if (erro?.tipo === 'duplicado') setToast(erro.mensagem)
    else if (erro?.tipo !== 'campos') setError(result.errors?.detail || MENSAGEM_GENERICA)
  }

  function campo(nome) {
    const msgs = erros[nome]
    return {
      invalido: Boolean(msgs),
      props: {
        'aria-invalid': msgs ? 'true' : undefined,
        'aria-describedby': msgs ? `${nome}-erro` : undefined,
      },
      mensagens: msgs ? (
        <div id={`${nome}-erro`} className={styles.fieldError} role="alert">
          {msgs.map(m => <p key={m}>{m}</p>)}
        </div>
      ) : null,
    }
  }

  const fNome = campo('name')
  const fEmail = campo('email')
  const fSenha = campo('password')

  return (
    <div className={styles.page}>
      {toast && <AlertToast mensagem={toast} onFechar={fecharToast} />}
      <div className={styles.aviaWatermark}>AVIA</div>

      <div className={styles.wrapper}>
        <div className={styles.card}>
          <div className={styles.header}>
            <h1>Comece sua jornada</h1>
            <p>Gerencie projetos com autoridade arquitetônica.</p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={`${styles.field} ${fNome.invalido ? styles.fieldInvalid : ''}`}>
              <label htmlFor="name">Nome Completo</label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="Digite seu nome"
                value={form.name}
                onChange={handleChange}
                required
                autoComplete="name"
                autoFocus
                {...fNome.props}
              />
              {fNome.mensagens}
            </div>

            <div className={`${styles.field} ${fEmail.invalido ? styles.fieldInvalid : ''}`}>
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="email@exemplo.com"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
                {...fEmail.props}
              />
              {fEmail.mensagens}
            </div>

            <div className={`${styles.field} ${fSenha.invalido ? styles.fieldInvalid : ''}`}>
              <label htmlFor="password">Senha</label>
              <div className={styles.passwordWrapper}>
                <input
                  id="password"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  maxLength={SENHA_TAMANHO_MAXIMO}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  {...fSenha.props}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                >
                  {showPass ? <EyeClosed /> : <EyeOpen />}
                </button>
              </div>

              {fSenha.mensagens}

              <div className={styles.requirements}>
                <p className={styles.requirementsTitle}>REQUISITOS DE SEGURANÇA</p>
                <div className={styles.requirementsGrid}>
                  {requirements.map((req) => (
                    <div key={req.label} className={`${styles.req} ${req.met ? styles.reqMet : ''} ${req.failed ? styles.reqFail : ''}`}>
                      <span className={styles.reqDot} />
                      <span>{req.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <button type="submit" className={styles.submit} disabled={authLoading}>
              {authLoading ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <p className={styles.loginLink}>
            Já tenho uma conta?{' '}
            <Link to="/login">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  )
}