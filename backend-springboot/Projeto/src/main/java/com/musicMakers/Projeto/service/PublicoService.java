package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.BandaPublicaResponse;
import com.musicMakers.Projeto.domain.dto.PerfilPublicoResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.*;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

// Página desligada responde igual a página que não existe. Só o dono vê a própria antes de ligar.
@Service
@RequiredArgsConstructor
public class PublicoService {

    private final PerfilMusicoRepository perfilRepository;
    private final BandaRepository bandaRepository;
    private final MembroBandaRepository membroRepository;
    private final EventoRepository eventoRepository;
    private final VagaRepository vagaRepository;
    private final AutorizacaoService autorizacao;
    private final BloqueioRepository bloqueioRepository;

    @Transactional(readOnly = true)
    public PerfilPublicoResponse musico(String username) {
        Long eu = eu();
        var perfil = perfilRepository.porUsername(username).filter(p -> p.isPublico() && !p.getUsuario().isSuspensa() || p.getUsuario().getId().equals(eu))
                .filter(p -> eu == null || !bloqueioRepository.entre(eu, p.getUsuario().getId()))
                .orElseThrow(PublicoService::naoEncontrada);
        var bandas = membroRepository.findByUsuarioIdOrderById(perfil.getUsuario().getId()).stream()
                .filter(m -> m.getBanda().isPublica())
                .map(m -> new PerfilPublicoResponse.BandaDoMusico(m.getBanda().getNome(), m.getBanda().getEndereco(), m.getBanda().getFoto(), m.getFuncao())).toList();
        return PerfilPublicoResponse.de(perfil, autorizacao.usuarioOpcional().filter(u -> !u.isDemonstracao()).isPresent(), bandas);
    }

    @Transactional(readOnly = true)
    public BandaPublicaResponse banda(String endereco) {
        Long eu = eu();
        Banda banda = bandaRepository.findByEndereco(endereco.toLowerCase())
                .filter(b -> b.isPublica() || eu != null && membroRepository.existsByBandaIdAndUsuarioId(b.getId(), eu))
                .filter(b -> eu == null || !bloqueioRepository.existsByUsuarioIdAndBandaId(eu, b.getId()))
                .orElseThrow(PublicoService::naoEncontrada);
        var membros = membroRepository.findByBandaIdOrderById(banda.getId());
        var comPagina = perfilRepository.comPagina(membros.stream().map(m -> m.getUsuario().getId()).toList());
        var integrantes = membros.stream().map(m -> {
            Usuario u = m.getUsuario();
            return comPagina.contains(u.getId()) ? new BandaPublicaResponse.Integrante(u.getNome(), u.getFoto(), m.getFuncao(), u.getUsername())
                    : new BandaPublicaResponse.Integrante(u.getNome().trim().split("\\s+")[0], null, m.getFuncao(), null);
        }).toList();
        var shows = eventoRepository.showsPublicos(banda.getId(), EventoService.agora()).stream()
                .map(e -> new BandaPublicaResponse.Show(e.getTitulo(), e.getInicio(), e.getLocal())).toList();
        var vagas = vagaRepository.abertasDaBanda(banda.getId(), LocalDate.now()).stream()
                .map(v -> new BandaPublicaResponse.VagaAberta(v.getId(), v.getTitulo())).toList();
        return BandaPublicaResponse.de(banda, integrantes, shows, vagas);
    }

    private Long eu() {
        return autorizacao.usuarioOpcional().map(Usuario::getId).orElse(null);
    }

    private static ApiException naoEncontrada() {
        return ApiException.naoEncontrado("Página não encontrada.");
    }
}
