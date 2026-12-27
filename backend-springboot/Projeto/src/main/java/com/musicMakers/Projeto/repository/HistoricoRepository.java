package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Historico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HistoricoRepository extends JpaRepository<Historico, Long> {

    @EntityGraph(attributePaths = {"pessoa", "alvo"})
    @Query("""
            SELECT h FROM Historico h WHERE h.banda.id = :bandaId AND h.tipo IN :tipos AND h.id < :antesDe
              AND h.criadoEm >= :de AND h.criadoEm < :ate AND (:pessoaId IS NULL OR h.pessoa.id = :pessoaId)
            ORDER BY h.id DESC""")
    List<Historico> listar(Long bandaId, Collection<Historico.Tipo> tipos, Long pessoaId, Instant de, Instant ate, Long antesDe, Limit limite);

    @Query("SELECT u FROM Usuario u WHERE u.id IN (SELECT h.pessoa.id FROM Historico h WHERE h.banda.id = :bandaId) ORDER BY u.nome, u.id")
    List<Usuario> pessoas(Long bandaId);

    Optional<Historico> findFirstByBandaIdOrderByIdDesc(Long bandaId);

    @Modifying
    @Query("DELETE FROM Historico h WHERE h.criadoEm < :antes")
    void apagarAnterioresA(Instant antes);
}
