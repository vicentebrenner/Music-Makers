package com.musicMakers.Projeto;

import com.musicMakers.Projeto.exception.GlobalExceptionHandler;
import com.musicMakers.Projeto.exception.Tradutor;
import org.apache.catalina.connector.ClientAbortException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

import com.musicMakers.Projeto.domain.dto.ErroSiteRequest;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class RegistroDeErrosTest {

    @RestController
    static class Falhas {
        @GetMapping("/saiu")
        void saiu() throws IOException {
            throw new ClientAbortException(new IOException("Broken pipe"));
        }

        @GetMapping("/quebrou")
        void quebrou() throws IOException {
            throw new IOException("Broken pipe");
        }
    }

    @Test
    void soRegistraErroDeVerdade(CapturedOutput saida) throws Exception {
        MockMvc site = MockMvcBuilders.standaloneSetup(new Falhas())
                .setControllerAdvice(new GlobalExceptionHandler(new Tradutor(JsonMapper.shared()))).build();

        site.perform(get("/saiu")).andExpect(content().string(""));
        assertThat(saida).doesNotContain("Erro inesperado");

        site.perform(get("/quebrou")).andExpect(status().isInternalServerError());
        assertThat(saida).contains("Erro inesperado");
    }

    @Test
    void erroCompridoDoSiteChegaCortado() {
        var erro = new ErroSiteRequest("a".repeat(900), null, "/painel");
        assertThat(erro.mensagem()).hasSize(500);
        assertThat(erro.pilha()).isNull();
        assertThat(erro.pagina()).isEqualTo("/painel");
    }
}
