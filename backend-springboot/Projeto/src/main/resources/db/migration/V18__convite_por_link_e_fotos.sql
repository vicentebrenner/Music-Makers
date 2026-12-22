-- Um link por banda, com prazo. Trocar ou desligar derruba o anterior.
ALTER TABLE banda ADD COLUMN convite_token VARCHAR(64) UNIQUE;
ALTER TABLE banda ADD COLUMN convite_expira TIMESTAMP;

-- Foto já cortada e pequena. Cada troca ganha outra chave, então o navegador pode guardar a imagem.
CREATE TABLE foto (
    chave VARCHAR(40) PRIMARY KEY,
    usuario_id BIGINT UNIQUE REFERENCES usuario(id) ON DELETE CASCADE,
    banda_id BIGINT UNIQUE REFERENCES banda(id) ON DELETE CASCADE,
    conteudo BYTEA NOT NULL,
    CHECK (num_nonnulls(usuario_id, banda_id) = 1)
);
ALTER TABLE usuario ADD COLUMN foto VARCHAR(40);
ALTER TABLE banda ADD COLUMN foto VARCHAR(40);
