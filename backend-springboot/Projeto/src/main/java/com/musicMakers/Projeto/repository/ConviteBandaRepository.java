package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.ConviteBanda;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public interface ConviteBandaRepository extends JpaRepository<ConviteBanda, Long> {

    @EntityGraph(attributePaths = {"banda", "usuarioConvidado", "usuarioGestor"})
    List<ConviteBanda> findByUsuarioConvidadoIdAndStatusOrderById(Long usuarioId, String status);

    @EntityGraph(attributePaths = {"banda", "usuarioConvidado", "usuarioGestor"})
    List<ConviteBanda> findByBandaIdOrderById(Long bandaId);

    @Query("SELECT c.usuarioConvidado.id FROM ConviteBanda c WHERE c.banda.id = :bandaId AND c.status = 'PENDENTE'")
    Set<Long> convidados(Long bandaId);

    @Modifying
    @Query("UPDATE ConviteBanda c SET c.status = 'ACEITO', c.dataResposta = :agora WHERE c.banda.id = :bandaId AND c.usuarioConvidado.id = :usuarioId AND c.status = 'PENDENTE'")
    void aceitarPendentes(Long bandaId, Long usuarioId, LocalDateTime agora);

    long countByUsuarioConvidadoIdAndStatus(Long usuarioId, String status);

    boolean existsByBandaIdAndUsuarioConvidadoIdAndStatus(Long bandaId, Long usuarioId, String status);
}
