import { api } from '../api/cliente'

export const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const inscricao = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null

// Trocar a senha ou perder a sessão apaga a inscrição no servidor; quem está usando este aparelho volta a receber
export async function religaNotificacoes() {
  const atual = await inscricao().catch(() => null)
  if (atual) await api('POST', '/push', atual.toJSON()).catch(() => {})
}

// Ao sair, o aparelho para de receber as notificações dessa conta
export async function desligaNotificacoes() {
  const atual = await inscricao().catch(() => null)
  if (!atual) return
  await api('DELETE', `/push?endpoint=${encodeURIComponent(atual.endpoint)}`).catch(() => {})
  await atual.unsubscribe().catch(() => {})
}
