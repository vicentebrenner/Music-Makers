# 🎵 Music Makers

🇧🇷 Projeto integrador do curso Técnico em Informática do Colégio Sinodal Progresso (turma TI22), desenvolvido em equipe por **Vicente e Jean**.
🇺🇸 Capstone project of the IT Technician course at Colégio Sinodal Progresso (class TI22), built as a team by **Vicente and Jean**.

## 📸 Capturas de tela / Screenshots

| Página inicial / Home | Login |
|---|---|
| ![Página inicial do Music Makers](docs/screenshots/musicmakers-home.jpg) | ![Tela de login do Music Makers](docs/screenshots/musicmakers-login.jpg) |

## 📁 Estrutura / Structure

| Pasta / Folder | Descrição / Description |
|---|---|
| `backend-springboot/` | 🇧🇷 API REST em Java com Spring Boot · 🇺🇸 Java Spring Boot REST API |
| `frontend/` | 🇧🇷 Interface web (HTML, CSS, JavaScript) servida via Nginx · 🇺🇸 Web interface (HTML, CSS, JavaScript) served by Nginx |
| `web/` | 🇧🇷 Site novo, em construção (React, TypeScript, Vite) · 🇺🇸 New website, in progress (React, TypeScript, Vite) |
| `mobile/` | 🇧🇷 Aplicativo Android · 🇺🇸 Android app |
| `apresentacao/` | 🇧🇷 Material de apresentação · 🇺🇸 Presentation material |
| `docker-compose.yml` | 🇧🇷 Orquestração dos serviços com Docker · 🇺🇸 Service orchestration with Docker |
| `render.yaml` | 🇧🇷 Configuração de deploy no Render · 🇺🇸 Render deployment config |

## 🛠️ Tecnologias / Tech stack

Java · Spring Boot · JavaScript · HTML/CSS · Android · Docker · Nginx

## ▶️ Como executar / How to run

```bash
git clone https://github.com/vicentebrenner/Music-Makers.git
cd Music-Makers
cp .env.example .env   # preencha JWT_SECRET / fill in JWT_SECRET
docker compose up --build
```

Site novo / New website: http://localhost:8081

Para desenvolver / For development:

```bash
docker compose up -d --build db backend
npm --prefix web install
npm --prefix web run dev   # http://localhost:5173
```

## 👥 Equipe / Team

- Vicente Brenner — [@vicentebrenner](https://github.com/vicentebrenner)
- Jean
