-- Código da capa do disco no Deezer. O endereço da imagem é montado no site
ALTER TABLE musica ADD COLUMN capa VARCHAR(32);

-- O que a pessoa escondeu do modo palco, separado por vírgula. Vazio mostra tudo
ALTER TABLE usuario ADD COLUMN palco_escondido VARCHAR(100) NOT NULL DEFAULT '';
