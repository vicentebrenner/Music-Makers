<div align="center">

<img src="web/public/icone-192.png" width="88" alt="">

# Music Makers

**Your band's schedule, cash, repertoire and openings in one app.**

[**Open the app**](https://musicmakers.vicentebrenner.com) · [Architecture](#architecture) · [Database](#database) · [Running it](#running-it) · [Português](README.md)

[![Backend](https://github.com/vicentebrenner/Music-Makers/actions/workflows/backend.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/backend.yml)
[![Web](https://github.com/vicentebrenner/Music-Makers/actions/workflows/web.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/web.yml)
[![Screens](https://github.com/vicentebrenner/Music-Makers/actions/workflows/telas.yml/badge.svg)](https://github.com/vicentebrenner/Music-Makers/actions/workflows/telas.yml)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/inicio-escuro.jpg"><img src="docs/screenshots/inicio.jpg" alt="Home page with a 3D accordion"></picture>

</div>

> To look around without an account, choose **See a demo**: a made-up band, read-only. The server runs on a free plan and sleeps outside 11am to 10pm (Brasília time, UTC-3). In that case the first load takes about 1 minute.

## About

Small bands tend to book rehearsals in a group chat, keep lyrics somewhere else and track fees in a spreadsheet. Music Makers puts it all in one place.

It started as the capstone project of the IT Technician course at Colégio Sinodal Progresso (class TI22), built by Vicente and Jean. It later got a new website, a reworked server and a real deployment. Names in the code and database are in Portuguese.

## Features

- **Schedule:** rehearsals and gigs, attendance, email reminders, Brazilian holidays and a Google Calendar / iPhone feed.
- **Repertoire:** type a name and the app finds artist, length and BPM. Keeps sheet music, chords or lyrics per instrument.
- **Gigs:** setlist, full-screen stage mode and fee splitting.
- **Cash:** income and expenses with receipts, monthly balance, spending by category and spreadsheet export.
- **Openings:** bands post, musicians see how well they match and why, apply, and get alerts for new ones.
- **Band:** invites by link, email or @username, and per-module permissions for each member.
- **On the device:** installs as an app, shows schedule and repertoire offline and sends notifications.
- **For everyone:** Portuguese and English, light and dark themes, data export and account deletion.

| Dashboard | Schedule |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/painel-escuro.jpg"><img src="docs/screenshots/painel.jpg" alt="Dashboard"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/agenda-escuro.jpg"><img src="docs/screenshots/agenda.jpg" alt="Schedule"></picture> |
| **Repertoire** | **Gig and fee** |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/repertorio-escuro.jpg"><img src="docs/screenshots/repertorio.jpg" alt="Repertoire"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/show-escuro.jpg"><img src="docs/screenshots/show.jpg" alt="Gig and fee"></picture> |
| **Cash** | **Openings** |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/caixa-escuro.jpg"><img src="docs/screenshots/caixa.jpg" alt="Cash"></picture> | ![Openings](docs/screenshots/vagas.jpg) |

![On the phone: dashboard, repertoire, stage mode and cash](docs/screenshots/celular.jpg)

## Tech stack

| Part | Uses |
|---|---|
| Server | Java 21, Spring Boot 4, Spring Security, JPA, Flyway, Caffeine |
| Website | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Three.js, service worker |
| Data | PostgreSQL 17 and S3-compatible file storage |
| Tests | JUnit, Testcontainers, Playwright and axe (accessibility) |
| Infrastructure | Docker, GitHub Actions, Render, Supabase, Cloudflare Workers, Sentry |

## Architecture

The website and the API ship in the same Docker image and share one address, so there is no CORS between them and the session cookie can be `SameSite=Strict`.

```mermaid
flowchart LR
    pessoa["Browser or phone<br/>React 19 + PWA"]
    subgraph cf["Cloudflare"]
        worker["Worker<br/>waiting page and uptime check"]
    end
    subgraph render["Render (Docker)"]
        api["Spring Boot 4<br/>REST API + website"]
    end
    subgraph supabase["Supabase"]
        banco[("PostgreSQL 17")]
        bucket[("Private bucket")]
    end
    externos["Google · Resend<br/>Deezer · Web Push · Sentry"]

    pessoa -->|HTTPS| cf --> api
    api -->|JPA + Flyway| banco
    api -->|signs links| bucket
    pessoa <-->|uploads and downloads files| bucket
    api --> externos
```

### Decisions

- **Cookie sessions, not JWT.** The browser gets a random token in an `HttpOnly` cookie and the database stores only its hash. Signing out or changing the password ends access right away.
- **Files skip the server.** The API signs a short-lived link and the browser talks to the bucket directly, so the free server spends no memory or bandwidth on it.
- **Few dependencies.** S3 signing (AWS SigV4) and Web Push (RFC 8291 and 8292) use only Java's built-in cryptography.
- **Fast start on a free plan.** The image ships with preloaded Java classes (AppCDS), and a Worker shows a waiting page while the server starts.
- **Generated types.** TypeScript types come from the API's OpenAPI document: regenerate them after a field changes and the website build flags every mismatch.

### Uploading a file

```mermaid
sequenceDiagram
    participant N as Browser
    participant A as API
    participant B as Bucket
    N->>A: asks to upload (name, type, size)
    A->>A: checks permission and band quota
    A-->>N: signed link, valid for 10 minutes
    N->>B: uploads the file
    N->>A: confirms
    A->>B: reads the first bytes, checks type and size
    A-->>N: file available
```

## Database

There are 20 PostgreSQL tables, with the schema versioned in [22 Flyway migrations](backend-springboot/Projeto/src/main/resources/db/migration). The diagrams show the main columns.

**Band day to day**

```mermaid
erDiagram
    usuario ||--o{ membro_banda : "joins"
    banda ||--o{ membro_banda : "has"
    membro_banda ||--o{ permissao_membro : "unlocks module"
    membro_banda ||--o{ presenca : "answers"
    evento ||--o{ presenca : "gets"
    banda ||--o{ evento : "books"
    banda ||--o{ musica : "rehearses"
    evento ||--o{ agenda_musica : "setlist"
    musica ||--o{ agenda_musica : "is part of"
    banda ||--o{ financeiro : "moves"
    evento |o--o{ financeiro : "generates"
    usuario |o--o{ financeiro : "gets paid"
    musica |o--o{ arquivo : "sheet music"
    financeiro |o--o{ arquivo : "receipt"

    usuario {
        bigint id PK
        varchar email UK
        varchar username UK
        varchar senha "BCrypt"
    }
    banda {
        bigint id PK
        varchar nome
        varchar endereco UK
        boolean publica
    }
    membro_banda {
        bigint id PK
        bigint usuario_id FK
        bigint banda_id FK
        varchar funcao
        boolean gestor
    }
    permissao_membro {
        bigint membro_banda_id FK
        varchar modulo
        boolean permitido
    }
    evento {
        bigint id PK
        bigint banda_id FK
        varchar tipo
        timestamp inicio
        timestamp fim
        uuid serie
    }
    presenca {
        bigint evento_id FK
        bigint membro_banda_id FK
        varchar resposta
    }
    musica {
        bigint id PK
        bigint banda_id FK
        varchar nome
        varchar tom
        int bpm
        int duracao
    }
    agenda_musica {
        bigint evento_id PK, FK
        int ordem_execucao PK
        bigint musica_id FK
    }
    financeiro {
        bigint id PK
        bigint banda_id FK
        bigint evento_id FK
        bigint pessoa_id FK
        numeric valor
        varchar status
    }
    arquivo {
        bigint id PK
        bigint musica_id FK
        bigint financeiro_id FK
        varchar chave UK
        varchar instrumento
    }
```

**Accounts, openings and alerts**

```mermaid
erDiagram
    usuario ||--o{ sessao : "signs in"
    usuario ||--o{ link_email : "confirms email"
    usuario ||--o{ inscricao_push : "devices"
    usuario ||--o{ aviso : "gets"
    usuario ||--o| foto : "has"
    banda ||--o| foto : "has"
    usuario ||--o| perfil_musico : "plays"
    banda ||--o{ vaga : "posts"
    vaga ||--o{ candidatura : "gets"
    perfil_musico ||--o{ candidatura : "sends"
    banda ||--o{ convite_banda : "invites"
    usuario ||--o{ convite_banda : "is invited"
```

- Foreign keys handle cleanup: deleting a band takes its data with it. Files are only detached, and an hourly job removes them from the bucket.
- `UNIQUE` constraints prevent duplicate applications, answers or members, even with two simultaneous clicks.
- Indexes follow real queries, such as a partial one covering only open positions.

## Security

- Every route checks on the server that the person belongs to the band and has access to the module. Tests try to get in with someone else's account.
- BCrypt passwords, rate limiting per account and per network, and identical responses for emails that already exist.
- `__Host-` cookie, strict CSP, private files, and public pages that stay off until turned on.
- Daily database backup encrypted with AES-256, and Dependabot for dependencies.

## Tests

- **Server:** 104 tests against a real PostgreSQL started by Testcontainers.
- **Screens:** 13 Playwright scenarios, each on desktop and mobile. They cover offline use, language, theme and accessibility (WCAG A and AA).
- **Deployment:** Render only deploys once every GitHub Actions check passes.

## Running it

You only need Docker.

```bash
git clone https://github.com/vicentebrenner/Music-Makers.git
cd Music-Makers
cp .env.example .env
docker compose up -d --build
```

The app opens at http://localhost:8081 with a local database and storage. Google sign-in and email need their keys in `.env`.

<details>
<summary>Developing and testing</summary>

```bash
# Website with hot reload at http://localhost:5173
npm --prefix web install
npm --prefix web run dev

# Server tests (Docker must be running)
cd backend-springboot/Projeto && ./mvnw test

# Screen tests (with the app running)
cd web && npx playwright test
```

Deployment: [docs/publicar.md](docs/publicar.md) (in Portuguese).

</details>

## Structure

```
backend-springboot/Projeto/   Spring Boot API
  controller/  service/  repository/  domain/  security/
web/                          website and installable app
  src/          one folder per feature: agenda, caixa, repertorio, vagas...
  e2e/          screen tests
cloudflare/                   waiting page Worker
docs/                         plan, deployment and screenshots
apresentacao/                 course material
```

## Team

- Vicente Brenner: [@vicentebrenner](https://github.com/vicentebrenner)
- Jean, partner in the original course project
