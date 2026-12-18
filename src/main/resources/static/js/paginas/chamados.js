import { api } from '../api.js';
import {
    estado, observar, carregarDados, buscarChamado, atualizarChamadoLocal, montarChamadoDTO,
} from '../estado.js';
import {
    escapeHtml, PRIORIDADES, STATUS, buscarStatus, buscarPrioridade, converterData, dataHoje, calcularDias,
    formatarData, tempoAtras, textoDuracao, removerAcentos, pluralizar, formatarNumero, debounce,
} from '../util.js';
import {
    svgIcone, tagPrioridade, tagStatus, nomeComAvatar, telaVazia, mostrarToast, mostrarErro, abrirModal,
    headerModal, confirmarAcao, exibirErros, limparErros, setCarregando, seloIA,
} from '../ui.js';

const filtrosAtuais = {
    busca: '',
    status: 'ativos',
    prioridade: 'todas',
    tecnico: 'todos',
    cliente: 'todos',
    ordem: { campo: 'abertura', direcao: 'desc' },
};

export function getSubtituloChamados() {
    const ativos = estado.chamados.filter(c => c.status !== 2).length;
    return `${formatarNumero(ativos)} ${ativos === 1 ? 'ativo' : 'ativos'} de ${pluralizar(estado.chamados.length, 'chamado', 'chamados')}`;
}

export function renderChamados(container, params) {
    if ([...params.keys()].length) {
        for (const chave of ['tecnico', 'cliente', 'status', 'prioridade', 'busca']) {
            if (params.has(chave)) filtrosAtuais[chave] = params.get(chave);
        }
        history.replaceState(null, '', '#/chamados');
    }

    if (!estado.chamados.length) {
        container.innerHTML = `<div class="bloco">${telaVazia({
            icone: 'chamado',
            titulo: 'Nenhum chamado ainda',
            texto: 'Ao abrir um chamado, a triagem lê o título e a descrição e sugere a prioridade.',
            acao: `<button class="btn btn-primario" data-novo>${svgIcone('mais')}Abrir chamado</button>`,
        })}</div>`;
        container.querySelector('[data-novo]').addEventListener('click', () => abrirModalChamado());
        return;
    }

    container.innerHTML = `
        <div class="ferramentas">
            <div class="busca">
                ${svgIcone('busca')}
                <input type="search" data-busca placeholder="Buscar por título, descrição, pessoa ou #id" aria-label="Buscar chamados" value="${escapeHtml(filtrosAtuais.busca)}">
                <kbd aria-hidden="true">/</kbd>
            </div>
            <select class="entrada compacto" data-filtro="prioridade" aria-label="Filtrar por prioridade">
                <option value="todas">Todas as prioridades</option>
                ${PRIORIDADES.map(p => `<option value="${p.codigo}">Prioridade ${p.rotulo.toLowerCase()}</option>`).join('')}
            </select>
            <select class="entrada compacto" data-filtro="tecnico" aria-label="Filtrar por técnico">
                <option value="todos">Todos os técnicos</option>
                ${[...estado.tecnicos].sort((a, b) => a.nome.localeCompare(b.nome)).map(t => `<option value="${t.id}">${escapeHtml(t.nome)}</option>`).join('')}
            </select>
            <select class="entrada compacto" data-filtro="cliente" aria-label="Filtrar por cliente">
                <option value="todos">Todos os clientes</option>
                ${[...estado.clientes].sort((a, b) => a.nome.localeCompare(b.nome)).map(c => `<option value="${c.id}">${escapeHtml(c.nome)}</option>`).join('')}
            </select>
        </div>
        <div class="ferramentas" data-chips></div>
        <div data-resultado></div>`;

    container.querySelectorAll('[data-filtro]').forEach(select => {
        if (![...select.options].some(o => o.value === String(filtrosAtuais[select.dataset.filtro]))) {
            filtrosAtuais[select.dataset.filtro] = select.options[0].value;
        }
        select.value = String(filtrosAtuais[select.dataset.filtro]);
        select.addEventListener('change', () => {
            filtrosAtuais[select.dataset.filtro] = select.value;
            atualizarLista(container);
        });
    });

    const busca = container.querySelector('[data-busca]');
    busca.addEventListener('input', debounce(() => {
        filtrosAtuais.busca = busca.value;
        atualizarLista(container);
    }, 120));

    atualizarLista(container);
}

