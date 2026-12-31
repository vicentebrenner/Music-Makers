package com.musicMakers.Projeto.service;

import java.util.Map;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.BandaRequest;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.BandaUpdateDTO;
import com.musicMakers.Projeto.domain.dto.PaginaDaBandaResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BandaService {

    private static final int POR_DONO = 5;

    private final BandaRepository bandaRepository;
    private final MembroBandaRepository membroRepository;
    private final UsuarioRepository usuarioRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;

    public PaginaDaBandaResponse buscar(Long id) {
        autorizacao.exigirMembro(id);
        return PaginaDaBandaResponse.de(carregar(id));
    }

    @Transactional
    public BandaResumo criar(BandaRequest dados) {
        // Pedidos juntos contam um de cada vez
        Usuario gestor = usuarioRepository.travar(autorizacao.usuarioAtual().getId());
        if (membroRepository.countByUsuarioIdAndDonoTrueAndBanda_TesteDeIsNull(gestor.getId()) >= POR_DONO) throw ApiException.conflito("Você já é dono de 5 bandas.");
        Banda banda = new Banda();
        banda.setNome(dados.nome().trim());
        banda.setGeneroMusical(dados.generoMusical());
        banda.setDescricao(dados.descricao());
        banda.setCidade(dados.cidade());
        banda.setEstado(dados.estado());
        banda.setContato(dados.contato());
        bandaRepository.save(banda);

        MembroBanda membro = new MembroBanda();
        membro.setBanda(banda);
        membro.setUsuario(gestor);
        membro.setFuncao("Fundador");
        membro.setGestor(true);
        membro.setDono(true);
        membroRepository.save(membro);
        return BandaResumo.de(banda);
    }

    @Transactional
    public BandaResumo atualizar(Long id, BandaUpdateDTO dados) {
        autorizacao.exigirGestor(id);
        Banda banda = carregar(id);
        var antes = campos(banda);
        Campos.seInformado(dados.nome(), n -> banda.setNome(n.trim()));
        Campos.seInformado(dados.generoMusical(), banda::setGeneroMusical);
        Campos.seInformado(dados.descricao(), banda::setDescricao);
        Campos.seInformado(dados.cidade(), banda::setCidade);
        Campos.seInformado(dados.estado(), banda::setEstado);
        Campos.seInformado(dados.contato(), banda::setContato);
        Campos.seInformado(dados.videos(), v -> banda.setVideos(Campos.videos(v)));
        Campos.seInformado(dados.cor(), c -> banda.setCor(Campos.limpar(c)));
        Campos.seInformado(dados.publica(), banda::setPublica);
        if (dados.endereco() != null) {
            String endereco = Campos.endereco(dados.endereco());
            if (endereco != null && bandaRepository.existsByEnderecoAndIdNot(endereco, id)) throw ApiException.conflito("Este endereço já está em uso.");
            banda.setEndereco(endereco);
        }
        if (banda.isPublica() && banda.getTesteDe() != null) throw ApiException.conflito("A Banda de Teste não tem página pública.");
        if (banda.isPublica() && banda.isBloqueada()) throw ApiException.acessoNegado("Este conteúdo foi retirado do ar pela equipe do app. Dúvidas? Escreva para contato@vicentebrenner.com.");
        if (banda.isPublica() && banda.getEndereco() == null) throw ApiException.invalido("Escolha um endereço para ligar a página.");
        historico.registrar(Tipo.BANDA_MUDADA, banda, null, antes, campos(banda));
        return BandaResumo.de(banda);
    }

    private static Map<String, String> campos(Banda b) {
        return HistoricoService.campos("nome", b.getNome(), "estilo", b.getGeneroMusical(), "descricao", b.getDescricao(), "cidade", b.getCidade(),
                "estado", b.getEstado(), "contato", b.getContato(), "videos", b.getVideos(), "cor", b.getCor(), "publica", b.isPublica(), "endereco", b.getEndereco());
    }

    @Transactional
    public void excluir(Long id) {
        autorizacao.exigirDono(id);
        if (carregar(id).getTesteDe() != null) throw ApiException.conflito("Para remover a Banda de Teste, desligue o modo de teste em Configurações.");
        bandaRepository.excluir(id);
    }

    private Banda carregar(Long id) {
        return bandaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Banda não encontrada."));
    }
}
