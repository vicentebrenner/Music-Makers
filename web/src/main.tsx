import '@fontsource-variable/figtree/wght.css'
import '@fontsource/yellowtail/latin-400.css'
import './index.css'
import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration } from 'react-router'
import { memoria } from './api/useBusca'
import { Canonica } from './componentes/Canonica'
import { EmPe } from './componentes/EmPe'
import { Falhou } from './componentes/Falhou'
import { NaoEncontrada } from './componentes/NaoEncontrada'
import { Quebrou } from './componentes/Quebrou'
import { VoltarFecha } from './componentes/VoltarFecha'
import { Cadastro } from './conta/Cadastro'
import { Entrar } from './conta/Entrar'
import { pareceLogado } from './conta/contexto'
import { registraErro, vigiaErros } from './erros'
import { Esqueci, Redefinir, Verificar } from './conta/Links'
import { Sessao, SoComConta, SoSemConta } from './conta/Sessao'
import { Inicio } from './inicio/Inicio'
import { Preferencias } from './preferencias/Preferencias'
import { PaginaBanda } from './publico/PaginaBanda'
import { PaginaConvite } from './publico/PaginaConvite'
import { PaginaMusico } from './publico/PaginaMusico'
import { VagaCompartilhada } from './publico/PaginaVaga'
import { Privacidade } from './privacidade/Privacidade'
import { PedeAceite } from './termos/Aceite'
import { Termos } from './termos/Termos'
import { Sobre } from './sobre/Sobre'

const telas = () => import('./painel/telas')
// Quem já entrou neste aparelho vai precisar delas: começa a baixar antes de a página pedir
if (pareceLogado()) telas().catch(() => {})
const tela = (nome: keyof Awaited<ReturnType<typeof telas>>) => lazy(() => telas().then((todas) => ({ default: todas[nome] })))
const Agenda = tela('Agenda')
const Banda = tela('Banda')
const Caixa = tela('Caixa')
const Configuracoes = tela('Configuracoes')
const Historico = tela('Historico')
const MeuPerfil = tela('MeuPerfil')
const MolduraPainel = tela('MolduraPainel')
const Negociacoes = tela('Negociacoes')
const PaginaVaga = tela('PaginaVaga')
const PrimeiroAcesso = tela('PrimeiroAcesso')
const Repertorio = tela('Repertorio')
const Resumo = tela('Resumo')
const Show = tela('Show')
const Vagas = tela('Vagas')

const rotas = createBrowserRouter([
  {
    element: (
      <Preferencias>
        <Sessao>
          <PedeAceite><Outlet /></PedeAceite>
          <ScrollRestoration />
          <Falhou />
          <EmPe />
          <VoltarFecha />
          <Canonica />
        </Sessao>
      </Preferencias>
    ),
    children: [
      {
        errorElement: <Quebrou />,
        children: [
          { path: '/', element: <Inicio /> },
          { path: '/sobre', element: <Sobre /> },
          { path: '/privacidade', element: <Privacidade /> },
          { path: '/termos', element: <Termos /> },
          { path: '/m/:username', element: <PaginaMusico /> },
          { path: '/b/:endereco', element: <PaginaBanda /> },
          { path: '/v/:id', element: <VagaCompartilhada /> },
          { path: '/c/:token', element: <PaginaConvite /> },
          { path: '/verificar', element: <Verificar /> },
          { path: '/redefinir', element: <Redefinir /> },
          {
            element: <SoSemConta />,
            children: [
              { path: '/entrar', element: <Entrar /> },
              { path: '/cadastro', element: <Cadastro /> },
              { path: '/esqueci', element: <Esqueci /> },
            ],
          },
          {
            element: <SoComConta />,
            children: [
              { path: '/comeco', element: <PrimeiroAcesso /> },
              {
                element: <MolduraPainel />,
                children: [
                  { path: '/painel', element: <Resumo /> },
                  { path: '/agenda', element: <Agenda /> },
                  { path: '/agenda/:id', element: <Show /> },
                  { path: '/repertorio', element: <Repertorio /> },
                  { path: '/caixa', element: <Caixa /> },
                  { path: '/negociacoes', element: <Negociacoes /> },
                  { path: '/banda', element: <Banda /> },
                  { path: '/historico', element: <Historico /> },
                  { path: '/membros', element: <Navigate to="/banda" replace /> },
                  { path: '/vagas', element: <Vagas /> },
                  { path: '/vagas/:id', element: <PaginaVaga /> },
                  { path: '/perfil', element: <MeuPerfil /> },
                  { path: '/configuracoes', element: <Configuracoes /> },
                ],
              },
            ],
          },
          { path: '*', element: <NaoEncontrada /> },
        ],
      },
    ],
  },
])

// Saiu versão nova com a página aberta, e o arquivo antigo sumiu: recarrega, no máximo uma vez por minuto
addEventListener('vite:preloadError', () => {
  if (Date.now() - Number(sessionStorage.getItem('recarregou')) < 60_000) return
  sessionStorage.setItem('recarregou', String(Date.now()))
  location.reload()
})

// Na primeira visita, o service worker chega depois dos arquivos: guarda agora, para o app abrir se a internet cair em seguida
async function guardaPrimeira() {
  const abertos = performance.getEntriesByType('resource').map(({ name }) => name).filter((url) => url.startsWith(`${location.origin}/assets/`))
  await (await caches.open('site')).addAll(['/', '/preferencias.js', ...new Set(abertos)])
}

if (import.meta.env.PROD) {
  vigiaErros()
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
    if (!navigator.serviceWorker.controller) void navigator.serviceWorker.ready.then(guardaPrimeira).catch(() => {})
  }
}

createRoot(document.getElementById('root')!, { onUncaughtError: registraErro, onCaughtError: registraErro }).render(
  <StrictMode>
    <QueryClientProvider client={memoria}>
      <RouterProvider router={rotas} />
    </QueryClientProvider>
  </StrictMode>,
)
