import { useLocation } from 'react-router'

// Para o Google, o mesmo endereço com ?algo no fim é uma página só
export function Canonica() {
  const { pathname } = useLocation()
  return <link rel="canonical" href={location.origin + pathname} />
}
