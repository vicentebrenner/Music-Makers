export type DadosSaude = { emailsHoje: number; emailsMes: number; falhasMes: number; bancoTamanho: number; arquivosTamanho: number; arquivos: number; ligadoDesde: string }

const mb = (bytes: number) => bytes / 1024 / 1024

// Limites dos planos grátis do Resend e do Supabase, conferidos em 27/12/2026. fazer: o que fazer perto do fim
export const limites = (d: DadosSaude) => [
  { nome: 'E-mails hoje', usado: d.emailsHoje, limite: 100, unidade: '', explica: 'E-mails que o app mandou hoje: confirmação de conta, senha e lembrete de compromisso.', fazer: 'Não reenvie confirmações até amanhã. Passando de 100, os próximos e-mails não saem hoje.' },
  { nome: 'E-mails no mês', usado: d.emailsMes, limite: 3000, unidade: '', explica: 'Tudo o que saiu desde o dia 1º. Volta a zero no mês que vem.', fazer: 'Se faltar muito para o mês acabar, veja o plano pago no painel do Resend. Sem e-mail, ninguém confirma conta nova.' },
  { nome: 'Banco de dados', usado: mb(d.bancoTamanho), limite: 500, unidade: ' MB', explica: 'Contas, agendas, músicas e tudo o que é texto e número. Cresce devagar.', fazer: 'Veja o plano pago no painel do Supabase antes de encher. Cheio, ninguém consegue salvar nada.' },
  { nome: 'Arquivos', usado: mb(d.arquivosTamanho), limite: 1024, unidade: ' MB', explica: 'Letras, cifras, áudios e comprovantes enviados pelas bandas.', fazer: 'Veja o plano pago no painel do Supabase. Cheio, as bandas não conseguem enviar arquivo.' },
].map((l) => ({ ...l, parte: Math.min(100, (l.usado / l.limite) * 100) }))

export const PERTO = 80
