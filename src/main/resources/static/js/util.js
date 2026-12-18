
export function escapeHtml(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

export const PRIORIDADES = [
    { codigo: 2, chave: 'ALTA', rotulo: 'Alta', classe: 'alta', icone: 'prioridadeAlta' },
    { codigo: 1, chave: 'MEDIA', rotulo: 'Média', classe: 'media', icone: 'prioridadeMedia' },
    { codigo: 0, chave: 'BAIXA', rotulo: 'Baixa', classe: 'baixa', icone: 'prioridadeBaixa' },
];

export const STATUS = [
    { codigo: 0, chave: 'ABERTO', rotulo: 'Aberto', classe: 'aberto', cor: 'var(--status-aberto)' },
    { codigo: 1, chave: 'ANDAMENTO', rotulo: 'Em andamento', classe: 'andamento', cor: 'var(--status-andamento)' },
    { codigo: 2, chave: 'ENCERRADO', rotulo: 'Encerrado', classe: 'encerrado', cor: 'var(--status-encerrado)' },
];

export const buscarPrioridade = (codigo) => PRIORIDADES.find(p => p.codigo === codigo) || PRIORIDADES[2];
export const buscarStatus = (codigo) => STATUS.find(s => s.codigo === codigo) || STATUS[0];

export function converterData(texto) {
    if (!texto) return null;
    const [dia, mes, ano] = texto.split('/').map(Number);
    return new Date(ano, mes - 1, dia);
}

export function dataHoje() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

export function calcularDias(inicio, fim) {
    return Math.round((fim - inicio) / 86400000);
}

const formatoData = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const formatoDataLonga = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function formatarData(texto) {
    const d = converterData(texto);
    return d ? formatoData.format(d).replace(/\./g, '').replace(/ de /g, ' ') : '-';
}

export function dataHojePorExtenso() {
    const t = formatoDataLonga.format(new Date());
    return t.charAt(0).toUpperCase() + t.slice(1);
}

export function tempoAtras(texto) {
    const d = converterData(texto);
    if (!d) return '-';
    const n = calcularDias(d, dataHoje());
    if (n <= 0) return 'hoje';
    if (n === 1) return 'ontem';
    if (n < 30) return `há ${n} dias`;
    const meses = Math.floor(n / 30);
    if (meses < 12) return meses === 1 ? 'há 1 mês' : `há ${meses} meses`;
    const anos = Math.floor(n / 365);
    return anos === 1 ? 'há 1 ano' : `há ${anos} anos`;
}

export function textoDuracao(n) {
    if (n === 0) return 'no mesmo dia';
    return n === 1 ? '1 dia' : `${n} dias`;
}

const formatoNumero = new Intl.NumberFormat('pt-BR');
const formatoDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const formatarNumero = (n) => formatoNumero.format(n);
export const formatarDecimal = (n) => formatoDecimal.format(n);
export const pluralizar = (n, singular, pluralTexto) => `${formatarNumero(n)} ${n === 1 ? singular : pluralTexto}`;
export const calcularPorcentagem = (parte, total) => total ? Math.round((parte / total) * 100) : 0;

export function apenasNumeros(texto) {
    return String(texto ?? '').replace(/\D/g, '');
}

export function formatarCpf(cpf) {
    const d = apenasNumeros(cpf);
    if (d.length !== 11) return cpf || '';
    return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export function aplicarMascaraCpf(texto) {
    const d = apenasNumeros(texto).slice(0, 11);
    let r = d.slice(0, 3);
    if (d.length > 3) r += '.' + d.slice(3, 6);
    if (d.length > 6) r += '.' + d.slice(6, 9);
    if (d.length > 9) r += '-' + d.slice(9, 11);
    return r;
}

export function validarCpf(cpf) {
    const d = apenasNumeros(cpf);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const digito = (n) => {
        let soma = 0;
        for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };
    return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

export const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? '').trim());

export function pegarIniciais(nome) {
    const partes = String(nome ?? '').trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return '?';
    const primeira = partes[0][0];
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : (partes[0][1] || '');
    return (primeira + ultima).toUpperCase();
}

const coresAvatar = ['#2563eb', '#16a34a', '#ea580c', '#eab308', '#db2777', '#c026d3', '#0891b2', '#65a30d'];
export function corPorNome(chave) {
    const texto = String(chave ?? '');
    let h = 0;
    for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) >>> 0;
    return coresAvatar[h % coresAvatar.length];
}

export function corDaPessoa(id, nome) {
    const n = Number(id);
    return Number.isInteger(n) && n > 0 ? coresAvatar[(n - 1) % coresAvatar.length] : corPorNome(nome);
}

export function removerAcentos(texto) {
    return String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function debounce(fn, espera = 150) {
    let t;
    return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn(...args), espera);
    };
}
