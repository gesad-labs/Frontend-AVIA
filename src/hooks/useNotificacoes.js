import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import { createStompClient } from '../services/stompClient'
import { getErrorMessage } from '../utils/errors'

/* Notificações do usuário logado em UM projeto (US032).
   - Carrega o histórico via REST e escuta novas em tempo real (STOMP).
   - `recebida` guarda a última notificação que chegou pelo WebSocket,
     para o pop-up (toast) mostrar. */
export function useNotificacoes(projetoId) {
  // O estado guarda de qual projeto é a lista: trocar de projeto não mostra a lista antiga.
  const [dados, setDados]       = useState({ projetoId: null, lista: [], erro: '' })
  const [recarga, setRecarga]   = useState(0)
  const [recebida, setRecebida] = useState(null)

  // Busca inicial (e recargas manuais)
  useEffect(() => {
    if (!projetoId) return
    let cancelado = false
    api.get(`/projetos/${projetoId}/notificacoes`)
      .then(data => {
        if (!cancelado) setDados({ projetoId, lista: Array.isArray(data) ? data : [], erro: '' })
      })
      .catch(err => {
        if (!cancelado) setDados({ projetoId, lista: [], erro: getErrorMessage(err) })
      })
    return () => { cancelado = true }
  }, [projetoId, recarga])

  // Tempo real
  useEffect(() => {
    if (!projetoId) return
    const client = createStompClient({
      onConnect: () => {
        client.subscribe(`/user/queue/projetos/${projetoId}/notificacoes`, msg => {
          let notif
          try { notif = JSON.parse(msg.body) } catch { return }   // mensagem malformada: ignora
          if (!notif || notif.id == null) return
          setDados(prev => prev.projetoId !== projetoId ? prev : {
            ...prev,
            lista: [notif, ...prev.lista.filter(n => n.id !== notif.id)],
          })
          setRecebida(notif)
        })
      },
    })
    client.activate()
    return () => { client.deactivate() }
  }, [projetoId])

  const marcarLocalmenteComoLidas = useCallback(ids => {
    const alvo = new Set(ids)
    setDados(prev => ({
      ...prev,
      lista: prev.lista.map(n => (alvo.has(n.id) ? { ...n, lida: true } : n)),
    }))
  }, [])

  const marcarLida = useCallback(async notifId => {
    try {
      await api.patch(`/projetos/${projetoId}/notificacoes/${notifId}/lida`)
      marcarLocalmenteComoLidas([notifId])
    } catch { /* falha ao marcar como lida: mantém o estado atual */ }
  }, [projetoId, marcarLocalmenteComoLidas])

  // O back não tem "marcar todas": marca uma a uma e só atualiza as que deram certo.
  const marcarTodasLidas = useCallback(async () => {
    const pendentes = dados.projetoId === projetoId ? dados.lista.filter(n => !n.lida) : []
    const resultados = await Promise.allSettled(
      pendentes.map(n => api.patch(`/projetos/${projetoId}/notificacoes/${n.id}/lida`))
    )
    const ok = pendentes.filter((_, i) => resultados[i].status === 'fulfilled').map(n => n.id)
    if (ok.length) marcarLocalmenteComoLidas(ok)
    return ok.length === pendentes.length
  }, [dados, projetoId, marcarLocalmenteComoLidas])

  const recarregar    = useCallback(() => setRecarga(r => r + 1), [])
  const fecharRecebida = useCallback(() => setRecebida(null), [])

  // Sem projeto selecionado não há notificações (derivado, sem setState no efeito).
  const doProjeto   = Boolean(projetoId) && dados.projetoId === projetoId
  const lista       = doProjeto ? dados.lista : []
  const unreadCount = lista.filter(n => !n.lida).length

  return {
    notificacoes: lista,
    unreadCount,
    carregando: Boolean(projetoId) && !doProjeto,
    erro: doProjeto ? dados.erro : '',
    marcarLida,
    marcarTodasLidas,
    recarregar,
    recebida: recebida && doProjeto ? recebida : null,
    fecharRecebida,
  }
}