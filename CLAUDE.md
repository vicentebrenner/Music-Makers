# Music Makers

- O Worker `cloudflare/musicmakers` entrega no Cloudflare uma cópia de `web/public` (robots.txt, sitemap, ícones, imagens). Ela é feita na publicação do Worker: mudou algo em `web/public`, ou os cabeçalhos em `SecurityConfig.java` (repetidos em `web/public/_headers`), publique o Worker de novo.
- O push não publica o Worker: `npx wrangler deploy --config cloudflare/musicmakers/wrangler.jsonc`. Testes: `node --test cloudflare/musicmakers/worker.test.js`.
- Das 21h às 11h (Brasília) o Worker não chama o Render para quem não tem o cookie `acordado` ou de sessão: mostra a tela de espera, e o JavaScript dela acorda o servidor. A checagem de uptime já acorda o Render a partir das 10h45.
