package com.musicMakers.Projeto.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class FotoDoGoogleTest {

    @Test
    void pedeAFotoGrandeEEmJpeg() {
        assertThat(FotoDoGoogle.endereco("https://lh3.googleusercontent.com/a/ACg8oc_x-1=s96-c")).hasToString("Optional[https://lh3.googleusercontent.com/a/ACg8oc_x-1=s512-c-rj]");
        assertThat(FotoDoGoogle.endereco("https://lh3.googleusercontent.com/a-/AOh14")).hasToString("Optional[https://lh3.googleusercontent.com/a-/AOh14=s512-c-rj]");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "http://lh3.googleusercontent.com/a/x", "https://lh3.googleusercontent.com.exemplo.com/a", "https://exemplo.com/lh3.googleusercontent.com/a", "https://eu@lh3.googleusercontent.com/a", "https://lh3.googleusercontent.com:8080/a", "https://localhost/a"})
    void foraDoSiteDeFotosNaoBaixa(String endereco) {
        assertThat(FotoDoGoogle.endereco(endereco)).isEmpty();
    }
}
