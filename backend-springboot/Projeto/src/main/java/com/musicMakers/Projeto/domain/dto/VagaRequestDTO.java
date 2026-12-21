package com.musicMakers.Projeto.domain.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class VagaRequestDTO {
    @Size(min = 1, max = 255, message = "Informe um título de até 255 caracteres.")
    private String titulo;
    private String instrumentoNecessario;
    private String descricao;
    @Pattern(regexp = "ABERTA|PAUSADA|PREENCHIDA", message = "Status inválido.")
    private String status;
    @Positive(message = "A quantidade de vagas deve ser maior que zero.")
    private Integer quantidadeVagas;
    private String responsabilidades;
    private String requisitosObrigatorios;
    private String requisitosDesejaveis;
    private String nivelExperiencia;
    private LocalDate dataLimite;
    private String pais;
    private String estado;
    private String regiao;
    private String cidade;
    private String bairro;
    private String funcao;
}
