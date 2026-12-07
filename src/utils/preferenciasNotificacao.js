// Regras da tela de preferências de notificação (US029). Funções puras, sem React.

// Textos iguais aos do protótipo ([RF029] Preferências de Notificação).
export const EVENTOS = [
  { chave: 'novosComentarios', titulo: 'Novos Comentários',      descricao: 'Sempre que alguém comentar em um card que você segue.' },
  { chave: 'mudancaStatus',    titulo: 'Mudança de Status',      descricao: 'Atualizações no fluxo de trabalho de tarefas atribuídas.' },
  { chave: 'mencoes',          titulo: 'Menção em Card',         descricao: 'Notificar quando for mencionado via @username.' },
  { chave: 'atribuicoes',      titulo: 'Atribuição de Tarefa',   descricao: 'Alertas quando novos itens forem movidos para sua responsabilidade.' },
  { chave: 'impedimentos',     titulo: 'Impedimentos/Bloqueios', descricao: 'Notificações críticas sobre tarefas que impedem o progresso.', critico: true },
]

export const FREQUENCIAS = [
  { valor: 'IMEDIATA',      rotulo: 'Imediato / Tempo Real', ajuda: 'Você receberá notificações assim que os eventos ocorrerem.' },
  { valor: 'A_CADA_15_MIN', rotulo: 'De 15 em 15 minutos',   ajuda: 'Você receberá um aviso com as novas notificações a cada 15 minutos.' },
  { valor: 'A_CADA_HORA',   rotulo: 'De 1 em 1 hora',        ajuda: 'Você receberá um aviso com as novas notificações a cada hora.' },
]

// Horário sugerido ao ligar o não perturbe (o mesmo do protótipo).
export const NAO_PERTURBE_INICIO_SUGERIDO = '20:00'
export const NAO_PERTURBE_FIM_SUGERIDO    = '08:00'

// Status guardados só no navegador (projectStatusStore) que tiram o projeto do dropdown.
const STATUS_FORA_DO_DROPDOWN = ['CONCLUÍDO']

// Resposta do back -> estado do formulário.
export function paraFormulario(resposta) {
  const np = resposta?.naoPerturbe ?? {}
  return {
    eventos: { ...resposta.eventos },
    entrega: { email: Boolean(resposta.entrega?.email), navegador: Boolean(resposta.entrega?.navegador) },
    frequencia: resposta.frequencia ?? 'IMEDIATA',
    naoPerturbe: {
      ativo: Boolean(np.ativo),
      inicio: hhmm(np.inicio) ?? '',
      fim: hhmm(np.fim) ?? '',
    },
  }
}

// Estado do formulário -> corpo do PUT. O back exige todos os blocos, mesmo no projeto específico.
export function paraRequisicao(form) {
  const { ativo, inicio, fim } = form.naoPerturbe
  return {
    eventos: { ...form.eventos },
    entrega: { ...form.entrega },
    frequencia: form.frequencia,
    naoPerturbe: { ativo, inicio: inicio || null, fim: fim || null },
  }
}

export function mesmoFormulario(a, b) {
  return JSON.stringify(paraRequisicao(a)) === JSON.stringify(paraRequisicao(b))
}

// Mensagem de validação local; null quando está tudo certo.
export function validar(form, ehGlobal) {
  if (!ehGlobal || !form.naoPerturbe.ativo) return null
  const { inicio, fim } = form.naoPerturbe
  if (!inicio || !fim) return 'Informe o início e o fim do período de não perturbe.'
  if (inicio === fim) return 'O início e o fim do período de não perturbe devem ser diferentes.'
  return null
}

export function projetosParaDropdown(projetos, statusSalvos) {
  return (projetos ?? [])
    .filter(p => !STATUS_FORA_DO_DROPDOWN.includes(statusSalvos?.[String(p.id)]))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

// O back manda "HH:mm" (e o Jackson pode mandar "HH:mm:ss" se o formato mudar).
function hhmm(valor) {
  return typeof valor === 'string' && valor.length >= 5 ? valor.slice(0, 5) : null
}
