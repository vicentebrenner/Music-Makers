// Desenhadas aqui porque o Windows não mostra as bandeiras de emoji
const estilo = 'h-4 w-[22px] shrink-0 rounded-[3px]'

export const Brasil = () => (
  <svg viewBox="0 0 22 16" aria-hidden="true" className={estilo}>
    <path fill="#009739" d="M0 0h22v16H0z" /><path fill="#fedd00" d="M11 2l8.5 6-8.5 6-8.5-6z" /><circle cx="11" cy="8" r="3.4" fill="#012169" />
    <path d="M7.9 7.200c2.2-.4 4.5.2 6.2 1.8" fill="none" stroke="#fff" strokeWidth=".8" />
  </svg>
)

export const EstadosUnidos = () => (
  <svg viewBox="0 0 22 16" aria-hidden="true" className={estilo}>
    <path fill="#fff" d="M0 0h22v16H0z" /><path stroke="#b31942" strokeWidth="1.23" d="M0 .6h22M0 3.080h22M0 5.540h22M0 8h22M0 10.460h22M0 12.920h22M0 15.380h22" />
    <path fill="#0a3161" d="M0 0h10v8.600H0z" /><path stroke="#fff" strokeWidth=".9" strokeDasharray=".9 1.3" d="M1.2 1.700h8M2.3 3.500h7M1.2 5.300h8M2.3 7.100h7" />
  </svg>
)
