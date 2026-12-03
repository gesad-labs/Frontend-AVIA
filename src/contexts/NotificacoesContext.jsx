import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { useNotificacoes } from '../hooks/useNotificacoes'
import NotificacaoToast from '../components/notificacoes/NotificacaoToast'
import NotificacaoDetalheModal from '../components/notificacoes/NotificacaoDetalheModal'

const NotificacoesContext = createContext(null)

const VAZIO = {
  notificacoes: [],
  unreadCount: 0,
  carregando: false,
  erro: '',
  marcarLida: () => {},
  marcarTodasLidas: async () => true,
  recarregar: () => {},
  abrirDetalhe: () => {},
}

/* Provider das notificações do projeto aberto. Também renderiza os dois pop-ups
   da US032: o toast de "nova notificação" e o modal de detalhe. */
export function NotificacoesProvider({ children }) {
  const { projectId } = useParams()
  const location = useLocation()
  const isInsideProject = location.pathname.startsWith('/project/')
  const projetoId = isInsideProject ? projectId : undefined

  const {
    notificacoes, unreadCount, carregando, erro,
    marcarLida, marcarTodasLidas, recarregar, recebida, fecharRecebida,
  } = useNotificacoes(projetoId)

  // Guarda só o id: o modal sempre mostra a versão atual (ex.: "lida" atualizado).
  const [detalheId, setDetalheId] = useState(null)
  const detalhe = detalheId == null ? null : notificacoes.find(n => n.id === detalheId) ?? null

  const abrirDetalhe = useCallback(n => {
    if (!n) return
    setDetalheId(n.id)
    if (!n.lida) marcarLida(n.id)
  }, [marcarLida])

  const valor = useMemo(() => ({
    notificacoes, unreadCount, carregando, erro,
    marcarLida, marcarTodasLidas, recarregar, abrirDetalhe,
  }), [notificacoes, unreadCount, carregando, erro, marcarLida, marcarTodasLidas, recarregar, abrirDetalhe])

  return (
    <NotificacoesContext.Provider value={valor}>
      {children}
      {recebida && (
        <NotificacaoToast
          key={recebida.id}
          notificacao={recebida}
          onVer={() => { abrirDetalhe(recebida); fecharRecebida() }}
          onFechar={fecharRecebida}
        />
      )}
      {detalhe && projetoId && (
        <NotificacaoDetalheModal
          notificacao={detalhe}
          projetoId={projetoId}
          onFechar={() => setDetalheId(null)}
        />
      )}
    </NotificacoesContext.Provider>
  )
}

export function useNotificacoesCtx() {
  return useContext(NotificacoesContext) ?? VAZIO
}