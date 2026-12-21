package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.MembroBanda;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface MembroBandaRepository extends JpaRepository<MembroBanda, Long> {

    @EntityGraph(attributePaths = "usuario")
    List<MembroBanda> findByBandaIdOrderById(Long bandaId);

    @EntityGraph(attributePaths = "banda")
    List<MembroBanda> findByUsuarioIdOrderById(Long usuarioId);

    Optional<MembroBanda> findFirstByUsuarioIdOrderById(Long usuarioId);

    Optional<MembroBanda> findByBandaIdAndUsuarioId(Long bandaId, Long usuarioId);

    long countByBandaId(Long bandaId);

    long countByBandaIdAndGestorTrue(Long bandaId);

    boolean existsByUsuarioIdAndGestorTrue(Long usuarioId);

    boolean existsByBandaIdAndUsuarioId(Long bandaId, Long usuarioId);

    @Query("""
            SELECT COUNT(m) > 0 FROM MembroBanda m
            WHERE m.usuario.id = :usuarioId AND m.gestor = true
              AND NOT EXISTS (SELECT 1 FROM MembroBanda o WHERE o.banda = m.banda AND o.gestor = true AND o.usuario.id <> :usuarioId)""")
    boolean ehUnicoGestorDeAlgumaBanda(Long usuarioId);

    @Modifying
    @Query("DELETE FROM MembroBanda m WHERE m.id = :id")
    void excluir(Long id);
}
