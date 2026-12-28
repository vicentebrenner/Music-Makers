package com.musicMakers.Projeto;

import com.jayway.jsonpath.JsonPath;
import com.musicMakers.Projeto.security.GoogleLogin;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

class TermosEBloqueioTest extends ApiTest {

    @Test
    void semAceitarOsTermosSoOlha() {
        String email = "semtermos@teste.com";
        chamar("POST", "/conta", null, "{\"nome\": \"Sem Termos\", \"email\": \"" + email + "\", \"senha\": \"" + SENHA + "\", \"tipoUsuario\": \"GESTOR\"}").exige(200);
        confirmarEmail(email);
        Conta conta = entrar(email);
        assertThat(chamar("GET", "/sessao", conta, null).<Boolean>get("$.aceitouTermos")).isFalse();
        chamar("GET", "/bandas", conta, null).exige(200);
        chamar("POST", "/bandas", conta, "{\"nome\": \"Banda\"}").exige(403);
        chamar("POST", "/bloqueios", conta, "{\"origem\": \"MUSICO\", \"alvo\": \"x\"}").exige(403);

        chamar("PUT", "/conta/termos", conta, null).exige(200);
        assertThat(chamar("GET", "/sessao", conta, null).<Boolean>get("$.aceitouTermos")).isTrue();
        chamar("POST", "/bandas", conta, "{\"nome\": \"Banda\"}").exige(200);
        assertThat(chamar("GET", "/sessao", conta("MUSICO"), null).<Boolean>get("$.aceitouTermos")).isTrue();
    }

    @Test
    void contaNovaDoGoogleAceitaDepoisEPodeExcluirSemAceitar() {
        when(googleLogin.verificar("nova")).thenReturn(new GoogleLogin.Pessoa("google-termos@teste.com", "Nova", null));
        var entrada = chamar("POST", "/sessao/google", null, "{\"credential\": \"nova\"}").exige(200);
        assertThat(entrada.<Boolean>get("$.aceitouTermos")).isFalse();
        // Senha errada: passou dos termos e chegou na exclusão
        chamar("DELETE", "/usuarios/" + entrada.id("$.id"), new Conta(entrada.id("$.id"), "", entrada.token()), "{\"senha\": \"errada-123\"}").exige(400);
    }

