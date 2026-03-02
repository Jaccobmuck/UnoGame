import React from 'react'
import type { Card, RoomStatePublic } from '../types'
import { ToastProvider, useToast } from './toast'
import { useUnoWebSocket } from './ws'
import { GameLayout } from './components/GameLayout'
import { UnoTable } from './components/UnoTable'
import { PlayerRing } from './components/PlayerRing'
import { MyHand } from './components/MyHand'
import { UnoCard } from './components/UnoCard'

type Persisted = {
  serverUrl: string
  name: string
  roomCode?: string
  reconnectToken?: string
}

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem('uno.persist')
    if (!raw) return { serverUrl: 'ws://cs-26:8080', name: '' }
    return { serverUrl: 'ws://cs-26:8080', name: '', ...JSON.parse(raw) }
  } catch {
    return { serverUrl: 'ws://cs-26:8080', name: '' }
  }
}

function savePersisted(p: Persisted) {
  localStorage.setItem('uno.persist', JSON.stringify(p))
}

function colorName(c: 'R' | 'G' | 'B' | 'Y') {
  return c === 'R' ? 'Red' : c === 'G' ? 'Green' : c === 'B' ? 'Blue' : 'Yellow'
}

function cardLabel(card: Card) {
  if (card.kind === 'number') return String(card.value)
  if (card.kind === 'action') return String(card.value).toUpperCase()
  return card.value === 'wild4' ? 'WILD+4' : 'WILD'
}

function cardBg(card: Card, currentColor: 'R' | 'G' | 'B' | 'Y') {
  const c = card.color === 'W' ? currentColor : card.color
  const map: Record<'R' | 'G' | 'B' | 'Y', string> = {
    R: 'linear-gradient(180deg, rgba(255,60,60,0.9), rgba(120,20,20,0.9))',
    G: 'linear-gradient(180deg, rgba(70,255,140,0.9), rgba(10,90,40,0.9))',
    B: 'linear-gradient(180deg, rgba(70,160,255,0.9), rgba(10,40,100,0.9))',
    Y: 'linear-gradient(180deg, rgba(255,220,70,0.95), rgba(120,80,10,0.9))'
  }
  return map[c]
}

function isPlayable(card: Card, room: RoomStatePublic): boolean {
  const top = room.topDiscardCard
  const currentColor = room.currentColor

  if (room.pendingDrawCount > 0) {
    const isDraw2 = card.kind === 'action' && card.value === 'draw2'
    const isWild4 = card.kind === 'wild' && card.value === 'wild4'
    return isDraw2 || isWild4
  }

  if (card.kind === 'wild') return true
  if (card.color === currentColor) return true
  if (top.kind === 'number' && card.kind === 'number' && top.value === card.value) return true
  if (top.kind === 'action' && card.kind === 'action' && top.value === card.value) return true
  return false
}

