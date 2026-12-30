package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;

import java.util.List;

// O contato só vai para quem está com a conta aberta, e só se a pessoa quis mostrar.
public record PerfilPublicoResponse(String nome, String foto, String cor, String username, boolean publico, List<String> instrumentos, String nivel, String estilos,
                                    String cidade, String estado, String biografia, List<String> videos, boolean temContato, String email, String whatsapp,
                                    List<BandaDoMusico> bandas) {

    public record BandaDoMusico(String nome, String endereco, String foto, String funcao) {
    }

    public static PerfilPublicoResponse de(PerfilMusico p, boolean comContato, List<BandaDoMusico> bandas) {
        Usuario u = p.getUsuario();
        return new PerfilPublicoResponse(u.getNome(), u.getFoto(), p.getCor(), p.isPublico() ? u.getUsername() : null, p.isPublico(), itens(p.getInstrumentosPrincipais(), ", "),
                p.getNivelHabilidade(), p.getGenerosMusicais(), p.getCidade(), p.getEstado(), p.getBiografia(), itens(p.getLinkVideos(), "\n"),
                p.isMostraEmail() || p.isMostraWhatsapp() && p.getWhatsapp() != null && !p.getWhatsapp().isBlank(),
                comContato && p.isMostraEmail() ? u.getEmail() : null, comContato && p.isMostraWhatsapp() ? p.getWhatsapp() : null, bandas);
    }

    // O contato só aparece depois da aprovação. Aprovada, a pessoa que foi avisada mostra o que tem; as outras, só o que já é público no perfil.
    public static PerfilPublicoResponse doCandidato(PerfilMusico p, boolean aprovado, boolean avisado) {
        var r = de(p, aprovado, List.of());
        if (!aprovado || !avisado) return r;
        return new PerfilPublicoResponse(r.nome, r.foto, r.cor, r.username, r.publico, r.instrumentos, r.nivel, r.estilos, r.cidade, r.estado, r.biografia, r.videos,
                true, p.getUsuario().getEmail(), p.getWhatsapp(), r.bandas);
    }

    // Para quem ainda não teve contato com a pessoa: sem página ligada, vai só o básico.
    public static PerfilPublicoResponse resumo(PerfilMusico p) {
        return p.isPublico() ? de(p, true, List.of()) : new PerfilPublicoResponse(p.getUsuario().getNome(), null, null, null, false,
                itens(p.getInstrumentosPrincipais(), ", "), p.getNivelHabilidade(), p.getGenerosMusicais(), p.getCidade(), p.getEstado(),
                null, List.of(), false, null, null, List.of());
    }

    static List<String> itens(String texto, String separador) {
        return texto == null || texto.isBlank() ? List.of() : List.of(texto.split(separador));
    }
}
