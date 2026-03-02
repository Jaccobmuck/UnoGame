import React from 'react'

export function GameLayout(props: {
  hud: React.ReactNode
  table: React.ReactNode
  hand: React.ReactNode
}) {
  return (
    <div className="gameRoot">
      <div className="gameBg" />
      <div className="gameHud">{props.hud}</div>
      <div className="gameCenter">{props.table}</div>
      <div className="gameHand">{props.hand}</div>
    </div>
  )
}
