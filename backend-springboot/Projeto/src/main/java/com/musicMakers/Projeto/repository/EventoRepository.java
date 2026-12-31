package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Evento;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface EventoRepository extends JpaRepository<Evento, Long> {

    long countByBandaId(Long bandaId);

    @Query("SELECT e FROM Evento e WHERE e.banda.id = :bandaId AND e.fim > :de AND e.inicio < :ate ORDER BY e.inicio, e.id")
    List<Evento> listar(Long bandaId, LocalDateTime de, LocalDateTime ate);

    List<Evento> findByBandaIdAndFimAfterOrderByInicioAscIdAsc(Long bandaId, LocalDateTime agora, Limit limite);

    List<Evento> findBySerieAndInicioGreaterThanEqualOrderByInicio(UUID serie, LocalDateTime inicio);

    @Query("""
            SELECT DISTINCT outro.usuario.nome FROM MembroBanda meu, MembroBanda outro, Evento e
            WHERE meu.banda.id = :bandaId AND outro.usuario = meu.usuario AND outro.banda.id <> :bandaId AND e.banda = outro.banda
              AND e.inicio < :fim AND e.fim > :inicio
              AND NOT EXISTS (SELECT 1 FROM Presenca p WHERE p.evento = e AND p.membro = outro AND p.resposta = 'NAO_VOU')
            ORDER BY outro.usuario.nome""")
    List<String> ocupados(Long bandaId, LocalDateTime inicio, LocalDateTime fim);

    @Query("""
            SELECT e FROM Evento e JOIN FETCH e.banda
            WHERE e.fim > :desde AND EXISTS (SELECT 1 FROM MembroBanda m WHERE m.banda = e.banda AND m.usuario.id = :usuarioId
              AND NOT EXISTS (SELECT 1 FROM Presenca p WHERE p.evento = e AND p.membro = m AND p.resposta = 'NAO_VOU'))
            ORDER BY e.inicio""")
    List<Evento> doUsuario(Long usuarioId, LocalDateTime desde);

    @Query("SELECT e FROM Evento e WHERE e.banda.id = :bandaId AND e.publico = true AND e.tipo = 'SHOW' AND e.fim > :agora ORDER BY e.inicio LIMIT 20")
    List<Evento> showsPublicos(Long bandaId, LocalDateTime agora);

    @Query("SELECT e FROM Evento e WHERE e.banda.id = :bandaId AND e.tipo = 'SHOW' AND e.fim > :agora AND e.inicio < :ate AND e.setlist IS EMPTY ORDER BY e.inicio, e.id")
    List<Evento> showsSemSetlist(Long bandaId, LocalDateTime agora, LocalDateTime ate, Limit limite);

    @Query("SELECT COUNT(e) > 0 FROM Evento e JOIN e.setlist m WHERE m.id = :musicaId")
    boolean temNoSetlist(Long musicaId);

    interface Contagem {
        Long getEventoId();

        Long getTotal();
    }

    @Query("SELECT e.id AS eventoId, COUNT(m) AS total FROM Evento e JOIN e.setlist m WHERE e.id IN :ids GROUP BY e.id")
    List<Contagem> contarMusicas(List<Long> ids);

    @EntityGraph(attributePaths = "banda")
    List<Evento> findByLembreteEnviadoFalseAndInicioBetween(LocalDateTime de, LocalDateTime ate);

    // Só um processo consegue marcar, então o lembrete não sai repetido.
    @Modifying
    @Query("UPDATE Evento e SET e.lembreteEnviado = true WHERE e.id = :id AND e.lembreteEnviado = false")
    int marcarLembrete(Long id);
}
