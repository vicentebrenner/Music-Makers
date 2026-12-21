import { ErroApi } from './api/cliente'

// Falhas do site vão para o servidor, que repassa ao registro de erros. Só a mensagem, a pilha e o endereço, sem dados da pessoa.
let enviados = 0
export function registraErro(erro: unknown) {
  if (!import.meta.env.PROD || erro instanceof ErroApi || enviados >= 5) return
  enviados++
  const { message, stack } = erro instanceof Error ? erro : { message: String(erro), stack: '' }
  void fetch('/api/erros', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mensagem: message.slice(0, 500), pilha: stack?.slice(0, 4000), pagina: location.pathname.slice(0, 200) }),
  }).catch(() => {})
}

export function vigiaErros() {
  addEventListener('error', (e) => registraErro(e.error ?? e.message))
  addEventListener('unhandledrejection', (e) => registraErro(e.reason))
}
