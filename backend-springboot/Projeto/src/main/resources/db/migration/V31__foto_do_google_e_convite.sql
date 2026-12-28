-- A foto da conta Google é copiada uma vez só: quem troca ou tira a foto não a recebe de volta
ALTER TABLE usuario ADD COLUMN foto_do_google BOOLEAN NOT NULL DEFAULT FALSE;

-- Quem criou o link aparece no convite
ALTER TABLE banda ADD COLUMN convite_de BIGINT REFERENCES usuario(id) ON DELETE SET NULL;
CREATE INDEX idx_banda_convite_de ON banda (convite_de);
