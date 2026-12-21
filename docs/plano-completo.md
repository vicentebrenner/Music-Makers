# Music Makers: plano completo

20/12/2026. O diagnóstico do app está em `plano-renovacao.md`.

**Caminho escolhido:** site novo em React + TypeScript, backend Spring Boot aproveitado e corrigido.

| Fase | O que entrega |
|---|---|
| 0. Base segura (feita em 20/12/2026) | Brechas fechadas, Spring atualizado, testes e CI |
| 1. Cara nova | Identidade, página inicial, login e painel |
| 2. Agenda de verdade | Eventos no servidor, presença e lembretes |
| 3. Banda completa (feita em 21/12/2026) | Financeiro, partituras, setlist, permissões e divisão de cachê |
| 4. Músicos e vagas (feita em 21/12/2026) | Perfil público, vagas e notificações |
| 5. No ar | Publicação no domínio, PWA e limpeza |
| 6. Play Store | App Android publicado |

## O que vale em todas as fases

- **Seguro:** toda rota nova tem teste de acesso negado. Nenhuma chave no código. Dependência com falha conhecida é atualizada antes de seguir.
- **Rápido:** no celular, conteúdo principal em até 2,5 s e nota 90 ou mais no Lighthouse. Listas paginadas e consultas ao banco sem repetição.
- **Código enxuto:** a solução menor que resolve. Arquivo que cresce demais é dividido, código repetido vira um só, comentário só quando explica um porquê.
- **Bonito:** inspirado na Apple (espaço, letra grande, animação ao rolar), no Google (cor com função, resposta ao toque) e na Microsoft (camadas e profundidade), sem copiar nenhum.
- **Responsivo:** testado de 360 px a 1920 px, com toque confortável (44 px) e contraste legível.
- **Animação leve:** só movimento e transparência, que não travam o celular, e respeita quem desliga animação no aparelho.

---

# Fase 0: base segura

## Objetivo

Deixar o backend confiável antes de construir o site novo em cima dele. No fim, cada brecha achada no estudo tem um teste que prova que fechou.

**Não entra:** telas novas, agenda no servidor, partituras, verificação de e-mail, app Android, publicação.

**Regra:** o site antigo continua funcionando. Endereços e nomes dos campos em uso ficam iguais; ele só recebe ajuste onde a correção exigir.

## Etapas

Uma etapa por vez, na branch `fase-0-base-segura`. Cada uma termina com os testes passando.

### 1. Rede de testes
- Testcontainers com PostgreSQL 17, para testar no banco de verdade.
- Testes dos fluxos que já funcionam: cadastro, login, criar banda, convidar e aceitar, financeiro, repertório, vaga e candidatura.
- Vem antes de tudo para avisar se a atualização quebrar algo.

### 2. Atualização
- Spring Boot em degraus: 3.2 → 3.5 → 4.0 → 4.1 → 4.2, sempre na última correção de cada versão. Só subo com os testes passando.
- O guia oficial manda passar pela última 3.5 antes da 4.0. No degrau da 3.5, resolvo também os avisos das notas da 3.3 e da 3.4.
- O degrau de mais risco é o 3.5 → 4.0: Jackson 3, starters com nome novo (web e Flyway) e remoção do que estava obsoleto. No 4.2, o `RestTemplate` do envio de e-mail vira `RestClient`.
- Suporte gratuito: 3.5 acabou em 06/2026, 4.0 vai até 12/2026, 4.1 até 07/2027 e 4.2 até 12/2027. Se travar, paro na 4.1, nunca antes.
- Java 17 para 21 (também no Dockerfile), jjwt 0.11 para 0.13 e Flyway com o módulo do PostgreSQL.

### 3. Entradas com DTO e validação
- Cadastro, banda, financeiro e música deixam de receber a entidade. Fecha tomar conta, banda e lançamento de outro.
- Cadastro só aceita MUSICO ou GESTOR.
- Validação: e-mail válido, senha de 8 caracteres ou mais, valor maior que zero, tipo RECEITA ou DESPESA, nome obrigatório.
- Contas com senha curta continuam entrando; a regra vale para senha nova.

### 4. Autorização
- Quem está agindo vem sempre do token, nunca de id no corpo ou na URL. O id na URL só diz qual recurso, e toda operação confere se o usuário do token tem acesso a ele ou à banda.
- O site antigo ainda manda o id do usuário em algumas rotas. Se for diferente do token, 403.
- Alterar tipo, trocar senha e excluir conta: só o dono.
- Lista de membros e convites enviados: gestor, ou membro com o módulo de membros liberado.
- Cancelar convite e mudar permissão: só o gestor. O membro sem o módulo vê apenas as próprias permissões.
- Financeiro e repertório: gestor, ou membro com o módulo liberado, para ler e para escrever.
- Busca de músicos: só gestores, sem devolver o e-mail na lista.

