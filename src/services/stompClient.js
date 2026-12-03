import { Client } from '@stomp/stompjs'
import { getToken, WS_URL } from './api'

/* Cliente STOMP único do app (notificações e Planning Poker).
   O token é lido a cada (re)conexão: se o usuário logar de novo, a próxima
   reconexão já usa o token novo. */
export function createStompClient({ onConnect, onDisconnect } = {}) {
  const client = new Client({
    brokerURL: WS_URL,
    reconnectDelay: 5000,
    onConnect: onConnect ?? (() => {}),
    onDisconnect: onDisconnect ?? (() => {}),
    onStompError: frame => {
      console.error('STOMP error', frame)
    },
  })
  client.beforeConnect = () => {
    client.connectHeaders = { Authorization: `Bearer ${getToken()}` }
  }
  return client
}