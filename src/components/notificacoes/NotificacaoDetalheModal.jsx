import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import NotificacaoIcone from './NotificacaoIcone'
import { nomeAutor, rotuloTipo } from '../../utils/notificacoes'
import styles from './NotificacaoDetalheModal.module.css'

function dataCompleta(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })
}

const FOCAVEIS = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/* Detalhes de uma notificação (US032, critério 2: pop-up ao selecionar).
   Foco: entra no diálogo ao abrir, fica preso nele (Tab/Shift+Tab) e volta ao elemento
   de origem ao fechar. Esc fecha. */
export default function NotificacaoDetalheModal({ notificacao, projetoId, onFechar }) {
  const navigate = useNavigate()
  const autor = nomeAutor(notificacao)
  const dialogRef = useRef(null)
  const onFecharRef = useRef(onFechar)
  useEffect(() => { onFecharRef.current = onFechar })

  // Só vale ir para a tarefa se houver projeto e tarefa (evita /project/undefined/task/null).
  const temTarefa = notificacao.tarefaId != null && projetoId != null

  useEffect(() => {
    const origem = document.activeElement
    const dialogo = dialogRef.current
    dialogo?.focus()

    const aoTeclar = e => {
      if (e.key === 'Escape') { onFecharRef.current(); return }
      if (e.key !== 'Tab' || !dialogo) return
      const itens = [...dialogo.querySelectorAll(FOCAVEIS)]
      if (itens.length === 0) { e.preventDefault(); return }
      const primeiro = itens[0]
      const ultimo = itens[itens.length - 1]
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === dialogo)) {
        e.preventDefault(); ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault(); primeiro.focus()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      if (origem instanceof HTMLElement && origem.isConnected) origem.focus()
    }
  }, [])

  const irParaTarefa = () => {
    if (!temTarefa) return
    onFechar()
    navigate(`/project/${projetoId}/task/${notificacao.tarefaId}`)
  }

  return (
    <div className={styles.overlay} onClick={onFechar}>
      <div ref={dialogRef} tabIndex={-1} className={styles.modal} role="dialog" aria-modal="true"
        aria-labelledby="notif-detalhe-titulo" aria-describedby="notif-detalhe-mensagem"
        onClick={e => e.stopPropagation()}>
        <div className={styles.topo}>
          <NotificacaoIcone notificacao={notificacao} />
          <div>
            <h2 id="notif-detalhe-titulo" className={styles.titulo}>{rotuloTipo(notificacao)}</h2>
            <p className={styles.data}>{dataCompleta(notificacao.criadoEm)}</p>
          </div>
        </div>
        <p id="notif-detalhe-mensagem" className={styles.mensagem}>{notificacao.mensagem}</p>
        <dl className={styles.info}>
          {notificacao.nomeProjeto && (<><dt>Projeto</dt><dd>{notificacao.nomeProjeto}</dd></>)}
          {autor && (<><dt>De</dt><dd>{autor}</dd></>)}
          <dt>Situação</dt><dd>{notificacao.lida ? 'Lida' : 'Não lida'}</dd>
        </dl>
        <div className={styles.acoes}>
          <button type="button" className={styles.secundario} onClick={onFechar}>Fechar</button>
          {temTarefa && (
            <button type="button" className={styles.primario} onClick={irParaTarefa}>Ir para a tarefa</button>
          )}
        </div>
      </div>
    </div>
  )
}
