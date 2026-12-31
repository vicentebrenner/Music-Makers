package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Negociacao;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface NegociacaoRepository extends JpaRepository<Negociacao, Long> {

    // O próximo passo mais perto primeiro; sem passo, o que mudou por último
    @Query("SELECT n FROM Negociacao n WHERE n.banda.id = :bandaId ORDER BY n.proximoEm ASC NULLS LAST, n.mudouEm DESC, n.id")
    List<Negociacao> daBanda(Long bandaId);

    List<Negociacao> findByEventoIdIn(List<Long> eventos);

    // Dois pedidos juntos: o segundo espera e já lê o show que o primeiro criou
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT n FROM Negociacao n WHERE n.id = :id")
    Optional<Negociacao> travar(Long id);

    long countByBandaId(Long bandaId);

    // Chegou o dia do próximo passo, ou o cartão está parado. Cada caso avisa uma vez
    @EntityGraph(attributePaths = "banda")
    @Query("""
            SELECT n FROM Negociacao n WHERE n.etapa NOT IN ('FECHADO', 'PERDIDA') AND n.banda.testeDe IS NULL
              AND (n.proximoEm <= :hoje AND (n.avisadoEm IS NULL OR n.avisadoEm < n.proximoEm)
                OR n.mudouEm < :parado AND (n.proximoEm IS NULL OR n.proximoEm <= :hoje) AND (n.avisadoEm IS NULL OR n.avisadoEm <= :semanaPassada))""")
    List<Negociacao> paraAvisar(LocalDate hoje, LocalDate semanaPassada, Instant parado);
}
