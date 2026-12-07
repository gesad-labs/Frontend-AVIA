import { useEffect } from 'react'
import iconeCheck from '../../assets/preferencias/toast-check.svg'
import iconeFechar from '../../assets/preferencias/toast-fechar.svg'
import styles from './SuccessToast.module.css'

const DURACAO_MS = 4000

// "Toast 3" do protótipo: aviso de alteração feita com sucesso. Some sozinho.
export default function SuccessToast({ mensagem = 'Alterações realizadas com sucesso.', onFechar }) {
  useEffect(() => {
    const t = setTimeout(onFechar, DURACAO_MS)
    return () => clearTimeout(t)
  }, [onFechar])

  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <span className={styles.icone}>
        <img src={iconeCheck} alt="" width="16.3" height="12.025" />
      </span>
      <p className={styles.mensagem}>{mensagem}</p>
      <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar aviso">
        <img src={iconeFechar} alt="" width="10.5" height="10.5" />
      </button>
    </div>
  )
}
