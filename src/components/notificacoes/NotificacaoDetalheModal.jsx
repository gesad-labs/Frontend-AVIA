import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import NotificacaoIcone from './NotificacaoIcone'
import { nomeAutor, rotuloTipo } from '../../utils/notificacoes'
import styles from './NotificacaoDetalheModal.module.css'

function dataCompleta(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })
}

/* Detalhes de uma notificação (US032, critério 2: pop-up ao selecionar). */
export default function NotificacaoDetalheModal({ notificacao, projetoId, onFechar }) {
  const navigate = useNavigate()
  const autor = nomeAutor(notificacao)

  useEffect(() => {
    const aoTeclar = e => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [onFechar])

  const irParaTarefa = () => {
    onFechar()
    navigate(`/project/${projetoId}/task/${notificacao.tarefaId}`)
  }

  return (
    <div className={styles.overlay} onClick={onFechar}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="notif-detalhe-titulo"
        onClick={e => e.stopPropagation()}>
        <div className={styles.topo}>
          <NotificacaoIcone notificacao={notificacao} />
          <div>
            <h2 id="notif-detalhe-titulo" className={styles.titulo}>{rotuloTipo(notificacao)}</h2>
            <p className={styles.data}>{dataCompleta(notificacao.criadoEm)}</p>
          </div>
        </div>
        <p className={styles.mensagem}>{notificacao.mensagem}</p>
        <dl className={styles.info}>
          {notificacao.nomeProjeto && (<><dt>Projeto</dt><dd>{notificacao.nomeProjeto}</dd></>)}
          {autor && (<><dt>De</dt><dd>{autor}</dd></>)}
          <dt>Situação</dt><dd>{notificacao.lida ? 'Lida' : 'Não lida'}</dd>
        </dl>
        <div className={styles.acoes}>
          <button type="button" className={styles.secundario} onClick={onFechar}>Fechar</button>
          {notificacao.tarefaId && (
            <button type="button" className={styles.primario} onClick={irParaTarefa}>Ir para a tarefa</button>
          )}
        </div>
      </div>
    </div>
  )
}