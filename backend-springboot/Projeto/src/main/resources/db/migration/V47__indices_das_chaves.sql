-- Excluir uma conta procurava nestas tabelas inteiras
CREATE INDEX idx_admin_registro_usuario ON admin_registro (usuario_id);
CREATE INDEX idx_convite_banda_gestor ON convite_banda (usuario_gestor_id);
CREATE INDEX idx_evento_criado_por ON evento (criado_por);
CREATE INDEX idx_historico_alvo ON historico (alvo_id);
CREATE INDEX idx_historico_pessoa ON historico (pessoa_id);
