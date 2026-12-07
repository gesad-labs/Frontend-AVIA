import { useEffect } from 'react'
import styles from './Toast.module.css'

/* Aviso rápido no topo da tela. `tipo`: 'erro' (padrão) ou 'sucesso'.
   Some sozinho; `onClose` precisa ter identidade estável (useCallback) para não reiniciar o tempo. */
export default function Toast({ message, tipo = 'erro', onClose, duracao = 6000 }) {
    useEffect(() => {
        const t = setTimeout(onClose, duracao)
        return () => clearTimeout(t)
    }, [onClose, duracao, message])

    return (
        <div className={`${styles.toast} ${tipo === 'sucesso' ? styles.sucesso : styles.erro}`}
            role={tipo === 'erro' ? 'alert' : 'status'}>
            <span className={styles.mensagem}>{message}</span>
            <button type="button" className={styles.fechar} onClick={onClose} aria-label="Fechar aviso">×</button>
        </div>
    )
}