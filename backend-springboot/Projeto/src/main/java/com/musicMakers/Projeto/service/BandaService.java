package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.BandaRequest;
import com.musicMakers.Projeto.domain.dto.BandaUpdateDTO;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BandaService {

    private final BandaRepository bandaRepository;
    private final MembroBandaRepository membroRepository;
    private final AutorizacaoService autorizacao;

    public Banda buscar(Long id) {
        autorizacao.exigirMembro(id);
        return carregar(id);
    }

    @Transactional
    public Banda criar(BandaRequest dados) {
        Usuario gestor = autorizacao.exigirContaGestor();
        Banda banda = new Banda();
        banda.setNome(dados.nome().trim());
        banda.setGeneroMusical(dados.generoMusical());
        banda.setDescricao(dados.descricao());
        banda.setDataFormacao(dados.dataFormacao());
        banda.setCidade(dados.cidade());
        banda.setEstado(dados.estado());
        banda.setContato(dados.contato());
        bandaRepository.save(banda);

        MembroBanda membro = new MembroBanda();
        membro.setBanda(banda);
        membro.setUsuario(gestor);
        membro.setFuncao("Fundador");
        membro.setGestor(true);
        membroRepository.save(membro);
        return banda;
    }

    @Transactional
    public Banda atualizar(Long id, BandaUpdateDTO dados) {
        autorizacao.exigirGestor(id);
        Banda banda = carregar(id);
        Campos.seInformado(dados.nome(), banda::setNome);
        Campos.seInformado(dados.generoMusical(), banda::setGeneroMusical);
        Campos.seInformado(dados.descricao(), banda::setDescricao);
        Campos.seInformado(dados.dataFormacao(), banda::setDataFormacao);
        Campos.seInformado(dados.cidade(), banda::setCidade);
        Campos.seInformado(dados.estado(), banda::setEstado);
        Campos.seInformado(dados.contato(), banda::setContato);
        return banda;
    }

    @Transactional
    public void excluir(Long id) {
        autorizacao.exigirGestor(id);
        bandaRepository.excluir(id);
    }

    @Transactional
    public void removerMembro(Long membroId) {
        MembroBanda membro = membroRepository.findById(membroId).orElseThrow(() -> ApiException.naoEncontrado("Membro não encontrado."));
        autorizacao.exigirGestor(membro.getBanda().getId());
        if (Boolean.TRUE.equals(membro.getGestor())) throw ApiException.conflito("O gestor não pode ser removido da banda.");
        membroRepository.excluir(membroId);
    }

    private Banda carregar(Long id) {
        return bandaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Banda não encontrada."));
    }
}
