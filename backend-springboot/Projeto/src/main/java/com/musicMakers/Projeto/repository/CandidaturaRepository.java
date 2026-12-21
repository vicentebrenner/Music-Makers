package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Candidatura;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CandidaturaRepository extends JpaRepository<Candidatura, Long> {

    @EntityGraph(attributePaths = {"vaga", "perfilMusico.usuario"})
    List<Candidatura> findByVagaIdOrderById(Long vagaId);

    @EntityGraph(attributePaths = {"vaga", "perfilMusico.usuario"})
    List<Candidatura> findByPerfilMusico_UsuarioIdOrderById(Long usuarioId);

    long countByPerfilMusico_UsuarioIdAndStatus(Long usuarioId, String status);

    long countByVaga_Banda_IdAndStatus(Long bandaId, String status);

    boolean existsByVagaIdAndPerfilMusicoId(Long vagaId, Long perfilMusicoId);
}
