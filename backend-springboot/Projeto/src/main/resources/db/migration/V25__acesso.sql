-- Só o dia e o tipo de aparelho, para a área de admin contar quem usa o app
CREATE TABLE acesso (
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    dia DATE NOT NULL,
    celular BOOLEAN NOT NULL,
    instalado BOOLEAN NOT NULL,
    PRIMARY KEY (usuario_id, dia, celular, instalado)
);
CREATE INDEX idx_acesso_dia ON acesso (dia);

-- As contas da demonstração são refeitas todo dia, então aqui fica só a soma
CREATE TABLE demonstracao_dia (
    dia DATE PRIMARY KEY,
    entradas INT NOT NULL
);

-- Vazio nas bandas que já existiam: a data não era guardada
ALTER TABLE banda ADD COLUMN criada_em TIMESTAMPTZ;
ALTER TABLE banda ALTER COLUMN criada_em SET DEFAULT now();