    @Test
    void bandaBloqueadaSomeEOConviteDelaNaoChega() {
        Conta gestora = conta("GESTOR");
        Conta musico = conta("MUSICO");
        long banda = banda(gestora);
        String endereco = "bloqueada-" + banda;
        chamar("PUT", "/bandas/" + banda, gestora, "{\"publica\": true, \"endereco\": \"" + endereco + "\"}").exige(200);
        perfil(musico, "Baixo");
        long vaga = vaga(gestora, banda);
        assertThat(vagas(musico)).contains((int) vaga);
        assertThat(compativeis(gestora, vaga)).contains((int) musico.id());

        bloquear(musico, "VAGA", vaga).exige(200);
        bloquear(musico, "BANDA", endereco).exige(200);
        chamar("GET", "/publico/bandas/" + endereco, musico, null).exige(404);
        chamar("GET", "/publico/vagas/" + vaga, musico, null).exige(404);
        assertThat(vagas(musico)).doesNotContain((int) vaga);
        assertThat(compativeis(gestora, vaga)).doesNotContain((int) musico.id());
        // Para os outros e para quem não entrou, nada muda
        chamar("GET", "/publico/bandas/" + endereco, null, null).exige(200);

        // A banda convida e recebe a resposta de sempre
        convidar(gestora, banda, musico);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).corpo()).isEqualTo("[]");
        assertThat(chamar("GET", "/sessao", musico, null).id("$.convitesPendentes")).isZero();
        assertThat(chamar("GET", "/avisos", musico, null).corpo()).doesNotContain("CONVITE");

        var bloqueados = chamar("GET", "/bloqueios", musico, null);
        assertThat(bloqueados.<List<?>>get("$")).hasSize(1);
        long id = bloqueados.id("$[0].id");
        chamar("DELETE", "/bloqueios/" + id, gestora, null).exige(200);
        assertThat(chamar("GET", "/bloqueios", musico, null).<List<?>>get("$")).hasSize(1);
        chamar("DELETE", "/bloqueios/" + id, musico, null).exige(200);
        assertThat(vagas(musico)).contains((int) vaga);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).<List<?>>get("$")).hasSize(1);
    }

    @Test
    void conviteDaParaBloquearABandaMasSoOProprio() {
        Conta gestora = conta("GESTOR");
        Conta musico = conta("MUSICO");
        long banda = banda(gestora);
        long convite = convidar(gestora, banda, musico);
        bloquear(gestora, "CONVITE", convite).exige(404);
        bloquear(musico, "CONVITE", convite).exige(200);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).corpo()).isEqualTo("[]");
    }

    @Test
    void entrePessoasValeParaOsDoisLados() {
        Conta ana = conta("MUSICO");
        Conta beto = conta("GESTOR");
        for (Conta c : List.of(ana, beto)) perfil(c, "Baixo");
        bloquear(ana, "MUSICO", "musico" + beto.id()).exige(200);
        for (var par : List.of(List.of(ana, beto), List.of(beto, ana))) {
            chamar("GET", "/publico/musicos/musico" + par.get(1).id(), par.get(0), null).exige(404);
        }
        chamar("GET", "/publico/musicos/musico" + beto.id(), null, null).exige(200);
        banda(beto);
        assertThat(chamar("GET", "/usuarios/buscar?nome=musico" + ana.id(), beto, null).exige(200).corpo()).isEqualTo("[]");
        assertThat(chamar("GET", "/usuarios/buscar?nome=musico" + ana.id(), conta("GESTOR"), null).<List<?>>get("$")).hasSize(1);
        bloquear(ana, "MUSICO", "musico" + ana.id()).exige(409);
    }

    @Test
    void candidaturaDeQuemFoiBloqueadoNaoApareceParaABanda() {
        Conta gestora = conta("GESTOR");
        Conta musico = conta("MUSICO");
        Conta outro = conta("MUSICO");
        long banda = banda(gestora);
        long vaga = vaga(gestora, banda);
        for (Conta c : List.of(musico, outro)) {
            perfil(c, "Baixo");
            chamar("POST", "/candidaturas", c, "{\"vagaId\": %d}".formatted(vaga));
        }
        var lista = chamar("GET", "/candidaturas/vaga/" + vaga, gestora, null).exige(200);
        assertThat(lista.<List<?>>get("$")).hasSize(2);
        bloquear(outro, "CANDIDATURA", lista.id("$[0].id")).exige(403);
        bloquear(gestora, "CANDIDATURA", lista.id("$[0].id")).exige(200);

        assertThat(chamar("GET", "/candidaturas/vaga/" + vaga, gestora, null).<List<?>>get("$")).hasSize(1);
        assertThat(chamar("GET", "/publico/vagas/" + vaga, gestora, null).id("$.pendentes")).isEqualTo(1);
        assertThat(chamar("GET", "/vagas/banda/" + banda, gestora, null).id("$[0].pendentes")).isEqualTo(1);
        // Quem foi bloqueado continua vendo a candidatura como antes
        assertThat(chamar("GET", "/candidaturas/minhas", musico, null).corpo()).contains("PENDENTE");
    }

    @Test
    void naoBloqueiaAPropriaBandaNemQuemNaoVe() {
        Conta gestora = conta("GESTOR");
        long vaga = vaga(gestora, banda(gestora));
        bloquear(gestora, "VAGA", vaga).exige(409);
        Conta escondido = conta("MUSICO");
        chamar("POST", "/musicos/usuario/" + escondido.id() + "/completo", escondido, "{\"username\": \"escondido" + escondido.id() + "\"}").exige(200);
        bloquear(gestora, "MUSICO", "escondido" + escondido.id()).exige(404);
        bloquear(gestora, "CONVITE", "abc").exige(404);
        assertThat(chamar("GET", "/conta/dados", gestora, null).corpo()).contains("\"bloqueios\"");
    }

    private Resposta bloquear(Conta quem, String origem, Object alvo) {
        return chamar("POST", "/bloqueios", quem, "{\"origem\": \"%s\", \"alvo\": \"%s\"}".formatted(origem, alvo));
    }

    private void perfil(Conta conta, String instrumento) {
        chamar("POST", "/musicos/usuario/" + conta.id() + "/completo", conta,
                "{\"username\": \"musico%d\", \"publico\": true, \"instrumentosPrincipais\": \"%s\", \"cidade\": \"Montenegro\"}".formatted(conta.id(), instrumento)).exige(200);
    }

    private long vaga(Conta gestora, long banda) {
        return chamar("POST", "/vagas/banda/" + banda, gestora, "{\"titulo\": \"Baixista\", \"instrumento\": \"Baixo\"}").exige(200).id("$.id");
    }

    private List<Integer> vagas(Conta conta) {
        return JsonPath.read(chamar("GET", "/vagas?instrumento=Baixo", conta, null).exige(200).corpo(), "$.vagas[*].id");
    }

    private List<Integer> compativeis(Conta gestora, long vaga) {
        return JsonPath.read(chamar("GET", "/vagas/" + vaga + "/compativeis", gestora, null).exige(200).corpo(), "$[*].usuarioId");
    }
}
