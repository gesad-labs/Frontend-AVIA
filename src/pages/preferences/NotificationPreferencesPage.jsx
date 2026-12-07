import { useCallback, useEffect, useState } from 'react'
import { preferenciaNotificacaoService } from '../../services/preferenciaNotificacaoService'
import { projetoService } from '../../services/projetoService'
import { loadSavedStatuses } from '../../services/projectStatusStore'
import { getErrorMessage } from '../../utils/errors'
import {
  EVENTOS, FREQUENCIAS, NAO_PERTURBE_INICIO_SUGERIDO, NAO_PERTURBE_FIM_SUGERIDO,
  paraFormulario, paraRequisicao, mesmoFormulario, validar, projetosParaDropdown,
} from '../../utils/preferenciasNotificacao'
import SuccessToast from '../../components/feedback/SuccessToast'
import iconeEventos from '../../assets/preferencias/icone-eventos.svg'
import iconeFrequencia from '../../assets/preferencias/icone-frequencia.svg'
import iconeNaoPerturbe from '../../assets/preferencias/icone-nao-perturbe.svg'
import styles from './NotificationPreferencesPage.module.css'

const TODOS = 'TODOS'
const PROJETO = 'PROJETO'

function Toggle({ checked, onChange, disabled, label, small = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`${styles.toggle} ${small ? styles.toggleSmall : ''} ${checked ? styles.toggleOn : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.toggleKnob} />
    </button>
  )
}

export default function NotificationPreferencesPage() {
  const [escopo, setEscopo]       = useState(TODOS)
  const [projetoId, setProjetoId] = useState(null)
  const [projetos, setProjetos]   = useState({ lista: [], carregado: false })

  // `chave` diz de qual escopo é a resposta: trocar de escopo nunca mostra dados do anterior.
  const [carregado, setCarregado] = useState({ chave: null, resposta: null, erro: '' })
  const [form, setForm]           = useState(null)
  const [salvando, setSalvando]   = useState(false)
  const [erroAcao, setErroAcao]   = useState('')
  const [sucesso, setSucesso]     = useState(0)
  const [confirmarReset, setConfirmarReset] = useState(false)

  const ehGlobal = escopo === TODOS
  const chave = ehGlobal ? 'todos' : (projetoId != null ? `projeto-${projetoId}` : null)

  useEffect(() => {
    let cancelled = false
    projetoService.listar()
      .then(data => { if (!cancelled) setProjetos({ lista: projetosParaDropdown(data, loadSavedStatuses()), carregado: true }) })
      .catch(() => { if (!cancelled) setProjetos({ lista: [], carregado: true }) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (chave == null) return
    let cancelled = false
    preferenciaNotificacaoService.buscar(ehGlobal ? null : projetoId)
      .then(resposta => {
        if (cancelled) return
        setCarregado({ chave, resposta, erro: '' })
        setForm(paraFormulario(resposta))
      })
      .catch(err => { if (!cancelled) setCarregado({ chave, resposta: null, erro: getErrorMessage(err) }) })
    return () => { cancelled = true }
  }, [chave, ehGlobal, projetoId])

  const atual    = carregado.chave === chave ? carregado : null
  const loading  = chave != null && !atual
  const resposta = atual?.resposta ?? null
  const original = resposta ? paraFormulario(resposta) : null
  const alterado = Boolean(form && original && !mesmoFormulario(form, original))
  const erroValidacao = form ? validar(form, ehGlobal) : null
  const diferencas = new Set(resposta?.diferencasDoGlobal ?? [])
  const pronto = Boolean(atual && !atual.erro && form)

  const fecharToast = useCallback(() => setSucesso(0), [])

  // Trocar de escopo descarta o que não foi salvo (as mudanças só valem ao salvar).
  const podeDescartar = () =>
    !alterado || window.confirm('Você tem alterações não salvas. Deseja descartá-las?')

  const limparAvisos = () => { setErroAcao(''); setConfirmarReset(false) }

  const trocarEscopo = novo => {
    if (novo === escopo || !podeDescartar()) return
    limparAvisos()
    setEscopo(novo)
    if (novo === PROJETO && projetoId == null && projetos.lista.length > 0) {
      setProjetoId(projetos.lista[0].id)
    }
  }

  const trocarProjeto = id => {
    if ((id === projetoId && !ehGlobal) || !podeDescartar()) return
    limparAvisos()
    setProjetoId(id)
    setEscopo(PROJETO)
  }

  const atualizar = (bloco, campo, valor) => {
    setErroAcao('')
    setForm(f => ({ ...f, [bloco]: { ...f[bloco], [campo]: valor } }))
  }

  const ligarNaoPerturbe = ativo => {
    setErroAcao('')
    setForm(f => ({
      ...f,
      naoPerturbe: {
        ativo,
        inicio: f.naoPerturbe.inicio || (ativo ? NAO_PERTURBE_INICIO_SUGERIDO : ''),
        fim: f.naoPerturbe.fim || (ativo ? NAO_PERTURBE_FIM_SUGERIDO : ''),
      },
    }))
  }

  const salvar = async () => {
    if (erroValidacao) return
    setSalvando(true)
    limparAvisos()
    try {
      const nova = await preferenciaNotificacaoService.salvar(ehGlobal ? null : projetoId, paraRequisicao(form))
      setCarregado({ chave, resposta: nova, erro: '' })
      setForm(paraFormulario(nova))
      setSucesso(s => s + 1)
    } catch (err) {
      setErroAcao(getErrorMessage(err))
    } finally {
      setSalvando(false)
    }
  }

  const restaurar = async () => {
    setSalvando(true)
    setErroAcao('')
    try {
      const padrao = await preferenciaNotificacaoService.restaurar()
      setEscopo(TODOS)
      setCarregado({ chave: 'todos', resposta: padrao, erro: '' })
      setForm(paraFormulario(padrao))
      setSucesso(s => s + 1)
    } catch (err) {
      setErroAcao(getErrorMessage(err))
    } finally {
      setSalvando(false)
      setConfirmarReset(false)
    }
  }

  const geralBloqueado = !ehGlobal || salvando || !pronto
  const frequencia = FREQUENCIAS.find(f => f.valor === form?.frequencia) ?? FREQUENCIAS[0]

  const renderEscopo = () => (
    <section className={styles.scope}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>Aplica-se a:</h3>
        <p className={styles.sectionDesc}>Defina se estas regras aplicam-se a todos os seus projetos ou a um projeto específico.</p>
      </div>
      <div className={styles.scopeRow}>
        <div className={styles.segmented} role="radiogroup" aria-label="Aplica-se a">
          <button
            type="button" role="radio" aria-checked={ehGlobal}
            className={`${styles.segment} ${ehGlobal ? styles.segmentActive : ''}`}
            onClick={() => trocarEscopo(TODOS)}
          >
            Todos os Projetos
          </button>
          <button
            type="button" role="radio" aria-checked={!ehGlobal}
            className={`${styles.segment} ${!ehGlobal ? styles.segmentActive : ''}`}
            onClick={() => trocarEscopo(PROJETO)}
            disabled={!projetos.carregado || projetos.lista.length === 0}
          >
            Projeto Específico
          </button>
        </div>
        <select
          className={styles.projectSelect}
          aria-label="Projeto"
          value={ehGlobal ? '' : (projetoId ?? '')}
          onChange={e => e.target.value && trocarProjeto(Number(e.target.value))}
          disabled={!projetos.carregado || projetos.lista.length === 0}
        >
          <option value="" disabled>Selecionar projeto</option>
          {projetos.lista.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </div>
      {!ehGlobal && (
        <p className={styles.sectionDesc}>
          Neste projeto só os eventos mudam. Entrega, frequência e não perturbe valem para todos os projetos.
        </p>
      )}
      {!ehGlobal && resposta?.personalizado && <span className={styles.badge}>Configuração própria</span>}
    </section>
  )

  const renderEventos = () => (
    <section className={styles.card}>
      <div className={styles.cardHead}>
        <img src={iconeEventos} alt="" width="18" height="20" />
        <h3 className={styles.sectionTitle}>Eventos de Notificação</h3>
      </div>
      <ul className={styles.list}>
        {EVENTOS.map(ev => (
          <li key={ev.chave} className={styles.item}>
            <div className={styles.itemText}>
              <h4 className={`${styles.itemTitle} ${ev.critico ? styles.itemTitleCritical : ''}`}>
                {ev.titulo}
                {!ehGlobal && diferencas.has(ev.chave) && (
                  <span className={styles.diff}>Diferente de Todos os Projetos</span>
                )}
              </h4>
              <p className={styles.itemDesc}>{ev.descricao}</p>
            </div>
            <Toggle
              label={ev.titulo}
              checked={Boolean(form.eventos[ev.chave])}
              disabled={salvando}
              onChange={v => atualizar('eventos', ev.chave, v)}
            />
          </li>
        ))}
      </ul>
    </section>
  )

  // Fora do protótipo atual, mas exigido pela task (critério "Método de Entrega").
  const renderEntrega = () => (
    <section className={`${styles.card} ${!ehGlobal ? styles.cardMuted : ''}`}>
      <div className={styles.cardHead}>
        <h3 className={styles.sectionTitle}>Métodos de Entrega</h3>
      </div>
      <div className={styles.methods}>
        {[
          { campo: 'email', titulo: 'E-mail', desc: 'Relatórios e alertas' },
          { campo: 'navegador', titulo: 'Navegador', desc: 'Alertas em tempo real' },
        ].map(m => (
          <label key={m.campo} className={`${styles.method} ${form.entrega[m.campo] ? styles.methodOn : ''}`}>
            <input
              type="checkbox"
              checked={form.entrega[m.campo]}
              disabled={geralBloqueado}
              onChange={e => atualizar('entrega', m.campo, e.target.checked)}
            />
            <span>
              <span className={styles.itemTitle}>{m.titulo}</span>
              <span className={styles.itemDesc}>{m.desc}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  )

  const renderFrequencia = () => (
    <section className={`${styles.card} ${!ehGlobal ? styles.cardMuted : ''}`}>
      <div className={styles.cardHead}>
        <img src={iconeFrequencia} alt="" width="20" height="20" />
        <h3 className={styles.sectionTitle}>Frequência</h3>
      </div>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>Ritmo de entrega</span>
        <select
          className={styles.frequencySelect}
          value={form.frequencia}
          disabled={geralBloqueado}
          onChange={e => { setErroAcao(''); setForm(f => ({ ...f, frequencia: e.target.value })) }}
        >
          {FREQUENCIAS.map(f => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}
        </select>
        <span className={styles.fieldHelp}>{frequencia.ajuda}</span>
      </label>
    </section>
  )

  const renderNaoPerturbe = () => (
    <section className={`${styles.card} ${!ehGlobal ? styles.cardMuted : ''}`}>
      <div className={styles.cardHead}>
        <img src={iconeNaoPerturbe} alt="" width="20" height="20" />
        <h3 className={styles.sectionTitle}>Não perturbe</h3>
      </div>
      <div className={styles.dndBody}>
        <div className={styles.dndRow}>
          <span className={styles.dndLabel}>Habilitar Período</span>
          <Toggle
            small
            label="Não perturbe"
            checked={form.naoPerturbe.ativo}
            disabled={geralBloqueado}
            onChange={ligarNaoPerturbe}
          />
        </div>
        {form.naoPerturbe.ativo && (
          <div className={styles.times}>
            <label className={styles.timeField}>
              <span className={styles.fieldLabel}>Início</span>
              <input
                type="time"
                className={styles.timeInput}
                value={form.naoPerturbe.inicio}
                disabled={geralBloqueado}
                onChange={e => atualizar('naoPerturbe', 'inicio', e.target.value)}
              />
            </label>
            <label className={styles.timeField}>
              <span className={styles.fieldLabel}>Fim</span>
              <input
                type="time"
                className={styles.timeInput}
                value={form.naoPerturbe.fim}
                disabled={geralBloqueado}
                onChange={e => atualizar('naoPerturbe', 'fim', e.target.value)}
              />
            </label>
          </div>
        )}
        <p className={styles.dndNote}>Notificações urgentes de &quot;Impedimentos&quot; ignoram o modo silêncio.</p>
      </div>
    </section>
  )

  const renderAcoes = () => (
    <div className={styles.actions}>
      {(erroValidacao || erroAcao) && <p className={styles.error} role="alert">{erroValidacao || erroAcao}</p>}
      <button
        type="button"
        className={styles.btnPrimary}
        onClick={salvar}
        disabled={!alterado || Boolean(erroValidacao) || salvando}
      >
        {salvando ? 'Salvando...' : 'Salvar Alterações'}
      </button>
      {confirmarReset ? (
        <div className={styles.confirm}>
          <p className={styles.confirmText}>Todos os projetos voltam ao padrão. Confirmar?</p>
          <div className={styles.confirmButtons}>
            <button type="button" className={styles.btnDanger} onClick={restaurar} disabled={salvando}>Restaurar</button>
            <button type="button" className={styles.btnSecondary} onClick={() => setConfirmarReset(false)} disabled={salvando}>Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" className={styles.btnSecondary} onClick={() => setConfirmarReset(true)} disabled={salvando || !pronto}>
          Restaurar Padrões
        </button>
      )}
    </div>
  )

  const renderEstado = () => {
    if (chave == null) return <p className={styles.sectionDesc}>Você não participa de nenhum projeto ativo.</p>
    if (loading) return <p className={styles.sectionDesc}>Carregando preferências...</p>
    if (atual.erro) return <p className={styles.error}>{atual.erro}</p>
    return null
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h2 className={styles.title}>Preferências de Notificação</h2>
        <p className={styles.subtitle}>Gerencie como e quando você deseja ser notificado sobre as atividades do projeto.</p>
      </header>

      <div className={styles.grid}>
        <div className={styles.leftColumn}>
          {renderEscopo()}
          {pronto ? <>{renderEventos()}{renderEntrega()}</> : renderEstado()}
        </div>
        {pronto && (
          <div className={styles.rightColumn}>
            {renderFrequencia()}
            {renderNaoPerturbe()}
            {renderAcoes()}
          </div>
        )}
      </div>

      {sucesso > 0 && <SuccessToast key={sucesso} onFechar={fecharToast} />}
    </div>
  )
}
