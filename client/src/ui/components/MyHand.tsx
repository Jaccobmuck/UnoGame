import React from 'react'
import type { Card, RoomStatePublic } from '../../types'
import { UnoCard } from './UnoCard'

export function MyHand(props: {
  cards: Card[]
  room: RoomStatePublic
  isMyTurn: boolean
  isPlayable: (c: Card, room: RoomStatePublic) => boolean
  onPlay: (c: Card) => void
  cardLabel: (c: Card) => string
  handCardRefs?: React.MutableRefObject<Map<string, HTMLButtonElement | null>>
}) {
  const n = props.cards.length

  return (
    <div className="myHandWrap">
      <div className="myHand">
        {props.cards.map((c, idx) => {
          const playable = props.room.gameStarted && props.isMyTurn && props.isPlayable(c, props.room)
          const t = handTransform(idx, n)

          return (
            <div key={c.id} className="handSlot" style={{ transform: t }}>
              <UnoCard
                innerRef={(el) => {
                  if (!props.handCardRefs) return
                  props.handCardRefs.current.set(c.id, el)
                }}
                card={c}
                face="faceUp"
                currentColor={props.room.currentColor}
                label={props.cardLabel(c)}
                playable={playable}
                disabled={!playable}
                onClick={() => props.onPlay(c)}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function handTransform(index: number, total: number) {
  if (total <= 1) return 'translateX(0px) rotate(0deg)'

  // Fan cards with overlap and slight rotation
  const maxSpreadAngle = 28 // degrees total spread
  const cardWidth = 34 // horizontal offset per card
  const center = (total - 1) / 2
  const rel = index - center
  const rot = (rel / center) * (maxSpreadAngle / 2)
  const x = rel * cardWidth
  const y = Math.abs(rel) * 2 // slight vertical fanning
  return `translateX(${x}px) translateY(${y}px) rotate(${rot}deg)`
}
