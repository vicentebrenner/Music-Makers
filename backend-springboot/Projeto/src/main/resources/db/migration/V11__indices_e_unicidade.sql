ALTER TABLE vaga ALTER COLUMN data_limite TYPE DATE
    USING CASE WHEN data_limite ~ '^\d{4}-\d{2}-\d{2}$' THEN data_limite::date END;

DELETE FROM membro_banda a USING membro_banda b
    WHERE a.id > b.id AND a.banda_id = b.banda_id AND a.usuario_id = b.usuario_id;
DELETE FROM candidatura a USING candidatura b
    WHERE a.id > b.id AND a.vaga_id = b.vaga_id AND a.perfil_musico_id = b.perfil_musico_id;

ALTER TABLE membro_banda ADD CONSTRAINT uq_membro_banda_usuario UNIQUE (banda_id, usuario_id);
ALTER TABLE candidatura ADD CONSTRAINT uq_candidatura_vaga_perfil UNIQUE (vaga_id, perfil_musico_id);

CREATE INDEX idx_membro_banda_usuario ON membro_banda (usuario_id);
CREATE INDEX idx_candidatura_perfil ON candidatura (perfil_musico_id);
CREATE INDEX idx_vaga_banda ON vaga (banda_id);
CREATE INDEX idx_financeiro_banda_data ON financeiro (banda_id, data_transacao DESC);
CREATE INDEX idx_musica_banda ON musica (banda_id);
CREATE INDEX idx_evento_banda ON evento (banda_id);
CREATE INDEX idx_convite_convidado ON convite_banda (usuario_convidado_id, status);
CREATE INDEX idx_convite_banda ON convite_banda (banda_id);
