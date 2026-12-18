import { estado } from '../estado.js';
import {
    escapeHtml, STATUS, PRIORIDADES, converterData, dataHoje, calcularDias, formatarNumero, formatarDecimal, pluralizar,
    tempoAtras, dataHojePorExtenso, calcularPorcentagem, corDaPessoa,
} from '../util.js';
import { svgIcone, tagPrioridade, tagStatus, criarAvatar, telaVazia, seloIA } from '../ui.js';
import { graficoStatus, graficoLinha, colunas, montarTabela } from '../graficos.js';
import { abrirDetalhes, abrirModalChamado } from './chamados.js';

const graficosEmTabela = new Set();
const limiteFila = 7;

export function getSubtituloPainel() {
    return dataHojePorExtenso();
}

const diasAberto = (c) => calcularDias(converterData(c.dataAbertura), dataHoje());
const textoDias = (dias) => (dias <= 0 ? 'hoje' : dias === 1 ? '1 dia' : `${formatarNumero(dias)} dias`);

export function renderPainel(container) {
    const chamados = estado.chamados;

    if (!chamados.length) {
        const pronto = estado.tecnicos.length && estado.clientes.length;
        container.innerHTML = `<div class="bloco">${telaVazia({
            icone: 'painel',
            titulo: 'Nenhum chamado ainda',
            texto: pronto
                ? 'Abra o primeiro chamado. A fila, a distribuição por status e a carga de cada técnico aparecem aqui.'
                : 'Cadastre pelo menos um técnico e um cliente para abrir o primeiro chamado.',
            acao: pronto
                ? `<button class="btn btn-primario" data-novo>${svgIcone('mais')}Abrir chamado</button>`
                : `<a class="btn btn-primario" href="#/${estado.tecnicos.length ? 'clientes' : 'tecnicos'}">${svgIcone('mais')}Cadastrar ${estado.tecnicos.length ? 'cliente' : 'técnico'}</a>`,
        })}</div>`;
        container.querySelector('[data-novo]')?.addEventListener('click', () => abrirModalChamado());
        return;
    }

    const qtdPorStatus = STATUS.map(s => chamados.filter(c => c.status === s.codigo).length);
    const ativos = chamados.filter(c => c.status !== 2);
    const ativosAlta = ativos.filter(c => c.prioridade === 2);
    const fechados = chamados.filter(c => c.status === 2 && c.dataFechamento);
    const tempos = fechados.map(c => calcularDias(converterData(c.dataAbertura), converterData(c.dataFechamento)));
    const tempoMedio = tempos.length ? tempos.reduce((s, t) => s + t, 0) / tempos.length : null;
    const fechadosSemana = fechados.filter(c => calcularDias(converterData(c.dataFechamento), dataHoje()) <= 7).length;
    const abertosHoje = chamados.filter(c => diasAberto(c) === 0).length;
    const triadosIA = chamados.filter(c => c.analiseIA).length;
    const altaMaisAntigo = ativosAlta.reduce((m, c) => (!m || diasAberto(c) > diasAberto(m) ? c : m), null);

    const fila = [...ativos].sort((a, b) => (b.prioridade - a.prioridade) || (diasAberto(b) - diasAberto(a)) || (a.id - b.id));

    const { geminiAtivo, modelo } = estado.ia;

    const detalhes = [];
    if (altaMaisAntigo) {
        const d = diasAberto(altaMaisAntigo);
        detalhes.push(`O mais antigo de prioridade alta ${d <= 0 ? 'foi aberto hoje' : `espera há ${textoDias(d)}`}.`);
    }
    if (fechados.length) {
        detalhes.push(`Nos últimos 7 dias ${fechadosSemana === 1 ? 'foi encerrado 1 chamado' : `foram encerrados ${formatarNumero(fechadosSemana)}`}; a resolução leva em média ${formatarDecimal(tempoMedio)} ${tempoMedio === 1 ? 'dia' : 'dias'}.`);
    } else {
        detalhes.push('Ainda não há chamados encerrados para calcular o tempo de resolução.');
    }

    const encerrados = chamados.filter(c => c.status === 2);
    const abertosSemana = chamados.filter(c => diasAberto(c) <= 6).length;
    const cards = [
        { classe: 'ativos', icone: 'chamado', rotulo: 'Chamados ativos', valor: ativos.length,
          nota: `<span class="delta delta-ruim">+${formatarNumero(abertosSemana)}</span> abertos nos últimos 7 dias`, link: '#/chamados?status=ativos' },
        { classe: 'aberto', icone: 'caixa', rotulo: 'Abertos', valor: qtdPorStatus[0],
          nota: abertosHoje ? `<span class="delta delta-ruim">+${formatarNumero(abertosHoje)}</span> hoje` : 'nenhum aberto hoje', link: '#/chamados?status=0' },
        { classe: 'andamento', icone: 'relogio', rotulo: 'Em andamento', valor: qtdPorStatus[1],
          nota: fechados.length ? `resolve em ${formatarDecimal(tempoMedio)} ${tempoMedio === 1 ? 'dia' : 'dias'} na média` : 'sem encerrados ainda', link: '#/chamados?status=1' },
        { classe: 'encerrado', icone: 'check', rotulo: 'Encerrados', valor: encerrados.length,
          nota: `<span class="delta delta-bom">+${formatarNumero(fechadosSemana)}</span> nos últimos 7 dias`, link: '#/chamados?status=2' },
        { classe: 'alta', icone: 'alerta', rotulo: 'Prioridade alta', valor: ativosAlta.length,
          nota: altaMaisAntigo ? `mais antigo espera <span class="delta delta-ruim">${textoDias(diasAberto(altaMaisAntigo))}</span>` : 'nenhum na fila', link: '#/chamados?status=ativos&prioridade=2' },
    ];

    container.innerHTML = `
        <ul class="cartoes-numero">
            ${cards.map(n => `<li><a class="cartao-numero numero-${n.classe}" href="${n.link}">
                <span class="cartao-numero-rotulo"><span class="cartao-icone">${svgIcone(n.icone)}</span>${escapeHtml(n.rotulo)}</span>
                <span class="cartao-numero-valor">${formatarNumero(n.valor)}</span>
                <span class="cartao-numero-nota">${n.nota}</span>
            </a></li>`).join('')}
        </ul>

        <div class="linha-graficos">
            ${htmlBlocoGrafico('abertura', 'Chamados ativos ao longo do tempo', `<select class="entrada compacto" data-periodo aria-label="Período">
                ${periodos.map(p => `<option value="${p.chave}"${p.chave === periodo ? ' selected' : ''}>${p.rotulo}</option>`).join('')}
            </select>`)}
            ${htmlBlocoGrafico('carga', 'Carga por técnico', `<select class="entrada compacto" data-carga aria-label="Quais chamados contar">
                ${opcoesCarga.map(c => `<option value="${c.chave}"${c.chave === carga ? ' selected' : ''}>${c.rotulo}</option>`).join('')}
            </select>`)}
        </div>

        <div class="painel-grade">
            <section class="bloco bloco-fila" aria-labelledby="titulo-fila">
                <header class="bloco-cabecalho">
                    <div>
                        <h2 class="bloco-titulo" id="titulo-fila">Fila de atendimento</h2>
                        <p class="bloco-subtitulo">Mais urgente primeiro; na mesma prioridade, quem espera há mais tempo</p>
                    </div>
                    ${fila.length > limiteFila ? `<div class="bloco-acoes"><a class="btn btn-secundario btn-sm" href="#/chamados?status=ativos">Ver os ${formatarNumero(fila.length)}</a></div>` : ''}
                </header>
                ${fila.length
                    ? `<ol class="fila">${fila.slice(0, limiteFila).map(htmlItemFila).join('')}</ol>`
                    : `<p class="vazio-pequeno">Fila vazia: todos os chamados estão encerrados.</p>`}
            </section>

            <div class="painel-lateral">
                ${htmlBlocoGrafico('status', 'Chamados por status', '')}
                <section class="bloco bloco-triagem" aria-label="Triagem automática">
                    <header class="bloco-cabecalho"><div>
                        <h2 class="bloco-titulo"><span class="cartao-icone">${svgIcone('ia')}</span>${geminiAtivo ? `Triagem com Gemini${modelo ? ` <span class="modelo">${escapeHtml(modelo)}</span>` : ''}` : 'Triagem por palavra-chave'}</h2>
                    </div></header>
                    <div class="bloco-corpo"><p>${pluralizar(triadosIA, 'chamado teve', 'chamados tiveram')} a prioridade definida pela triagem. ${detalhes.join(' ')}</p></div>
                </section>
                <section class="bloco bloco-recentes" aria-labelledby="titulo-recentes">
                    <header class="bloco-cabecalho">
                        <div><h2 class="bloco-titulo" id="titulo-recentes">Abertos recentemente</h2></div>
                        <div class="bloco-acoes"><a class="btn btn-secundario btn-sm" href="#/chamados?status=todos">Ver todos</a></div>
                    </header>
                    <ul class="lista-simples">${[...chamados].sort((a, b) => b.id - a.id).slice(0, 5).map(htmlItemRecente).join('')}</ul>
                </section>
            </div>
        </div>`;

    container.querySelectorAll('[data-abrir]').forEach(b => b.addEventListener('click', () => abrirDetalhes(Number(b.dataset.abrir))));

    const renderGraficos = {
        abertura: (area) => {
            const pontos = calcularSerieAtivos(chamados, periodo);
            if (graficosEmTabela.has('abertura')) montarTabela(area, ['Dia', 'Chamados ativos'], pontos.map(p => [p.rotulo, p.valor]));
            else graficoLinha(area, pontos, { unidade: 'chamados ativos' });
        },
        carga: (area) => {
            const conta = opcoesCarga.find(c => c.chave === carga).filtro;
            const itens = [...estado.tecnicos].sort((a, b) => a.id - b.id).map(t => ({
                rotulo: t.nome,
                rotuloCurto: t.nome.split(' ')[0],
                valor: chamados.filter(c => c.tecnico === t.id && conta(c)).length,
                cor: corDaPessoa(t.id, t.nome),
            }));
            if (!itens.length) area.innerHTML = '<p class="vazio-pequeno">Nenhum técnico cadastrado.</p>';
            else if (graficosEmTabela.has('carga')) montarTabela(area, ['Técnico', 'Chamados'], itens.map(i => [i.rotulo, i.valor]));
            else colunas(area, itens.slice(0, 8), { unidade: opcoesCarga.find(c => c.chave === carga).unidade });
        },
        status: (area) => {
            const partes = STATUS.map((s, i) => ({ rotulo: s.rotulo, valor: qtdPorStatus[i], cor: s.cor }));
            if (graficosEmTabela.has('status')) montarTabela(area, ['Status', 'Chamados', '% do total'], partes.map(p => [p.rotulo, p.valor, `${calcularPorcentagem(p.valor, chamados.length)}%`]));
            else graficoStatus(area, partes);
        },
    };

    for (const [chave, atualizarLista] of Object.entries(renderGraficos)) {
        const bloco = container.querySelector(`[data-grafico="${chave}"]`);
        const area = bloco.querySelector('[data-area]');
        const botao = bloco.querySelector('[data-alternar]');
        const sincronizarBotao = () => {
            const tabela = graficosEmTabela.has(chave);
            botao.setAttribute('aria-pressed', String(tabela));
            botao.setAttribute('aria-label', tabela ? 'Ver como gráfico' : 'Ver como tabela');
            botao.title = tabela ? 'Ver como gráfico' : 'Ver como tabela';
            botao.innerHTML = svgIcone(tabela ? 'grafico' : 'tabela');
        };
        botao.addEventListener('click', () => {
            if (graficosEmTabela.has(chave)) graficosEmTabela.delete(chave); else graficosEmTabela.add(chave);
            sincronizarBotao();
            atualizarLista(area);
        });
        sincronizarBotao();
        atualizarLista(area);
    }
    container.querySelector('[data-periodo]').addEventListener('change', (e) => { periodo = e.target.value; renderGraficos.abertura(container.querySelector('[data-grafico="abertura"] [data-area]')); });
    container.querySelector('[data-carga]').addEventListener('change', (e) => { carga = e.target.value; renderGraficos.carga(container.querySelector('[data-grafico="carga"] [data-area]')); });
}