function aplicarFiltros(lista, { ignorarStatus = false } = {}) {
    const termos = removerAcentos(filtrosAtuais.busca.trim()).replace(/#/g, '').split(/\s+/).filter(Boolean);
    return lista.filter(c => {
        if (!ignorarStatus) {
            if (filtrosAtuais.status === 'ativos' && c.status === 2) return false;
            if (!['ativos', 'todos'].includes(filtrosAtuais.status) && c.status !== Number(filtrosAtuais.status)) return false;
        }
        if (filtrosAtuais.prioridade !== 'todas' && c.prioridade !== Number(filtrosAtuais.prioridade)) return false;
        if (filtrosAtuais.tecnico !== 'todos' && c.tecnico !== Number(filtrosAtuais.tecnico)) return false;
        if (filtrosAtuais.cliente !== 'todos' && c.cliente !== Number(filtrosAtuais.cliente)) return false;
        if (termos.length) {
            const alvo = removerAcentos(`${c.id} ${c.titulo} ${c.observacao} ${c.nomeCliente} ${c.nomeTecnico}`);
            return termos.every(t => alvo.includes(t));
        }
        return true;
    });
}

const camposOrdenacao = {
    id: c => c.id,
    titulo: c => removerAcentos(c.titulo),
    prioridade: c => c.prioridade,
    status: c => c.status,
    tecnico: c => removerAcentos(c.nomeTecnico),
    abertura: c => converterData(c.dataAbertura).getTime() + c.id,
};

function ordenarLista(lista) {
    const chave = camposOrdenacao[filtrosAtuais.ordem.campo];
    const sinal = filtrosAtuais.ordem.direcao === 'asc' ? 1 : -1;
    return [...lista].sort((a, b) => {
        const va = chave(a);
        const vb = chave(b);
        return (va > vb ? 1 : va < vb ? -1 : 0) * sinal || (b.id - a.id);
    });
}

function existeFiltro() {
    return filtrosAtuais.busca.trim() || filtrosAtuais.prioridade !== 'todas' || filtrosAtuais.tecnico !== 'todos' || filtrosAtuais.cliente !== 'todos';
}

function resetarFiltros(container) {
    Object.assign(filtrosAtuais, { busca: '', status: 'ativos', prioridade: 'todas', tecnico: 'todos', cliente: 'todos' });
    renderChamados(container, new URLSearchParams());
}

function atualizarLista(container) {
    const chips = container.querySelector('[data-chips]');
    const resultado = container.querySelector('[data-resultado]');
    const semStatus = aplicarFiltros(estado.chamados, { ignorarStatus: true });

    const contagem = (codigo) => semStatus.filter(c => c.status === codigo).length;
    const opcoes = [
        { valor: 'ativos', rotulo: 'Ativos', n: semStatus.filter(c => c.status !== 2).length },
        ...STATUS.map(s => ({ valor: String(s.codigo), rotulo: s.rotulo, n: contagem(s.codigo), classe: s.classe })),
        { valor: 'todos', rotulo: 'Todos', n: semStatus.length },
    ];
    chips.innerHTML = `<div class="chips chips-status" role="group" aria-label="Filtrar por status">
        ${opcoes.map(o => `<button type="button" class="chip${o.classe ? ` chip-${o.classe}` : ''}" data-status="${o.valor}" aria-pressed="${filtrosAtuais.status === o.valor}">
            <span class="chip-rotulo">${escapeHtml(o.rotulo)}</span><span class="chip-contador">${formatarNumero(o.n)}</span>
        </button>`).join('')}
    </div>
    ${existeFiltro() ? `<button type="button" class="btn btn-fantasma btn-sm" data-limpar>${svgIcone('fechar', 'icone-sm')}Limpar filtros</button>` : ''}`;
    chips.querySelectorAll('[data-status]').forEach(b => b.addEventListener('click', () => {
        filtrosAtuais.status = b.dataset.status;
        atualizarLista(container);
    }));
    chips.querySelector('[data-limpar]')?.addEventListener('click', () => resetarFiltros(container));

    montarTabelaChamados(resultado, ordenarLista(aplicarFiltros(estado.chamados)), container);
}

function montarTabelaChamados(resultado, lista, container) {
    if (!lista.length) {
        resultado.innerHTML = `<div class="bloco">${telaVazia({
            icone: 'busca',
            titulo: 'Nenhum chamado encontrado',
            texto: 'Nenhum chamado combina com a busca e os filtros atuais.',
            acao: `<button class="btn btn-secundario" data-limpar-vazio>Limpar filtros</button>`,
        })}</div>`;
        resultado.querySelector('[data-limpar-vazio]').addEventListener('click', () => resetarFiltros(container));
        return;
    }

    const cabecalho = (campo, rotulo, classe = '') => {
        const ativo = filtrosAtuais.ordem.campo === campo;
        const sort = ativo ? (filtrosAtuais.ordem.direcao === 'asc' ? 'ascending' : 'descending') : null;
        const nomeIcone = !ativo ? 'ordenar' : filtrosAtuais.ordem.direcao === 'asc' ? 'ordenarAsc' : 'ordenarDesc';
        return `<th class="${classe}" ${sort ? `aria-sort="${sort}"` : ''}><button type="button" data-ordenar="${campo}">${rotulo}${svgIcone(nomeIcone)}</button></th>`;
    };

    resultado.innerHTML = `<div class="bloco tabela-wrap">
        <table class="tabela">
            <thead><tr>
                ${cabecalho('id', '#', 'col-id')}
                ${cabecalho('titulo', 'Chamado')}
                ${cabecalho('prioridade', 'Prioridade')}
                ${cabecalho('status', 'Status')}
                ${cabecalho('tecnico', 'Técnico')}
                ${cabecalho('abertura', 'Abertura')}
            </tr></thead>
            <tbody>
                ${lista.map(c => `
                    <tr tabindex="0" data-id="${c.id}" aria-label="Chamado ${c.id}: ${escapeHtml(c.titulo)}">
                        <td class="col-id id">#${c.id}</td>
                        <td class="col-titulo">
                            <div class="titulo">${escapeHtml(c.titulo)}${c.analiseIA ? seloIA() : ''}</div>
                            <div class="sub">${escapeHtml(c.nomeCliente)}</div>
                        </td>
                        <td class="col-prioridade">${tagPrioridade(c.prioridade)}</td>
                        <td class="col-status">${tagStatus(c.status)}</td>
                        <td class="col-tecnico">${nomeComAvatar(c.tecnico, c.nomeTecnico)}</td>
                        <td class="col-data" title="${escapeHtml(formatarData(c.dataAbertura))}">${escapeHtml(tempoAtras(c.dataAbertura))}</td>
                    </tr>`).join('')}
            </tbody>
        </table>
    </div>`;

    resultado.querySelectorAll('[data-ordenar]').forEach(b => b.addEventListener('click', () => {
        const campo = b.dataset.ordenar;
        if (filtrosAtuais.ordem.campo === campo) {
            filtrosAtuais.ordem.direcao = filtrosAtuais.ordem.direcao === 'asc' ? 'desc' : 'asc';
        } else {
            filtrosAtuais.ordem = { campo, direcao: ['titulo', 'tecnico'].includes(campo) ? 'asc' : 'desc' };
        }
        montarTabelaChamados(resultado, ordenarLista(aplicarFiltros(estado.chamados)), container);
    }));

    resultado.querySelectorAll('tr[data-id]').forEach(linha => {
        const abrir = () => abrirDetalhes(Number(linha.dataset.id));
        linha.addEventListener('click', abrir);
        linha.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); }
        });
    });
}

