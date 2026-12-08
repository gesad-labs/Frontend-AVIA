import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../services/api'
import { notificacaoService } from '../services/notificacaoService'
import { createStompClient } from '../services/stompClient'
import { getErrorMessage } from '../utils/errors'
import { ehMencao } from '../utils/notificacoes'

/* Notificações do usuário logado (US032).
   Três fatias de estado:
   - sino:      as 6 mais recentes (todas) + contador global de não lidas  -> botão e dropdown
   - historico: lista paginada/filtrada pelo back                          -> página de notificações
   - insights:  indicadores calculados pelo back
   - doProjeto: lista do projeto aberto (REST por projeto), usada só pelas tags do quadro.
   Um único WebSocket (/user/queue/notificacoes) alimenta tudo. */

const PAGINA_MAXIMA = 1000   // o back responde 400 acima disso
const ERROS_INICIAIS = { contador: '', sino: '', insights: '', acao: '' }
const MSG = {
  contador: 'Não foi possível carregar o número de notificações não lidas.',
  sino: 'Não foi possível carregar as notificações recentes.',
  insights: 'Não foi possível carregar o resumo das notificações.',
  marcarLida: 'Não foi possível marcar a notificação como lida.',
  marcarTodas: 'Não foi possível marcar todas as notificações como lidas.',
  fimDaLista: 'Não há mais notificações para carregar.',
}

const HISTORICO_INICIAL = { filtro: 'todas', itens: [], pagina: 0, temMais: false, carregando: false, erro: '' }

const semDuplicar = (lista, nova) => [nova, ...lista.filter(n => n.id !== nova.id)]
const marcarLidas = (lista, alvo) => lista.map(n => (alvo.has(n.id) ? { ...n, lida: true } : n))

