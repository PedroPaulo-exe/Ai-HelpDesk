import { api } from './api.js';

export const estado = {
    chamados: [],
    tecnicos: [],
    clientes: [],
    ia: { geminiAtivo: false, modelo: null },
    carregado: false,
    erro: null,
};

const listeners = new Set();

export function observar(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function notificar() {
    listeners.forEach(fn => fn());
}

export async function carregarDados() {
    try {
        const [chamados, tecnicos, clientes] = await Promise.all([
            api.listar('chamados'),
            api.listar('tecnicos'),
            api.listar('clientes'),
        ]);
        Object.assign(estado, { chamados, tecnicos, clientes, carregado: true, erro: null });
    } catch (erro) {
        estado.erro = erro;
    }
    notificar();
}

export async function carregarStatusIA() {
    try {
        estado.ia = await api.statusIA();
    } catch {
        estado.ia = { geminiAtivo: false, modelo: null };
    }
    notificar();
}

export const buscarTecnico = (id) => estado.tecnicos.find(t => t.id === id);
export const buscarCliente = (id) => estado.clientes.find(c => c.id === id);
export const buscarChamado = (id) => estado.chamados.find(c => c.id === id);
export const chamadoAtivo = (chamado) => chamado.status !== 2;

export function atualizarChamadoLocal(chamado) {
    const i = estado.chamados.findIndex(c => c.id === chamado.id);
    if (i >= 0) estado.chamados[i] = chamado;
    else estado.chamados.unshift(chamado);
    notificar();
}

export function montarChamadoDTO(chamado, mudancas = {}) {
    return {
        titulo: chamado.titulo,
        observacao: chamado.observacao,
        status: chamado.status,
        prioridade: chamado.prioridade,
        tecnico: chamado.tecnico,
        cliente: chamado.cliente,
        ...mudancas,
    };
}