async function alterarStatus(id, novoStatus) {
    const anterior = buscarChamado(id);
    if (!anterior || anterior.status === novoStatus) return;

    const d = new Date();
    const hojeTexto = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    atualizarChamadoLocal({ ...anterior, status: novoStatus, dataFechamento: novoStatus === 2 ? (anterior.dataFechamento || hojeTexto) : null });

    try {
        const atualizado = await api.atualizar('chamados', id, montarChamadoDTO(anterior, { status: novoStatus }));
        atualizarChamadoLocal(atualizado);
        mostrarToast(`Chamado #${id} ${novoStatus === 2 ? 'encerrado' : `movido para "${buscarStatus(novoStatus).rotulo}"`}`);
    } catch (erro) {
        atualizarChamadoLocal(anterior);
        mostrarErro(erro, 'Não foi possível mudar o status');
    }
}

export function abrirDetalhes(id) {
    if (!buscarChamado(id)) return;
    let pararDeOuvir = () => {};

    const { el, fechar } = abrirModal({
        classe: 'gaveta',
        html: htmlDetalhes(buscarChamado(id)),
        aoAbrir: (dialogo) => configurarDetalhes(dialogo, id),
        aoFechar: () => pararDeOuvir(),
    });

    pararDeOuvir = observar(() => {
        const atual = buscarChamado(id);
        if (!atual) { fechar(); return; }
        el.innerHTML = htmlDetalhes(atual);
        configurarDetalhes(el, id);
    });
}

