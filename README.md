<div align="center">

<img src="web/public/icone-192.png" width="88" alt="">

# Music Makers

**Agenda, financeiro, repertório e vagas da sua banda em um só app.**

[**Abrir o app**](https://musicmakers.vicentebrenner.com) · [Arquitetura](#arquitetura) · [Banco de dados](#banco-de-dados) · [Como executar](#como-executar) · [English](README.en.md)

[![Backend](https://github.com/vicentebrenner/Music-Makers/actions/workflows/backend.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/backend.yml)
[![Web](https://github.com/vicentebrenner/Music-Makers/actions/workflows/web.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/web.yml)
[![Telas](https://github.com/vicentebrenner/Music-Makers/actions/workflows/telas.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/telas.yml)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/inicio-escuro.jpg"><img src="docs/screenshots/inicio.jpg" alt="Página inicial com uma gaita em 3D"></picture>

</div>

> Para conhecer sem criar conta, clique em **Ver uma demonstração**: é uma banda fictícia, só de leitura. O servidor é gratuito e dorme fora do horário das 11h às 21h (Brasília). Nesse caso, a primeira abertura leva cerca de 1 minuto.

## O projeto

Banda pequena costuma marcar ensaio em um grupo de mensagens, guardar a letra em outro lugar e anotar o cachê em uma planilha. O Music Makers junta tudo.

Nasceu como projeto integrador do curso Técnico em Informática do Colégio Sinodal Progresso (turma TI22), feito por Vicente e Jean. Depois ganhou um site novo, um servidor revisado e publicação de verdade.

## O que faz

- **Agenda:** ensaios e shows, presença de cada um, lembretes por e-mail, feriados e link para o Google Agenda e o iPhone.
- **Repertório:** digite o nome e o app busca artista, duração e BPM. Guarda letra e cifra na própria música e arquivos para cada instrumento.
- **Show:** setlist, modo palco em tela cheia com letra e cifra, divisão do cachê, e proposta ou recibo em PDF.
- **Financeiro:** entradas e saídas com comprovante, saldo por mês, gastos por categoria e planilha.
- **Vagas:** a banda anuncia, o músico vê quanto combina e por quê, se candidata e recebe aviso de vaga nova.
- **Banda:** convite por link, e-mail ou @usuário, e permissão por módulo para cada membro.
- **Histórico:** quem criou, mudou ou excluiu cada coisa, com o antes e o depois. Só o gestor vê.
- **No aparelho:** instala como app, mostra agenda e repertório sem internet e envia notificação.
- **Para todos:** português e inglês, tema claro e escuro, exportar os dados e excluir a conta (LGPD).

| Painel | Agenda |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/painel-escuro.jpg"><img src="docs/screenshots/painel.jpg" alt="Painel"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/agenda-escuro.jpg"><img src="docs/screenshots/agenda.jpg" alt="Agenda"></picture> |
| **Repertório** | **Show e cachê** |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/repertorio-escuro.jpg"><img src="docs/screenshots/repertorio.jpg" alt="Repertório"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/show-escuro.jpg"><img src="docs/screenshots/show.jpg" alt="Show e cachê"></picture> |
| **Financeiro** | **Banda** |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/caixa-escuro.jpg"><img src="docs/screenshots/caixa.jpg" alt="Financeiro"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/banda-escuro.jpg"><img src="docs/screenshots/banda.jpg" alt="Banda"></picture> |

![No celular: painel, repertório, modo palco e financeiro](docs/screenshots/celular.jpg)

## Tecnologias

| Parte | Usa |
|---|---|
| Servidor | Java 21, Spring Boot 4, Spring Security, JPA, Flyway, Caffeine |
| Site | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Three.js, service worker |
| Dados | PostgreSQL 17 e armazenamento de arquivos compatível com S3 |
| Testes | JUnit, Testcontainers, Playwright e axe (acessibilidade) |
| Infraestrutura | Docker, GitHub Actions, Render, Supabase, Cloudflare Workers, Sentry |

## Arquitetura

O site e a API saem da mesma imagem Docker e do mesmo endereço, então não há CORS entre eles e o cookie de sessão pode ser `SameSite=Strict`.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/arquitetura-escuro.png"><img src="docs/diagramas/arquitetura.png" alt="Navegador, Cloudflare, Render, Supabase e serviços externos"></picture>

### Decisões

- **Sessão em cookie, não JWT.** O navegador recebe um token aleatório em cookie `HttpOnly` e o banco guarda só o hash. Sair ou trocar a senha encerra o acesso na hora.
- **Arquivo não passa pelo servidor.** A API assina um link curto e o navegador fala direto com o bucket. O servidor gratuito não gasta memória nem banda com isso.
- **Poucas dependências.** A assinatura do S3 (AWS SigV4) e o Web Push (RFC 8291 e 8292) usam só a criptografia do próprio Java.
- **Início rápido no plano gratuito.** A imagem já leva as classes do Java pré-carregadas (AppCDS), e um Worker mostra a tela de espera enquanto o servidor liga.
- **Tipos gerados.** Os tipos do TypeScript saem do OpenAPI da API: se um campo muda, a compilação do site acusa ao gerar de novo.

### Envio de um arquivo

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as API
    participant B as Bucket
    N->>A: pede para enviar (nome, tipo, tamanho)
    A->>A: confere permissão e espaço da banda
    A-->>N: link assinado, vale 2 minutos
    N->>B: envia o arquivo
    N->>A: confirma
    A->>B: lê o começo e confere tipo e tamanho
    A-->>N: arquivo liberado
```

## Banco de dados

São 28 tabelas em PostgreSQL, com o esquema versionado em [migrações do Flyway](backend-springboot/Projeto/src/main/resources/db/migration). Os diagramas mostram as colunas principais.

**Dia a dia da banda**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/banco-escuro.png"><img src="docs/diagramas/banco.png" alt="usuario, banda, membro_banda, evento, musica, financeiro, arquivo"></picture>

**Contas, vagas e avisos**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/banco-contas-escuro.png"><img src="docs/diagramas/banco-contas.png" alt="usuario, sessao, aviso, perfil_musico, vaga, candidatura"></picture>

- Chaves estrangeiras cuidam da limpeza: apagar a banda leva junto o que é dela. Os arquivos só ficam soltos, e uma tarefa de hora em hora apaga do bucket.
- Restrições `UNIQUE` impedem candidatura, presença ou membro repetido, mesmo com dois cliques ao mesmo tempo.
- Índices seguem as consultas reais, como um parcial só para as vagas abertas.

## Segurança

- Cada rota confere no servidor se a pessoa é da banda e tem acesso ao módulo. Há testes que tentam entrar com a conta de outra pessoa.
- Senhas com BCrypt, limite de tentativas por conta e por rede, e resposta igual para e-mail que já existe.
- Cookie `__Host-`, CSP restrita, arquivos privados e páginas públicas desligadas até a pessoa ligar.
- Backup diário do banco, cifrado com AES-256, e Dependabot para as dependências.

## Testes

- **Servidor:** testes contra um PostgreSQL de verdade, criado pelo Testcontainers.
- **Telas:** cenários no Playwright, cada um em computador e celular. Cobrem uso sem internet, idioma, tema e acessibilidade (WCAG A e AA).
- **Publicação:** o Render só publica quando todas as verificações do GitHub Actions passam.

## Como executar

Precisa só do Docker.

```bash
git clone https://github.com/vicentebrenner/Music-Makers.git
cd Music-Makers
cp .env.example .env
docker compose up -d --build
```

O app abre em http://localhost:8081, com banco e armazenamento locais. Login com Google e envio de e-mail precisam das chaves no `.env`.

Sem a chave de e-mail, a confirmação da conta não chega. Para entrar assim mesmo, crie a conta no site e libere no banco:

```bash
docker compose exec db psql -U postgres -d musicmakers_db -c "UPDATE usuario SET email_verificado = true WHERE email = 'voce@exemplo.com'"
```

<details>
<summary>Desenvolver e testar</summary>

```bash
# Site com recarga automática em http://localhost:5173
npm --prefix web install
npm --prefix web run dev

# Testes do servidor (com o Docker ligado)
cd backend-springboot/Projeto && ./mvnw test

# Testes de tela (com o app de pé)
cd web && npx playwright test
```

Publicação: [docs/publicar.md](docs/publicar.md).

</details>

## Estrutura

```
backend-springboot/Projeto/   API em Spring Boot
  controller/  service/  repository/  domain/  security/
web/                          site e app instalável
  src/          uma pasta por funcionalidade: agenda, caixa, repertorio, vagas...
  e2e/          testes de tela
cloudflare/                   Worker da tela de espera
docs/                         plano, publicação e prints
apresentacao/                 material do curso
```

## Equipe

- Vicente Brenner: [@vicentebrenner](https://github.com/vicentebrenner)
- Jean, parceiro no projeto original do curso
