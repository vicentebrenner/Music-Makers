import '@fontsource-variable/figtree/wght.css'
import '@fontsource/yellowtail/latin-400.css'
import './index.css'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration } from 'react-router'
import { Agenda } from './agenda/Agenda'
import { memoria } from './api/useBusca'
import { Banda } from './banda/Banda'
import { Historico } from './historico/Historico'
import { Caixa } from './caixa/Caixa'
import { Canonica } from './componentes/Canonica'
import { EmPe } from './componentes/EmPe'
import { Falhou } from './componentes/Falhou'
import { NaoEncontrada } from './componentes/NaoEncontrada'
import { Quebrou } from './componentes/Quebrou'
import { Cadastro } from './conta/Cadastro'
import { Entrar } from './conta/Entrar'
import { registraErro, vigiaErros } from './erros'
import { Esqueci, Redefinir, Verificar } from './conta/Links'
import { Sessao, SoComConta, SoSemConta } from './conta/Sessao'
import { Inicio } from './inicio/Inicio'
import { Configuracoes } from './painel/Configuracoes'
import { MolduraPainel } from './painel/Moldura'
import { Resumo } from './painel/Resumo'
import { MeuPerfil } from './perfil/MeuPerfil'
import { PrimeiroAcesso } from './perfil/PrimeiroAcesso'
import { Preferencias } from './preferencias/Preferencias'
import { PaginaBanda } from './publico/PaginaBanda'
import { PaginaConvite } from './publico/PaginaConvite'
import { PaginaMusico } from './publico/PaginaMusico'
import { VagaCompartilhada } from './publico/PaginaVaga'
import { Privacidade } from './privacidade/Privacidade'
import { Repertorio } from './repertorio/Repertorio'
import { Show } from './show/Show'
import { PedeAceite } from './termos/Aceite'
import { Termos } from './termos/Termos'
import { Sobre } from './sobre/Sobre'
import { PaginaVaga } from './vagas/Vaga'
import { Vagas } from './vagas/Vagas'

const rotas = createBrowserRouter([
  {
    element: (
      <Preferencias>
        <Sessao>
          <PedeAceite><Outlet /></PedeAceite>
          <ScrollRestoration />
          <Falhou />
          <EmPe />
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

if (import.meta.env.PROD) {
  vigiaErros()
  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {})
}

createRoot(document.getElementById('root')!, { onUncaughtError: registraErro, onCaughtError: registraErro }).render(
  <StrictMode>
    <QueryClientProvider client={memoria}>
      <RouterProvider router={rotas} />
    </QueryClientProvider>
  </StrictMode>,
)
