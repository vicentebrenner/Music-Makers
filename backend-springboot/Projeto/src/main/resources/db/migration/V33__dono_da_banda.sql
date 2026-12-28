-- Um dono por banda. Nas que já existem, é o gestor mais antigo
ALTER TABLE membro_banda ADD COLUMN dono BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE membro_banda SET dono = TRUE WHERE id IN (SELECT min(id) FROM membro_banda WHERE gestor GROUP BY banda_id);
CREATE UNIQUE INDEX uq_membro_banda_dono ON membro_banda (banda_id) WHERE dono;

-- Último dia do gestor temporário. Vazio: para sempre
ALTER TABLE membro_banda ADD COLUMN gestor_ate DATE;

-- Só quem foi avisado de que a banda veria o contato
ALTER TABLE candidatura ADD COLUMN mostra_contato BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE denuncia ALTER COLUMN tipo TYPE VARCHAR(20);
