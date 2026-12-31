package com.musicMakers.Projeto;

import com.jayway.jsonpath.JsonPath;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.security.TokenAleatorio;
import com.musicMakers.Projeto.service.Demonstracao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminTest extends ApiTest {

    private static final String CAMINHO = "/endereco-de-admin-somente-nos-testes";

    @Autowired
    private Environment ambiente;

    @Autowired
    private Demonstracao demonstracao;

    @BeforeEach
    void contasDoGoogle() {
        when(googleLogin.verificar("dona")).thenReturn(new GoogleLogin.Pessoa("dona@teste.com", "Dona", null));
        when(googleLogin.verificar("dono")).thenReturn(new GoogleLogin.Pessoa("Dono@Teste.com", "Dono", null));
        when(googleLogin.verificar("estranho")).thenReturn(new GoogleLogin.Pessoa("estranho@teste.com", "Estranho", null));
        when(googleLogin.verificar("falsa")).thenThrow(ApiException.naoAutenticado("Não foi possível entrar com o Google."));
    }

    @Test
    void soOEnderecoSecretoMostraAPagina() {
        var pagina = pedir("GET", CAMINHO, null, null);
        assertThat(pagina.body()).contains("<title>admin</title>");
        assertThat(pagina.headers().firstValue("Cache-Control")).hasValue("no-store");
        assertThat(pagina.headers().firstValue("X-Robots-Tag")).hasValue("noindex");
        for (String outro : new String[]{"/admin", CAMINHO + "x", CAMINHO + "/", CAMINHO.toUpperCase()}) {
            assertThat(pedir("GET", outro, null, null).body()).as(outro).contains("<title>site</title>");
        }
        assertThat(pedir("GET", "/admin.html", null, null).statusCode()).isEqualTo(404);
    }

    @Test
    void entraVeOsRegistrosESai() {
        for (String conta : new String[]{"dona", "dono"}) {
            var entrada = entrarComo(conta);
            assertThat(entrada.body()).isEqualTo("{\"email\":\"" + conta + "@teste.com\"}");
            assertThat(entrada.headers().firstValue("Set-Cookie").orElseThrow()).contains("HttpOnly", "SameSite=Strict", "Max-Age=86400");
            String cookie = cookie(entrada);

            assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
            assertThat(pedir("GET", CAMINHO + "/api/registros", cookie, null).body()).contains("ENTROU", conta + "@teste.com");
            assertThat(pedir("DELETE", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
            assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(204);
            assertThat(pedir("GET", CAMINHO + "/api/registros", cookie, null).statusCode()).isEqualTo(401);
        }
    }

    @Test
    void maisNinguemEntra() {
        var recusada = entrarComo("estranho");
        assertThat(recusada.statusCode()).isEqualTo(403);
        assertThat(recusada.headers().firstValue("Set-Cookie")).isEmpty();
        assertThat(entrarComo("falsa").statusCode()).isEqualTo(401);

        // Conta normal do app, mesmo de gestor, não abre a área de admin, e a de admin não abre o app
        assertThat(pedir("GET", CAMINHO + "/api/registros", null, null).statusCode()).isEqualTo(401);
        assertThat(pedir("GET", CAMINHO + "/api/registros", "sessao=" + conta("GESTOR").token(), null).statusCode()).isEqualTo(401);
        String cookie = cookie(entrarComo("dona"));
        assertThat(pedir("GET", "/api/bandas", cookie.replace("admin=", "sessao="), null).statusCode()).isEqualTo(401);

        var registros = pedir("GET", CAMINHO + "/api/registros", cookie, null).body();
        assertThat(registros).contains("RECUSADO").doesNotContain("estranho");
    }

    @Test
    void sessaoVenceEQuemSaiDaListaPerdeOAcesso() {
        String vencida = cookie(entrarComo("dona"));
        banco.update("UPDATE admin_sessao SET expira_em = now() - interval '1 second' WHERE token_hash = ?", hash(vencida));
        assertThat(pedir("GET", CAMINHO + "/api/registros", vencida, null).statusCode()).isEqualTo(401);

        String removida = cookie(entrarComo("dona"));
        banco.update("UPDATE admin_sessao SET email = 'antigo@teste.com' WHERE token_hash = ?", hash(removida));
        assertThat(pedir("GET", CAMINHO + "/api/registros", removida, null).statusCode()).isEqualTo(401);
    }

    @Test
    void mostraQuemUsaSemAbrirOConteudoDasBandas() {
        String cookie = cookie(entrarComo("dona"));
        var antes = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        Conta gestora = conta("GESTOR");
        Conta musico = conta("MUSICO");
        long banda = banda(gestora);
        entrarNaBanda(gestora, banda, musico);
        chamar("POST", "/musicas/banda/" + banda, gestora, "{\"nome\": \"Música Secreta\", \"status\": \"NOVA\"}").exige(200);
        for (int i = 0; i < 2; i++) chamar("POST", "/conta/acesso", gestora, "{\"celular\": true, \"instalado\": true}").exige(200);
        chamar("POST", "/conta/acesso", gestora, "{\"celular\": false, \"instalado\": false}").exige(200);
        banco.update("UPDATE usuario SET data_cadastro = now() - interval '20 days' WHERE id = ?", gestora.id());

        String resumo = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        assertThat(mais(antes, resumo, "contas")).isEqualTo(2);
        assertThat(mais(antes, resumo, "bandas")).isEqualTo(1);
        assertThat(mais(antes, resumo, "ativosHoje")).isEqualTo(1);
        assertThat(mais(antes, resumo, "ativos30")).isEqualTo(1);
        assertThat(mais(antes, resumo, "novas7")).isEqualTo(1);
        assertThat(mais(antes, resumo, "novas30")).isEqualTo(2);
        assertThat(mais(antes, resumo, "antigas")).isEqualTo(1);
        assertThat(mais(antes, resumo, "voltaram")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(resumo, "$.dias.length()")).isEqualTo(30);

        String achada = pedir("GET", CAMINHO + "/api/usuarios?busca=" + gestora.email().toUpperCase(), cookie, null).body();
        assertThat(JsonPath.<Integer>read(achada, "$.itens.length()")).isEqualTo(1);
        assertThat(achada).contains("\"celular\":true", "\"computador\":true", "\"instalado\":true", "Banda Teste").doesNotContain("senha");
        assertThat(pedir("GET", CAMINHO + "/api/usuarios?busca=" + musico.email(), cookie, null).body()).contains("\"ultimoAcesso\":null");

        String bandas = pedir("GET", CAMINHO + "/api/bandas", cookie, null).body();
        assertThat(JsonPath.<Integer>read(bandas, "$.itens[0].musicas")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(bandas, "$.itens[0].integrantes")).isEqualTo(2);
        assertThat(bandas).doesNotContain("Música Secreta");
        assertThat(pedir("GET", CAMINHO + "/api/uso", cookie, null).body()).contains("REPERTORIO", "NEGOCIACOES").doesNotContain("Música Secreta");
        assertThat(chamar("GET", "/conta/dados", gestora, null).corpo()).contains("\"acessos\"");
    }

    @Test
    void filtraEOrdenaAsListas() {
        String cookie = cookie(entrarComo("dona"));
        Conta velha = conta("GESTOR"), nova = conta("MUSICO");
        String marca = "filtro" + velha.id();
        banco.update("UPDATE usuario SET nome = ?, data_cadastro = '2025-01-10', suspensa = true, email_verificado = false WHERE id = ?", "B " + marca, velha.id());
        banco.update("UPDATE usuario SET nome = ? WHERE id = ?", "A " + marca, nova.id());
        long banda = banda(nova);
        banco.update("UPDATE banda SET nome = ? WHERE id = ?", marca, banda);
        banco.update("INSERT INTO acesso VALUES (?, '2026-01-10', true, false)", velha.id());

        for (String filtro : new String[]{"NOVAS7", "NOVAS30", "MUSICOS"}) assertThat(achados(cookie, "usuarios", marca, filtro)).as(filtro).containsExactly((int) nova.id());
        for (String filtro : new String[]{"PARADAS", "SEM_CONFIRMAR", "SEM_BANDA", "SUSPENSAS", "GESTORES"}) assertThat(achados(cookie, "usuarios", marca, filtro)).as(filtro).containsExactly((int) velha.id());
        assertThat(achados(cookie, "usuarios", marca, "TODAS&ordem=ACESSO")).containsExactly((int) velha.id(), (int) nova.id());
        for (String ordem : new String[]{"CADASTRO", "NOME"}) assertThat(achados(cookie, "usuarios", marca, "TODAS&ordem=" + ordem)).as(ordem).containsExactly((int) nova.id(), (int) velha.id());

        for (String ordem : new String[]{"MUDANCA", "CRIACAO", "INTEGRANTES", "NOME"}) assertThat(achados(cookie, "bandas", marca, "TODAS&ordem=" + ordem)).as(ordem).containsExactly((int) banda);
        for (String filtro : new String[]{"NOVAS30", "SO_UMA_PESSOA"}) assertThat(achados(cookie, "bandas", marca, filtro)).as(filtro).containsExactly((int) banda);
        assertThat(achados(cookie, "bandas", marca, "PARADAS")).isEmpty();

        banco.update("UPDATE banda SET bloqueada = true WHERE id = ?", banda);
        for (String filtro : new String[]{"TODOS", "BANDAS", "BLOQUEADOS"}) assertThat(achados(cookie, "publicos", marca, filtro)).as(filtro).containsExactly((int) banda);
        for (String filtro : new String[]{"MUSICOS", "VAGAS"}) assertThat(achados(cookie, "publicos", marca, filtro)).as(filtro).isEmpty();

        agir(cookie, "GET", "/usuarios?mostrar=outro", null, 400);
        agir(cookie, "GET", "/usuarios?ordem=u.senha", null, 400);
    }

    @Test
    void demonstracaoFicaForaDasListasMasContaAsEntradas() {
        String cookie = cookie(entrarComo("dona"));
        var antes = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        chamar("POST", "/sessao/demonstracao", null, null).exige(200);
        assertThat(mais(antes, pedir("GET", CAMINHO + "/api/resumo", cookie, null).body(), "demonstracao30")).isEqualTo(1);
        assertThat(pedir("GET", CAMINHO + "/api/usuarios?busca=musicmakers.invalid", cookie, null).body()).contains("\"itens\":[]");
    }

    @Test
    void nenhumDadoSaiSemSessao() {
        for (String dado : new String[]{"resumo", "usuarios", "bandas", "uso", "registros", "saude", "denuncias", "denuncias/total", "feedbacks", "avisos", "publicos", "%75suarios"}) {
            assertThat(pedir("GET", CAMINHO + "/api/" + dado, null, null).statusCode()).as(dado).isEqualTo(401);
        }
    }

    @Test
    void suspendeEReativaConta() {
        String cookie = cookie(entrarComo("dona"));
        Conta gestora = conta("GESTOR");
        long banda = banda(gestora);
        String conta = "/usuarios/" + gestora.id();
        agir(cookie, "PUT", conta + "/suspensao", null, 200);
        chamar("GET", "/bandas/" + banda, gestora, null).exige(401);
        assertThat(login(gestora.email(), SENHA).exige(409).corpo()).contains("contato@vicentebrenner.com");
        when(googleLogin.verificar("suspensa")).thenReturn(new GoogleLogin.Pessoa(gestora.email(), "Suspensa", null));
        chamar("POST", "/sessao/google", null, "{\"credential\": \"suspensa\"}").exige(409);
        assertThat(agir(cookie, "GET", "/usuarios?busca=" + gestora.email(), null, 200)).contains("\"suspensa\":true");

        agir(cookie, "DELETE", conta + "/suspensao", null, 200);
        String token = login(gestora.email(), SENHA).exige(200).token();
        agir(cookie, "DELETE", conta + "/sessoes", null, 200);
        chamarComToken("GET", "/bandas", token, null).exige(401);

        assertThat(agir(cookie, "GET", "/registros", null, 200)).contains("SUSPENDEU", "REATIVOU", "ENCERROU_SESSOES", gestora.email());
    }

    @Test
    void adminEDemonstracaoNaoSaoSuspensos() {
        String cookie = cookie(entrarComo("dona"));
        Conta conta = conta("MUSICO");
        banco.update("UPDATE usuario SET email = 'Dono@teste.com' WHERE id = ?", conta.id());
        agir(cookie, "PUT", "/usuarios/" + conta.id() + "/suspensao", null, 409);
        banco.update("DELETE FROM usuario WHERE id = ?", conta.id());
        Long demonstracao = banco.queryForObject("SELECT min(id) FROM usuario WHERE demonstracao", Long.class);
        agir(cookie, "PUT", "/usuarios/" + demonstracao + "/suspensao", null, 404);
    }

    @Test
    void reenviaConfirmacaoSoParaQuemFalta() {
        String cookie = cookie(entrarComo("dona"));
        Conta conta = conta("MUSICO");
        agir(cookie, "POST", "/usuarios/" + conta.id() + "/confirmacao", null, 409);
        banco.update("UPDATE usuario SET email_verificado = false WHERE id = ?", conta.id());
        // O do cadastro acabou de sair
        agir(cookie, "POST", "/usuarios/" + conta.id() + "/confirmacao", null, 409);
        banco.update("UPDATE link_email SET criado_em = criado_em - interval '2 minutes' WHERE usuario_id = ?", conta.id());
        clearInvocations(emailService);
        agir(cookie, "POST", "/usuarios/" + conta.id() + "/confirmacao", null, 200);
        verify(emailService).enviar(eq("VERIFICAR"), any(), any());
    }

    @Test
    void tiraDoArEODonoNaoReligaSemLiberar() {
        String cookie = cookie(entrarComo("dona"));
        Conta gestora = conta("GESTOR");
        long banda = banda(gestora);
        String endereco = "banda-" + banda;
        String ligar = "{\"publica\": true, \"endereco\": \"" + endereco + "\"}";
        chamar("PUT", "/bandas/" + banda, gestora, ligar).exige(200);
        String vaga = "{\"titulo\": \"Vaga Teste %d\", \"instrumento\": \"Baixo\", \"status\": \"ABERTA\"}".formatted(banda);
        long idVaga = chamar("POST", "/vagas/banda/" + banda, gestora, vaga).id("$.id");
        chamar("POST", "/musicos/usuario/" + gestora.id() + "/completo", gestora, "{\"username\": \"pessoa%d\", \"publico\": true}".formatted(banda)).exige(200);
        long idPerfil = banco.queryForObject("SELECT id FROM perfil_musico WHERE usuario_id = ?", Long.class, gestora.id());
        assertThat(agir(cookie, "GET", "/publicos", null, 200)).contains("/b/" + endereco, "/v/" + idVaga, "/m/pessoa" + banda);

        String[] itens = {"/publicos/BANDA/" + banda, "/publicos/VAGA/" + idVaga, "/publicos/MUSICO/" + idPerfil};
        for (String item : itens) agir(cookie, "PUT", item + "/bloqueio", null, 200);
        chamar("GET", "/publico/bandas/" + endereco, null, null).exige(404);
        chamar("GET", "/publico/musicos/pessoa" + banda, null, null).exige(404);
        chamar("GET", "/publico/vagas/" + idVaga, null, null).exige(404);
        chamar("PUT", "/bandas/" + banda, gestora, ligar).exige(403);
        chamar("PUT", "/vagas/" + idVaga, gestora, vaga).exige(403);
        chamar("POST", "/musicos/usuario/" + gestora.id() + "/completo", gestora, "{\"publico\": true}").exige(403);
        assertThat(chamar("GET", "/avisos", gestora, null).exige(200).corpo()).contains("FORA_DO_AR", "\"bandaId\":null", "@pessoa" + banda);

        for (String item : itens) agir(cookie, "DELETE", item + "/bloqueio", null, 200);
        chamar("PUT", "/bandas/" + banda, gestora, ligar).exige(200);
        chamar("GET", "/publico/bandas/" + endereco, null, null).exige(200);
        agir(cookie, "PUT", "/usuarios/" + gestora.id() + "/suspensao", null, 200);
        chamar("GET", "/publico/musicos/pessoa" + banda, null, null).exige(404);
    }

    @Test
    void avisaTodosMenosADemonstracao() {
        String cookie = cookie(entrarComo("dona"));
        Conta musico = conta("MUSICO");
        Conta estrangeiro = conta("MUSICO");
        banco.update("UPDATE usuario SET idioma = 'en' WHERE id = ?", estrangeiro.id());
        String aviso = "{\"texto\": \"%s\", \"textoIngles\": \"%s\"}";
        agir(cookie, "POST", "/avisos", aviso.formatted(" ", "News"), 400);
        agir(cookie, "POST", "/avisos", aviso.formatted("Novidade", " "), 400);
        agir(cookie, "POST", "/avisos", aviso.formatted("Novidade", "a".repeat(251)), 400);
        int pessoas = JsonPath.read(agir(cookie, "GET", "/avisos", null, 200), "$.pessoas");
        assertThat(JsonPath.<Integer>read(agir(cookie, "POST", "/avisos", aviso.formatted("Novidade no app", "News in the app"), 200), "$.pessoas")).isEqualTo(pessoas);
        assertThat(chamar("GET", "/avisos", musico, null).corpo()).contains("COMUNICADO", "Novidade no app").doesNotContain("News in the app");
        assertThat(chamar("GET", "/avisos", estrangeiro, null).corpo()).contains("COMUNICADO", "News in the app").doesNotContain("Novidade no app");
        assertThat(banco.queryForObject("SELECT count(*) FROM aviso a JOIN usuario u ON u.id = a.usuario_id WHERE u.demonstracao AND a.tipo = 'COMUNICADO'", Integer.class)).isZero();
    }

    @Test
    void nenhumControleFuncionaSemSessao() {
        Conta conta = conta("MUSICO");
        for (String pedido : new String[]{"PUT /usuarios/%d/suspensao", "DELETE /usuarios/%d/sessoes", "POST /usuarios/%d/confirmacao", "PUT /publicos/BANDA/%d/bloqueio", "POST /avisos"}) {
            String[] partes = pedido.formatted(conta.id()).split(" ");
            assertThat(pedir(partes[0], CAMINHO + "/api" + partes[1], "sessao=" + conta.token(), "{\"texto\": \"Oi\"}").statusCode()).as(pedido).isEqualTo(401);
        }
        // Pedido vindo de um subdomínio vizinho também não vale
        String cookie = cookie(entrarComo("dona"));
        assertThat(pedir("PUT", CAMINHO + "/api/usuarios/" + conta.id() + "/suspensao", cookie, null, "Sec-Fetch-Site", "same-site").statusCode()).isEqualTo(401);
        chamar("GET", "/bandas", conta, null).exige(200);
    }

    @Test
    void denunciaChegaNoAdminESaiQuandoResolvida() {
        String cookie = cookie(entrarComo("dona"));
        Conta gestora = conta("GESTOR");
        Conta admin = conta("MUSICO");
        banco.update("UPDATE usuario SET email = 'dona@teste.com' WHERE id = ?", admin.id());
        long banda = banda(gestora);
        String endereco = "denunciada-" + banda;
        String denuncia = "{\"tipo\": \"BANDA\", \"alvo\": \"%s\", \"motivo\": \"GOLPE\", \"detalhe\": \"Pede dinheiro\"}".formatted(endereco);
        chamar("POST", "/denuncias", null, denuncia).exige(404);
        chamar("PUT", "/bandas/" + banda, gestora, "{\"publica\": true, \"endereco\": \"" + endereco + "\"}").exige(200);

        int antes = Integer.parseInt(agir(cookie, "GET", "/denuncias/total", null, 200));
        chamar("POST", "/denuncias", null, denuncia).exige(200);
        for (int i = 0; i < 2; i++) chamar("POST", "/denuncias", gestora, denuncia).exige(200);
        assertThat(agir(cookie, "GET", "/denuncias/total", null, 200)).isEqualTo(String.valueOf(antes + 2));
        assertThat(agir(cookie, "GET", "/denuncias", null, 200)).contains("/b/" + endereco, "Pede dinheiro", gestora.email(), "\"quem\":null");
        String avisos = chamar("GET", "/avisos", admin, null).corpo();
        assertThat(avisos.split("\"DENUNCIA\"", -1)).hasSize(2);
        assertThat(chamar("GET", "/avisos", gestora, null).corpo()).doesNotContain("DENUNCIA");

        agir(cookie, "PUT", "/publicos/BANDA/" + banda + "/bloqueio", null, 200);
        assertThat(agir(cookie, "GET", "/denuncias", null, 200)).doesNotContain(endereco);
        banco.update("DELETE FROM usuario WHERE id = ?", admin.id());
    }

    @Test
    void soQuemRecebeuDenunciaACandidatura() {
        String cookie = cookie(entrarComo("dona"));
        Conta gestora = conta("GESTOR"), musico = conta("MUSICO"), intruso = conta("GESTOR");
        long vaga = vaga(gestora, banda(gestora), "");
        perfilDeGuitarrista(musico);
        chamar("POST", "/candidaturas", musico, "{\"vagaId\": %d, \"mensagem\": \"texto ofensivo\"}".formatted(vaga)).exige(200);
        long id = chamar("GET", "/candidaturas/minhas", musico, null).id("$[0].id");
        String denuncia = "{\"tipo\": \"CANDIDATURA\", \"alvo\": \"%d\", \"motivo\": \"OFENSA\"}".formatted(id);
        chamar("POST", "/denuncias", null, denuncia).exige(404);
        chamar("POST", "/denuncias", intruso, denuncia).exige(403);
        chamar("POST", "/denuncias", gestora, denuncia).exige(200);
        String lista = agir(cookie, "GET", "/denuncias", null, 200);
        assertThat(lista).contains("texto ofensivo", "\"autorId\":" + musico.id());
        agir(cookie, "DELETE", "/denuncias/" + JsonPath.<Integer>read(lista, "$[0].id"), null, 200);
    }

    @Test
    void arquivaDenunciaDePerfilEDeVaga() {
        String cookie = cookie(entrarComo("dona"));
        Conta gestora = conta("GESTOR");
        long banda = banda(gestora);
        chamar("POST", "/musicos/usuario/" + gestora.id() + "/completo", gestora, "{\"username\": \"perfil%d\", \"publico\": true}".formatted(banda)).exige(200);
        long vaga = chamar("POST", "/vagas/banda/" + banda, gestora, "{\"titulo\": \"Vaga\", \"instrumento\": \"Baixo\"}").id("$.id");
        for (String alvo : new String[]{"MUSICO:perfil" + banda, "VAGA:" + vaga}) {
            String[] partes = alvo.split(":");
            chamar("POST", "/denuncias", null, "{\"tipo\": \"%s\", \"alvo\": \"%s\", \"motivo\": \"OUTRO\"}".formatted(partes[0], partes[1])).exige(200);
            int id = JsonPath.read(agir(cookie, "GET", "/denuncias", null, 200), "$[0].id");
            agir(cookie, "DELETE", "/denuncias/" + id, null, 200);
            assertThat(agir(cookie, "GET", "/denuncias", null, 200)).doesNotContain("\"id\":" + id + ",");
        }
        chamar("POST", "/denuncias", null, "{\"tipo\": \"VAGA\", \"alvo\": \"abc\", \"motivo\": \"OUTRO\"}").exige(404);
        chamar("POST", "/denuncias", null, "{\"tipo\": \"VAGA\", \"alvo\": \"1\"}").exige(400);
        assertThat(agir(cookie, "GET", "/registros", null, 200)).contains("ARQUIVOU_DENUNCIA");
    }

    @Test
    void mostraASaude() {
        banco.update("INSERT INTO email_dia VALUES (?, 7, 2) ON CONFLICT (dia) DO UPDATE SET enviados = 7, falhas = 2", java.time.LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")));
        String saude = agir(cookie(entrarComo("dona")), "GET", "/saude", null, 200);
        assertThat(saude).contains("\"emailsHoje\":7", "\"falhasMes\":2");
        assertThat(JsonPath.<Integer>read(saude, "$.bancoTamanho")).isPositive();
    }

    private List<Integer> achados(String cookie, String lista, String busca, String mostrar) {
        return JsonPath.read(agir(cookie, "GET", "/" + lista + "?busca=" + busca + "&mostrar=" + mostrar, null, 200), "$.itens[*].id");
    }

    private String agir(String cookie, String metodo, String caminho, String json, int esperado) {
        var resposta = pedir(metodo, CAMINHO + "/api" + caminho, cookie, json);
        assertThat(resposta.statusCode()).as(metodo + " " + caminho + " " + resposta.body()).isEqualTo(esperado);
        return resposta.body();
    }

    private static int mais(String antes, String depois, String campo) {
        return JsonPath.<Integer>read(depois, "$." + campo) - JsonPath.<Integer>read(antes, "$." + campo);
    }

    @Test
    void entrarNoAppPeloGoogleAbreOAdminEComSenhaNao() {
        Conta conta = contaDaDona();
        assertThat(login("dona@teste.com", SENHA).exige(200).<Boolean>get("$.admin")).isTrue();
        // Com senha, nem o endereço aparece
        var comSenha = pedir("POST", "/api/sessao", null, "{\"email\": \"dona@teste.com\", \"senha\": \"%s\"}".formatted(SENHA));
        assertThat(comSenha.headers().allValues("Set-Cookie").toString()).doesNotContain("admin=");
        assertThat(pedir("GET", "/api/sessao/admin", cookie(comSenha), null).statusCode()).isEqualTo(403);

        var google = pedir("POST", "/api/sessao/google", null, "{\"credential\": \"dona\"}");
        assertThat(google.body()).contains("\"admin\":true").doesNotContain(CAMINHO);
        var cookies = google.headers().allValues("Set-Cookie").stream().map(x -> x.split(";")[0]).toList();
        assertThat(pedir("GET", "/api/sessao/admin", cookies.getFirst(), null).body()).isEqualTo("{\"caminho\":\"" + CAMINHO + "\"}");
        assertThat(pedir("GET", CAMINHO + "/api/registros", cookies.getLast(), null).statusCode()).isEqualTo(200);

        // Outra pessoa que entra pelo Google não descobre nada
        Conta outra = conta("GESTOR");
        when(googleLogin.verificar("outra")).thenReturn(new GoogleLogin.Pessoa(outra.email(), "Outra", null));
        var estranha = pedir("POST", "/api/sessao/google", null, "{\"credential\": \"outra\"}");
        assertThat(estranha.body()).contains("\"admin\":false");
        assertThat(estranha.headers().allValues("Set-Cookie")).hasSize(1);
        assertThat(pedir("GET", "/api/sessao/admin", cookie(estranha), null).statusCode()).isEqualTo(404);
        assertThat(pedir("GET", "/api/sessao/admin", null, null).statusCode()).isEqualTo(401);
        banco.update("DELETE FROM usuario WHERE id = ?", conta.id());
    }

    @Test
    void modoDeTesteTrocaOPapelSemMexerNoResto() {
        String cookie = cookie(entrarComo("dona"));
        Conta dona = contaDaDona(), musico = conta("MUSICO");
        for (String pedido : new String[]{"GET ", "DELETE ", "POST /recomeco"}) chamar(pedido.split(" ")[0], "/teste" + pedido.substring(pedido.indexOf(' ') + 1), musico, null).exige(404);
        long deVerdade = banda(dona);
        var antes = agir(cookie, "GET", "/resumo", null, 200);

        long teste = chamar("PUT", "/teste", dona, "{\"tipoUsuario\": \"GESTOR\"}").exige(200).id("$.bandaId");
        chamar("GET", "/financeiro/banda/" + teste, dona, null).exige(200);
        assertThat(mais(antes, agir(cookie, "GET", "/resumo", null, 200), "bandas")).isZero();
        assertThat(agir(cookie, "GET", "/bandas?busca=Banda%20de%20Teste", null, 200)).contains("\"itens\":[]");

        // Ninguém de fora vê, entra ou recebe algo
        chamar("PUT", "/bandas/" + teste, dona, "{\"publica\": true, \"endereco\": \"teste-%d\"}".formatted(teste)).exige(409);
        long vaga = vaga(dona, teste, "");
        chamar("GET", "/publico/vagas/" + vaga, musico, null).exige(404);
        chamar("GET", "/publico/vagas/" + vaga, null, null).exige(404);
        chamar("GET", "/publico/vagas/" + vaga, dona, null).exige(200);
        perfilDeGuitarrista(musico);
        chamar("POST", "/candidaturas", musico, "{\"vagaId\": %d}".formatted(vaga)).exige(404);
        assertThat(chamar("GET", "/vagas", musico, null).<List<Integer>>get("$.vagas[*].id")).doesNotContain((int) vaga);
        chamar("POST", "/convites", dona, "{\"bandaId\": %d, \"usuarioConvidadoId\": %d, \"busca\": \"%s\"}".formatted(teste, musico.id(), musico.email())).exige(409);
        String link = chamar("POST", "/convites/link/" + teste, dona, null).status() == 200 ? banco.queryForObject("SELECT convite_token FROM banda WHERE id = ?", String.class, teste) : null;
        if (link != null) chamar("POST", "/convites/link/" + link + "/entrar", musico, null).exige(409);
        chamar("DELETE", "/bandas/" + teste, dona, null).exige(409);

        // A demonstração se refaz toda noite, e a Banda de Teste fica como está
        demonstracao.montar();
        assertThat(chamar("GET", "/bandas/" + teste + "/membros", dona, null).exige(200).<List<?>>get("$")).hasSize(6);
        assertThat(banco.queryForObject("SELECT count(*) FROM candidatura c JOIN vaga v ON v.id = c.vaga_id WHERE v.banda_id = ?", Integer.class, teste)).isEqualTo(3);
        assertThat(chamar("GET", "/avisos", dona, null).exige(200).corpo()).contains("Lia Ferraz");
        assertThat(chamar("GET", "/vagas", musico, null).corpo()).doesNotContain("Tecladista para shows de verão");

        chamar("PUT", "/teste", dona, "{\"tipoUsuario\": \"MUSICO\"}").exige(200);
        chamar("GET", "/financeiro/banda/" + teste, dona, null).exige(403);
        chamar("GET", "/musicas/banda/" + teste, dona, null).exige(200);
        chamar("GET", "/financeiro/banda/" + deVerdade, dona, null).exige(200);
        assertThat(donos(teste)).isEqualTo(1);
        chamar("PUT", "/teste", dona, "{\"tipoUsuario\": \"GESTOR\"}").exige(200);
        assertThat(donos(teste)).isEqualTo(1);

        long outra = chamar("POST", "/teste/recomeco", dona, null).exige(200).id("$.bandaId");
        assertThat(outra).isNotEqualTo(teste);
        assertThat(chamar("GET", "/bandas", dona, null).<List<?>>get("$")).hasSize(2);
        chamar("PUT", "/teste", dona, "{\"tipoUsuario\": \"MUSICO\"}").exige(200);
        chamar("DELETE", "/teste", dona, null).exige(200);
        assertThat(chamar("GET", "/teste", dona, null).exige(200).<Object>get("$.papel")).isNull();
        assertThat(chamar("GET", "/sessao", dona, null).<String>get("$.tipoUsuario")).isEqualTo("GESTOR");
        assertThat(chamar("GET", "/bandas", dona, null).<List<?>>get("$")).hasSize(1);
        assertThat(banco.queryForObject("SELECT count(*) FROM usuario WHERE email LIKE '%-teste" + dona.id() + "@%'", Integer.class)).isZero();
        assertThat(banco.queryForObject("SELECT count(*) FROM arquivo WHERE banda_id IS NULL AND chave LIKE '/demo/%'", Integer.class)).isZero();
        banco.update("DELETE FROM banda WHERE id = ?", deVerdade);
        banco.update("DELETE FROM usuario WHERE id = ?", dona.id());
    }

    @Test
    void contaComBandaDeTestePodeSerExcluida() {
        Conta dona = contaDaDona();
        chamar("PUT", "/teste", dona, "{\"tipoUsuario\": \"GESTOR\"}").exige(200);
        chamar("DELETE", "/usuarios/" + dona.id(), dona, "{\"senha\": \"%s\"}".formatted(SENHA)).exige(200);
        demonstracao.montar();
        assertThat(banco.queryForObject("SELECT count(*) FROM usuario WHERE email LIKE '%-teste" + dona.id() + "@%'", Integer.class)).isZero();
    }

    @Test
    void planilhaDeUsuariosFicaNoRegistro() {
        String cookie = cookie(entrarComo("dona"));
        Conta conta = conta("MUSICO");
        assertThat(agir(cookie, "POST", "/usuarios/planilha", null, 200)).contains(conta.email()).doesNotContain("senha", "musicmakers.invalid");
        assertThat(agir(cookie, "GET", "/registros", null, 200)).contains("EXPORTOU");
        assertThat(pedir("POST", CAMINHO + "/api/usuarios/planilha", null, null).statusCode()).isEqualTo(401);
    }

    private Conta contaDaDona() {
        Conta conta = conta("GESTOR");
        banco.update("UPDATE usuario SET email = 'dona@teste.com' WHERE id = ?", conta.id());
        return conta;
    }

    private int donos(long banda) {
        return banco.queryForObject("SELECT count(*) FROM membro_banda WHERE dono AND gestor AND banda_id = ?", Integer.class, banda);
    }

    @Test
    void outroSiteNaoEncerraASessao() {
        String cookie = cookie(entrarComo("dona"));
        pedir("DELETE", CAMINHO + "/api/sessao", cookie, null, "Sec-Fetch-Site", "same-site");
        assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
    }

    @Test
    void limitaAsTentativas() {
        for (int i = 0; i < 5; i++) assertThat(entrarComo("estranho", "198.51.100.7").statusCode()).isEqualTo(403);
        assertThat(entrarComo("dona", "198.51.100.7").statusCode()).isEqualTo(429);
    }

    private HttpResponse<String> entrarComo(String credencial) {
        return entrarComo(credencial, "198.18." + ThreadLocalRandom.current().nextInt(256) + "." + ThreadLocalRandom.current().nextInt(256));
    }

    private HttpResponse<String> entrarComo(String credencial, String ip) {
        return pedir("POST", CAMINHO + "/api/sessao", null, "{\"credential\": \"" + credencial + "\"}", "CF-Connecting-IP", ip);
    }

    private static String cookie(HttpResponse<String> entrada) {
        return entrada.headers().firstValue("Set-Cookie").orElseThrow().split(";")[0];
    }

    private static String hash(String cookie) {
        return TokenAleatorio.hash(cookie.replace("admin=", ""));
    }

    private HttpResponse<String> pedir(String metodo, String caminho, String cookie, String json, String... cabecalhos) {
        var pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + caminho))
                .header("Content-Type", "application/json")
                .method(metodo, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
        if (cookie != null) pedido.header("Cookie", cookie);
        if (cabecalhos.length > 0) pedido.headers(cabecalhos);
        try (var http = HttpClient.newHttpClient()) {
            return http.send(pedido.build(), BodyHandlers.ofString());
        } catch (IOException | InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
