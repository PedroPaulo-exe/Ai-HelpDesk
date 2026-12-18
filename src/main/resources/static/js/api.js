
export class ErroRequisicao extends Error {
    constructor(status, corpo) {
        super(corpo?.error || corpo?.message || 'Erro inesperado');
        this.status = status;
        this.campos = Array.isArray(corpo?.fieldMessagesErros) ? corpo.fieldMessagesErros : [];
    }
}

async function fazerRequisicao(metodo, url, corpo) {
    let resposta;
    try {
        resposta = await fetch(url, {
            method: metodo,
            headers: corpo !== undefined ? { 'Content-Type': 'application/json', 'Accept': 'application/json' } : { 'Accept': 'application/json' },
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
        });
    } catch {
        throw new ErroRequisicao(0, { error: 'Não foi possível conectar ao servidor. Verifique se a API está rodando.' });
    }

    if (resposta.status === 204) return null;

    const texto = await resposta.text();
    let dados = null;
    if (texto) {
        try {
            dados = JSON.parse(texto);
        } catch {
            dados = { error: texto.slice(0, 200) };
        }
    }
    if (!resposta.ok) throw new ErroRequisicao(resposta.status, dados);
    return dados;
}

export const api = {
    listar: (recurso) => fazerRequisicao('GET', `/${recurso}`),
    buscar: (recurso, id) => fazerRequisicao('GET', `/${recurso}/${id}`),
    criar: (recurso, corpo) => fazerRequisicao('POST', `/${recurso}`, corpo),
    atualizar: (recurso, id, corpo) => fazerRequisicao('PUT', `/${recurso}/${id}`, corpo),
    excluir: (recurso, id) => fazerRequisicao('DELETE', `/${recurso}/${id}`),
    statusIA: () => fazerRequisicao('GET', '/ia/status'),
    sugestaoIA: (titulo, observacao) => fazerRequisicao('POST', '/ia/sugestao', { titulo, observacao }),
};
