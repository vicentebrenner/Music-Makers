package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.domain.entity.Musica;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface MusicaRepository extends JpaRepository<Musica, Long> {

    long countByBandaId(Long bandaId);

    List<Musica> findByBandaIdOrderByNome(Long bandaId);

    @Query("""
            SELECT new com.musicMakers.Projeto.domain.dto.PainelResponse$Repertorio(
                COUNT(CASE WHEN m.status = 'NOVA' THEN 1 END), COUNT(CASE WHEN m.status = 'EM_ESTUDO' THEN 1 END),
                COUNT(CASE WHEN m.status = 'PRONTA' THEN 1 END))
            FROM Musica m WHERE m.banda.id = :bandaId""")
    PainelResponse.Repertorio resumir(Long bandaId);
}
