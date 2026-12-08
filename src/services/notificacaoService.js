import { api } from './api'

/* Histórico GLOBAL de notificações do usuário (US032).
   O back filtra, pagina (6 por página) e calcula os insights; o front só exibe. */
const FILTRO_BACK = { 'todas': 'TODAS', 'nao-lidas': 'NAO_LIDAS', 'mencoes': 'MENCOES' }

export const notificacaoService = {
  listar:     (filtro, pagina = 0) =>
    api.get(`/notificacoes?filtro=${FILTRO_BACK[filtro] ?? 'TODAS'}&pagina=${pagina}`),
  contador:   ()   => api.get('/notificacoes/contador'),
  insights:   ()   => api.get('/notificacoes/insights'),
  marcarLida: id   => api.patch(`/notificacoes/${id}/lida`),
  // Lote: marca todas as não lidas do usuário (todos os projetos). 204, sem corpo.
  marcarTodasLidas: (filtro = 'todas') =>
    api.patch(`/notificacoes/lidas?filtro=${FILTRO_BACK[filtro] ?? 'TODAS'}`),
}
