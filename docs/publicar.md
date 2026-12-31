# Publicar o Music Makers

Site e API saem da mesma imagem (`Dockerfile` da raiz), em um serviço só no Render. Endereço: `musicmakers.vicentebrenner.com`.

## Contas e segredos

Nada daqui vai para o git. Cada valor fica no painel do serviço.

| Onde | O quê |
|---|---|
| Banco (Supabase) | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`. Usar o endereço com IPv4 (pooler de sessão). |
| Arquivos (bucket privado S3) | `S3_URL`, `S3_BUCKET`, `S3_REGIAO`, `S3_CHAVE`, `S3_SEGREDO`. Liberar CORS para o endereço do site, métodos `GET` e `PUT`, cabeçalho `content-type`. |
| E-mail (Resend) | `RESEND_API_KEY` e `RESEND_FROM_EMAIL` com o domínio verificado. |
| Erros (Sentry) | `SENTRY_DSN`, de um projeto Java. |
| Render | `FRONTEND_URL=https://musicmakers.vicentebrenner.com` e os valores acima. |
| Cloudflare | Registro `CNAME musicmakers` apontando para o endereço `.onrender.com`. |
| Segunda cópia (Cloudflare R2) | Bucket privado só para isso, com uma regra que apaga `apagados/` depois de 30 dias, e uma chave com acesso só a ele. |
| GitHub (Settings > Secrets > Actions) | Para o backup: os `DB_*`, os `S3_*`, `BACKUP_SENHA` (longa, guardada também fora do GitHub) e `COPIA_URL`, `COPIA_BUCKET`, `COPIA_CHAVE` e `COPIA_SEGREDO` da segunda cópia. |

## Backup

O GitHub Actions copia o banco todo dia (`.github/workflows/backup.yml`), cifra com `BACKUP_SENHA` e guarda em `backups/dia-DD.dump.enc` no bucket. Sem a senha, a cópia não abre. Depois copia o mesmo arquivo e os arquivos das bandas para o segundo lugar, em outra empresa. Se faltar um segredo, a tarefa falha. No fim, ela baixa a cópia do dia e restaura em um Postgres vazio: se não abrir, falha também.

Para restaurar em um banco vazio (só o esquema `public`: o resto é interno do Supabase):

```powershell
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in dia-21.dump.enc -out banco.dump
pg_restore --no-owner --no-privileges --schema=public --dbname "postgresql://usuario@endereco:5432/banco" banco.dump
```

## Voltar uma versão

- Rápido: no Render, em Events, escolher a publicação anterior e usar Rollback. Ele desliga a publicação automática; ligar de novo depois.
- Pelo git: `git revert` do commit com problema e `git push`.
- O banco não volta junto. Migração que apaga coluna precisa de um backup antes (Actions > Backup do banco > Run workflow).

## Conferir depois de publicar

- `https://musicmakers.vicentebrenner.com/api/sessao` responde 204.
- Criar conta, receber o e-mail e entrar.
- Enviar uma partitura e abrir de novo.
- Instalar o app no celular e ligar as notificações em Configurações.
- Mandar o link de uma vaga no WhatsApp e ver a prévia.
