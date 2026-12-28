import '@fontsource-variable/figtree/wght.css'
import '../index.css'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { usaApi } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { EmPe } from '../componentes/EmPe'
import { Falhou } from '../componentes/Falhou'
import { Preferencias } from '../preferencias/Preferencias'
import { Admin } from './Admin'

// O endereço secreto não aparece no código: é o da própria página. Por isso os erros daqui também não vão para o registro de erros
usaApi(`${location.pathname}/api`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={memoria}>
      <Preferencias>
        <Admin />
        <Falhou />
        <EmPe />
      </Preferencias>
    </QueryClientProvider>
  </StrictMode>,
)