export function useNotificacoes(projetoId) {
  const [naoLidas, setNaoLidas]     = useState(0)
  const [sino, setSino]             = useState([])
  const [insights, setInsights]     = useState(null)
  const [historico, setHistorico]   = useState(HISTORICO_INICIAL)
  const [doProjeto, setDoProjeto]   = useState({ projetoId: null, lista: [] })
  const [recebida, setRecebida]     = useState(null)
  const [erros, setErros]           = useState(ERROS_INICIAIS)
  const filtroRef = useRef('todas')
  const pedido    = useRef(0)   // descarta respostas antigas quando o filtro muda rápido
  const historicoAberto = useRef(false)   // só ressincroniza o histórico se a página já o abriu

  const definirErro = useCallback((chave, texto) => setErros(e => (e[chave] === texto ? e : { ...e, [chave]: texto })), [])

  const carregarContador = useCallback(() =>
    notificacaoService.contador()
      .then(r => { setNaoLidas(Number(r?.naoLidas) || 0); definirErro('contador', '') })
      .catch(() => definirErro('contador', MSG.contador)), [definirErro])

  const carregarSino = useCallback(() =>
    notificacaoService.listar('todas', 0)
      .then(r => { setSino(Array.isArray(r?.itens) ? r.itens : []); definirErro('sino', '') })
      .catch(() => definirErro('sino', MSG.sino)), [definirErro])

  const carregarInsights = useCallback(() =>
    notificacaoService.insights()
      .then(r => { setInsights(r); definirErro('insights', '') })
      .catch(() => definirErro('insights', MSG.insights)), [definirErro])

  /* Carrega uma página do histórico. pagina 0 substitui a lista; as seguintes anexam.
     silencioso (ressincronização): mantém a lista atual na tela até a resposta chegar. */
  const carregarHistorico = useCallback(async (filtro, pagina, { silencioso = false } = {}) => {
    const id = ++pedido.current
    filtroRef.current = filtro
    historicoAberto.current = true
    setHistorico(h => ({
      ...(pagina === 0 && !silencioso ? { ...HISTORICO_INICIAL, filtro } : h),
      filtro, carregando: true, erro: '',
    }))
    try {
      const r = await notificacaoService.listar(filtro, pagina)
      if (id !== pedido.current) return
      const itens = Array.isArray(r?.itens) ? r.itens : []
      setHistorico(h => ({
        filtro,
        itens: pagina === 0 ? itens : [...h.itens, ...itens.filter(n => !h.itens.some(x => x.id === n.id))],
        pagina: r?.pagina ?? pagina,
        temMais: Boolean(r?.temMais),
        carregando: false,
        erro: '',
      }))
    } catch (err) {
      if (id !== pedido.current) return
      // 400 em página > 0 = fora da faixa do back: mantém o que já está na tela e encerra a paginação.
      if (pagina > 0 && err?.status === 400) {
        setHistorico(h => ({ ...h, temMais: false, carregando: false, erro: MSG.fimDaLista }))
        return
      }
      setHistorico(h => ({ ...h, carregando: false, erro: getErrorMessage(err) }))
    }
  }, [])

  // Carga inicial (contador + sino)
  useEffect(() => {
    carregarContador()
    carregarSino()
  }, [carregarContador, carregarSino])

  // Lista do projeto aberto (tags dos cards no quadro)
  useEffect(() => {
    if (!projetoId) return
    let cancelado = false
    api.get(`/projetos/${projetoId}/notificacoes`)
      .then(data => { if (!cancelado) setDoProjeto({ projetoId, lista: Array.isArray(data) ? data : [] }) })
      .catch(() => { if (!cancelado) setDoProjeto({ projetoId, lista: [] }) })
    return () => { cancelado = true }
  }, [projetoId])

  // Tempo real: um canal global para o usuário, independente do projeto aberto.
  useEffect(() => {
    const client = createStompClient({
      onConnect: () => {
        // (Re)conexão: o que chegou enquanto estava offline não veio pelo socket. Ressincroniza.
        carregarContador()
        carregarSino()
        carregarInsights()
        if (historicoAberto.current) carregarHistorico(filtroRef.current, 0, { silencioso: true })
        client.subscribe('/user/queue/notificacoes', msg => {
          let notif
          try { notif = JSON.parse(msg.body) } catch { return }   // mensagem malformada: ignora
          if (!notif || notif.id == null) return

          setSino(l => semDuplicar(l, notif).slice(0, 6))
          setHistorico(h => {
            const entra = h.filtro === 'todas' || h.filtro === 'nao-lidas' || (h.filtro === 'mencoes' && ehMencao(notif))
            return entra ? { ...h, itens: semDuplicar(h.itens, notif) } : h
          })
          setDoProjeto(p => String(p.projetoId) === String(notif.projetoId)
            ? { ...p, lista: semDuplicar(p.lista, notif) } : p)
          setRecebida(notif)
          carregarContador()
          carregarInsights()
        })
      },
    })
    client.activate()
    return () => { client.deactivate() }
  }, [carregarContador, carregarSino, carregarInsights, carregarHistorico])

  const marcarLocalmente = useCallback(ids => {
    const alvo = new Set(ids)
    setSino(l => marcarLidas(l, alvo))
    setHistorico(h => ({ ...h, itens: marcarLidas(h.itens, alvo) }))
    setDoProjeto(p => ({ ...p, lista: marcarLidas(p.lista, alvo) }))
  }, [])

  const marcarLida = useCallback(async notifId => {
    try {
      await notificacaoService.marcarLida(notifId)
      marcarLocalmente([notifId])
      definirErro('acao', '')
      carregarContador()
    } catch {
      definirErro('acao', MSG.marcarLida)
    }
  }, [marcarLocalmente, carregarContador, definirErro])

  /* Marca TODAS as não lidas do usuário com uma chamada (PATCH /notificacoes/lidas, 204).
     Só depois do sucesso atualiza as listas locais e o contador. */
  const marcarTodasLidas = useCallback(async () => {
    try {
      await notificacaoService.marcarTodasLidas('todas')
    } catch {
      definirErro('acao', MSG.marcarTodas)
      return false
    }
    const todas = lista => lista.map(n => (n.lida ? n : { ...n, lida: true }))
    setSino(todas)
    setHistorico(h => ({ ...h, itens: todas(h.itens) }))
    setDoProjeto(p => ({ ...p, lista: todas(p.lista) }))
    setNaoLidas(0)
    definirErro('acao', '')
    carregarContador()   // confirma com o servidor (chegou algo no meio do caminho?)
    return true
  }, [carregarContador, definirErro])

  const abrirHistorico  = useCallback(filtro => {
    carregarHistorico(filtro, 0)
    carregarInsights()
  }, [carregarHistorico, carregarInsights])

  const carregarMais = useCallback(() => {
    if (historico.carregando || !historico.temMais) return
    if (historico.pagina + 1 > PAGINA_MAXIMA) {
      setHistorico(h => ({ ...h, temMais: false, erro: MSG.fimDaLista }))
      return
    }
    carregarHistorico(historico.filtro, historico.pagina + 1)
  }, [historico, carregarHistorico])

  const fecharRecebida = useCallback(() => setRecebida(null), [])

  const lista = String(doProjeto.projetoId) === String(projetoId) ? doProjeto.lista : []

  return {
    naoLidas, sino, insights, historico, notificacoesDoProjeto: lista, recebida, erros,
    marcarLida, marcarTodasLidas, abrirHistorico, carregarMais, fecharRecebida,
  }
}
