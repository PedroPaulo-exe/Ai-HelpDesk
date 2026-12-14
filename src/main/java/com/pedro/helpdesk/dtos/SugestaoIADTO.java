package com.pedro.helpdesk.dtos;

import com.pedro.helpdesk.enums.Prioridade;

import java.io.Serializable;

public class SugestaoIADTO implements Serializable {
    private static final long serialVersionUID = 1L;

    public static final String FONTE_GEMINI = "GEMINI";
    public static final String FONTE_REGRAS = "REGRAS";

    private Integer prioridade;
    private String descricaoPrioridade;
    private String justificativa;
    private String fonte;

    public SugestaoIADTO() {
        super();
    }

    public SugestaoIADTO(Prioridade prioridade, String justificativa, String fonte) {
        super();
        this.prioridade = prioridade.getCodigo();
        this.descricaoPrioridade = prioridade.getDescricao();
        this.justificativa = justificativa;
        this.fonte = fonte;
    }

    public Integer getPrioridade() {
        return prioridade;
    }

    public void setPrioridade(Integer prioridade) {
        this.prioridade = prioridade;
    }

    public String getDescricaoPrioridade() {
        return descricaoPrioridade;
    }

    public void setDescricaoPrioridade(String descricaoPrioridade) {
        this.descricaoPrioridade = descricaoPrioridade;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public String getFonte() {
        return fonte;
    }

    public void setFonte(String fonte) {
        this.fonte = fonte;
    }
}
