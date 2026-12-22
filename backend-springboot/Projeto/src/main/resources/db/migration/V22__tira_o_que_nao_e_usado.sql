-- Sobras da versão antiga, que o app não lê nem grava. Se alguma tiver dado, para aqui em vez de apagar.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM perfil_gestor)
        OR EXISTS (SELECT 1 FROM perfil_musico WHERE COALESCE(localizacao, tempo_experiencia, influencias, status_busca, disponibilidade, equipamento, redes_sociais,
            pais, regiao, bairro, funcao, ministerios_interesse, formacao_musical, data_nascimento) IS NOT NULL)
        OR EXISTS (SELECT 1 FROM vaga WHERE COALESCE(responsabilidades, requisitos_obrigatorios, requisitos_desejaveis, pais, regiao, bairro, funcao) IS NOT NULL)
        OR EXISTS (SELECT 1 FROM banda WHERE data_formacao IS NOT NULL)
        OR EXISTS (SELECT 1 FROM musica WHERE partitura_url IS NOT NULL) THEN
        RAISE EXCEPTION 'Há dados nas colunas antigas. Confira antes de apagar.';
    END IF;
END $$;

DROP TABLE perfil_gestor;
ALTER TABLE perfil_musico
    DROP COLUMN localizacao, DROP COLUMN tempo_experiencia, DROP COLUMN influencias, DROP COLUMN status_busca, DROP COLUMN disponibilidade,
    DROP COLUMN equipamento, DROP COLUMN redes_sociais, DROP COLUMN pais, DROP COLUMN regiao, DROP COLUMN bairro, DROP COLUMN funcao,
    DROP COLUMN ministerios_interesse, DROP COLUMN formacao_musical, DROP COLUMN data_nascimento;
ALTER TABLE vaga
    DROP COLUMN responsabilidades, DROP COLUMN requisitos_obrigatorios, DROP COLUMN requisitos_desejaveis, DROP COLUMN pais, DROP COLUMN regiao,
    DROP COLUMN bairro, DROP COLUMN funcao;
ALTER TABLE banda DROP COLUMN data_formacao;
ALTER TABLE musica DROP COLUMN partitura_url;
ALTER TABLE usuario DROP COLUMN cor_avatar, DROP COLUMN tema;