### 5. Login e erros
- Token ausente, inválido ou vencido devolve 401.
- Limite de 5 tentativas erradas de login por minuto, por e-mail e IP; depois, 429. Contador em memória, suficiente para um servidor só.
- `JWT_SECRET` obrigatório, sem valor padrão. A chave que ficou no repositório público é considerada vazada: não pode ser reaproveitada em lugar nenhum, nem para rodar local. A nova vai no `.env`; o `.env.example` leva só o nome.
- Cadastro novo com Google corrigido.
- Erros no mesmo formato: 400 validação, 403 sem permissão, 404 não encontrado, 409 conflito.

### 6. Regras erradas
- Vaga com prazo vencido sai da lista e não aceita candidatura.
- Compatibilidade casa função e instrumento (Guitarrista com Guitarra, Vocalista com Vocal).

### 7. CI e documentação da API
- GitHub Actions roda build e testes do backend a cada push e PR.
- Testes e CI usam um `JWT_SECRET` próprio, gerado na hora do teste ou vindo de secret do GitHub Actions. Nunca a chave vazada.
- Swagger com springdoc, ligado só em desenvolvimento. Dele sairão os tipos do site novo.

## Pronto quando

- As 8 brechas do estudo têm teste automatizado, e todos passam:
  - **Acesso cruzado:** o usuário A tenta ler, alterar ou apagar algo do B ou de outra banda e recebe 403 ou 404.
  - **Id de outro no corpo** (cadastro, banda, lançamento): o id é ignorado, e o teste confere que o registro do B não mudou.
  - **Cadastro como ADMIN:** 400. **Excesso de tentativas de login:** 429.
- O CI está verde.
- `docker compose up` sobe o projeto.
- Naveguei no site antigo como gestor e como músico e nada que funcionava quebrou.

## Decisões minhas, para conferir

1. Membro sem permissão não lê nem escreve no módulo. É o que a tela atual já promete.
2. Senha nova com 8 caracteres ou mais (hoje a redefinição pede 6 e o cadastro não exige nada).
3. O gestor busca músico por nome, @usuário ou e-mail exato, mas não vê o e-mail no resultado.
4. O login continua com o token de 24 horas. Sessão mais segura entra na fase 1, junto com o site novo.

---

# Fase 1: cara nova

**Objetivo:** site novo no ar na sua máquina, com identidade própria, da página inicial até entrar no painel.

- **Identidade (escolhida em 21/12/2026):** gaita 3D na abertura, que abre, fecha e toca. Tema claro: fundo branco, gaita perolada, detalhes em laranja. Tema escuro: fundo preto, gaita preta, detalhes em vermelho. Nome sempre "Music Makers".
- **Tema:** claro ou escuro, escolhido nas configurações. No primeiro acesso, segue o do aparelho.
- **Idioma:** português ou inglês, escolhido nas configurações. No primeiro acesso, segue o do navegador. Vale para telas, mensagens de erro, e-mails, datas e valores. O que a banda escreve não é traduzido. Os textos já nascem separados do código.
- **Onde fica a escolha:** tema e idioma ficam salvos na conta e valem em qualquer aparelho. Sem login, ficam no navegador, com um atalho na página inicial.
- **Projeto:** pasta `web/`, com React, TypeScript, Vite, Tailwind e shadcn/ui. Organizado por funcionalidade (agenda, financeiro, repertório, membros, vagas), não por tipo de arquivo. Tipos da API gerados do Swagger. O `frontend/` antigo fica até a fase 5.
- **Página inicial:** a vitrine do app e a tela com mais capricho. Abertura forte, telas do app que se revelam ao rolar, animações entre seções e chamada para criar conta. Só promete o que existe.
- **Sobre:** refeita no mesmo visual.
- **Conta:** login, cadastro, Google, esqueci a senha, redefinir e verificar e-mail. Os três últimos passam a funcionar de ponta a ponta.
- **Links por e-mail:** token de uso único e validade curta (30 minutos para a senha, 1 hora para verificar o e-mail). A resposta é a mesma, exista ou não cadastro.
- **Google:** só entra em conta já existente se o e-mail dela foi verificado.
- **Sessão:** cookie seguro com renovação, no lugar do token no `localStorage`. Site e API em domínios diferentes podem quebrar o cookie (SameSite, Safari), então os dois saem do mesmo endereço: no ar, o próprio servidor entrega o site; no desenvolvimento, o proxy do Vite repassa `/api`.
- **Primeiro acesso:** o gestor cria a banda com cidade e contato em campos próprios; o músico preenche o básico do perfil.
- **Painel:** menu lateral no computador, barra embaixo no celular, uma tela de resumo e a tela de configurações, com tema e idioma.

