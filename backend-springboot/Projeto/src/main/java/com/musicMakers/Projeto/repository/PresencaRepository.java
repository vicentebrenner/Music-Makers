package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Presenca;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PresencaRepository extends JpaRepository<Presenca, Long> {

    List<Presenca> findByEventoIdIn(Collection<Long> eventos);

    Optional<Presenca> findByEventoIdAndMembroId(Long eventoId, Long membroId);

    @Modifying
    @Query("DELETE FROM Presenca p WHERE p.evento.id IN :eventos")
    void apagarDosEventos(Collection<Long> eventos);
}
