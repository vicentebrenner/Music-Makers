package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.PerfilCompletoResponseDTO;
import com.musicMakers.Projeto.domain.dto.PerfilUpdateDTO;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PerfilMusicoService {

    private final PerfilMusicoRepository perfilRepository;
    private final DadosUsuarioService dadosUsuario;
    private final AutorizacaoService autorizacao;

    public PerfilCompletoResponseDTO buscar(Long usuarioId) {
        autorizacao.exigirProprioUsuario(usuarioId);
        return PerfilCompletoResponseDTO.fromEntities(autorizacao.usuarioAtual(), perfilRepository.findByUsuarioId(usuarioId));
    }

    @Transactional
    public PerfilCompletoResponseDTO salvar(Long usuarioId, PerfilUpdateDTO dados) {
        autorizacao.exigirProprioUsuario(usuarioId);
        Usuario usuario = dadosUsuario.atualizar(usuarioId, dados.getNome(), dados.getUsername(), dados.getCorAvatar());
        PerfilMusico perfil = Optional.ofNullable(perfilRepository.findByUsuarioId(usuarioId)).orElseGet(PerfilMusico::new);
        perfil.setUsuario(usuario);
        Campos.seInformado(dados.getWhatsapp(), perfil::setWhatsapp);
        Campos.seInformado(dados.getDataNascimento(), perfil::setDataNascimento);
        Campos.seInformado(dados.getLocalizacao(), perfil::setLocalizacao);
        Campos.seInformado(dados.getPais(), perfil::setPais);
        Campos.seInformado(dados.getEstado(), perfil::setEstado);
        Campos.seInformado(dados.getRegiao(), perfil::setRegiao);
        Campos.seInformado(dados.getCidade(), perfil::setCidade);
        Campos.seInformado(dados.getBairro(), perfil::setBairro);
        Campos.seInformado(dados.getFuncao(), perfil::setFuncao);
        Campos.seInformado(dados.getMinisteriosInteresse(), perfil::setMinisteriosInteresse);
        Campos.seInformado(dados.getFormacaoMusical(), perfil::setFormacaoMusical);
        Campos.seInformado(dados.getInstrumentosPrincipais(), perfil::setInstrumentosPrincipais);
        Campos.seInformado(dados.getBiografia(), perfil::setBiografia);
        Campos.seInformado(dados.getLinkVideos(), v -> perfil.setLinkVideos(Campos.videos(v)));
        Campos.seInformado(dados.getNivelHabilidade(), perfil::setNivelHabilidade);
        Campos.seInformado(dados.getTempoExperiencia(), perfil::setTempoExperiencia);
        Campos.seInformado(dados.getGenerosMusicais(), perfil::setGenerosMusicais);
        Campos.seInformado(dados.getInfluencias(), perfil::setInfluencias);
        Campos.seInformado(dados.getStatusBusca(), perfil::setStatusBusca);
        Campos.seInformado(dados.getDisponibilidade(), perfil::setDisponibilidade);
        Campos.seInformado(dados.getEquipamento(), perfil::setEquipamento);
        Campos.seInformado(dados.getRedesSociais(), perfil::setRedesSociais);
        Campos.seInformado(dados.getPublico(), perfil::setPublico);
        Campos.seInformado(dados.getMostraEmail(), perfil::setMostraEmail);
        Campos.seInformado(dados.getMostraWhatsapp(), perfil::setMostraWhatsapp);
        if (perfil.isPublico() && usuario.getUsername() == null) throw ApiException.invalido("Escolha um @usuário para ligar sua página.");
        return PerfilCompletoResponseDTO.fromEntities(usuario, perfilRepository.save(perfil));
    }
}
