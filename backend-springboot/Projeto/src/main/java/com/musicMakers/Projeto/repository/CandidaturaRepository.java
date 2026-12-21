package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Candidatura;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CandidaturaRepository extends JpaRepository<Candidatura, Long> {

    interface Contagem {
        Long getVagaId();

        Long getTotal();
    }

    @EntityGraph(attributePaths = "perfilMusico.usuario")
    List<Candidatura> findByVagaIdOrderById(Long vagaId);

    @EntityGraph(attributePaths = "vaga.banda")
    List<Candidatura> findByPerfilMusico_UsuarioIdOrderByIdDesc(Long usuarioId);

    List<Candidatura> findByPerfilMusico_UsuarioIdAndVagaIdIn(Long usuarioId, Collection<Long> vagas);

    @Query("SELECT c.vaga.id AS vagaId, COUNT(c) AS total FROM Candidatura c WHERE c.vaga.banda.id = :bandaId AND c.status = 'PENDENTE' GROUP BY c.vaga.id")
    List<Contagem> contarPendentes(Long bandaId);

    // A trava impede que dois gestores avaliem a mesma pessoa ao mesmo tempo.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Candidatura c WHERE c.id = :id")
    Optional<Candidatura> travar(Long id);

    long countByPerfilMusico_UsuarioIdAndStatus(Long usuarioId, String status);

    long countByVagaIdAndStatus(Long vagaId, String status);

    long countByVaga_Banda_IdAndStatus(Long bandaId, String status);

    boolean existsByVagaIdAndPerfilMusicoId(Long vagaId, Long perfilMusicoId);
}
