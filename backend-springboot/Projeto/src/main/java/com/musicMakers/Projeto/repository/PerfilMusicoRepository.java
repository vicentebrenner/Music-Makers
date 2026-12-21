package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.dto.PerfilCompativel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface PerfilMusicoRepository extends JpaRepository<PerfilMusico, Long> {

    PerfilMusico findByUsuarioId(Long usuarioId);

    @Query("""
            SELECT new com.musicMakers.Projeto.domain.dto.PerfilCompativel(p.id, u.id, u.nome, p.instrumentosPrincipais, p.funcao,
                p.cidade, p.regiao, p.estado, p.nivelHabilidade, p.disponibilidade)
            FROM PerfilMusico p JOIN p.usuario u""")
    List<PerfilCompativel> listarParaCompatibilidade();

    boolean existsByUsuarioIdAndInstrumentosPrincipaisIsNotNullAndCidadeIsNotNull(Long usuarioId);
}
