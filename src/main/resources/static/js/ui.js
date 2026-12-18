import { escapeHtml, pegarIniciais, corDaPessoa, buscarPrioridade, buscarStatus } from './util.js';

const icones = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    chamado: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
    tecnico: '<path d="M3 13v-1a9 9 0 0 1 18 0v1"/><path d="M21 14v2a2 2 0 0 1-2 2h-1a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3"/><path d="M3 14v2a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H3"/><path d="M19 18a4 4 0 0 1-4 3h-2"/>',
    clientes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    busca: '<circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    lua: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    ia: '<path d="M3.5 4.5h17l-6.5 7.8v5.2l-4 2v-7.2z"/>',
    fechar: '<path d="M18 6 6 18M6 6l12 12"/>',
    editar: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    lixo: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
    prioridadeAlta: '<path d="m17 11-5-5-5 5M17 18l-5-5-5 5"/>',
    prioridadeMedia: '<path d="M5 9h14M5 15h14"/>',
    prioridadeBaixa: '<path d="m6 9 6 6 6-6"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    quadro: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCirculo: '<circle cx="12" cy="12" r="10"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    relogio: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
    alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    erro: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    caixa: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    atualizar: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    olhoFechado: '<path d="M9.9 4.24A9 9 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.16 3.19M6.6 6.6A16.5 16.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/>',
    play: '<path d="M6 4l13 8-13 8z"/>',
    reabrir: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    tabela: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    grafico: '<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V7M17 16v-3"/>',
    escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    ordenar: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
    ordenarAsc: '<path d="m7 14 5-5 5 5"/>',
    ordenarDesc: '<path d="m7 10 5 5 5-5"/>',
    calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    servidor: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.01M6 17h.01"/>',
};

export function svgIcone(nome, classe = '') {
    return `<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true">${icones[nome] || ''}</svg>`;
}

export function carregarIcones(raiz = document) {
    raiz.querySelectorAll('[data-icone]').forEach(el => {
        el.outerHTML = svgIcone(el.dataset.icone);
    });
}

export function tagPrioridade(codigo) {
    const p = buscarPrioridade(codigo);
    return `<span class="badge badge-${p.classe}" title="Prioridade ${p.rotulo.toLowerCase()}">${svgIcone(p.icone)}${p.rotulo}</span>`;
}

export function tagStatus(codigo) {
    const s = buscarStatus(codigo);
    return `<span class="badge badge-status"><span class="ponto ponto-${s.classe}"></span>${s.rotulo}</span>`;
}

export function criarAvatar(id, nome, tamanho = '') {
    return `<span class="avatar ${tamanho ? 'avatar-' + tamanho : ''}" style="--cor-avatar:${corDaPessoa(id, nome)}" aria-hidden="true">${escapeHtml(pegarIniciais(nome))}</span>`;
}

export function seloIA() {
    return '<span class="marca-ia" title="Prioridade definida pela triagem automática">IA</span>';
}

export function nomeComAvatar(id, nome, tamanho = 'sm') {
    return `<span class="pessoa-inline">${criarAvatar(id, nome, tamanho)}<span>${escapeHtml(nome)}</span></span>`;
}

export function telaVazia({ icone: nomeIcone = 'caixa', titulo, texto = '', acao = '' }) {
    return `<div class="vazio">
        <div class="vazio-icone">${svgIcone(nomeIcone, 'icone-lg')}</div>
        <h3>${escapeHtml(titulo)}</h3>
        ${texto ? `<p>${escapeHtml(texto)}</p>` : ''}
        ${acao}
    </div>`;
}

export function mostrarToast(titulo, { texto = '', tipo = 'sucesso', duracao = 4200 } = {}) {
    const nomes = { sucesso: 'checkCirculo', erro: 'erro', ia: 'ia', info: 'erro' };
    const el = document.createElement('div');
    el.className = `toast toast-${tipo}`;
    el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
    el.innerHTML = `${svgIcone(nomes[tipo] || 'checkCirculo')}<div class="toast-texto"><strong>${escapeHtml(titulo)}</strong>${texto ? `<span>${escapeHtml(texto)}</span>` : ''}</div>`;
    document.getElementById('toasts').appendChild(el);
    const remover = () => {
        el.classList.add('saindo');
        el.addEventListener('animationend', () => el.remove(), { once: true });
    };
    const t = setTimeout(remover, duracao);
    el.addEventListener('click', () => { clearTimeout(t); remover(); });
}

export function mostrarErro(erro, titulo = 'Algo deu errado') {
    mostrarToast(titulo, { texto: erro?.message || String(erro), tipo: 'erro', duracao: 6000 });
}

export function abrirModal({ classe = 'modal', html, aoAbrir, aoFechar }) {
    const dialogo = document.createElement('dialog');
    dialogo.className = classe;
    dialogo.innerHTML = html;
    document.body.appendChild(dialogo);

    const fechar = () => { if (dialogo.open) dialogo.close(); };

    dialogo.addEventListener('close', () => {
        dialogo.remove();
        aoFechar?.();
    });

    let comecouNoFundo = false;
    dialogo.addEventListener('mousedown', e => { comecouNoFundo = e.target === dialogo; });
    dialogo.addEventListener('click', e => {
        if (e.target === dialogo && comecouNoFundo) fechar();
    });
    dialogo.addEventListener('click', e => {
        if (e.target.closest('[data-fechar]')) fechar();
    });

    carregarIcones(dialogo);
    dialogo.showModal();
    aoAbrir?.(dialogo, fechar);
    return { el: dialogo, fechar };
}

