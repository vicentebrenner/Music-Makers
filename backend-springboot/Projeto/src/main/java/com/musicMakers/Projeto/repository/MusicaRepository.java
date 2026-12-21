package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Musica;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MusicaRepository extends JpaRepository<Musica, Long> {

    List<Musica> findByBandaIdOrderByNome(Long bandaId);
}
