# Music Makers: estudo do app e plano de renovação

Estudo de 20/12/2026. O app rodou em containers separados, com banco descartável: API testada por script, telas abertas em 375, 768 e 1440 px.
**Não testado:** app Android (só li o código), login com Google, envio real de e-mail.

> As brechas listadas abaixo foram corrigidas na fase 0, em 20/12/2026.

## O que é

Plataforma para bandas: agenda, financeiro, repertório e membros, mais um mural de vagas que liga músicos a bandas. Dois perfis: músico e gestor.

O que o relatório do curso diz e deve guiar as prioridades (51 respostas):
- maior dor é a agenda (43,1%), depois o financeiro (27,5%);
- 78,5% querem usar no celular (41,2% celular e site, 37,3% só celular).

## Como está hoje

| Parte | Hoje | Situação |
|---|---|---|
| Backend | Java 17, Spring Boot 3.2.6, JWT, Flyway | Sobe e funciona. Versão sem suporte desde 12/2024 |
| Banco | PostgreSQL 17 | Boa base, 10 migrations. Faltam validações e tipos |
| Site | HTML + CSS + JS puro, 12 páginas | `styles.css` com 7.101 linhas e `banda.js` com 2.444 |
| Android | Kotlin com WebView | Só abre um site. O endereço fixo no código (IP em HTTP) não responde |
| Testes | 1 teste vazio | Na prática, nenhum. Sem CI |
| No ar | GitHub Pages responde; backend e site no Render dão 503 | O app não funciona publicamente |

## Tela por tela

| Tela | Faz | Problema |
|---|---|---|
| Início | Página de apresentação | Bonita no topo. Promete coisas que não existem (avisar membros, setlist, filtros). Quem tem login de gestor cai aqui, não no painel. Imagens pesadas (2,3 MB em 3) |
| Sobre | Apresenta a equipe | Ok. Cabeçalho cinza, diferente do resto |
| Login / Cadastro | Entrar e criar conta | Funciona. Visual próprio, fora do resto do site |
| Esqueci a senha | Pedir o link | **Desligada**: diz "em breve", mas o backend já tem a função pronta |
| Redefinir senha | Trocar pelo link | Sem o link, mostra um cartão vazio, sem explicar |
| Verificar conta | Código por e-mail | **Não existe no backend.** Tela morta |
| Configurar banda | Criar a banda | Cidade e contato viram texto dentro da descrição |
| Banda: Agenda | Calendário mês/semana/dia, presença | **Não salva no servidor.** Fica só no navegador, ninguém mais da banda vê, e continua lá depois do logout |
| Banda: Financeiro | Lançamentos e gráfico | Funciona. No desktop, textos do histórico ficam amontoados |
| Banda: Membros | Lista e convites | Funciona. Repete o que está em Permissões |
| Banda: Repertório | Músicas e partituras | **A partitura some**: o PDF vira link temporário do navegador |
| Banda: Vagas | Publicar e ver candidatos | Aprovar não coloca o músico na banda. Compatibilidade errada |
| Banda: Permissões | Liberar módulos por membro | **Só esconde a aba.** Pela API o membro acessa tudo |
| Dashboard financeiro | Gráfico maior | Repete o painel, com outro cabeçalho e outro visual |
| Perfil do músico | Dados, vídeos, vagas, convites | Funciona. No celular o menu ocupa a tela antes do conteúdo. O perfil "público" não é público |
| Perfil do gestor | Dados e conta | Funciona. Mesmo problema no celular |

Responsividade: nenhuma tela estoura para o lado. O problema é o uso no celular: abas em grade, menu antes do conteúdo, semana com 7 colunas espremidas e botões pequenos (até 23 com menos de 32 px na agenda).

Visual: 87 cores diferentes no CSS, 52 `!important`, cabeçalhos diferentes entre páginas e o nome escrito ora "MusicMakers", ora "Music Makers".

## Brechas de segurança (todas testadas)

1. **Tomar a conta de outra pessoa sem login.** O cadastro aceita um `id`; mandando o de alguém, troca e-mail e senha dessa conta.
2. **Tomar a banda de outro.** O mesmo problema ao criar banda.
3. **Roubar ou alterar lançamento financeiro** de outra banda, igual.
4. **Cadastrar-se como ADMIN**, só mandando o tipo.
5. Mudar o tipo (músico/gestor) da conta de outro usuário.
6. Ver nome e e-mail dos membros, convites e repertório de qualquer banda, e cancelar convite alheio.
7. Membro sem permissão lê e cria lançamento financeiro.
8. Sem limite de tentativas de login (20 erradas seguidas passaram).

A 1, 2 e 3 têm a mesma causa: a API recebe a entidade do banco direto. A correção é usar DTO em toda entrada.

## Outros bugs

- Cadastro novo com Google falha: `Map.of` não aceita `corAvatar` nulo (visto no código).
- Token inválido devolve 500 em vez de 401. Pelo código, vencido também, então o site não manda para o login.
- Compatibilidade: vaga "Guitarrista" não casa com o instrumento "Guitarra". Um músico ideal deu 40%.
- Vaga com prazo vencido continua aberta.
- Aceita e-mail inválido, senha de 1 caractere, valor negativo e tipo de lançamento inventado.
- Uma categoria vazia no financeiro gera erro de JavaScript na tela da banda.
- Quem está em mais de uma banda só vê a primeira.

## Três caminhos

**A. Site novo, backend aproveitado (recomendado).** Refaz o site com framework e melhora o backend módulo a módulo. A parte ruim é a tela; as regras e o banco têm base boa. O site antigo fica de referência até o novo cobrir tudo.

**B. Tudo do zero.** Liberdade total, mas reescreve login, convites, financeiro e vagas, que já funcionam. Mais tempo sem nada para mostrar.

**C. Arrumar o que existe.** Mais rápido no começo, mas mantém o CSS e o JS gigantes. Não dá a "cara nova".

## Ferramentas propostas (caminho A)

| Parte | Escolha | Motivo |
|---|---|---|
| Site | React + TypeScript + Vite | Vicente já usa React com Vite. Angular também serviria: é o do trabalho |
| Visual | Tailwind + shadcn/ui | Componentes prontos e acessíveis, tema claro e escuro |
| Dados | TanStack Query, React Hook Form + Zod | Cache, carregamento e validação sem código repetido |
| Backend | Spring Boot 4 + Java 21 | Versão com suporte, sem trocar de linguagem |
| API | OpenAPI (springdoc) | Documentação e tipos do site gerados da API |
| Arquivos | Storage do Supabase | O banco já foi pensado para lá. Partituras e fotos |
| Testes | JUnit + Testcontainers, Vitest, Playwright | Regras, telas e fluxo completo |
| CI | GitHub Actions | Build e testes a cada push |
| Celular | PWA primeiro | Instala no Android e no iPhone com o mesmo código. App nativo fica para depois |

## Plano em fases

Caminho A escolhido. Fases detalhadas em `plano-completo.md`.
