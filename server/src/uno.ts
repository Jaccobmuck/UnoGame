import crypto from 'node:crypto'
import type { Card, CardColor } from './types.js'

function id(): string {
  return crypto.randomBytes(8).toString('hex')
}

export function createDeck(): Card[] {
  const colors: Exclude<CardColor, 'W'>[] = ['R', 'G', 'B', 'Y']
  const deck: Card[] = []

  for (const c of colors) {
    deck.push({ id: id(), color: c, kind: 'number', value: 0 })
    for (let n = 1; n <= 9; n++) {
      deck.push({ id: id(), color: c, kind: 'number', value: n })
      deck.push({ id: id(), color: c, kind: 'number', value: n })
    }
    for (let i = 0; i < 2; i++) {
      deck.push({ id: id(), color: c, kind: 'action', value: 'skip' })
      deck.push({ id: id(), color: c, kind: 'action', value: 'reverse' })
      deck.push({ id: id(), color: c, kind: 'action', value: 'draw2' })
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: id(), color: 'W', kind: 'wild', value: 'wild' })
    deck.push({ id: id(), color: 'W', kind: 'wild', value: 'wild4' })
  }

  return deck
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function isColorCard(card: Card): card is Card & { color: Exclude<CardColor, 'W'> } {
  return card.color !== 'W'
}

export function canPlayOnTop(params: {
  card: Card
  top: Card
  currentColor: Exclude<CardColor, 'W'>
  pendingDrawCount: number
  playerHand: Card[]
}): { ok: true } | { ok: false; reason: string } {
  const { card, top, currentColor, pendingDrawCount, playerHand } = params

  if (pendingDrawCount > 0) {
    const isDraw2 = card.kind === 'action' && card.value === 'draw2'
    const isWild4 = card.kind === 'wild' && card.value === 'wild4'
    if (!isDraw2 && !isWild4) {
      return { ok: false, reason: 'You must respond to the draw penalty (play Draw Two / Wild Draw Four) or draw the full amount.' }
    }
  }

  if (card.kind === 'wild') {
    if (card.value === 'wild4') {
      const hasMatchingColor = playerHand.some((c) => c.color === currentColor)
      if (hasMatchingColor) {
        return { ok: false, reason: 'Wild Draw Four is only legal if you have no card matching the current color.' }
      }
    }
    return { ok: true }
  }

  if (card.color === currentColor) return { ok: true }

  if (top.kind === 'number' && card.kind === 'number' && top.value === card.value) return { ok: true }

  if (top.kind === 'action' && card.kind === 'action' && top.value === card.value) return { ok: true }

  return { ok: false, reason: 'Card does not match color, number, or action.' }
}

export function nextTurnIndex(playerCount: number, turnIndex: number, direction: 1 | -1, steps: number): number {
  let idx = turnIndex
  for (let i = 0; i < steps; i++) {
    idx = (idx + direction + playerCount) % playerCount
  }
  return idx
}
