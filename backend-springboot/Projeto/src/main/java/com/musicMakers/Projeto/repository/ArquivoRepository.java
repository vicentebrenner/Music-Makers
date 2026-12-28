package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Arquivo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface ArquivoRepository extends JpaRepository<Arquivo, Long> {

    List<Arquivo> findByMusicaIdInAndProntoTrueOrderById(Collection<Long> musicas);

    List<Arquivo> findByLancamentoIdInAndProntoTrueOrderById(Collection<Long> lancamentos);

    long countByMusicaId(Long musicaId);

    long countByLancamentoId(Long lancamentoId);

    // De todas as bandas do mesmo dono
    @Query("""
            SELECT COALESCE(SUM(a.tamanho), 0) FROM Arquivo a WHERE a.banda.id IN (SELECT m.banda.id FROM MembroBanda m
              WHERE m.dono = true AND m.usuario.id = (SELECT d.usuario.id FROM MembroBanda d WHERE d.banda.id = :bandaId AND d.dono = true))""")
    long espacoUsado(Long bandaId);

    @Query("""
            SELECT a FROM Arquivo a
            WHERE (a.musica IS NULL AND a.lancamento IS NULL) OR (a.pronto = false AND a.criadoEm < :limite)
            ORDER BY a.id LIMIT 200""")
    List<Arquivo> soltos(LocalDateTime limite);
}
