import React from 'react'
import type { Card } from '../../types'
import { UnoCard } from './UnoCard'

export function UnoTable(props: {
  topCard: Card
  currentColor: 'R' | 'G' | 'B' | 'Y'
  direction: 'clockwise' | 'counterclockwise'
  pendingDrawCount: number
  drawPileCount?: number
  onDraw?: () => void
  drawDisabled?: boolean
  discardRef?: React.RefObject<HTMLDivElement>
  drawRef?: React.RefObject<HTMLDivElement>
  children?: React.ReactNode
}) {
  return (
    <div className="unoTable">
      <div className="unoTableGlow" />
      <div className="unoTableRing" />

      <div className={['unoDirection', props.direction === 'counterclockwise' ? 'ccw' : 'cw'].join(' ')} aria-hidden>
        <div className="unoDirectionInner" />
      </div>

      <div className="unoPiles">
        <div className="pile" ref={props.discardRef as React.RefObject<HTMLDivElement>}>
          <div className="pileLabel">Discard</div>
          <div className="pileCard tilt">
            <UnoCard card={props.topCard} face="faceUp" currentColor={props.currentColor} label={cardLabel(props.topCard)} disabled />
          </div>
        </div>

        <div className={['pile', 'drawPile', props.drawDisabled ? 'disabled' : ''].filter(Boolean).join(' ')} ref={props.drawRef as React.RefObject<HTMLDivElement>}>
          <div className="pileLabel">Draw</div>
          <div className="pileStack" onClick={props.drawDisabled ? undefined : props.onDraw}>
            <div className="stackCard s3" />
            <div className="stackCard s2" />
            <div className="stackCard s1">
              <UnoCard face="back" disabled={props.drawDisabled} />
              <div className="drawCount">{props.drawPileCount ?? '—'}</div>
            </div>
          </div>
          {props.pendingDrawCount > 0 ? <div className="pendingDraw">+{props.pendingDrawCount}</div> : null}
        </div>
      </div>

      {props.children}
    </div>
  )
}

function cardLabel(card: Card) {
  if (card.kind === 'number') return String(card.value)
  if (card.kind === 'action') return String(card.value).toUpperCase()
  return card.value === 'wild4' ? 'WILD+4' : 'WILD'
}
