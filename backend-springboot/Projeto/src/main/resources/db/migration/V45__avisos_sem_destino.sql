-- Avisos de compromisso, vaga e negociação já excluídos: o toque levava a uma página que não existe
DELETE FROM aviso a WHERE a.tipo IN ('EVENTO_NOVO', 'EVENTO_MUDOU', 'EVENTO_LEMBRETE', 'EVENTO_COBRADO', 'PRESENCA') AND NOT EXISTS (SELECT 1 FROM evento e WHERE e.id = a.alvo_id);
DELETE FROM aviso a WHERE a.tipo IN ('VAGA', 'CANDIDATURA') AND NOT EXISTS (SELECT 1 FROM vaga v WHERE v.id = a.alvo_id);
DELETE FROM aviso a WHERE a.tipo IN ('NEGOCIACAO_PASSO', 'NEGOCIACAO_PARADA') AND NOT EXISTS (SELECT 1 FROM negociacao n WHERE n.id = a.alvo_id);
