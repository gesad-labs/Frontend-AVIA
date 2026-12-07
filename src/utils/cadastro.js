/* ── Mensagens e validação do Cadastro (TK002) ────────────────────────
   Os textos abaixo são os do ticket (MSG001–MSG013) e os MESMOS que o back devolve
   (CadastroRequestDTO, SenhaForteValidator, EmailDuplicadoException, AuthService).
   A validação local usa as mesmas regras do back para marcar o campo antes de enviar;
   o que o back recusar depois (campo `erros`) é mapeado de volta para o campo certo.
   ─────────────────────────────────────────────────────────────────── */
import { temEspecialAceito } from './senha'
import { ehMensagemSegura, ehErroDeConexao, getErrorMessage, mensagemSeguraDoBack } from './errors'

export const MSG = {
    NOME_OBRIGATORIO: 'O nome é obrigatório',                                     // MSG008
    EMAIL_OBRIGATORIO: 'O e-mail é obrigatório',                                   // MSG009
    EMAIL_INVALIDO: 'E-mail inválido',                                          // MSG010
    SENHA_OBRIGATORIA: 'A senha é obrigatória',                                    // MSG011
    SENHA_INVALIDA: 'Senha invalida',                                           // MSG003 (padrão do back)
    SENHA_TAMANHO: 'A senha precisa conter 8 dígitos ou mais',                 // MSG004
    SENHA_NUMERO: 'A senha precisa conter pelo menos um numero',              // MSG005
    SENHA_MAIUSCULA: 'A senha precisa conter pelo menos uma letra maiúscula',    // MSG006
    SENHA_ESPECIAL: 'A senha precisa conter pelo menos um caractere especial',  // MSG007
    EMAIL_DUPLICADO: 'Esse e-mail já está cadastrado',                           // MSG002
    CREDENCIAIS: 'E-mail ou senha inválidos',                                // MSG001
    FALHA_CADASTRO: 'Houve uma falha inesperada ao tentar cadastrar o usuário. Por favor volte mais tarde.',  // MSG012
    FALHA_LOGIN: 'Houve uma falha inesperada ao tentar acessar o sistema. Por favor volte mais tarde.',    // MSG013
}

/* Mesma ordem do checklist da tela. Letra e dígito seguem o Java (Character.isUpperCase/isDigit),
   que aceita Unicode — por isso \p{Lu} e \p{Nd} em vez de [A-Z] e \d. */
export const REQUISITOS_SENHA = [
    { id: 'tamanho', rotulo: 'Mínimo de 8 caracteres', erro: MSG.SENHA_TAMANHO, atende: s => s.length >= 8 },
    { id: 'maiuscula', rotulo: 'Mínimo de uma letra maiúscula', erro: MSG.SENHA_MAIUSCULA, atende: s => /\p{Lu}/u.test(s) },
    { id: 'numero', rotulo: 'Mínimo de número', erro: MSG.SENHA_NUMERO, atende: s => /\p{Nd}/u.test(s) },
    { id: 'especial', rotulo: 'Mínimo de um caractere especial (ex.: ! @ # $ %)', erro: MSG.SENHA_ESPECIAL, atende: s => temEspecialAceito(s) },
]

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* Campos do formulário: name, email, password. Devolve só os campos com problema:
   { name: ['...'], email: ['...'], password: ['...', '...'] } */
export function validarCadastro({ name = '', email = '', password = '' }) {
    const erros = {}
    if (name.trim() === '') erros.name = [MSG.NOME_OBRIGATORIO]

    if (email.trim() === '') erros.email = [MSG.EMAIL_OBRIGATORIO]
    else if (!EMAIL_VALIDO.test(email.trim())) erros.email = [MSG.EMAIL_INVALIDO]

    if (password.trim() === '') erros.password = [MSG.SENHA_OBRIGATORIA]
    else {
        const faltando = REQUISITOS_SENHA.filter(r => !r.atende(password)).map(r => r.erro)
        if (faltando.length > 0) erros.password = faltando
    }
    return erros
}

/* Nome do campo no back → nome do campo no formulário. */
const CAMPO_DO_BACK = { nome: 'name', email: 'email', senha: 'password' }

function errosDeCamposDoBack(err) {
    const bruto = err?.status === 400 ? err.body?.erros : null
    if (!bruto || typeof bruto !== 'object') return {}
    const campos = {}
    Object.entries(bruto).forEach(([campoBack, mensagens]) => {
        const campo = CAMPO_DO_BACK[campoBack]
        const seguras = [...new Set([mensagens].flat().filter(ehMensagemSegura).map(m => m.trim()))]
        if (campo && seguras.length > 0) campos[campo] = seguras
    })
    return campos
}

/* Traduz o erro do POST /auth/cadastro no que a tela precisa fazer.
     tipo 'campos'       → marcar `campos` em vermelho
     tipo 'duplicado'    → toast com `mensagem` (e e-mail em vermelho, se for o MSG002)
     tipo 'indisponivel' → falha de servidor/banco (MSG012), sem detalhe técnico
     tipo 'outro'        → `mensagem` já padronizada (TK001), inclusive falta de conexão */
export function interpretarErroCadastro(err) {
    if (ehErroDeConexao(err)) return { tipo: 'outro', mensagem: getErrorMessage(err) }
    if (err?.status === 409) {
        const mensagem = mensagemSeguraDoBack(err) ?? MSG.EMAIL_DUPLICADO
        const campos = mensagem.replace(/\.$/, '') === MSG.EMAIL_DUPLICADO ? { email: [MSG.EMAIL_DUPLICADO] } : {}
        return { tipo: 'duplicado', mensagem: mensagem.replace(/\.$/, ''), campos }
    }
    if (err?.status >= 500) return { tipo: 'indisponivel', mensagem: MSG.FALHA_CADASTRO }
    const campos = errosDeCamposDoBack(err)
    if (Object.keys(campos).length > 0) return { tipo: 'campos', campos }
    return { tipo: 'outro', mensagem: getErrorMessage(err) }
}