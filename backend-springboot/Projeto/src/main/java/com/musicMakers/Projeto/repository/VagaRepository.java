package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Vaga;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface VagaRepository extends JpaRepository<Vaga, Long> {

    @Query("SELECT v FROM Vaga v JOIN FETCH v.banda WHERE v.banda.id = :bandaId ORDER BY v.id DESC")
    List<Vaga> listarPorBanda(Long bandaId);

    @Query("""
            SELECT v FROM Vaga v JOIN FETCH v.banda
            WHERE v.status = 'ABERTA' AND (v.dataLimite IS NULL OR v.dataLimite >= :hoje)
            ORDER BY v.id DESC""")
    List<Vaga> listarAbertas(LocalDate hoje);

    @Query("SELECT COUNT(v) FROM Vaga v WHERE v.banda.id = :bandaId AND v.status = 'ABERTA' AND (v.dataLimite IS NULL OR v.dataLimite >= :hoje)")
    long contarAbertas(Long bandaId, LocalDate hoje);

    @Override
    @EntityGraph(attributePaths = "banda")
    Optional<Vaga> findById(Long id);
}
