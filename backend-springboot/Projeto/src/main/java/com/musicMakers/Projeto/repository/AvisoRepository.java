package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Aviso;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface AvisoRepository extends JpaRepository<Aviso, Long> {

    @EntityGraph(attributePaths = {"banda", "pessoa"})
    List<Aviso> findByUsuarioIdOrderByIdDesc(Long usuarioId, Limit limite);

    @Modifying
    @Query("UPDATE Aviso a SET a.lido = true WHERE a.usuario.id = :usuarioId AND a.id <= :ate AND a.lido = false")
    void marcarLidos(Long usuarioId, Long ate);

    // Sem id, apaga todos da pessoa
    @Modifying
    @Query("DELETE FROM Aviso a WHERE a.usuario.id = :usuarioId AND (:id IS NULL OR a.id = :id)")
    void apagar(Long usuarioId, Long id);

    // Quem muda de ideia várias vezes gera um aviso só.
    @Modifying
    @Query("""
            DELETE FROM Aviso a WHERE a.lido = false AND a.tipo = :tipo AND a.banda.id = :bandaId
              AND (:usuarioId IS NULL OR a.usuario.id = :usuarioId)
              AND (:pessoaId IS NULL OR a.pessoa.id = :pessoaId)
              AND (:alvoId IS NULL OR a.alvoId = :alvoId)""")
    void apagarNaoLidos(Aviso.Tipo tipo, Long bandaId, Long usuarioId, Long pessoaId, Long alvoId);

    // O que o aviso abria não existe mais
    @Modifying
    @Query("DELETE FROM Aviso a WHERE a.banda.id = :bandaId AND a.tipo IN :tipos AND a.alvoId IN :alvos")
    void apagarDosAlvos(Long bandaId, Collection<Aviso.Tipo> tipos, Collection<Long> alvos);

    @Modifying
    @Query("DELETE FROM Aviso a WHERE a.criadoEm < :antes")
    void apagarAnterioresA(Instant antes);
}
