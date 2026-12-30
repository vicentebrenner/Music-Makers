const desenhos = [
  <g key="0"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="33" /><circle cx="50" cy="50" r="22" /><circle cx="50" cy="50" r="11" /></g>,
  <g key="1"><path d="M-5 78L30 34l22 26 20-34 40 60" /><path d="M-5 96L30 52l22 26 20-34 40 60" /><path d="M-5 60L30 16l22 26 20-34 40 60" /></g>,
  <path key="2" d="M10 100V44M24 100V20M38 100V56M52 100V10M66 100V38M80 100V62M94 100V28" />,
  <path key="3" d="M-10 30L70 110M-10 5L95 110M10-5l100 100M35-5l75 75M60-5l50 50" />,
  <path key="4" d="M0 100A100 100 0 0 1 100 0M0 78A78 78 0 0 1 78 0M0 56A56 56 0 0 1 56 0M0 34A34 34 0 0 1 34 0" />,
]
const tons = [100, 70, 45, 85, 57]

// A capa do disco vem do Deezer, que também é quem faz a busca. Sem ela, um desenho na cor da banda, sempre o mesmo para cada música
export function Capa({ capa, nome, className = 'size-16' }: { capa: string | null; nome: string; className?: string }) {
  if (capa) return <img src={`https://cdn-images.dzcdn.net/images/cover/${capa}/250x250-000000-80-0-0.jpg`} alt="" loading="lazy" width={250} height={250} className={`shrink-0 rounded-lg bg-fundo object-cover ${className}`} />
  const n = [...nome].reduce((soma, letra) => soma + letra.charCodeAt(0), 0)
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`shrink-0 rounded-lg ${className}`}>
      <rect width="100" height="100" style={{ fill: `color-mix(in srgb, var(--cor) ${tons[n % 7 % 5]}%, #0b0c0f)` }} />
      <g fill="none" stroke="var(--brilho)" strokeWidth="5">{desenhos[n % 5]}</g>
    </svg>
  )
}