function InnerApp() {
  const { push } = useToast()
  const persisted = React.useMemo(loadPersisted, [])

  const [serverUrl, setServerUrl] = React.useState(persisted.serverUrl)
  const [name, setName] = React.useState(persisted.name)
  const [roomCodeInput, setRoomCodeInput] = React.useState(persisted.roomCode ?? '')
  const [forceLobby, setForceLobby] = React.useState(false)

  const { state, send } = useUnoWebSocket(serverUrl, push)

  React.useEffect(() => {
    savePersisted({ serverUrl, name, roomCode: roomCodeInput, reconnectToken: state.reconnectToken })
  }, [serverUrl, name, roomCodeInput, state.reconnectToken])

  // Auto reconnect if possible
  React.useEffect(() => {
    if (!state.connected) return
    if (state.room) return
    if (!persisted.roomCode || !persisted.reconnectToken) return
    send({ type: 'RECONNECT', payload: { roomCode: persisted.roomCode, reconnectToken: persisted.reconnectToken } })
  }, [state.connected, state.room, persisted.roomCode, persisted.reconnectToken, send])

  const room = state.room

  const [wildModal, setWildModal] = React.useState<{ cardId: string } | null>(null)

  const roomCodeForLeave = room?.code ?? ''
  const leaveRoom = React.useCallback(() => {
    setWildModal(null)
    setForceLobby(true)
    setRoomCodeInput('')
    savePersisted({ serverUrl, name, roomCode: undefined, reconnectToken: undefined })
    send({ type: 'LEAVE_ROOM', payload: { roomCode: roomCodeForLeave } })
    push('Left room')
  }, [name, push, roomCodeForLeave, send, serverUrl])

  React.useEffect(() => {
    if (!state.room) setForceLobby(false)
  }, [state.room])

  const discardRef = React.useRef<HTMLDivElement | null>(null)
  const handCardRefs = React.useRef<Map<string, HTMLButtonElement | null>>(new Map())

  const animatePlayToDiscard = React.useCallback((cardId: string) => {
    const src = handCardRefs.current.get(cardId)
    const dstWrap = discardRef.current
    if (!src || !dstWrap) return

    const dstCard = dstWrap.querySelector('button') as HTMLButtonElement | null
    if (!dstCard) return

    const a = src.getBoundingClientRect()
    const b = dstCard.getBoundingClientRect()

    const clone = src.cloneNode(true) as HTMLButtonElement
    clone.classList.add('playClone')
    clone.disabled = true

    clone.style.position = 'fixed'
    clone.style.left = `${a.left}px`
    clone.style.top = `${a.top}px`
    clone.style.width = `${a.width}px`
    clone.style.height = `${a.height}px`
    clone.style.margin = '0'
    clone.style.transform = 'none'
    clone.style.zIndex = '200'

    document.body.appendChild(clone)

    const dx = b.left + b.width / 2 - (a.left + a.width / 2)
    const dy = b.top + b.height / 2 - (a.top + a.height / 2)

    requestAnimationFrame(() => {
      clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.86) rotate(-6deg)`
      clone.style.opacity = '0.2'
    })

    window.setTimeout(() => {
      clone.remove()
    }, 360)
  }, [])

  if (!room || forceLobby) {
    return (
      <div className="container">
        <div className="card col" style={{ gap: 12 }}>
          <div className="h1">UNO Multiplayer</div>
          <div className="small">WebSocket status: {state.connected ? 'connected' : 'disconnected'}</div>

          <div className="row">
            <div className="col" style={{ flex: 1, minWidth: 240 }}>
              <div className="small">Server WebSocket URL</div>
              <input value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="ws://localhost:8080" />
            </div>
            <div className="col" style={{ flex: 1, minWidth: 240 }}>
              <div className="small">Your name</div>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </div>
          </div>

          <div className="row">
            <button
              disabled={!state.connected || !name.trim()}
              onClick={() => {
                setForceLobby(false)
                send({ type: 'CREATE_ROOM', payload: { name: name.trim() } })
              }}
            >
              Create room
            </button>

            <div className="col" style={{ minWidth: 200 }}>
              <input value={roomCodeInput} onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())} placeholder="Room code" />
            </div>

            <button
              disabled={!state.connected || !name.trim() || roomCodeInput.trim().length < 4}
              onClick={() => {
                setForceLobby(false)
                send({ type: 'JOIN_ROOM', payload: { roomCode: roomCodeInput.trim(), name: name.trim() } })
              }}
            >
              Join room
            </button>
          </div>

          <div className="small">
            Tip: You can join from another device on same Wi-Fi using ws://&lt;host-lan-ip&gt;:8080
          </div>
        </div>
      </div>
    )
  }

  const me = room.players.find((p) => p.id === state.playerId)
  const isMyTurn = room.currentTurnPlayerId === state.playerId
  const isHost = room.hostPlayerId === state.playerId

  const eligibleUnoCall = state.hand.length === 1 && !room.players.find((p) => p.id === state.playerId)?.connected ? false : state.hand.length === 1

  const canCatchTargets = room.unoWindowPlayerId && room.unoWindowPlayerId !== state.playerId

  const invite = `${serverUrl} | room ${room.code}`
  const roomCode = room.code

  const ringPlayers = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    connected: p.connected,
    cardCount: p.handCount,
    isSelf: p.id === state.playerId,
    isCurrentTurn: p.id === room.currentTurnPlayerId
  }))

  return (
    <>
      <GameLayout
        hud={
        <div className="hudPanel">
          <div className="hudTop">
            <div className="hudTitle">Room {room.code}</div>
            <div className={['hudWs', state.connected ? 'ok' : 'bad'].join(' ')}>{state.connected ? 'WS connected' : 'WS disconnected'}</div>
          </div>

          <div className="hudBadges">
            <div className="badge">Turn: {room.players.find((p) => p.id === room.currentTurnPlayerId)?.name ?? '—'}</div>
            <div className="badge">Direction: {room.direction === 1 ? 'Clockwise' : 'Counter'}</div>
            <div className="badge">Color: {colorName(room.currentColor)}</div>
          </div>

          <div className="hudInvite">
            <div className="small">Invite: {invite}</div>
            <button className="hudButton" onClick={() => navigator.clipboard.writeText(invite).then(() => push('Invite copied'))}>
              Copy
            </button>
          </div>

          <div className="hudActions">
            {!room.gameStarted && isHost ? (
              <button className="hudButton" onClick={() => send({ type: 'START_GAME', payload: { roomCode } })}>
                Start
              </button>
            ) : (
              <button className={['hudButton', isMyTurn ? 'isMyTurn' : ''].filter(Boolean).join(' ')} disabled>
                {room.gameStarted ? (isMyTurn ? 'Your turn' : 'Waiting') : 'Waiting for host'}
              </button>
            )}

            <button
              className="hudButton"
              disabled={!room.gameStarted || !isMyTurn}
              onClick={() => send({ type: 'DRAW_CARD', payload: { roomCode } })}
            >
              Draw
            </button>

            <button
              className="hudButton"
              disabled={!room.gameStarted || state.hand.length !== 1}
              onClick={() => send({ type: 'CALL_UNO', payload: { roomCode } })}
            >
              UNO
            </button>

            <button className="hudButton" onClick={leaveRoom}>
              Leave
            </button>
          </div>

          {canCatchTargets ? (
            <div className="hudCatch">
              <div className="badge">Catch UNO:</div>
              {room.players
                .filter((p) => p.id === room.unoWindowPlayerId)
                .map((p) => (
                  <button key={p.id} className="hudButton" onClick={() => send({ type: 'CATCH_UNO', payload: { roomCode, targetPlayerId: p.id } })}>
                    {p.name}
                  </button>
                ))}
            </div>
          ) : null}
        </div>
      }
      table={
        <div className="tableStage">
          <UnoTable
            topCard={room.topDiscardCard}
            currentColor={room.currentColor}
            direction={room.direction === 1 ? 'clockwise' : 'counterclockwise'}
            pendingDrawCount={room.pendingDrawCount}
            drawPileCount={undefined}
            onDraw={() => send({ type: 'DRAW_CARD', payload: { roomCode } })}
            drawDisabled={!room.gameStarted || !isMyTurn}
            discardRef={discardRef as React.RefObject<HTMLDivElement>}
          >
            <PlayerRing players={ringPlayers} />
          </UnoTable>

          {isMyTurn && room.gameStarted ? <div className="yourTurnPill">Your turn</div> : null}
        </div>
      }
      hand={
        <MyHand
          cards={state.hand}
          room={room}
          isMyTurn={isMyTurn}
          isPlayable={isPlayable}
          cardLabel={cardLabel}
          handCardRefs={handCardRefs}
          onPlay={(c) => {
            if (c.kind === 'wild') {
              setWildModal({ cardId: c.id })
              return
            }
            animatePlayToDiscard(c.id)
            send({ type: 'PLAY_CARD', payload: { roomCode, cardId: c.id } })
          }}
        />
      } />

      {wildModal
        ? (() => {
            const cardId = wildModal.cardId
            return (
              <div className="modalBackdrop" onClick={() => setWildModal(null)}>
                <div className="card modal" onClick={(e) => e.stopPropagation()}>
                  <div className="h1">Choose a color</div>
                  <div className="row" style={{ marginTop: 12 }}>
                    {(['R', 'G', 'B', 'Y'] as const).map((col) => (
                      <button
                        key={col}
                        onClick={() => {
                          animatePlayToDiscard(cardId)
                          send({
                            type: 'PLAY_CARD',
                            payload: { roomCode, cardId, chosenColor: col }
                          })
                          setWildModal(null)
                        }}
                      >
                        {colorName(col)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )
          })()
        : null}
    </>
  )
}

export function App() {
  return (
    <ToastProvider>
      <InnerApp />
    </ToastProvider>
  )
}
