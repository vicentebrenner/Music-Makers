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

    // Convite de quem a pessoa bloqueou fica guardado, mas ela não vê
    String PENDENTES = """
            FROM ConviteBanda c WHERE c.usuarioConvidado.id = :usuarioId AND c.status = 'PENDENTE'
              AND NOT EXISTS (SELECT 1 FROM Bloqueio x WHERE x.usuario = c.usuarioConvidado AND (x.banda = c.banda OR x.pessoa = c.usuarioGestor))""";

    @EntityGraph(attributePaths = {"banda", "usuarioConvidado", "usuarioGestor"})
    @Query("SELECT c " + PENDENTES + " ORDER BY c.id")
    List<ConviteBanda> pendentes(Long usuarioId);

    @Query("SELECT COUNT(c) " + PENDENTES)
    long contarPendentes(Long usuarioId);

    @EntityGraph(attributePaths = {"banda", "usuarioConvidado", "usuarioGestor"})
    List<ConviteBanda> findByBandaIdOrderById(Long bandaId);

    @Query("SELECT c.usuarioConvidado.id FROM ConviteBanda c WHERE c.banda.id = :bandaId AND c.status = 'PENDENTE'")
    Set<Long> convidados(Long bandaId);

    @Modifying
    @Query("UPDATE ConviteBanda c SET c.status = 'ACEITO', c.dataResposta = :agora WHERE c.banda.id = :bandaId AND c.usuarioConvidado.id = :usuarioId AND c.status = 'PENDENTE'")
    void aceitarPendentes(Long bandaId, Long usuarioId, LocalDateTime agora);

    boolean existsByBandaIdAndUsuarioConvidadoIdAndStatus(Long bandaId, Long usuarioId, String status);
}