const acoesPorStatus = {
    0: [{ para: 1, rotulo: 'Iniciar atendimento', icone: 'play', classe: 'btn-primario' }, { para: 2, rotulo: 'Encerrar', icone: 'check', classe: 'btn-secundario' }],
    1: [{ para: 2, rotulo: 'Encerrar chamado', icone: 'check', classe: 'btn-primario' }, { para: 0, rotulo: 'Voltar para aberto', icone: 'reabrir', classe: 'btn-secundario' }],
    2: [{ para: 0, rotulo: 'Reabrir chamado', icone: 'reabrir', classe: 'btn-secundario' }],
};

function htmlDetalhes(c) {
    const abertura = converterData(c.dataAbertura);
    const fechamento = converterData(c.dataFechamento);
    return `<div class="gaveta-conteudo">
        <header class="gaveta-cabecalho">
            <span class="id">#${c.id}</span>
            <span class="texto-3">aberto ${escapeHtml(tempoAtras(c.dataAbertura))}</span>
            <button type="button" class="btn-icone" data-fechar aria-label="Fechar" style="margin-left:auto">${svgIcone('fechar')}</button>
        </header>
        <div class="gaveta-corpo">
            <div>
                <h2 class="gaveta-titulo">${escapeHtml(c.titulo)}</h2>
                <div class="linha-badges">${tagPrioridade(c.prioridade)}${tagStatus(c.status)}</div>
            </div>
            ${c.analiseIA ? `<div class="caixa-ia">
                <div class="caixa-ia-topo">${svgIcone('ia')}Por que prioridade ${escapeHtml(buscarPrioridade(c.prioridade).rotulo.toLowerCase())}</div>
                <p>${escapeHtml(c.analiseIA)}</p>
            </div>` : ''}
            <section>
                <h3 class="secao-titulo">Descrição</h3>
                <p class="descricao">${escapeHtml(c.observacao)}</p>
            </section>
            <section>
                <h3 class="secao-titulo">Detalhes</h3>
                <dl class="detalhes">
                    <dt>Cliente</dt><dd>${nomeComAvatar(c.cliente, c.nomeCliente)}</dd>
                    <dt>Técnico</dt><dd>${nomeComAvatar(c.tecnico, c.nomeTecnico)}</dd>
                    <dt>Aberto em</dt><dd>${escapeHtml(formatarData(c.dataAbertura))}</dd>
                    ${fechamento
                        ? `<dt>Encerrado em</dt><dd>${escapeHtml(formatarData(c.dataFechamento))} <span class="texto-2">(resolvido ${escapeHtml(textoDuracao(calcularDias(abertura, fechamento)))})</span></dd>`
                        : `<dt>Tempo em aberto</dt><dd>${escapeHtml(textoDuracao(calcularDias(abertura, dataHoje())).replace('no mesmo dia', 'aberto hoje'))}</dd>`}
                </dl>
            </section>
            <section>
                <h3 class="secao-titulo">Andamento</h3>
                <div class="acoes-status">
                    ${acoesPorStatus[c.status].map(a => `<button type="button" class="btn ${a.classe}" data-mudar-status="${a.para}">${svgIcone(a.icone)}${a.rotulo}</button>`).join('')}
                </div>
            </section>
        </div>
        <footer class="gaveta-rodape">
            <button type="button" class="btn btn-perigo-fantasma" data-excluir>${svgIcone('lixo')}Excluir</button>
            <button type="button" class="btn btn-secundario" data-editar style="margin-left:auto">${svgIcone('editar')}Editar</button>
        </footer>
    </div>`;
}

