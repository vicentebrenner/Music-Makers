-- O músico pede para saber quando sair vaga do instrumento dele.
ALTER TABLE perfil_musico ADD COLUMN avisa_vagas BOOLEAN NOT NULL DEFAULT FALSE;
