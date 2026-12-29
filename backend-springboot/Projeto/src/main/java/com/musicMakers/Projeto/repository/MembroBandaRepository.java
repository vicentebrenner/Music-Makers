package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.MembroBanda;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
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

    boolean existsByUsuarioIdAndGestorTrue(Long usuarioId);

    boolean existsByBandaIdAndUsuarioId(Long bandaId, Long usuarioId);

    @Query("SELECT m.id FROM MembroBanda m WHERE m.banda.id = :bandaId AND m.dono = true")
    Long idDoDono(Long bandaId);

    // A Banda de Teste sai junto com a conta
    @Query("SELECT m.banda.id FROM MembroBanda m WHERE m.usuario.id = :usuarioId AND m.dono = true AND m.banda.testeDe IS NULL")
    List<Long> bandasDoDono(Long usuarioId);

    long countByUsuarioIdAndDonoTrueAndBanda_TesteDeIsNull(Long usuarioId);

    @EntityGraph(attributePaths = {"banda", "usuario"})
    List<MembroBanda> findByGestorTrueAndGestorAteBefore(LocalDate hoje);

    @Modifying
    @Query("DELETE FROM MembroBanda m WHERE m.id = :id")
    void excluir(Long id);
}
