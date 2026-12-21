# 🎵 Music Makers

🇧🇷 Agenda, caixa, repertório e vagas da sua banda em um só app. Nasceu como projeto integrador do curso Técnico em Informática do Colégio Sinodal Progresso (turma TI22), feito por **Vicente e Jean**, e foi refeito do zero depois.

🇺🇸 Your band's schedule, cash, setlist and openings in one app. It started as the capstone project of the IT Technician course at Colégio Sinodal Progresso (class TI22), built by **Vicente and Jean**, and was later rebuilt from scratch.

![Página inicial e painel / Home and dashboard](docs/screenshots/inicio.jpg)

| Painel / Dashboard | Vagas / Openings |
|---|---|
| ![Painel da banda](docs/screenshots/painel.jpg) | ![Vaga com candidatos](docs/screenshots/vagas.jpg) |

![No celular / On the phone](docs/screenshots/celular.jpg)

## ✨ O que faz / Features

| 🇧🇷 | 🇺🇸 |
|---|---|
| Agenda com presença, lembretes e link para Google Agenda e iPhone | Schedule with attendance, reminders and a Google Calendar / iPhone feed |
| Repertório com partituras, setlist do show e divisão de cachê | Repertoire with sheet music, gig setlists and fee splitting |
| Caixa da banda com comprovantes | Band cash book with receipts |
| Vagas com filtros, motivos de combinar e candidatura | Openings with filters, match reasons and applications |
| Página pública do músico e da banda, desligada até a pessoa ligar | Public musician and band pages, off until turned on |
| App instalável, agenda e repertório sem internet, notificação no aparelho | Installable app, offline schedule and repertoire, device notifications |
| Português e inglês, tema claro e escuro | Portuguese and English, light and dark themes |
| Exportar meus dados e excluir a conta (LGPD) | Export my data and delete my account (LGPD) |

Há uma demonstração com uma banda fictícia, só de leitura, no botão "Ver uma demonstração".
There is a read-only demo with a made-up band, under "See a demo".

## 🛠️ Tecnologias / Tech stack

Java 21 · Spring Boot 4 · PostgreSQL · Flyway · React 19 · TypeScript · Vite · Tailwind CSS · Three.js · Docker · Playwright · GitHub Actions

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
| `apresentacao/` | 🇧🇷 Material de apresentação do curso · 🇺🇸 Course presentation |
| `docs/` | 🇧🇷 Plano, prints e publicação · 🇺🇸 Plan, screenshots and deployment |

## 👥 Equipe / Team

- Vicente Brenner — [@vicentebrenner](https://github.com/vicentebrenner)
- Jean
