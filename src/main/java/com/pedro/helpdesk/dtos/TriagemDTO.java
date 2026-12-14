package com.pedro.helpdesk.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.io.Serializable;

public class TriagemDTO implements Serializable {
    private static final long serialVersionUID = 1L;

    @NotBlank(message = "Titulo é obrigatório")
    @Size(max = 120, message = "Titulo deve ser ter no máximo 120 caracteres")
    private String titulo;
    @Size(max = 2000, message = "Observacao deve ter no máximo 2000 catacteres")
    private String observacao;

    public TriagemDTO() {
        super();
    }

    public TriagemDTO(String titulo, String observacao) {
        super();
        this.titulo = titulo;
        this.observacao = observacao;
    }

    public String getTitulo() {return titulo;}

    public void setTitulo(String titulo) {this.titulo = titulo;}

    public String getObservacao() {return observacao;}

    public void setObservacao(String observacao) {this.observacao = observacao;}
}
