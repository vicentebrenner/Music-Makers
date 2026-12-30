-- O que o músico mais quer saber da vaga: se paga e quanto tempo toma. Opcionais.
ALTER TABLE vaga ADD COLUMN pagamento varchar(20), ADD COLUMN ensaios varchar(100);
-- A cor da página do músico, da mesma paleta da banda. Vazio é grafite.
ALTER TABLE perfil_musico ADD COLUMN cor varchar(20);
