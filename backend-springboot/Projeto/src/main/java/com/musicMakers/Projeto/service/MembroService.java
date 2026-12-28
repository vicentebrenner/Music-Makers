package com.musicMakers.Projeto.service;

import java.util.Map;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.IntegranteRequest;
import com.musicMakers.Projeto.domain.dto.IntegranteResponse;
import com.musicMakers.Projeto.domain.dto.MinhaBandaResponse;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MembroService {

    private final MembroBandaRepository membroRepository;
    private final BandaRepository bandaRepository;
    private final PermissaoService permissoes;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;

    @Transactional(readOnly = true)
    public List<MinhaBandaResponse> minhasBandas() {
        return membroRepository.findByUsuarioIdOrderById(autorizacao.usuarioAtual().getId()).stream()
                .map(m -> new MinhaBandaResponse(BandaResumo.de(m.getBanda()), autorizacao.ehGestor(m), m.getFuncao(), permissoes.liberados(m))).toList();
    }

    // Sem o módulo membros, a pessoa vê só a si mesma.
    @Transactional(readOnly = true)
    public List<IntegranteResponse> listar(Long bandaId) {
        MembroBanda eu = autorizacao.exigirMembro(bandaId);
        boolean gestor = autorizacao.ehGestor(eu);
        var visiveis = autorizacao.podeVer(eu, "membros") ? membroRepository.findByBandaIdOrderById(bandaId) : List.of(eu);
        var porMembro = permissoes.daBanda(bandaId);
        return visiveis.stream().map(m -> new IntegranteResponse(m.getId(), m.getUsuario().getNome(), m.getUsuario().getFoto(), m.getFuncao(), autorizacao.ehGestor(m),
                m.getId().equals(eu.getId()), gestor ? permissoes.montar(porMembro.getOrDefault(m.getId(), List.of())) : null)).toList();
    }

    @Transactional
    public void atualizar(Long id, IntegranteRequest dados) {
        MembroBanda membro = carregar(id);
        var antes = campos(membro, permissoes.doMembro(id));
        var acessos = permissoes.salvar(id, dados.permissoes());
        if (autorizacao.ehGestor(membro) && !dados.gestor()) exigirOutroGestor(membro);
        membro.setGestor(dados.gestor());
        membro.setFuncao(dados.funcao() == null || dados.funcao().isBlank() ? null : dados.funcao().trim());
        historico.daPessoa(Tipo.INTEGRANTE_MUDADO, membro.getBanda(), membro.getUsuario(), null, antes, campos(membro, acessos));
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

    @Transactional
    public void sair(Long bandaId) {
        MembroBanda membro = autorizacao.exigirMembro(bandaId);
        if (autorizacao.ehGestor(membro)) exigirOutroGestor(membro);
        historico.registrar(Tipo.INTEGRANTE_SAIU, membro.getBanda(), null, Map.of(), Map.of());
        membroRepository.excluir(membro.getId());
    }

    private static Map<String, String> campos(MembroBanda membro, Map<String, Boolean> acessos) {
        return HistoricoService.campos("funcao", membro.getFuncao(), "gestor", membro.getGestor(), "acessoAgenda", acessos.get("agenda"),
                "acessoRepertorio", acessos.get("repertorio"), "acessoCaixa", acessos.get("financeiro"), "acessoMembros", acessos.get("membros"));
    }

    // A trava impede que dois gestores saiam ao mesmo tempo e deixem a banda sem nenhum.
    private void exigirOutroGestor(MembroBanda membro) {
        Long bandaId = membro.getBanda().getId();
        bandaRepository.travar(bandaId);
        if (membroRepository.countByBandaIdAndGestorTrue(bandaId) < 2) {
            throw ApiException.conflito("A banda precisa de um gestor. Escolha outro antes.");
        }
    }

    private MembroBanda carregar(Long id) {
        return membroRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Membro não encontrado."));
    }
}
