import { useEffect, useMemo, useState } from 'react'
import { useNotificacoesCtx } from '../../contexts/NotificacoesContext'
import NotificacaoIcone from '../../components/notificacoes/NotificacaoIcone'
import {
    FILTROS, ordenar, separarPorPeriodo, agruparPorDia, formatarHora, nomeAutor,
} from '../../utils/notificacoes'
import styles from './NotificacoesPage.module.css'

const VAZIO_POR_FILTRO = {
    'todas': 'Você ainda não recebeu notificações.',
    'nao-lidas': 'Você não tem notificações não lidas.',
    'mencoes': 'Você ainda não foi mencionado.',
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
    const { historico, insights, abrirHistorico, carregarMais, marcarTodasLidas, abrirDetalhe, unreadCount, erros } = useNotificacoesCtx()
    const { filtro, itens, temMais, carregando, erro } = historico
    // "Antigas" só muda a visão: o back já entrega tudo em ordem, em páginas de 6.
    const [antigas, setAntigas] = useState(false)
    const [marcando, setMarcando] = useState(false)

    useEffect(() => { abrirHistorico('todas') }, [abrirHistorico])

    const aoMarcarTodas = async () => {
        setMarcando(true)
        try { await marcarTodasLidas() } finally { setMarcando(false) }
    }

    const trocarFiltro = id => { setAntigas(false); abrirHistorico(id) }

    const ordenadas = useMemo(() => ordenar(itens), [itens])
    const { recentes, antigas: lidasAntigas } = useMemo(() => separarPorPeriodo(ordenadas), [ordenadas])

    const visiveis = antigas ? ordenadas : recentes
    const grupos = agruparPorDia(visiveis)
    // Enquanto tudo o que foi carregado é recente, o próximo bloco continua sendo "mais recentes".
    const podeMais = temMais && (antigas || lidasAntigas.length === 0)
    const podeAntigas = !antigas && (lidasAntigas.length > 0 || (temMais && recentes.length === 0 && itens.length > 0))

    const pessoas = (insights?.pessoasRelacionadas ?? []).map(p => p.nome)
    const ultima = insights?.mencoesRecentes?.[0]
    const detalheMencoes = pessoas.length > 0
        ? `Recentes de ${pessoas.slice(0, 3).join(', ')}${ultima ? ` · última ${formatarHora(ultima.criadoEm)}` : ''}`
        : null
    const totalInsights = insights?.total ?? 0

    return (
        <div className={styles.page}>
            <header className={styles.cabecalho}>
                <div>
                    <h1 className={styles.titulo}>Atualizações Recentes</h1>
                    <p className={styles.subtitulo}>Seu histórico de notificações.</p>
                </div>
                <div className={styles.abas} role="group" aria-label="Filtrar notificações">
                    {FILTROS.map(f => (
                        <button key={f.id} type="button" aria-pressed={filtro === f.id}
                            className={`${styles.aba} ${filtro === f.id ? styles.abaAtiva : ''}`}
                            onClick={() => trocarFiltro(f.id)}>
                            {f.rotulo}
                        </button>
                    ))}
                </div>
            </header>

            {erros.insights && <p role="alert" className={styles.estadoErro}>{erros.insights}</p>}

            <section className={styles.insights} aria-label="Resumo das notificações">
                <CardInsight rotulo="Notificações" valor={unreadCount} sufixo="Novas"
                    detalhe={`${totalInsights} recebida${totalInsights === 1 ? '' : 's'} no total`} tom="info" />
                <CardInsight rotulo="Menções" valor={insights?.mencoes ?? 0} sufixo="Recebidas"
                    detalhe={detalheMencoes} tom="mencao" />
                <CardInsight rotulo="Alertas de Sistema" valor={insights?.alertasSistema ?? 0} sufixo="Alertas"
                    detalhe={`${insights?.problemasIdentificados ?? 0} problema${insights?.problemasIdentificados === 1 ? '' : 's'} identificado${insights?.problemasIdentificados === 1 ? '' : 's'}`} tom="alerta" />
            </section>

            {unreadCount > 0 && (
                <button type="button" className={styles.marcarTodas} disabled={marcando} onClick={aoMarcarTodas}>
                    Marcar todas como lidas
                </button>
            )}
            {erros.acao && <p role="alert" className={styles.estadoErro}>{erros.acao}</p>}

            {carregando && itens.length === 0 && <p className={styles.estado}>Carregando notificações...</p>}
            {!carregando && erro && (
                <p className={styles.estadoErro}>
                    {erro} <button type="button" className={styles.link} onClick={() => abrirHistorico(filtro)}>Tentar novamente</button>
                </p>
            )}
            {!carregando && !erro && visiveis.length === 0 && (
                <p className={styles.estado}>
                    {itens.length === 0
                        ? VAZIO_POR_FILTRO[filtro]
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
                                    {!n.lida && (<>
                                        <span className={styles.ponto} aria-hidden="true" />
                                        <span className="sr-only">Não lida</span>
                                    </>)}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            {(podeMais || podeAntigas) && (
                <div className={styles.rodape}>
                    {podeMais && (
                        <button type="button" className={styles.carregar}
                            disabled={carregando} onClick={carregarMais}>
                            Carregar mais notificações
                        </button>
                    )}
                    {podeAntigas && (
                        <button type="button" className={styles.carregar}
                            onClick={() => setAntigas(true)}>
                            Carregar notificações antigas
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}