const periodos = [
    { chave: '7d', rotulo: 'Últimos 7 dias' },
    { chave: '30d', rotulo: 'Últimos 30 dias' },
    { chave: '90d', rotulo: 'Últimos 90 dias' },
];
const opcoesCarga = [
    { chave: 'ativos', rotulo: 'Ativos', filtro: (c) => c.status !== 2, unidade: 'chamados ativos' },
    { chave: 'encerrados', rotulo: 'Encerrados', filtro: (c) => c.status === 2, unidade: 'chamados encerrados' },
    { chave: 'todos', rotulo: 'Todos', filtro: () => true, unidade: 'chamados' },
];
let periodo = '30d';
let carga = 'ativos';

const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function calcularSerieAtivos(chamados, chave) {
    const h = dataHoje();
    const dias = { '7d': 7, '30d': 30, '90d': 90 }[chave] || 30;
    const datas = chamados.map(c => ({ a: converterData(c.dataAbertura), f: c.status === 2 ? converterData(c.dataFechamento) : null }));
    return Array.from({ length: dias }, (_, k) => {
        const atras = dias - 1 - k;
        const d = new Date(h); d.setDate(h.getDate() - atras);
        const valor = datas.filter(({ a, f }) => a && a <= d && (!f || f > d)).length;
        const curto = `${d.getDate()} ${meses[d.getMonth()]}`;
        return { rotulo: atras === 0 ? `Hoje, ${curto}` : atras === 1 ? `Ontem, ${curto}` : curto, rotuloCurto: curto, valor };
    });
}

