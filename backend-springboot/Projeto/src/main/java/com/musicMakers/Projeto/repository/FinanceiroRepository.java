package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDate;
import java.util.List;

public interface FinanceiroRepository extends JpaRepository<Financeiro, Long> {

    List<Financeiro> findByBandaIdOrderByDataTransacaoDescIdDesc(Long bandaId);

    @Query("""
            SELECT new com.musicMakers.Projeto.domain.dto.PainelResponse$Caixa(
                COALESCE(SUM(CASE WHEN f.tipo = 'RECEITA' AND f.status <> 'PENDENTE' THEN f.valor END), 0),
                COALESCE(SUM(CASE WHEN f.tipo = 'DESPESA' AND f.status <> 'PENDENTE' THEN f.valor END), 0),
                COUNT(CASE WHEN f.status = 'PENDENTE' THEN 1 END))
            FROM Financeiro f WHERE f.banda.id = :bandaId AND f.dataTransacao >= :inicio AND f.dataTransacao < :fim""")
    PainelResponse.Caixa resumir(Long bandaId, LocalDate inicio, LocalDate fim);
}
