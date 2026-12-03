import { useMemo, useState } from 'react'
import { useNotificacoesCtx } from '../../contexts/NotificacoesContext'
import NotificacaoIcone from '../../components/notificacoes/NotificacaoIcone'
import {
    FILTROS, POR_PAGINA, ordenar, filtrar, separarPorPeriodo, agruparPorDia,
    calcularInsights, formatarHora, nomeAutor,
} from '../../utils/notificacoes'
import styles from './NotificacoesPage.module.css'

const VAZIO_POR_FILTRO = {
    'todas': 'Você ainda não recebeu notificações neste projeto.',
    'nao-lidas': 'Você não tem notificações não lidas.',
    'mencoes': 'Você ainda não foi mencionado neste projeto.',
}

function CardInsight({ rotulo, valor, sufixo, detalhe, tom }) {
    return (
        <div className={`${styles.card} ${styles[tom]}`}>
            <span className={styles.cardRotulo}>{rotulo}</span>
            <span className={styles.cardValor}>{valor} <span className={styles.cardSufixo}>{sufixo}</span></span>
            {detalhe && <span className={styles.cardDetalhe}>{detalhe}</span>}
        </div>
    )
}

export default function NotificacoesPage() {
    const { notificacoes, carregando, erro, recarregar, marcarTodasLidas, abrirDetalhe } = useNotificacoesCtx()
    // Filtro, quantidade exibida e "antigas" mudam juntos: trocar o filtro volta para as 6 primeiras.
    const [ui, setUi] = useState({ filtro: 'todas', limite: POR_PAGINA, antigas: false })

    const ordenadas = useMemo(() => ordenar(notificacoes), [notificacoes])
    const insights = useMemo(() => calcularInsights(ordenadas), [ordenadas])
    const filtradas = useMemo(() => filtrar(ordenadas, ui.filtro), [ordenadas, ui.filtro])
    const { recentes, antigas } = useMemo(() => separarPorPeriodo(filtradas), [filtradas])

    const base = ui.antigas ? filtradas : recentes
    const visiveis = base.slice(0, ui.limite)
    const grupos = agruparPorDia(visiveis)
    const temMais = base.length > ui.limite
    const podeAntigas = !ui.antigas && !temMais && antigas.length > 0

    const detalheMencoes = insights.pessoas.length > 0
        ? `Recentes de ${insights.pessoas.join(', ')}`
        : insights.mencoes > 0 ? `${insights.mencoes} no total` : null

    return (
        <div className={styles.page}>
            <header className={styles.cabecalho}>
                <div>
                    <h1 className={styles.titulo}>Atualizações Recentes</h1>
                    <p className={styles.subtitulo}>Seu histórico de notificações neste projeto.</p>
                </div>
                <div className={styles.abas} role="tablist" aria-label="Filtrar notificações">
                    {FILTROS.map(f => (
                        <button key={f.id} type="button" role="tab" aria-selected={ui.filtro === f.id}
                            className={`${styles.aba} ${ui.filtro === f.id ? styles.abaAtiva : ''}`}
                            onClick={() => setUi({ filtro: f.id, limite: POR_PAGINA, antigas: false })}>
                            {f.rotulo}
                        </button>
                    ))}
                </div>
            </header>

            <section className={styles.insights} aria-label="Resumo das notificações">
                <CardInsight rotulo="Notificações" valor={insights.naoLidas} sufixo="Novas"
                    detalhe={`${insights.total} recebida${insights.total === 1 ? '' : 's'} no total`} tom="info" />
                <CardInsight rotulo="Menções" valor={insights.mencoesRecentes} sufixo="Recentes"
                    detalhe={detalheMencoes} tom="mencao" />
                <CardInsight rotulo="Alertas de Sistema" valor={insights.alertas} sufixo="Problemas" tom="alerta" />
            </section>

            {insights.naoLidas > 0 && (
                <button type="button" className={styles.marcarTodas} onClick={marcarTodasLidas}>
                    Marcar todas como lidas
                </button>
            )}

            {carregando && <p className={styles.estado}>Carregando notificações...</p>}
            {!carregando && erro && (
                <p className={styles.estadoErro}>
                    {erro} <button type="button" className={styles.link} onClick={recarregar}>Tentar novamente</button>
                </p>
            )}
            {!carregando && !erro && visiveis.length === 0 && (
                <p className={styles.estado}>
                    {ui.filtro === 'todas' || recentes.length + antigas.length === 0
                        ? VAZIO_POR_FILTRO[ui.filtro]
                        : 'Nenhuma notificação recente neste filtro.'}
                </p>
            )}

            {grupos.map(g => (
                <section key={g.chave} className={styles.grupo}>
                    <h2 className={styles.dia}><span>{g.rotulo}</span></h2>
                    <ul className={styles.lista}>
                        {g.itens.map(n => (
                            <li key={n.id}>
                                <button type="button" className={`${styles.item} ${!n.lida ? styles.itemNaoLido : ''}`}
                                    onClick={() => abrirDetalhe(n)}>
                                    <NotificacaoIcone notificacao={n} />
                                    <span className={styles.texto}>
                                        <span className={styles.mensagem}>{n.mensagem}</span>
                                        <span className={styles.meta}>
                                            {[nomeAutor(n), n.nomeProjeto].filter(Boolean).join(' · ')}
                                        </span>
                                    </span>
                                    <span className={styles.hora}>{formatarHora(n.criadoEm)}</span>
                                    {!n.lida && <span className={styles.ponto} aria-label="Não lida" />}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            {(temMais || podeAntigas) && (
                <div className={styles.rodape}>
                    {temMais && (
                        <button type="button" className={styles.carregar}
                            onClick={() => setUi(u => ({ ...u, limite: u.limite + POR_PAGINA }))}>
                            Carregar mais notificações
                        </button>
                    )}
                    {podeAntigas && (
                        <button type="button" className={styles.carregar}
                            onClick={() => setUi(u => ({ ...u, antigas: true }))}>
                            Carregar notificações antigas
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}