import { nomeAutor, ehMencao, ehAlerta } from '../../utils/notificacoes'
import styles from './NotificacaoIcone.module.css'

const svg = { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

function Glifo({ notificacao }) {
    if (ehMencao(notificacao)) {
        return <svg {...svg}><circle cx="12" cy="12" r="4" /><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" /></svg>
    }
    if (ehAlerta(notificacao)) {
        return <svg {...svg}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
    }
    if (notificacao.tipo === 'ADICIONADO_PROJETO') {
        return <svg {...svg}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg>
    }
    return <svg {...svg}><rect x="3" y="3" width="18" height="18" rx="2" /><polyline points="9 11 12 14 22 4" /></svg>
}

/* Avatar com as iniciais de quem gerou a notificação; sem autor, mostra o ícone do tipo. */
export default function NotificacaoIcone({ notificacao }) {
    const autor = nomeAutor(notificacao)
    const classe = ehMencao(notificacao) ? styles.mencao : ehAlerta(notificacao) ? styles.alerta
        : notificacao.tipo === 'ADICIONADO_PROJETO' ? styles.projeto : styles.tarefa
    const iniciais = autor ? autor.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase() : null
    return <span className={`${styles.icone} ${classe}`}>{iniciais ?? <Glifo notificacao={notificacao} />}</span>
}