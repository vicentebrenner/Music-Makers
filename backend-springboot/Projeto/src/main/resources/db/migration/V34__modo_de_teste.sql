-- O endereço da área de admin só é dito a quem entrou no app pelo Google
ALTER TABLE sessao ADD COLUMN pelo_google BOOLEAN NOT NULL DEFAULT FALSE;

-- Banda de Teste: uma por admin, fora dos números e das buscas. teste_tipo é o tipo da conta antes do modo de teste
ALTER TABLE banda ADD COLUMN teste_de BIGINT UNIQUE REFERENCES usuario(id) ON DELETE CASCADE;
ALTER TABLE banda ADD COLUMN teste_tipo VARCHAR(20);
