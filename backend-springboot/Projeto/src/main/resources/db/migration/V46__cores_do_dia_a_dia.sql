-- Vinho e petróleo saíram da paleta: ficam na cor mais próxima
UPDATE banda SET cor = CASE cor WHEN 'VINHO' THEN 'VERMELHO' ELSE 'CIANO' END WHERE cor IN ('VINHO', 'PETROLEO');
UPDATE perfil_musico SET cor = CASE cor WHEN 'VINHO' THEN 'VERMELHO' ELSE 'CIANO' END WHERE cor IN ('VINHO', 'PETROLEO');
-- O histórico guarda o nome da cor
UPDATE historico SET mudancas = replace(replace(mudancas::text, '"VINHO"', '"VERMELHO"'), '"PETROLEO"', '"CIANO"')::jsonb
WHERE tipo = 'BANDA_MUDADA' AND mudancas::text ~ '"cor"' AND mudancas::text ~ '"(VINHO|PETROLEO)"';
