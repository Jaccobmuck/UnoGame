import React from 'react'

export function PlayerSeat(props: {
  name: string
  cardCount: number
  connected: boolean
  isCurrentTurn: boolean
  isSelf: boolean
}) {
  return (
    <div className={['playerSeat', props.isCurrentTurn ? 'isTurn' : '', !props.connected ? 'isDisconnected' : '', props.isSelf ? 'isSelf' : '']
      .filter(Boolean)
      .join(' ')}>
      <div className="playerNameRow">
        <div className="playerName">{props.name}</div>
        {!props.connected ? <div className="playerStatus">offline</div> : null}
      </div>

      <div className="playerCards">
        <div className="playerCardBack a" />
        <div className="playerCardBack b" />
        <div className="playerCardBack c" />
        <div className="playerCount">{props.cardCount}</div>
      </div>
    </div>
  )
}
