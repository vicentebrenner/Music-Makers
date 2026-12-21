package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Financeiro;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FinanceiroRepository extends JpaRepository<Financeiro, Long> {

    List<Financeiro> findByBandaIdOrderByDataTransacaoDescIdDesc(Long bandaId);
}
