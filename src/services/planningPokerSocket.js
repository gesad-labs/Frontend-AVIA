import { createStompClient } from './stompClient'

// Mantido por compatibilidade: BacklogPage e PlanningPokerPage importam createPokerClient.
export function createPokerClient(opcoes) {
  return createStompClient(opcoes)
}