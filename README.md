# 🎵 Music Makers

🇧🇷 Agenda, caixa, repertório e vagas da sua banda em um só app. Nasceu como projeto integrador do curso Técnico em Informática do Colégio Sinodal Progresso (turma TI22), feito por **Vicente e Jean**, e foi refeito do zero depois.

🇺🇸 Your band's schedule, cash, setlist and openings in one app. It started as the capstone project of the IT Technician course at Colégio Sinodal Progresso (class TI22), built by **Vicente and Jean**, and was later rebuilt from scratch.

🔗 **[musicmakers.vicentebrenner.com](https://musicmakers.vicentebrenner.com)**

![Página inicial / Home](docs/screenshots/inicio.jpg)

| Painel / Dashboard | Agenda / Schedule |
|---|---|
| ![Painel da banda](docs/screenshots/painel.jpg) | ![Agenda com calendário e feriados](docs/screenshots/agenda.jpg) |
| **Caixa / Cash** | **Vagas / Openings** |
| ![Caixa com saldo por mês](docs/screenshots/caixa.jpg) | ![Vagas que combinam com o músico](docs/screenshots/vagas.jpg) |

![No celular / On the phone](docs/screenshots/celular.jpg)

## ✨ O que faz / Features

| 🇧🇷 | 🇺🇸 |
|---|---|
| Convite para a banda por link, e-mail ou @usuário | Band invites by link, email or @username |
| Agenda com presença, lembretes, feriados e link para Google Agenda e iPhone | Schedule with attendance, reminders, Brazilian holidays and a Google Calendar / iPhone feed |
| Repertório que se preenche pelo nome da música, com partitura, cifra ou letra para cada instrumento | Repertoire that fills in from the song name, with sheet music, chords or lyrics per instrument |
| Setlist do show, modo palco em tela cheia e divisão de cachê | Gig setlists, full-screen stage mode and fee splitting |
| Caixa da banda com comprovantes, saldo por mês e gastos por categoria | Band cash book with receipts, monthly balance and spending by category |
| Vagas com filtros, motivos de combinar, candidatura e aviso de vaga nova | Openings with filters, match reasons, applications and new-opening alerts |
| Foto e página pública do músico e da banda, desligada até a pessoa ligar | Photo and public pages for musicians and bands, off until turned on |
| App instalável, agenda e repertório sem internet, notificação no aparelho | Installable app, offline schedule and repertoire, device notifications |
| Português e inglês, tema claro e escuro | Portuguese and English, light and dark themes |
| Exportar meus dados e excluir a conta (LGPD) | Export my data and delete my account (LGPD) |

Há uma demonstração com uma banda fictícia, só de leitura, no botão "Ver uma demonstração".
There is a read-only demo with a made-up band, under "See a demo".

## 🛠️ Tecnologias / Tech stack

Java 21 · Spring Boot 4 · PostgreSQL · Flyway · React 19 · TypeScript · Vite · Tailwind CSS · Three.js · Docker · Playwright · GitHub Actions · Cloudflare Workers

## 🔒 Segurança / Security

🇧🇷 Sessão em cookie `HttpOnly` com só o hash no banco, limite de tentativas, CSP, arquivos em bucket privado com link assinado, notificações cifradas (Web Push com VAPID feito à mão) e testes de acesso entre contas.

🇺🇸 `HttpOnly` cookie session storing only a hash, rate limiting, CSP, files in a private bucket behind signed links, encrypted notifications (hand-written Web Push with VAPID) and cross-account access tests.

## ▶️ Como executar / How to run

```bash
git clone https://github.com/vicentebrenner/Music-Makers.git
cd Music-Makers
cp .env.example .env
docker compose up -d --build
```

Site: http://localhost:8081

Para desenvolver / For development:

```bash
docker compose up -d --build db arquivos backend
npm --prefix web install
npm --prefix web run dev   # http://localhost:5173
```

Testes / Tests: `./mvnw test` em `backend-springboot/Projeto` (precisa do Docker / needs Docker) e `npx playwright test` em `web`, com o app de pé / with the app running.

Publicação / Deployment: [docs/publicar.md](docs/publicar.md).

## 📁 Estrutura / Structure

| Pasta / Folder | Descrição / Description |
|---|---|
| `backend-springboot/` | 🇧🇷 API em Java com Spring Boot · 🇺🇸 Java Spring Boot API |
| `web/` | 🇧🇷 Site e app instalável (React, TypeScript, Vite) · 🇺🇸 Website and installable app (React, TypeScript, Vite) |
| `cloudflare/` | 🇧🇷 Worker com a tela de espera e a checagem do site · 🇺🇸 Worker with the waiting page and uptime check |
| `apresentacao/` | 🇧🇷 Material de apresentação do curso · 🇺🇸 Course presentation |
| `docs/` | 🇧🇷 Plano, prints e publicação · 🇺🇸 Plan, screenshots and deployment |

## 👥 Equipe / Team

- Vicente Brenner — [@vicentebrenner](https://github.com/vicentebrenner)
- Jean
