package com.pedro.helpdesk.dtos;

public class RespostaIADTO {

    private String prioridade;
    private String justificativa;

    public RespostaIADTO(){super();}

    public String getPrioridade() {return prioridade;}

    public void setPrioridade(String prioridade) {this.prioridade = prioridade;}

    public String getJustificativa() {return justificativa;}

    public void setJustificativa(String justificativa) {this.justificativa = justificativa;}
}
