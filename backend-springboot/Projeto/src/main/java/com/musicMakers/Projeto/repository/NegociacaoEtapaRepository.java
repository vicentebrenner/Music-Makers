package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.NegociacaoEtapa;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NegociacaoEtapaRepository extends JpaRepository<NegociacaoEtapa, Long> {

    @EntityGraph(attributePaths = "pessoa")
    List<NegociacaoEtapa> findByNegociacaoIdOrderByIdDesc(Long negociacaoId);
}
