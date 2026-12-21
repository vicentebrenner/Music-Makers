package com.musicMakers.Projeto;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AcessoTest extends ApiTest {

    private static final String LANCAMENTO = """
            {"tipo": "RECEITA", "valor": 10}""";
    private static final String MUSICA = """
            {"nome": "Outra"}""";

    private Conta dono;
    private Conta intruso;
    private Conta musico;
    private long banda;

    @BeforeEach
    void preparar() {
        dono = conta("GESTOR");
        intruso = conta("GESTOR");
        musico = conta("MUSICO");
        banda = banda(dono);
        banda(intruso);
    }

    private void negado(Conta conta, String metodo, String caminho, String json) {
        assertThat(chamar(metodo, caminho, conta, json).status()).as(metodo + " " + caminho).isEqualTo(403);
    }

    @Test
    void contaDeOutroUsuario() {
        String usuario = "/usuarios/" + musico.id();
        negado(intruso, "PUT", usuario + "/tipo", """
                {"tipoUsuario": "GESTOR"}""");
        negado(intruso, "PUT", usuario + "/senha", """
                {"senhaAtual": "%s", "novaSenha": "nova-senha-123"}""".formatted(SENHA));
        negado(intruso, "DELETE", usuario, """
                {"senha": "%s"}""".formatted(SENHA));
        negado(intruso, "GET", "/musicos/usuario/" + musico.id(), null);
        negado(intruso, "POST", "/musicos/usuario/" + musico.id() + "/completo", "{}");
        negado(intruso, "GET", "/gestores/usuario/" + dono.id(), null);
        negado(intruso, "POST", "/gestores/usuario/" + dono.id() + "/completo", "{}");
        entrar(musico.email());
    }

    @Test
    void bandaDeOutroGestor() {
        negado(intruso, "GET", "/bandas/" + banda, null);
        negado(intruso, "PUT", "/bandas/" + banda, """
                {"nome": "Tomada"}""");
        negado(intruso, "DELETE", "/bandas/" + banda, null);
        negado(intruso, "POST", "/bandas?idUsuario=" + dono.id(), """
                {"nome": "Em nome de outro"}""");
        negado(musico, "POST", "/bandas", """
                {"nome": "Músico não cria"}""");

        long membro = entrarNaBanda(dono, banda, musico);
        negado(intruso, "DELETE", "/bandas/membros/" + membro, null);
        negado(musico, "DELETE", "/bandas/membros/" + membro, null);
        negado(musico, "DELETE", "/bandas/" + banda, null);
    }

    @Test
    void financeiroERepertorioDeOutraBanda() {
        long lancamento = lancamento(dono, banda);
        long musica = musica(dono, banda);

        negado(intruso, "GET", "/financeiro/banda/" + banda, null);
        negado(intruso, "POST", "/financeiro/banda/" + banda, LANCAMENTO);
        negado(intruso, "PUT", "/financeiro/" + lancamento, LANCAMENTO);
        negado(intruso, "DELETE", "/financeiro/" + lancamento, null);
        negado(intruso, "GET", "/musicas/banda/" + banda, null);
        negado(intruso, "POST", "/musicas/banda/" + banda, MUSICA);
        negado(intruso, "PUT", "/musicas/" + musica, MUSICA);
        negado(intruso, "DELETE", "/musicas/" + musica, null);
    }

    @Test
    void convitesEPermissoesDeOutraBanda() {
        long convite = convidar(dono, banda, musico);
        negado(intruso, "GET", "/convites/enviados/" + banda, null);
        negado(intruso, "DELETE", "/convites/" + convite, null);
        negado(intruso, "PUT", "/convites/" + convite + "/aceitar", null);
        negado(intruso, "PUT", "/convites/" + convite + "/recusar", null);
        negado(intruso, "POST", "/convites", """
                {"bandaId": %d, "usuarioConvidadoId": %d}""".formatted(banda, intruso.id()));

        long membro = chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(200).id("$.membroId");
        negado(intruso, "GET", "/permissoes/banda/" + banda, null);
        negado(intruso, "GET", "/permissoes/membro/" + membro, null);
        negado(intruso, "PUT", "/permissoes/membro/" + membro, "{}");
        negado(musico, "PUT", "/permissoes/membro/" + membro, """
                {"financeiro": true}""");
        chamar("GET", "/permissoes/membro/" + membro, musico, null).exige(200);
    }

    @Test
    void vagasECandidaturasDeOutraBanda() {
        long vaga = vaga(dono, banda, "");
        perfilDeGuitarrista(musico);
        chamar("POST", "/candidaturas", musico, """
                {"vagaId": %d}""".formatted(vaga)).exige(200);
        long candidatura = chamar("GET", "/candidaturas/minhas", musico, null).exige(200).id("$[0].id");

        negado(intruso, "POST", "/vagas/banda/" + banda, """
                {"titulo": "X", "instrumento": "Baixo"}""");
        negado(intruso, "GET", "/vagas/banda/" + banda, null);
        negado(intruso, "PUT", "/vagas/" + vaga, """
                {"titulo": "X", "instrumento": "Baixo"}""");
        negado(intruso, "DELETE", "/vagas/" + vaga, null);
        negado(intruso, "GET", "/vagas/" + vaga + "/compativeis", null);
        negado(intruso, "GET", "/candidaturas/vaga/" + vaga, null);
        negado(intruso, "PUT", "/candidaturas/" + candidatura + "/aprovar", null);
        negado(intruso, "PUT", "/candidaturas/" + candidatura + "/rejeitar", null);
    }

    @Test
    void membroSoAcessaModuloLiberado() {
        long membro = entrarNaBanda(dono, banda, musico);
        long lancamento = lancamento(dono, banda);
        long musica = musica(dono, banda);

        negado(musico, "GET", "/financeiro/banda/" + banda, null);
        negado(musico, "POST", "/financeiro/banda/" + banda, LANCAMENTO);
        negado(musico, "PUT", "/financeiro/" + lancamento, LANCAMENTO);
        negado(musico, "DELETE", "/financeiro/" + lancamento, null);
        negado(musico, "GET", "/musicas/banda/" + banda, null);
        negado(musico, "DELETE", "/musicas/" + musica, null);
        negado(musico, "GET", "/permissoes/banda/" + banda, null);

        permitir(dono, membro, "financeiro");
        chamar("GET", "/financeiro/banda/" + banda, musico, null).exige(200);
        lancamento(musico, banda);
        negado(musico, "GET", "/musicas/banda/" + banda, null);

        permitir(dono, membro, "membros");
        chamar("GET", "/permissoes/banda/" + banda, musico, null).exige(200);
        negado(musico, "GET", "/financeiro/banda/" + banda, null);
    }

    @Test
    void idNoCorpoNaoAlteraRegistroDeOutro() {
        long lancamento = lancamento(dono, banda);
        long musica = musica(dono, banda);
        long bandaIntrusa = banda(intruso);

        chamar("POST", "/auth/register", null, """
                {"id": %d, "nome": "Invasor", "email": "invasor%d@teste.com", "senha": "%s"}""".formatted(dono.id(), dono.id(), SENHA)).exige(200);
        assertThat(entrar("invasor" + dono.id() + "@teste.com").id()).isNotEqualTo(dono.id());
        assertThat(entrar(dono.email()).id()).isEqualTo(dono.id());

        assertThat(chamar("POST", "/bandas", intruso, """
                {"id": %d, "nome": "Tomada"}""".formatted(banda)).exige(200).id("$.id")).isNotEqualTo(banda);
        assertThat(chamar("POST", "/financeiro/banda/" + bandaIntrusa, intruso, """
                {"id": %d, "tipo": "DESPESA", "valor": 1}""".formatted(lancamento)).exige(200).id("$.id")).isNotEqualTo(lancamento);
        assertThat(chamar("POST", "/musicas/banda/" + bandaIntrusa, intruso, """
                {"id": %d, "nome": "Tomada"}""".formatted(musica)).exige(200).id("$.id")).isNotEqualTo(musica);

        assertThat(chamar("GET", "/bandas/" + banda, dono, null).exige(200).<String>get("$.nome")).isEqualTo("Banda Teste");
        var lista = chamar("GET", "/financeiro/banda/" + banda, dono, null).exige(200);
        assertThat(lista.id("$[0].id")).isEqualTo(lancamento);
        assertThat(lista.<Number>get("$[0].valor").doubleValue()).isEqualTo(1500.5);
        assertThat(chamar("GET", "/musicas/banda/" + banda, dono, null).exige(200).<String>get("$[0].nome")).isEqualTo("Música Teste");
    }

    @Test
    void buscaEConviteNaoExpoemDadosPessoais() {
        perfilDeGuitarrista(musico);
        negado(musico, "GET", "/usuarios/buscar?nome=Conta", null);

        var busca = chamar("GET", "/usuarios/buscar?nome=" + musico.email(), dono, null).exige(200);
        assertThat(busca.id("$[0].id")).isEqualTo(musico.id());
        assertThat(busca.corpo()).doesNotContain(musico.email());

        convidar(dono, banda, musico);
        assertThat(chamar("GET", "/convites/enviados/" + banda, dono, null).exige(200).corpo()).doesNotContain("@teste.com");

        var compativeis = chamar("GET", "/vagas/" + vaga(dono, banda, "") + "/compativeis", dono, null).exige(200);
        List<Object> dele = compativeis.get("$[?(@.usuarioId == %d)]".formatted(musico.id()));
        assertThat(dele).hasSize(1);
        assertThat(dele.toString()).doesNotContain("00000-0000", "@teste.com");
    }
}
