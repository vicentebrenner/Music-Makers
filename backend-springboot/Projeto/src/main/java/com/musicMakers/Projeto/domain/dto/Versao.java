package com.musicMakers.Projeto.domain.dto;

import java.util.Arrays;

// Um número que muda quando os campos do formulário mudam. A tela devolve o que abriu, e assim se vê se outra pessoa salvou no meio
final class Versao {

    private Versao() {
    }

    static int de(Object... campos) {
        return Arrays.asList(campos).toString().hashCode();
    }
}