function configurarDetalhes(dialogo, id) {
    dialogo.querySelectorAll('[data-mudar-status]').forEach(b => b.addEventListener('click', () => {
        setCarregando(b, true);
        alterarStatus(id, Number(b.dataset.mudarStatus));
    }));

    dialogo.querySelector('[data-editar]').addEventListener('click', () => {
        const chamado = buscarChamado(id);
        dialogo.close();
        abrirModalChamado(chamado);
    });

    dialogo.querySelector('[data-excluir]').addEventListener('click', async () => {
        const chamado = buscarChamado(id);
        const ok = await confirmarAcao({
            titulo: `Excluir o chamado #${id}?`,
            mensagem: `"${chamado.titulo}" será removido permanentemente. Essa ação não pode ser desfeita.`,
            textoConfirmar: 'Excluir chamado',
            perigo: true,
        });
        if (!ok) return;
        try {
            await api.excluir('chamados', id);
            mostrarToast(`Chamado #${id} excluído`);
            await carregarDados();
        } catch (erro) {
            mostrarErro(erro, 'Não foi possível excluir');
        }
    });
}

export function abrirModalChamado(chamado = null) {
    if (!estado.tecnicos.length || !estado.clientes.length) {
        confirmarAcao({
            titulo: 'Faltam cadastros',
            mensagem: 'Para abrir um chamado é preciso ter pelo menos um técnico e um cliente cadastrados.',
            apenasAviso: true,
        });
        return;
    }

    const editando = chamado !== null;
    const c = chamado || { titulo: '', observacao: '', status: 0, prioridade: null, tecnico: '', cliente: '' };
    let sugestao = null;

    const montarOptions = (lista, selecionado) => [...lista]
        .sort((a, b) => a.nome.localeCompare(b.nome))
        .map(p => `<option value="${p.id}" ${p.id === selecionado ? 'selected' : ''}>${escapeHtml(p.nome)}</option>`).join('');

    abrirModal({
        classe: 'modal largo',
        html: `<form class="modal-form" novalidate>
            ${headerModal(editando ? `Editar chamado #${c.id}` : 'Novo chamado',
                editando ? `Aberto em ${formatarData(c.dataAbertura)} por ${c.nomeCliente}` : 'Descreva o problema com as palavras de quem pediu. A triagem usa o texto para sugerir a prioridade.')}
            <div class="modal-corpo">
                <div class="alerta" data-alerta hidden></div>
                <div class="campo">
                    <label for="f-titulo">Título</label>
                    <input id="f-titulo" name="titulo" class="entrada" maxlength="120" autocomplete="off"
                           placeholder="Ex.: Impressora do financeiro não imprime" value="${escapeHtml(c.titulo)}">
                </div>
                <div class="campo">
                    <div class="rotulo-linha">
                        <label for="f-observacao">Descrição</label>
                        <span class="contador-caracteres" data-contador></span>
                    </div>
                    <textarea id="f-observacao" name="observacao" class="entrada" maxlength="2000"
                              placeholder="O que aconteceu? Quem é afetado? Desde quando? Existe alguma alternativa?">${escapeHtml(c.observacao)}</textarea>
                </div>
                <div class="grade-form">
                    <div class="campo">
                        <label for="f-cliente">Cliente</label>
                        <select id="f-cliente" name="cliente" class="entrada">
                            <option value="">Selecione o cliente</option>
                            ${montarOptions(estado.clientes, c.cliente)}
                        </select>
                    </div>
                    <div class="campo">
                        <label for="f-tecnico">Técnico responsável</label>
                        <select id="f-tecnico" name="tecnico" class="entrada">
                            <option value="">Selecione o técnico</option>
                            ${montarOptions(estado.tecnicos, c.tecnico)}
                        </select>
                    </div>
                </div>
                <fieldset class="campo" style="border:0;padding:0;margin:0">
                    <legend class="rotulo" style="padding:0;margin-bottom:6px">Status</legend>
                    <div class="segmentado">
                        ${STATUS.map(s => `<label><input type="radio" name="status" value="${s.codigo}" ${s.codigo === c.status ? 'checked' : ''}><span class="ponto" style="width:7px;height:7px;border-radius:50%;background:${s.cor}"></span>${s.rotulo}</label>`).join('')}
                    </div>
                </fieldset>
                <fieldset class="campo" style="border:0;padding:0;margin:0">
                    <legend class="sr-only">Prioridade</legend>
                    <div class="rotulo-linha" style="margin-bottom:6px">
                        <span class="rotulo" aria-hidden="true">Prioridade</span>
                        <button type="button" class="btn btn-secundario btn-sm btn-sugerir" data-analisar>${svgIcone('ia')}Sugerir prioridade</button>
                    </div>
                    <div class="segmentado">
                        ${!editando ? `<label class="opcao-ia"><input type="radio" name="prioridade" value="auto" checked>${svgIcone('ia')}Automática</label>` : ''}
                        ${[...PRIORIDADES].reverse().map(p => `<label><input type="radio" name="prioridade" value="${p.codigo}" ${editando && p.codigo === c.prioridade ? 'checked' : ''}>${svgIcone(p.icone)}${p.rotulo}</label>`).join('')}
                    </div>
                    <p class="dica" data-dica style="margin-top:6px"></p>
                </fieldset>
                <div data-sugestao aria-live="polite"></div>
            </div>
            <footer class="modal-rodape">
                <button type="button" class="btn btn-secundario" data-fechar>Cancelar</button>
                <button type="submit" class="btn btn-primario" data-salvar>${editando ? 'Salvar alterações' : 'Abrir chamado'}</button>
            </footer>
        </form>`,
        aoAbrir: (dialogo, fechar) => {
            const form = dialogo.querySelector('form');
            const titulo = form.elements.titulo;
            const observacao = form.elements.observacao;
            const contador = form.querySelector('[data-contador]');
            const dica = form.querySelector('[data-dica]');
            const areaSugestao = form.querySelector('[data-sugestao]');
            const btnAnalisar = form.querySelector('[data-analisar]');
            const alerta = form.querySelector('[data-alerta]');
            const getPrioridadeSelecionada = () => form.querySelector('input[name="prioridade"]:checked')?.value ?? null;

            const atualizarContador = () => { contador.textContent = `${observacao.value.length}/2000`; };
            const atualizarDica = () => {
                const valor = getPrioridadeSelecionada();
                if (valor === 'auto') {
                    dica.textContent = estado.ia.geminiAtivo
                        ? 'O Gemini define a prioridade quando o chamado for salvo.'
                        : 'As regras por palavra-chave definem a prioridade quando o chamado for salvo.';
                } else if (sugestao && Number(valor) === sugestao.prioridade) {
                    dica.textContent = 'Prioridade sugerida pela triagem. A justificativa fica registrada no chamado.';
                } else {
                    dica.textContent = valor === null ? 'Escolha a prioridade ou peça uma sugestão.' : 'Prioridade definida por você.';
                }
            };
            const atualizarBotaoAnalisar = () => { btnAnalisar.disabled = !titulo.value.trim(); };

            atualizarContador();
            atualizarDica();
            atualizarBotaoAnalisar();
            observacao.addEventListener('input', atualizarContador);
            titulo.addEventListener('input', atualizarBotaoAnalisar);
            form.querySelectorAll('input[name="prioridade"]').forEach(r => r.addEventListener('change', atualizarDica));
            form.addEventListener('input', e => {
                const campo = e.target.closest('.campo.erro');
                if (campo) {
                    campo.classList.remove('erro');
                    campo.querySelector('.msg-erro')?.remove();
                }
            });

            btnAnalisar.addEventListener('click', async () => {
                setCarregando(btnAnalisar, true, 'Lendo o chamado...');
                areaSugestao.innerHTML = `<div class="caixa-ia carregando" role="status"><div class="caixa-ia-topo">${svgIcone('ia')}Triagem em andamento</div><p>Lendo título e descrição para avaliar quem é afetado e se existe alternativa.</p><span class="progresso" aria-hidden="true"></span></div>`;
                try {
                    sugestao = await api.sugestaoIA(titulo.value.trim(), observacao.value.trim());
                    const p = buscarPrioridade(sugestao.prioridade);
                    const fonte = sugestao.fonte === 'GEMINI'
                        ? `Gemini${estado.ia.modelo ? ` (${estado.ia.modelo})` : ''}`
                        : 'Regras por palavra-chave';
                    areaSugestao.innerHTML = `<div class="caixa-ia">
                        <div class="caixa-ia-topo">${svgIcone('ia')}Sugestão da triagem</div>
                        <p>${escapeHtml(sugestao.justificativa)}</p>
                        <div class="caixa-ia-acoes">
                            ${tagPrioridade(sugestao.prioridade)}
                            <button type="button" class="btn btn-secundario btn-sm" data-aplicar>${svgIcone('check', 'icone-sm')}Usar prioridade ${escapeHtml(p.rotulo.toLowerCase())}</button>
                            <span class="fonte">${escapeHtml(fonte)}</span>
                        </div>
                    </div>`;
                    areaSugestao.querySelector('[data-aplicar]').addEventListener('click', e => {
                        form.querySelector(`input[name="prioridade"][value="${sugestao.prioridade}"]`).checked = true;
                        e.currentTarget.disabled = true;
                        e.currentTarget.innerHTML = `${svgIcone('check', 'icone-sm')}Aplicada`;
                        atualizarDica();
                    });
                } catch (erro) {
                    areaSugestao.innerHTML = '';
                    if (erro.campos.length) exibirErros(form, erro.campos);
                    else mostrarErro(erro, 'Não foi possível sugerir a prioridade');
                } finally {
                    setCarregando(btnAnalisar, false);
                }
            });

            form.addEventListener('submit', async e => {
                e.preventDefault();
                limparErros(form);
                alerta.hidden = true;

                const erros = [];
                if (!titulo.value.trim()) erros.push({ field: 'titulo', message: 'Título é obrigatório' });
                if (!observacao.value.trim()) erros.push({ field: 'observacao', message: 'Descrição é obrigatória' });
                if (!form.elements.cliente.value) erros.push({ field: 'cliente', message: 'Selecione o cliente' });
                if (!form.elements.tecnico.value) erros.push({ field: 'tecnico', message: 'Selecione o técnico' });
                if (getPrioridadeSelecionada() === null) erros.push({ field: 'prioridade', message: 'Escolha a prioridade' });
                if (erros.length) { exibirErros(form, erros); return; }

                const valorPrioridade = getPrioridadeSelecionada();
                const automatica = valorPrioridade === 'auto';
                const prioridade = automatica ? null : Number(valorPrioridade);
                const corpo = {
                    titulo: titulo.value.trim(),
                    observacao: observacao.value.trim(),
                    cliente: Number(form.elements.cliente.value),
                    tecnico: Number(form.elements.tecnico.value),
                    status: Number(form.querySelector('input[name="status"]:checked').value),
                    prioridade,
                    analiseIA: sugestao && prioridade === sugestao.prioridade ? sugestao.justificativa : null,
                };

                const salvar = form.querySelector('[data-salvar]');
                setCarregando(salvar, true, automatica ? 'Fazendo a triagem...' : 'Salvando...');
                try {
                    const resposta = editando
                        ? await api.atualizar('chamados', c.id, corpo)
                        : await api.criar('chamados', corpo);
                    fechar();
                    await carregarDados();
                    if (automatica && resposta) {
                        mostrarToast(`Chamado #${resposta.id} aberto`, {
                            texto: `Prioridade ${buscarPrioridade(resposta.prioridade).rotulo.toLowerCase()}, definida pela triagem automática.`,
                            tipo: 'ia', duracao: 6000,
                        });
                    } else {
                        mostrarToast(editando ? 'Alterações salvas' : `Chamado #${resposta?.id ?? ''} aberto`);
                    }
                } catch (erro) {
                    setCarregando(salvar, false);
                    if (!exibirErros(form, erro.campos)) {
                        alerta.innerHTML = svgIcone('erro');
                        alerta.append(erro.message);
                        alerta.hidden = false;
                    }
                }
            });

            titulo.focus();
        },
    });
}
