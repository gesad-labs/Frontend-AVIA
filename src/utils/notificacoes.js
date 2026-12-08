/* ── Notificações (US032) ─────────────────────────────────────────────
   Funções puras: ordenação, separação por período e agrupamento por dia.
   O formato de cada notificação vem de NotificacaoResponseDTO:
     { id, tipo, mensagem, nomeProjeto, lida, criadoEm }
   Também vêm: projetoId, tarefaId, numeroTarefa, autorId, autorNome.
   ─────────────────────────────────────────────────────────────────── */

export const DIAS_RECENTES = 7   // o que passa disso só aparece em "Carregar notificações antigas"

export const TIPO_MENCAO = 'MENCIONADO_COMENTARIO'
// Tipos de alerta/problema do sistema (mesmos nomes do enum TipoNotificacao do back).
const TIPOS_ALERTA = ['ALERTA_SISTEMA', 'PROBLEMA_IDENTIFICADO']

export const FILTROS = [
  { id: 'todas',     rotulo: 'Todas' },
  { id: 'nao-lidas', rotulo: 'Não lidas' },
  { id: 'mencoes',   rotulo: 'Menções' },
]

const DIA_MS = 24 * 60 * 60 * 1000

function timestamp(n) {
  const t = new Date(n?.criadoEm).getTime()
  return Number.isNaN(t) ? 0 : t
}

export const ehMencao = n => n?.tipo === TIPO_MENCAO
export const ehAlerta = n => TIPOS_ALERTA.includes(n?.tipo)

export function rotuloTipo(n) {
  if (ehMencao(n)) return 'Menção'
  if (ehAlerta(n)) return 'Alerta do sistema'
  if (n?.tipo === 'ADICIONADO_PROJETO') return 'Projeto'
  return 'Tarefa'
}

export function nomeAutor(n) {
  return n?.autorNome ?? null
}

/* Mais nova primeiro; empate resolvido pelo id. */
export function ordenar(lista) {
  return [...lista].sort((a, b) => timestamp(b) - timestamp(a) || (b.id ?? 0) - (a.id ?? 0))
}

/* Separa em "recentes" (últimos DIAS_RECENTES dias) e "antigas". Mantém a ordem recebida. */
export function separarPorPeriodo(lista, agora = Date.now()) {
  const limite = agora - DIAS_RECENTES * DIA_MS
  const recentes = []
  const antigas = []
  lista.forEach(n => (timestamp(n) >= limite ? recentes : antigas).push(n))
  return { recentes, antigas }
}

/* ── Dias ── */
export function chaveDia(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'sem-data'
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export function rotuloDia(chave, agora = Date.now()) {
  if (chave === 'sem-data') return 'Sem data'
  if (chave === chaveDia(agora)) return 'Hoje'
  if (chave === chaveDia(agora - DIA_MS)) return 'Ontem'
  const [a, m, d] = chave.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
}

/* Espera a lista já ordenada: dias iguais ficam seguidos. */
export function agruparPorDia(lista, agora = Date.now()) {
  const grupos = []
  lista.forEach(n => {
    const chave = chaveDia(n.criadoEm)
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.chave === chave) ultimo.itens.push(n)
    else grupos.push({ chave, rotulo: rotuloDia(chave, agora), itens: [n] })
  })
  return grupos
}

export function formatarHora(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}