export function headerModal(titulo, subtitulo = '') {
    return `<header class="modal-cabecalho">
        <div>
            <h2 class="modal-titulo">${escapeHtml(titulo)}</h2>
            ${subtitulo ? `<p class="modal-subtitulo">${escapeHtml(subtitulo)}</p>` : ''}
        </div>
        <button type="button" class="btn-icone" data-fechar aria-label="Fechar">${svgIcone('fechar')}</button>
    </header>`;
}

export function confirmarAcao({ titulo, mensagem, textoConfirmar = 'Confirmar', perigo = false, apenasAviso = false }) {
    return new Promise(resolve => {
        let resposta = false;
        abrirModal({
            classe: 'modal estreito',
            html: `${headerModal(titulo)}
                <div class="modal-corpo"><p class="texto-2">${escapeHtml(mensagem)}</p></div>
                <footer class="modal-rodape">
                    ${apenasAviso
                        ? `<button type="button" class="btn btn-primario" data-fechar>Entendi</button>`
                        : `<button type="button" class="btn btn-secundario" data-fechar>Cancelar</button>
                           <button type="button" class="btn ${perigo ? 'btn-perigo' : 'btn-primario'}" data-confirmar>${escapeHtml(textoConfirmar)}</button>`}
                </footer>`,
            aoAbrir: (el, fechar) => {
                const botao = el.querySelector('[data-confirmar]');
                botao?.addEventListener('click', () => { resposta = true; fechar(); });
                (botao || el.querySelector('[data-fechar].btn')).focus();
            },
            aoFechar: () => resolve(resposta),
        });
    });
}

export function exibirErros(form, campos) {
    limparErros(form);
    let primeiro = null;
    for (const { field, message } of campos) {
        const entrada = form.querySelector(`[name="${CSS.escape(field)}"]`);
        const campo = entrada?.closest('.campo');
        if (!campo) continue;
        campo.classList.add('erro');
        entrada.setAttribute('aria-invalid', 'true');
        const msg = document.createElement('p');
        msg.className = 'msg-erro';
        msg.innerHTML = svgIcone('erro');
        msg.append(message);
        campo.appendChild(msg);
        primeiro ??= entrada;
    }
    primeiro?.focus();
    return primeiro !== null;
}

export function limparErros(form) {
    form.querySelectorAll('.campo.erro').forEach(c => c.classList.remove('erro'));
    form.querySelectorAll('.msg-erro').forEach(m => m.remove());
    form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
}

export function erroNoCampo(form, nome, mensagem) {
    exibirErros(form, [{ field: nome, message: mensagem }]);
}

export function setCarregando(botao, carregando, texto) {
    if (carregando) {
        botao.dataset.textoOriginal = botao.innerHTML;
        botao.disabled = true;
        botao.innerHTML = `${svgIcone('atualizar', 'girando')}${texto ? `<span>${escapeHtml(texto)}</span>` : ''}`;
    } else if (botao.dataset.textoOriginal) {
        botao.disabled = false;
        botao.innerHTML = botao.dataset.textoOriginal;
        delete botao.dataset.textoOriginal;
    }
}

const pegarTooltip = () => document.getElementById('tooltip');

function montarTooltip({ titulo, linhas }) {
    const el = pegarTooltip();
    el.replaceChildren();
    if (titulo) {
        const t = document.createElement('div');
        t.className = 'tooltip-titulo';
        t.textContent = titulo;
        el.appendChild(t);
    }
    for (const linha of linhas) {
        const l = document.createElement('div');
        l.className = 'tooltip-linha';
        if (linha.cor) {
            const chave = document.createElement('i');
            chave.className = 'tooltip-chave';
            chave.style.background = linha.cor;
            l.appendChild(chave);
        }
        const valor = document.createElement('strong');
        valor.textContent = linha.valor;
        const rotulo = document.createElement('span');
        rotulo.textContent = linha.rotulo;
        l.append(valor, rotulo);
        el.appendChild(l);
    }
    el.hidden = false;
}

function moverTooltip(x, y) {
    const el = pegarTooltip();
    const largura = el.offsetWidth;
    const altura = el.offsetHeight;
    let left = x + 14;
    let top = y + 14;
    if (left + largura > window.innerWidth - 8) left = x - largura - 14;
    if (top + altura > window.innerHeight - 8) top = y - altura - 14;
    el.style.left = `${Math.max(8, left)}px`;
    el.style.top = `${Math.max(8, top)}px`;
}

export function fecharTooltip() {
    const el = pegarTooltip();
    if (el) el.hidden = true;
}

export function adicionarTooltip(alvo, elConteudo) {
    alvo.addEventListener('pointerenter', () => montarTooltip(elConteudo()));
    alvo.addEventListener('pointermove', e => moverTooltip(e.clientX, e.clientY));
    alvo.addEventListener('pointerleave', fecharTooltip);
    alvo.addEventListener('focus', () => {
        montarTooltip(elConteudo());
        const r = alvo.getBoundingClientRect();
        moverTooltip(r.left + r.width / 2, r.bottom);
    });
    alvo.addEventListener('blur', fecharTooltip);
}
