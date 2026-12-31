package com.musicMakers.Projeto.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import com.musicMakers.Projeto.domain.dto.MesCaixaResponse;
import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinanceiroRepository extends JpaRepository<Financeiro, Long> {

    long countByBandaId(Long bandaId);

    @EntityGraph(attributePaths = {"evento", "pessoa"})
    List<Financeiro> findByBandaIdAndDataTransacaoBetweenOrderByDataTransacaoDescIdDesc(Long bandaId, LocalDate de, LocalDate ate);

    @EntityGraph(attributePaths = "pessoa")
    List<Financeiro> findByEventoIdOrderById(Long eventoId);

    @EntityGraph(attributePaths = {"evento", "pessoa"})
    @Query("SELECT f FROM Financeiro f WHERE f.evento.id IN :eventos AND f.status = 'PENDENTE'")
    List<Financeiro> pendentes(List<Long> eventos);

    Optional<Financeiro> findByBandaIdAndPedido(Long bandaId, UUID pedido);

    @Query("""
            SELECT new com.musicMakers.Projeto.domain.dto.PainelResponse$Caixa(
                COALESCE(SUM(CASE WHEN f.tipo = 'RECEITA' AND f.status <> 'PENDENTE' THEN f.valor END), 0),
                COALESCE(SUM(CASE WHEN f.tipo = 'DESPESA' AND f.status <> 'PENDENTE' THEN f.valor END), 0),
                COUNT(CASE WHEN f.status = 'PENDENTE' THEN 1 END))
            FROM Financeiro f WHERE f.banda.id = :bandaId AND f.dataTransacao >= :inicio AND f.dataTransacao < :fim""")
    PainelResponse.Caixa resumir(Long bandaId, LocalDate inicio, LocalDate fim);

    @Query("""
            SELECT new com.musicMakers.Projeto.domain.dto.PainelResponse$MeuCache(
                COALESCE(SUM(CASE WHEN f.status = 'PENDENTE' THEN f.valor END), 0),
                COALESCE(SUM(CASE WHEN f.status <> 'PENDENTE' AND f.dataTransacao >= :ano THEN f.valor END), 0))
            FROM Financeiro f WHERE f.banda.id = :bandaId AND f.pessoa.id = :usuarioId AND f.tipo = 'DESPESA'""")
    PainelResponse.MeuCache meuCache(Long bandaId, Long usuarioId, LocalDate ano);

    // O que já devia ter entrado
    @Query("SELECT COALESCE(SUM(f.valor), 0) FROM Financeiro f WHERE f.banda.id = :bandaId AND f.tipo = 'RECEITA' AND f.status = 'PENDENTE' AND f.dataTransacao <= :hoje")
    BigDecimal aReceber(Long bandaId, LocalDate hoje);

    @Query(nativeQuery = true, value = """
            SELECT to_char(data_transacao, 'YYYY-MM') AS mes, COALESCE(SUM(valor) FILTER (WHERE tipo = 'RECEITA'), 0) AS entrou,
                   COALESCE(SUM(valor) FILTER (WHERE tipo = 'DESPESA'), 0) AS saiu
            FROM financeiro WHERE banda_id = :bandaId AND status <> 'PENDENTE' AND data_transacao >= :inicio AND data_transacao < :fim
            GROUP BY 1 ORDER BY 1""")
    List<MesCaixaResponse> porMes(Long bandaId, LocalDate inicio, LocalDate fim);
}
