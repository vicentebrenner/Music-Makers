import { Link, type LinkProps } from 'react-router'
import { estiloBotao } from './estilos'

export function BotaoLink({ className = '', ...props }: LinkProps) {
  return <Link {...props} className={`${estiloBotao} ${className}`} />
}
