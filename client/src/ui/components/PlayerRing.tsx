import React from 'react'
import { PlayerSeat } from './PlayerSeat'

export type PlayerRingPlayer = {
  id: string
  name: string
  cardCount: number
  connected: boolean
  isSelf: boolean
  isCurrentTurn: boolean
}

export function PlayerRing(props: {
  players: PlayerRingPlayer[]
  radiusPx?: number
}) {
  const r = props.radiusPx ?? 300

  // Local player always at bottom; others distributed around remaining circle
  const self = props.players.find((p) => p.isSelf)
  const others = props.players.filter((p) => !p.isSelf)

  return (
    <div className="playerRing">
      {/* Other players distributed evenly around the top 240° arc */}
      {others.map((p, idx) => {
        const n = Math.max(1, others.length)
        // Start from left, go around top, end at right (avoid bottom)
        const startAngle = -210
        const arcSpan = 240
        const angleDeg = startAngle + (idx * arcSpan) / n
        const style: React.CSSProperties = {
          transform: `rotate(${angleDeg}deg) translateY(-${r}px) rotate(${-angleDeg}deg)`
        }
        return (
          <div key={p.id} className="playerRingSeat" style={style}>
            <PlayerSeat name={p.name} cardCount={p.cardCount} connected={p.connected} isCurrentTurn={p.isCurrentTurn} isSelf={false} />
          </div>
        )
      })}

      {/* Local player fixed at bottom */}
      {self ? (
        <div className="playerRingSeat self" style={{ transform: `rotate(180deg) translateY(-${r}px) rotate(-180deg)` }}>
          <PlayerSeat name={self.name} cardCount={self.cardCount} connected={self.connected} isCurrentTurn={self.isCurrentTurn} isSelf />
        </div>
      ) : null}
    </div>
  )
}
