import { useEffect, useState } from 'react'
import NotificacaoIcone from './NotificacaoIcone'
import styles from './NotificacaoToast.module.css'

const DURACAO_MS = 8000

/* Pop-up de "nova notificação" (US032, critério 2). Some sozinho depois de alguns segundos.
   A região viva (role="status") fica sempre montada: leitores de tela só anunciam texto
   que muda dentro de uma região já existente. O tempo para enquanto o mouse ou o foco
   estão sobre o aviso. */
export default function NotificacaoToast({ notificacao, onVer, onFechar }) {
  // Guarda o id do aviso pausado: ao chegar outro aviso, a pausa do anterior não vale mais.
  const [pausadoId, setPausadoId] = useState(null)
  const pausado = notificacao != null && pausadoId === notificacao.id

  useEffect(() => {
    if (!notificacao || pausado) return
    const t = setTimeout(onFechar, DURACAO_MS)
    return () => clearTimeout(t)
  }, [notificacao, pausado, onFechar])

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {notificacao && (
        <div
          key={notificacao.id}
          className={styles.toast}
          onMouseEnter={() => setPausadoId(notificacao.id)}
          onMouseLeave={() => setPausadoId(null)}
          onFocus={() => setPausadoId(notificacao.id)}
          onBlur={() => setPausadoId(null)}
        >
          <NotificacaoIcone notificacao={notificacao} />
          <div className={styles.corpo}>
            <p className={styles.titulo}>Nova notificação</p>
            <p className={styles.mensagem}>{notificacao.mensagem}</p>
            {notificacao.nomeProjeto && <p className={styles.projeto}>{notificacao.nomeProjeto}</p>}
            <button type="button" className={styles.ver} onClick={onVer}>Ver detalhes</button>
          </div>
          <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar aviso">×</button>
        </div>
      )}
    </div>
  )
}