**Pronto quando:** dá para criar conta, confirmar o e-mail, recuperar a senha e entrar no painel pelo celular, nos dois temas e nos dois idiomas.

# Fase 2: agenda de verdade

**Objetivo:** resolver a maior dor da pesquisa. É o coração do app.

- **No servidor:** a tabela `evento` já existe, mas nada usa. Ganha título, fim, observação e quem criou.
- **Tela:** no celular, lista por dia. No computador, mês e lista lado a lado, com arrastar para mudar a data.
- **Presença:** vou, não vou ou talvez. O gestor vê quem falta responder.
- **Ensaio que se repete:** toda semana ou a cada 15 dias. Dá para mudar só um dia ou todos os próximos.
- **Conflito:** avisa quando alguém já tem compromisso, sem mostrar de qual banda é.
- **Avisos:** e-mail quando marcam, mudam ou cancelam, e lembrete na véspera.
- **Exportar:** link para ver no Google Agenda ou no celular.

**Pronto quando:** o gestor marca, o músico vê e confirma em outro aparelho.

# Fase 3: banda completa

- **Financeiro:** uma tela só, no lugar das duas de hoje. Filtro por período e categoria, pendentes, comprovante e exportar em CSV. Lançamento pode ser ligado a um show.
- **Repertório:** PDF salvo de verdade, vários arquivos por música (cifra, letra, partitura), tom, andamento e link de referência.
- **Arquivos** (partituras e comprovantes): bucket privado. O backend confere a permissão e gera uma URL assinada, e o site envia direto para o Storage. Abrir usa link temporário. Só PDF e imagem, até 10 MB. Envia, vê e apaga quem tem o módulo liberado.
- **Setlist:** montar a ordem do show arrastando, com tempo total. A tabela `agenda_musica` já existe, mas nada usa.
- **Membros:** junta Membros e Permissões em uma tela. Função de cada um, mais de um gestor, sair da banda.
- **Mais de uma banda:** seletor no topo do painel.
- **Divisão de cachê** (por último): reparte o valor de um show entre os membros e marca quem já recebeu.

Como ficou:

- **Página do show:** cada compromisso tem a sua, com data, presença, setlist e cachê juntos.
- **Setlist:** todo membro vê a ordem. Mudar a ordem e abrir partitura é de quem tem o repertório liberado.
- **Cachê:** a parte de cada um vira uma saída no caixa, pendente até ser paga. Quem não cuida do caixa vê só a própria parte.
- **Gestores:** pode ter vários, e a banda nunca fica sem nenhum.
- **Arquivos:** qualquer serviço compatível com S3. No computador, o docker-compose sobe um local. Limites: 10 MB por arquivo, 10 por música ou lançamento e 200 MB por banda.

**Pronto quando:** dá para cuidar de um show inteiro no app: data, presença, setlist, partituras e cachê.

# Fase 4: músicos e vagas

- **Perfil público:** página com link próprio (`/m/usuario`), vídeos, instrumentos e cidade. A pessoa escolhe o que aparece; telefone e e-mail começam escondidos.
- **Página da banda:** pública, com vídeos, integrantes e próximos shows. O relatório previa isso e nunca foi feito.
- **Vagas:** filtros por instrumento, cidade, nível e estilo, e link para compartilhar.
- **Compatibilidade:** mostra o motivo ("mesmo instrumento, mesma cidade"), não só a porcentagem.
- **Candidatura:** mensagem junto do pedido. Ao aprovar, o músico recebe o convite e entra quando aceitar.
- **Notificações na hora:** convite, candidatura, evento e resposta, dentro do app.

Como ficou:

- **Páginas públicas:** `/m/usuario`, `/b/banda` e `/v/vaga`, com título próprio na prévia do WhatsApp. Músico e banda começam com a página desligada.
- **Contato do músico:** só aparece se ele quiser, e só para quem está com a conta aberta.
- **Página da banda:** quem não ligou a própria página aparece só com o primeiro nome. Show só aparece se for marcado para isso.
- **Vaga aberta é pública:** quem chega pelo link cria a conta e volta para a mesma vaga.
- **Quem combina:** o gestor vê músicos do mesmo instrumento que ainda não se candidataram e pode convidar.
- **Avisos:** o site pergunta ao servidor a cada 20 segundos, com a aba aberta. No aparelho, com o app fechado, fica para a fase 5.

**Pronto quando:** um músico acha a vaga, se candidata, é aprovado e aparece na banda.

# Fase 5: no ar

