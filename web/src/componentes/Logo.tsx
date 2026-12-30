import { Link } from 'react-router'

export function Simbolo({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="512" height="512" rx="104" fill="var(--destaque)" />
      <g transform="translate(256 256) scale(1.12) translate(-256 -260)" fill="#fff">
        <path d="M180 346V140L286 236L392 140V346" fill="none" stroke="#fff" strokeWidth="46" strokeLinejoin="round" />
        <ellipse cx="149" cy="360" rx="56" ry="42" transform="rotate(-20 149 360)" />
        <ellipse cx="361" cy="360" rx="56" ry="42" transform="rotate(-20 361 360)" />
      </g>
    </svg>
  )
}

export function Logo({ soSimbolo = '', className = '' }: { soSimbolo?: string; className?: string }) {
  return (
    <Link className={`flex min-h-11 items-center gap-2.5 text-[1.375rem] font-extrabold tracking-tight whitespace-nowrap ${className}`} to="/" aria-label="Music Makers">
      <Simbolo />
      <span className={soSimbolo}>Music Makers</span>
    </Link>
  )
}
