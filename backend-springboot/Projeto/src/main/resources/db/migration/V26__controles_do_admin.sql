ALTER TABLE usuario ADD COLUMN suspensa BOOLEAN NOT NULL DEFAULT FALSE;

-- Tirado do ar pelo admin: o dono não consegue ligar de novo
ALTER TABLE perfil_musico ADD COLUMN bloqueado BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE banda ADD COLUMN bloqueada BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vaga ADD COLUMN bloqueada BOOLEAN NOT NULL DEFAULT FALSE;

-- Aviso do próprio app não tem banda
ALTER TABLE aviso ALTER COLUMN banda_id DROP NOT NULL;

ALTER TABLE admin_registro ADD COLUMN usuario_id BIGINT REFERENCES usuario(id) ON DELETE SET NULL;
ALTER TABLE admin_registro ADD COLUMN detalhe VARCHAR(255);