- **Celular:** app instalável (PWA), com notificação no aparelho.
- **Sem internet:** dá para ver a agenda e o repertório já baixados. Financeiro e qualquer edição, inclusive confirmar presença, exigem conexão. Não sincroniza edição feita offline por enquanto.
- **Endereço:** `musicmakers.vicentebrenner.com`, no Cloudflare. Subdomínio em vez de `vicentebrenner.com/musicmakers` porque separa os cookies do seu site pessoal e o app da Play Store exige um arquivo na raiz do endereço. O outro link pode redirecionar para lá.
- **Publicação:** um projeto só no Render (decidido em 21/12/2026), com site e API na mesma imagem (`Dockerfile` da raiz). O Cloudflare só aponta o endereço. No plano gratuito o Render dorme sem uso, e aí a primeira visita espera o servidor acordar: decidir entre pagar ou deixar a página inicial guardada no Cloudflare. Confiro limites e preços na hora. Deploy automático depois do CI.
- **Registro de erros:** Sentry, plano gratuito, no site e no backend. Entra aqui, junto com a publicação, sem enviar dado pessoal.
- **Limpeza:** remover o site antigo, o WebView do Android e arquivos soltos (`git` e `master`, vazios na raiz).
- **Qualidade:** Playwright nos fluxos principais, acessibilidade, velocidade e backup do banco.
- **Privacidade:** política, exportar meus dados e excluir conta de verdade.
- **Portfólio:** README em português e inglês, prints novos e uma conta de demonstração com dados fictícios.

Feito até agora (21/12/2026), falta publicar:

- **Limpeza:** site antigo, WebView, login antigo (JWT) e arquivos vazios removidos.
- **Privacidade:** página `/privacidade`, "Baixar meus dados" em Configurações, exclusão com limite de tentativas e o nome tirado do cachê.
- **App instalável:** ícones, manifest e service worker. Sem internet, abre painel, agenda e repertório; o caixa nunca fica no aparelho. Sair apaga o que estava guardado.
- **Notificação no aparelho:** Web Push feito à mão, sem biblioteca. A chave de assinar é gerada pelo servidor na primeira vez e fica no banco.
- **Erros:** o servidor manda para o Sentry com `SENTRY_DSN`; os erros do site passam pelo servidor.
- **Backup:** GitHub Actions, todo dia, cifrado, no bucket (`docs/publicar.md`).
- **Demonstração:** banda fictícia só de leitura, refeita todo dia às 4h.
- **Testes de tela no GitHub:** Playwright com conferência de acessibilidade (axe), no computador e no celular.

**Pronto quando:** você manda um link e a pessoa usa do celular, sem ajuda.

# Fase 6: Play Store

- **App:** o próprio site instalável, empacotado para Android (TWA). Um código só para site e app, no lugar do WebView antigo.
- **Sempre em pé:** tela travada na vertical. Em tablets com Android 16 ou mais novo, o sistema pode ignorar essa trava, então o layout também precisa funcionar deitado.
- **Ficha da loja:** ícone, prints, textos, política de privacidade, formulário de dados e link para excluir a conta.
- **Teste antes de publicar:** conta pessoal nova na Play Store pode precisar de um teste fechado com 12 pessoas por 14 dias. Confiro no seu console quando chegar a hora.

**Pronto quando:** dá para baixar o Music Makers na Play Store.

# Depois, à escolha

| Ideia | Tamanho | Vale por |
|---|---|---|
| Modo palco: setlist e cifra em tela cheia | Pequeno | Útil no show, bom de demonstrar |
| Buscar música no Spotify | Médio | Preencher repertório rápido |
| Sugestão de setlist com IA | Médio | Bom para portfólio |
| Chat da banda | Grande | Difícil competir com o WhatsApp |
| App nativo | Grande | Só se o PWA não bastar |

# Como vamos trabalhar

- Uma fase por vez. Eu decido o dia a dia e só pergunto quando envolver dinheiro, conta sua, algo sem volta ou gosto pessoal, como o visual.
- Cada fase em uma branch, em etapas pequenas, com testes.
- Commit e push só quando você pedir.
- Fim de cada fase: resumo do que fiz e como ficou. Mexi em tela, mando print do celular e do computador.

# O que preciso de você

- **Fase 0:** só a aprovação.
- **Fase 1:** escolher o visual. Conferir a conta do Resend (e-mail) e o login do Google.
- **Fase 5 (era da 3):** um bucket privado no Supabase ou no Cloudflare R2, para guardar os arquivos no ar. As chaves vão no Render.
- **Fase 5:** contas de hospedagem e do Sentry, e acesso ao Cloudflare.
- **Fase 6:** acesso ao Play Console e pessoas para o teste fechado.

As chaves ficam no `.env`, que você mesmo preenche. Não me mande no chat.
