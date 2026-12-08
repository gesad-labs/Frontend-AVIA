import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { useNotificacoes } from '../hooks/useNotificacoes'
import NotificacaoToast from '../components/notificacoes/NotificacaoToast'
import NotificacaoDetalheModal from '../components/notificacoes/NotificacaoDetalheModal'

const NotificacoesContext = createContext(null)

const VAZIO = {
  unreadCount: 0,
  sino: [],
  insights: null,
  erros: { contador: '', sino: '', insights: '', acao: '' },
  historico: { filtro: 'todas', itens: [], pagina: 0, temMais: false, carregando: false, erro: '' },
  notificacoes: [],
  marcarLida: () => {},
  marcarTodasLidas: async () => true,
  abrirHistorico: () => {},
  carregarMais: () => {},
  abrirDetalhe: () => {},
}

/* Provider das notificações do usuário (global, todos os projetos). Também renderiza os dois
   pop-ups da US032: o toast de "nova notificação" e o modal de detalhe. */
export function NotificacoesProvider({ children }) {
  const { projectId } = useParams()
  const location = useLocation()
  const projetoId = location.pathname.startsWith('/project/') ? projectId : undefined

  const {
    naoLidas, sino, insights, historico, notificacoesDoProjeto, recebida, erros,
    marcarLida, marcarTodasLidas, abrirHistorico, carregarMais, fecharRecebida,
  } = useNotificacoes(projetoId)

  // Guarda o objeto aberto e mostra a versão mais nova dele nas listas (ex.: "lida" atualizado).
  const [detalheBase, setDetalheBase] = useState(null)
  const detalhe = useMemo(() => {
    if (!detalheBase) return null
    const atual = [...historico.itens, ...sino].find(n => n.id === detalheBase.id)
    return atual ?? detalheBase
  }, [detalheBase, historico.itens, sino])

  const abrirDetalhe = useCallback(n => {
    if (!n) return
    setDetalheBase(n)
    if (!n.lida) marcarLida(n.id)
  }, [marcarLida])

  const valor = useMemo(() => ({
    unreadCount: naoLidas, sino, insights, historico, erros,
    notificacoes: notificacoesDoProjeto,   // só o projeto aberto: usado pelas tags do quadro
    marcarLida, marcarTodasLidas, abrirHistorico, carregarMais, abrirDetalhe,
  }), [naoLidas, sino, insights, historico, erros, notificacoesDoProjeto,
       marcarLida, marcarTodasLidas, abrirHistorico, carregarMais, abrirDetalhe])

  return (
    <NotificacoesContext.Provider value={valor}>
      {children}
      <NotificacaoToast
        notificacao={recebida}
        onVer={() => { abrirDetalhe(recebida); fecharRecebida() }}
        onFechar={fecharRecebida}
      />
      {detalhe && (
        <NotificacaoDetalheModal
          notificacao={detalhe}
          projetoId={detalhe.projetoId}
          onFechar={() => setDetalheBase(null)}
        />
      )}
    </NotificacoesContext.Provider>
  )
}

export function useNotificacoesCtx() {
  return useContext(NotificacoesContext) ?? VAZIO
}
