import { api } from './api'

// Sem projetoId = "Todos os Projetos"; com projetoId = "Projeto específico".
const rota = projetoId =>
  `/usuario/eu/preferencias-notificacao${projetoId != null ? `?projetoId=${projetoId}` : ''}`

export const preferenciaNotificacaoService = {
  buscar:    (projetoId)        => api.get(rota(projetoId)),
  salvar:    (projetoId, dados) => api.put(rota(projetoId), dados),
  restaurar: ()                 => api.delete(rota()),
}
