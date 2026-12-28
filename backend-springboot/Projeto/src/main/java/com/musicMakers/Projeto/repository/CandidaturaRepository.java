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

    // Se um gestor bloqueou a pessoa, a candidatura dela não aparece para a banda
    String VISIVEL = " AND NOT EXISTS (SELECT 1 FROM Bloqueio x, MembroBanda m WHERE m.banda = c.vaga.banda AND m.gestor = true"
            + " AND x.usuario = m.usuario AND x.pessoa = c.perfilMusico.usuario)";

    interface Contagem {
        Long getVagaId();

        Long getTotal();
    }

    @EntityGraph(attributePaths = "perfilMusico.usuario")
    @Query("SELECT c FROM Candidatura c WHERE c.vaga.id = :vagaId" + VISIVEL + " ORDER BY c.id")
    List<Candidatura> daVaga(Long vagaId);

    @EntityGraph(attributePaths = "vaga.banda")
    List<Candidatura> findByPerfilMusico_UsuarioIdOrderByIdDesc(Long usuarioId);

    List<Candidatura> findByPerfilMusico_UsuarioIdAndVagaIdIn(Long usuarioId, Collection<Long> vagas);

    @Query("SELECT c.vaga.id AS vagaId, COUNT(c) AS total FROM Candidatura c WHERE c.vaga.banda.id = :bandaId AND c.status = 'PENDENTE'" + VISIVEL + " GROUP BY c.vaga.id")
    List<Contagem> contarPendentes(Long bandaId);

    @EntityGraph(attributePaths = "perfilMusico.usuario")
    @Query("SELECT c FROM Candidatura c WHERE c.vaga.banda.id = :bandaId AND c.status = 'PENDENTE'" + VISIVEL + " ORDER BY c.id")
    List<Candidatura> esperandoNaBanda(Long bandaId);

    // A trava impede que dois gestores avaliem a mesma pessoa ao mesmo tempo.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Candidatura c WHERE c.id = :id")
    Optional<Candidatura> travar(Long id);

    long countByPerfilMusico_UsuarioIdAndStatus(Long usuarioId, String status);

    @Query("SELECT COUNT(c) FROM Candidatura c WHERE c.vaga.id = :vagaId AND c.status = 'PENDENTE'" + VISIVEL)
    long pendentesDaVaga(Long vagaId);

    @Query("SELECT COUNT(c) FROM Candidatura c WHERE c.vaga.banda.id = :bandaId AND c.status = 'PENDENTE'" + VISIVEL)
    long pendentesDaBanda(Long bandaId);

    boolean existsByVagaIdAndPerfilMusicoId(Long vagaId, Long perfilMusicoId);
}
