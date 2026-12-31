package com.musicMakers.Projeto.service;

import java.util.Map;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.IntegranteRequest;
import com.musicMakers.Projeto.domain.dto.IntegranteResponse;
import com.musicMakers.Projeto.domain.dto.MinhaBandaResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class MembroService {

    private final MembroBandaRepository membroRepository;
    private final BandaRepository bandaRepository;
    private final FinanceiroRepository financeiroRepository;
    private final PermissaoService permissoes;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final AvisoService avisos;

    @Transactional(readOnly = true)
    public List<MinhaBandaResponse> minhasBandas() {
        return membroRepository.findByUsuarioIdOrderById(autorizacao.usuarioAtual().getId()).stream()
                .map(m -> new MinhaBandaResponse(BandaResumo.de(m.getBanda()), autorizacao.ehGestor(m), m.isDono(), m.getFuncao(), permissoes.liberados(m))).toList();
    }

    // Todos se veem. Acessos e prazo de gestor, só o gestor vê.
    @Transactional(readOnly = true)
    public List<IntegranteResponse> listar(Long bandaId) {
        MembroBanda eu = autorizacao.exigirMembro(bandaId);
        boolean gestor = autorizacao.ehGestor(eu);
        var porMembro = permissoes.daBanda(bandaId);
        return membroRepository.findByBandaIdOrderById(bandaId).stream().map(m -> new IntegranteResponse(m.getId(), m.getUsuario().getId(), m.getUsuario().getNome(), m.getUsuario().getFoto(), m.getFuncao(), autorizacao.ehGestor(m),
                m.isDono(), gestor ? m.getGestorAte() : null, m.getId().equals(eu.getId()), gestor ? permissoes.montar(porMembro.getOrDefault(m.getId(), List.of())) : null)).toList();
    }

    @Transactional
    public void atualizar(Long id, IntegranteRequest dados) {
        MembroBanda membro = carregar(id);
        var antes = campos(membro, permissoes.doMembro(id));
        // Salvar já exige que quem mexe seja gestor
        var acessos = permissoes.salvar(id, dados.permissoes());
        mudarCargo(membro, dados.gestor(), dados.gestor() ? dados.gestorAte() : null);
        membro.setFuncao(dados.funcao() == null || dados.funcao().isBlank() ? null : dados.funcao().trim());
        historico.daPessoa(Tipo.INTEGRANTE_MUDADO, membro.getBanda(), membro.getUsuario(), null, antes, campos(membro, acessos));
    }

    private void mudarCargo(MembroBanda membro, boolean gestor, LocalDate ate) {
        boolean era = autorizacao.ehGestor(membro);
        if (gestor == era && (!gestor || Objects.equals(ate, membro.getGestorAte()))) return;
        MembroBanda eu = autorizacao.exigirMembro(membro.getBanda().getId());
        if (membro.isDono()) throw ApiException.conflito("O dono é sempre gestor. Para deixar o cargo, transfira a banda para outra pessoa.");
        if (era && !eu.isDono() && (gestor || !eu.getId().equals(membro.getId()))) throw ApiException.acessoNegado("Apenas o dono da banda pode alterar o cargo de outro gestor.");
        if (gestor && eu.getGestorAte() != null) throw ApiException.acessoNegado("Um gestor temporário não pode dar o cargo a outra pessoa.");
        if (ate != null && ate.isBefore(LocalDate.now())) throw ApiException.invalido("Escolha a data de hoje ou uma data futura.");
        membro.setGestor(gestor);
        membro.setGestorAte(ate);
    }

    // Com um dono só, a troca acontece com a banda travada: o antigo sai antes de o novo entrar.
    @Transactional
    public void passarBanda(Long bandaId, Long membroId) {
        passar(autorizacao.exigirDono(bandaId), membroId);
    }

    private void passar(MembroBanda dono, Long membroId) {
        Banda banda = bandaRepository.travar(dono.getBanda().getId());
        // Outra troca pode ter terminado enquanto esta esperava a vez
        if (!dono.getId().equals(membroRepository.idDoDono(banda.getId()))) throw ApiException.conflito("A banda acabou de mudar de dono.");
        MembroBanda novo = carregar(membroId);
        if (!novo.getBanda().getId().equals(banda.getId())) throw ApiException.naoEncontrado("Membro não encontrado.");
        if (novo.isDono()) throw ApiException.conflito("Esta pessoa já é dona da banda.");
        dono.setDono(false);
        membroRepository.saveAndFlush(dono);
        novo.setDono(true);
        novo.setGestor(true);
        novo.setGestorAte(null);
        membroRepository.saveAndFlush(novo);
        historico.daPessoa(Tipo.BANDA_PASSADA, banda, novo.getUsuario(), null, Map.of(), Map.of());
        avisos.bandaPassada(banda, novo.getUsuario());
    }

    @Transactional
    public void remover(Long id) {
        MembroBanda membro = carregar(id);
        autorizacao.exigirGestor(membro.getBanda().getId());
        if (autorizacao.ehGestor(membro)) throw ApiException.conflito("O gestor não pode ser removido da banda.");
        // Quem foi tirado não volta sozinho pelo link antigo
        ConviteService.desligarLink(membro.getBanda());
        historico.daPessoa(Tipo.INTEGRANTE_REMOVIDO, membro.getBanda(), membro.getUsuario(), null, Map.of(), Map.of());
        membroRepository.excluir(id);
    }

    // O dono só sai deixando outra pessoa no lugar.
    @Transactional
    public void sair(Long bandaId, Long novoDono) {
        MembroBanda membro = autorizacao.exigirMembro(bandaId);
        if (membro.isDono()) {
            if (novoDono == null) throw ApiException.conflito("Escolha quem vai assumir a banda. Se não há outra pessoa, exclua a banda.");
            passar(membro, novoDono);
        }
        historico.registrar(Tipo.INTEGRANTE_SAIU, membro.getBanda(), null, Map.of(), Map.of());
        avisos.integranteSaiu(membro.getBanda(), financeiroRepository.meuCache(bandaId, membro.getUsuario().getId(), LocalDate.now()).aReceber().signum() > 0);
        membroRepository.excluir(membro.getId());
    }

    // O acesso já cai na virada do dia. Aqui o cargo sai da tela e a mudança entra no histórico.
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT1M")
    @Transactional
    public void encerrarTemporarios() {
        for (MembroBanda membro : membroRepository.findByGestorTrueAndGestorAteBefore(LocalDate.now())) {
            membro.setGestor(false);
            membro.setGestorAte(null);
            historico.sozinho(Tipo.GESTOR_VENCEU, membro.getBanda(), membro.getUsuario());
        }
    }

    private static Map<String, String> campos(MembroBanda membro, Map<String, Boolean> acessos) {
        return HistoricoService.campos("funcao", membro.getFuncao(), "gestor", membro.getGestor(), "gestorAte", membro.getGestorAte(), "acessoAgenda", acessos.get("agenda"),
                "acessoRepertorio", acessos.get("repertorio"), "acessoCaixa", acessos.get("financeiro"), "acessoMembros", acessos.get("membros"),
                "acessoNegociacoes", acessos.get(NegociacaoService.MODULO));
    }

    private MembroBanda carregar(Long id) {
        return membroRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Membro não encontrado."));
    }
}
