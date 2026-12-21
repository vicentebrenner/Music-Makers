package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.MembroResponse;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.PermissaoMembro;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PermissaoMembroRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PermissaoService {

    private static final List<String> MODULOS = List.of("agenda", "financeiro", "membros", "repertorio");

    private final PermissaoMembroRepository permissaoRepository;
    private final MembroBandaRepository membroRepository;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public Map<String, Boolean> buscar(Long membroId) {
        MembroBanda membro = carregar(membroId);
        if (!membro.getUsuario().getId().equals(autorizacao.usuarioAtual().getId())) autorizacao.exigirGestor(membro.getBanda().getId());
        return montar(permissaoRepository.findByMembroBandaId(membroId));
    }

    @Transactional
    public Map<String, Boolean> salvar(Long membroId, Map<String, Boolean> permissoes) {
        MembroBanda membro = carregar(membroId);
        autorizacao.exigirGestor(membro.getBanda().getId());
        permissaoRepository.excluirDoMembro(membroId);
        return montar(permissaoRepository.saveAll(MODULOS.stream().map(modulo -> {
            PermissaoMembro permissao = new PermissaoMembro();
            permissao.setMembroBanda(membro);
            permissao.setModulo(modulo);
            permissao.setPermitido(Boolean.TRUE.equals(permissoes.get(modulo)));
            return permissao;
        }).toList()));
    }

    @Transactional(readOnly = true)
    public List<MembroResponse> listarDaBanda(Long bandaId) {
        autorizacao.exigirModulo(bandaId, "membros");
        Map<Long, List<PermissaoMembro>> porMembro = daBanda(bandaId);
        return membroRepository.findByBandaIdOrderById(bandaId).stream()
                .filter(m -> !Boolean.TRUE.equals(m.getGestor()))
                .map(m -> new MembroResponse(m.getId(), m.getUsuario().getId(), m.getUsuario().getNome(), m.getUsuario().getEmail(),
                        m.getFuncao(), montar(porMembro.getOrDefault(m.getId(), List.of()))))
                .toList();
    }

    List<String> liberados(MembroBanda membro) {
        return autorizacao.ehGestor(membro) ? MODULOS : permissaoRepository.findByMembroBandaId(membro.getId()).stream()
                .filter(PermissaoMembro::getPermitido).map(PermissaoMembro::getModulo).toList();
    }

    Map<Long, List<PermissaoMembro>> daBanda(Long bandaId) {
        return permissaoRepository.findByMembroBanda_BandaId(bandaId).stream().collect(Collectors.groupingBy(p -> p.getMembroBanda().getId()));
    }

    Map<String, Boolean> montar(List<PermissaoMembro> registros) {
        Map<String, Boolean> permissoes = new LinkedHashMap<>();
        MODULOS.forEach(modulo -> permissoes.put(modulo, false));
        registros.forEach(p -> permissoes.replace(p.getModulo(), p.getPermitido()));
        return permissoes;
    }

    private MembroBanda carregar(Long id) {
        return membroRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Membro não encontrado."));
    }
}
