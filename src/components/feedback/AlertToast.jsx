import { useEffect } from 'react'
import iconeAlerta from '../../assets/toast/alerta-icone.svg'
import iconeFechar from '../../assets/toast/alerta-fechar.svg'
import styles from './AlertToast.module.css'

const DURACAO_MS = 6000

// Toast de "ALERTA" do protótipo (página Toast): ex.: registro que já existe. Some sozinho.
// `onFechar` precisa ter identidade estável (useCallback) para não reiniciar o tempo.
export default function AlertToast({ mensagem, rotulo = 'Alerta', onFechar }) {
  useEffect(() => {
    const t = setTimeout(onFechar, DURACAO_MS)
    return () => clearTimeout(t)
  }, [onFechar, mensagem])

  return (
    <div className={styles.toast} role="alert">
      <span className={styles.icone}>
        <img src={iconeAlerta} alt="" width="20" height="20" />
      </span>
      <div className={styles.textos}>
        <p className={styles.rotulo}>{rotulo}</p>
        <p className={styles.mensagem}>{mensagem}</p>
      </div>
      <button type="button" className={styles.fechar} onClick={onFechar} aria-label="Fechar aviso">
        <img src={iconeFechar} alt="" width="11.6667" height="11.6667" />
      </button>
    </div>
  )
}
