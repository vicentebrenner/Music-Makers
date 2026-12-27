-- Área de admin: sessão separada da conta normal e registro do que foi feito nela
CREATE TABLE admin_sessao (
    token_hash VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    expira_em TIMESTAMPTZ NOT NULL
);

-- Sem e-mail: tentativa recusada de quem não é admin
CREATE TABLE admin_registro (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255),
    acao VARCHAR(30) NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
