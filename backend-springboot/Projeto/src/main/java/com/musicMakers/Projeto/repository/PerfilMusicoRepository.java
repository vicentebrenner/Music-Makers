package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.Optional;
import java.util.Set;

public interface PerfilMusicoRepository extends JpaRepository<PerfilMusico, Long> {

    PerfilMusico findByUsuarioId(Long usuarioId);

    @Query("SELECT p FROM PerfilMusico p JOIN FETCH p.usuario u WHERE LOWER(u.username) = LOWER(:username)")
    Optional<PerfilMusico> porUsername(String username);

    @Query("SELECT p.usuario.id FROM PerfilMusico p WHERE p.publico = true AND p.usuario.suspensa = false AND p.usuario.id IN :usuarios")
    Set<Long> comPagina(List<Long> usuarios);

    // Quem toca o instrumento, ainda não está na banda e não se candidatou. Os da mesma cidade vêm primeiro.
    @Query("""
            SELECT p FROM Vaga v, PerfilMusico p JOIN FETCH p.usuario u
            WHERE v.id = :vagaId AND u.demonstracao = false AND u.suspensa = false AND CONCAT(', ', p.instrumentosPrincipais, ', ') LIKE CONCAT('%, ', v.instrumento, ', %')
              AND NOT EXISTS (SELECT 1 FROM MembroBanda m WHERE m.banda = v.banda AND m.usuario = u)
              AND NOT EXISTS (SELECT 1 FROM Candidatura c WHERE c.vaga = v AND c.perfilMusico = p)
              AND NOT EXISTS (SELECT 1 FROM Bloqueio x WHERE (x.usuario = u AND (x.banda = v.banda OR x.pessoa.id = :eu)) OR (x.usuario.id = :eu AND x.pessoa = u))
            ORDER BY CASE WHEN FUNCTION('sem_acento', p.cidade) = FUNCTION('sem_acento', v.cidade) THEN 0 WHEN p.estado = v.estado THEN 1 ELSE 2 END, p.id DESC""")
    List<PerfilMusico> compativeis(Long vagaId, Long eu, Limit limite);

    // Quem pediu aviso, toca o instrumento e mora no estado da vaga. Uma banda avisa a mesma pessoa no máximo uma vez por dia.
    @Query("""
            SELECT u FROM Vaga v, PerfilMusico p JOIN p.usuario u
            WHERE v.id = :vagaId AND p.avisaVagas = true AND u.demonstracao = false AND u.suspensa = false
              AND CONCAT(', ', p.instrumentosPrincipais, ', ') LIKE CONCAT('%, ', v.instrumento, ', %')
              AND (v.estado IS NULL OR p.estado IS NULL OR p.estado = v.estado)
              AND NOT EXISTS (SELECT 1 FROM MembroBanda m WHERE m.banda = v.banda AND m.usuario = u)
              AND NOT EXISTS (SELECT 1 FROM Aviso a WHERE a.banda = v.banda AND a.usuario = u AND a.tipo = com.musicMakers.Projeto.domain.entity.Aviso.Tipo.VAGA AND a.criadoEm > :desde)
              AND NOT EXISTS (SELECT 1 FROM Bloqueio x WHERE x.usuario = u AND x.banda = v.banda)""")
    List<Usuario> paraAvisar(Long vagaId, Instant desde);

    @Query("SELECT p.usuario.id FROM PerfilMusico p WHERE p.publico = true AND p.bloqueado = false AND p.usuario.id IN :ids")
    Set<Long> comPaginaAberta(List<Long> ids);

    boolean existsByUsuarioIdAndInstrumentosPrincipaisIsNotNullAndCidadeIsNotNull(Long usuarioId);
}
