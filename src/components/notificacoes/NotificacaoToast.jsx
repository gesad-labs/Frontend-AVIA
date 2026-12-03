import { useEffect } from 'react'
import NotificacaoIcone from './NotificacaoIcone'
import styles from './NotificacaoToast.module.css'

const DURACAO_MS = 8000

/* Pop-up de "nova notificação" (US032, critério 2). Some sozinho depois de alguns segundos. */
export default function NotificacaoToast({ notificacao, onVer, onFechar }) {
  useEffect(() => {
    const t = setTimeout(onFechar, DURACAO_MS)
    return () => clearTimeout(t)
  }, [onFechar])

  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <NotificacaoIcone notificacao={notificacao} />
      <div className={styles.corpo}>
        <p className={styles.titulo}>Nova notificação</p>
        <p className={styles.mensagem}>{notificacao.mensagem}</p>
        {notificacao.nomeProjeto && <p className={styles.projeto}>{notificacao.nomeProjeto}</p>}
        <button type="button" className={styles.ver} onClick={onVer}>Ver detalhes</button>
      </div>
      <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar aviso">×</button>
    </div>
  )
}