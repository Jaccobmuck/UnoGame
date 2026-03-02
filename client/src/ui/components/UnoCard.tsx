import React from 'react'
import type { Card } from '../../types'

export type UnoCardFace = 'faceUp' | 'back'

export function UnoCard(props: {
  card?: Card
  face: UnoCardFace
  currentColor?: 'R' | 'G' | 'B' | 'Y'
  label?: string
  playable?: boolean
  disabled?: boolean
  onClick?: () => void
  className?: string
  style?: React.CSSProperties
  innerRef?: React.Ref<HTMLButtonElement>
}) {
  const { face, playable, disabled, onClick, className, style, innerRef } = props

  const cls = ['unoCard2', face === 'back' ? 'unoCard2Back' : 'unoCard2Face', playable ? 'isPlayable' : '', className || '']
    .filter(Boolean)
    .join(' ')

  const img = svgDataUri(
    face === 'back'
      ? cardBackSvg()
      : cardFaceSvg({ card: props.card, label: props.label, currentColor: props.currentColor })
  )

  if (face === 'back') {
    return (
      <button ref={innerRef} className={cls} style={style} disabled={disabled} onClick={onClick}>
        <img className="unoCardImg" src={img} alt="UNO card back" draggable={false} />
      </button>
    )
  }

  const card = props.card
  const label = props.label ?? ''

  const color = card?.color
  const effectiveColor = color === 'W' ? props.currentColor : color

  const colorClass = effectiveColor ? `c${effectiveColor}` : ''
  const kindClass = card?.kind === 'wild' ? 'isWild' : ''

  return (
    <button ref={innerRef} className={[cls, colorClass, kindClass].filter(Boolean).join(' ')} style={style} disabled={disabled} onClick={onClick}>
      <img className="unoCardImg" src={img} alt={label ? `UNO card ${label}` : 'UNO card'} draggable={false} />
    </button>
  )
}

function svgDataUri(svg: string) {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
  return `data:image/svg+xml;charset=utf-8,${encoded}`
}

function cardBackSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="360" height="504" viewBox="0 0 360 504">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c62828"/>
      <stop offset="1" stop-color="#130816"/>
    </linearGradient>
    <radialGradient id="shine" cx="30%" cy="20%" r="70%">
      <stop offset="0" stop-color="rgba(255,255,255,0.40)"/>
      <stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
  </defs>
  <rect x="10" y="10" width="340" height="484" rx="46" fill="url(#bg)" stroke="rgba(255,255,255,0.85)" stroke-width="10"/>
  <rect x="30" y="30" width="300" height="444" rx="36" fill="rgba(0,0,0,0.18)"/>
  <ellipse cx="180" cy="252" rx="220" ry="140" fill="rgba(0,0,0,0.35)" transform="rotate(-18 180 252)"/>
  <text x="180" y="290" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" font-size="120" font-weight="900" fill="#ffffff" transform="rotate(-12 180 252)" style="paint-order:stroke;stroke:rgba(0,0,0,0.35);stroke-width:10">UNO</text>
  <rect x="10" y="10" width="340" height="484" rx="46" fill="url(#shine)"/>
</svg>`
}

function cardFaceSvg(input: { card?: Card; label?: string; currentColor?: 'R' | 'G' | 'B' | 'Y' }) {
  const label = input.label ?? ''

  const card = input.card
  const effectiveColor = card?.color === 'W' ? input.currentColor : card?.color

  const bg =
    effectiveColor === 'R'
      ? ['#ff3c3c', '#7a1414']
      : effectiveColor === 'G'
        ? ['#2bff8b', '#0a5a28']
        : effectiveColor === 'B'
          ? ['#3aa1ff', '#0b2f6b']
          : effectiveColor === 'Y'
            ? ['#ffd84a', '#8a5a0c']
            : ['#1a1d2e', '#070812']

  const isWild = card?.color === 'W'

  const centerText = label

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="360" height="504" viewBox="0 0 360 504">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${bg[0]}"/>
      <stop offset="1" stop-color="${bg[1]}"/>
    </linearGradient>
    <radialGradient id="shine" cx="30%" cy="20%" r="70%">
      <stop offset="0" stop-color="rgba(255,255,255,0.40)"/>
      <stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
    <linearGradient id="wild" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ff3c3c"/>
      <stop offset="0.33" stop-color="#ffd84a"/>
      <stop offset="0.66" stop-color="#2bff8b"/>
      <stop offset="1" stop-color="#3aa1ff"/>
    </linearGradient>
  </defs>

  <rect x="10" y="10" width="340" height="484" rx="46" fill="rgba(0,0,0,0.20)"/>
  <rect x="18" y="18" width="324" height="468" rx="44" fill="url(#bg)" stroke="rgba(255,255,255,0.88)" stroke-width="8"/>

  <g opacity="${isWild ? 0.55 : 0.18}">
    <ellipse cx="180" cy="252" rx="232" ry="150" fill="rgba(255,255,255,1)" transform="rotate(-18 180 252)"/>
  </g>

  ${isWild ? `<rect x="54" y="124" width="252" height="256" rx="30" fill="url(#wild)" opacity="0.35"/>` : ''}

  <text x="56" y="86" text-anchor="start" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" font-size="42" font-weight="900" fill="#ffffff" style="paint-order:stroke;stroke:rgba(0,0,0,0.35);stroke-width:8">${escapeXml(centerText)}</text>

  <text x="180" y="302" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" font-size="160" font-weight="900" fill="#ffffff" style="paint-order:stroke;stroke:rgba(0,0,0,0.40);stroke-width:14">${escapeXml(centerText)}</text>

  <text x="304" y="456" text-anchor="end" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial" font-size="42" font-weight="900" fill="#ffffff" transform="rotate(180 304 456)" style="paint-order:stroke;stroke:rgba(0,0,0,0.35);stroke-width:8">${escapeXml(centerText)}</text>
  <rect x="18" y="18" width="324" height="468" rx="44" fill="url(#shine)"/>
</svg>`
}

function escapeXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}