function htmlBlocoGrafico(chave, titulo, controle) {
    return `<section class="bloco bloco-${chave}" data-grafico="${chave}" aria-labelledby="titulo-${chave}">
        <header class="bloco-cabecalho">
            <div><h2 class="bloco-titulo" id="titulo-${chave}">${escapeHtml(titulo)}</h2></div>
            <div class="bloco-acoes">${controle}<button type="button" class="btn-icone" data-alternar></button></div>
        </header>
        <div class="bloco-corpo" data-area></div>
    </section>`;
}

function htmlItemFila(c) {
    const dias = diasAberto(c);
    return `<li><button type="button" class="fila-item" data-abrir="${c.id}" data-prioridade="${c.prioridade}">
        <span class="fila-prioridade">${tagPrioridade(c.prioridade)}</span>
        <span class="fila-texto">
            <span class="fila-titulo"><span class="fila-titulo-texto">${escapeHtml(c.titulo)}</span>${c.analiseIA ? seloIA() : ''}</span>
            <span class="fila-meta"><span class="id">#${c.id}</span><span>${escapeHtml(c.nomeCliente)}</span><span class="fila-status">${tagStatus(c.status)}</span></span>
        </span>
        <span class="fila-tecnico">${criarAvatar(c.tecnico, c.nomeTecnico, 'sm')}<span>${escapeHtml(c.nomeTecnico)}</span></span>
        <span class="fila-idade" title="Aberto ${escapeHtml(tempoAtras(c.dataAbertura))}"><span class="sr-only">Esperando há </span>${textoDias(dias)}</span>
    </button></li>`;
}

function htmlItemRecente(c) {
    return `<li><button type="button" class="item-chamado" data-abrir="${c.id}">
        ${criarAvatar(c.tecnico, c.nomeTecnico)}
        <span class="item-chamado-texto">
            <span class="item-chamado-titulo">${escapeHtml(c.titulo)}</span>
            <span class="item-chamado-meta"><span class="id">#${c.id}</span><span>${escapeHtml(c.nomeCliente)}</span><span>${escapeHtml(tempoAtras(c.dataAbertura))}</span></span>
        </span>
        ${tagPrioridade(c.prioridade)}
        <span class="esconde-mobile">${tagStatus(c.status)}</span>
    </button></li>`;
}
