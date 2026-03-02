# Multiplayer UNO (WebSocket, React + TS, Node + TS)

This is a full end-to-end multiplayer UNO clone:

- **Server**: Node.js + TypeScript + WebSockets (`ws`), authoritative game state
- **Client**: React + TypeScript (Vite)
- **Rooms**: create/join by code
- **Reconnect**: refresh/disconnect and rejoin with a reconnect token (stored in localStorage)

## Install

From repo root:

1. `npm install`

## Run (two terminals)

1. Server: `npm run dev -w server`
2. Client: `npm run dev -w client`

Client runs on `http://localhost:5173`

Server runs on `ws://0.0.0.0:8080` (LAN-accessible).

## Playing on the same Wi-Fi (LAN)

1. Find the host machine LAN IP:

- Windows: run `ipconfig` and look for `IPv4 Address`

2. On another device on the same Wi-Fi, open the client URL (you can run the client on the host and just share the URL if accessible), and set:

- Server URL: `ws://<HOST_LAN_IP>:8080`

If the other device cannot connect:

- Ensure both devices are on the same Wi-Fi network
- Check Windows Firewall (allow Node to accept inbound connections)
- Ensure port `8080` is not blocked by your network

## UNO rules implemented (server-authoritative)

- Standard deck composition
- Deal 7 cards
- **Starting discard**:
  - If the first discard is **Wild Draw Four**, it is shuffled back and a new discard is drawn.
  - If it is a **Wild**, server randomly selects the starting color.
  - If it is an **Action card**, the effect applies immediately to the first player.
- Turn order + direction changes
- Skip / Reverse / Draw Two
- Wild / Wild Draw Four requires choosing a color in UI
- **Wild Draw Four legality** enforced server-side: only allowed if you have no card matching the current color
- **Draw stacking** (documented ruleset):
  - If there is a pending draw (`+2/+4`), the current player may only play `Draw Two` or `Wild Draw Four` to stack, otherwise they must draw the full pending amount and lose their turn.
- Draw rule:
  - If no pending draw, draw 1. If it’s playable, you may play it immediately (client highlights it; you can click it). Otherwise turn advances.
- UNO call:
  - When you reach 1 card, you must click **UNO**.
  - If you fail and another player clicks **Catch UNO** before the next player’s turn progresses, you draw +2.
- Win: first player to 0 cards wins; server broadcasts `GAME_OVER`

## Notes on disconnects

- Disconnecting marks a player as disconnected but the game continues.
- Reconnect restores the same player identity/hand using the reconnect token.
