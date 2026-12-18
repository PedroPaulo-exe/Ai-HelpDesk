import { estado, observar, carregarDados, carregarStatusIA } from './estado.js';
import { escapeHtml, formatarNumero } from './util.js';
import { svgIcone, carregarIcones, telaVazia } from './ui.js';
import { renderPainel, getSubtituloPainel } from './paginas/painel.js';
import { renderChamados, getSubtituloChamados, abrirModalChamado } from './paginas/chamados.js';
import { renderPessoas, getSubtituloPessoas } from './paginas/pessoas.js';

const rotas = {
    painel: { titulo: 'Painel', subtitulo: getSubtituloPainel, renderizar: (el) => renderPainel(el) },
    chamados: { titulo: 'Chamados', subtitulo: getSubtituloChamados, renderizar: (el, params) => renderChamados(el, params) },
    tecnicos: { titulo: 'Técnicos', subtitulo: () => getSubtituloPessoas('tecnicos'), renderizar: (el) => renderPessoas(el, 'tecnicos') },
    clientes: { titulo: 'Clientes', subtitulo: () => getSubtituloPessoas('clientes'), renderizar: (el) => renderPessoas(el, 'clientes') },
};

const elConteudo = document.getElementById('conteudo');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-fundo');

function pegarRotaAtual() {
    const [nome, consulta] = location.hash.replace(/^#\/?/, '').split('?');
    return { nome: rotas[nome] ? nome : 'painel', params: new URLSearchParams(consulta || '') };
}

function render() {
    const { nome, params } = pegarRotaAtual();
    const rota = rotas[nome];

    document.title = `${rota.titulo} - AI HelpDesk`;
    document.getElementById('titulo-pagina').textContent = rota.titulo;
    document.querySelectorAll('.nav-item').forEach(item => {
        const ativo = item.dataset.rota === nome;
        item.classList.toggle('ativo', ativo);
        if (ativo) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });

    mostrarStatusIA();

    if (!estado.carregado) {
        document.getElementById('subtitulo-pagina').textContent = '';
        elConteudo.innerHTML = estado.erro ? htmlErro(estado.erro) : htmlCarregando();
        elConteudo.querySelector('[data-tentar]')?.addEventListener('click', async e => {
            e.currentTarget.disabled = true;
            estado.erro = null;
            render();
            await carregarDados();
        });
        return;
    }

    const ativos = estado.chamados.filter(c => c.status !== 2).length;
    const contador = document.getElementById('contador-chamados');
    contador.hidden = ativos === 0;
    contador.textContent = formatarNumero(ativos);
    contador.title = `${ativos} chamados ativos`;

    document.getElementById('subtitulo-pagina').textContent = rota.subtitulo();

    const buscaAntes = elConteudo.querySelector('[data-busca]');
    const focoNaBusca = buscaAntes && document.activeElement === buscaAntes;

    rota.renderizar(elConteudo, params);

    if (focoNaBusca) {
        const busca = elConteudo.querySelector('[data-busca]');
        busca?.focus();
        busca?.setSelectionRange(busca.value.length, busca.value.length);
    }
}

function htmlCarregando() {
    const bloco = (altura) => `<div class="esqueleto" style="height:${altura}px"></div>`;
    return `<div aria-busy="true" aria-label="Carregando">
        <div class="resumo">${bloco(34)}${bloco(16)}</div>
        <div class="painel-grade">
            <div class="bloco bloco-fila bloco-corpo">${bloco(260)}</div>
            <div class="bloco bloco-status bloco-corpo">${bloco(120)}</div>
        </div>
    </div>`;
}

function htmlErro(erro) {
    return `<div class="bloco">${telaVazia({
        icone: 'servidor',
        titulo: 'Não foi possível carregar os dados',
        texto: erro.message,
        acao: `<button class="btn btn-primario" data-tentar>${svgIcone('atualizar')}Tentar novamente</button>`,
    })}</div>`;
}

function mostrarStatusIA() {
    const el = document.getElementById('ia-status');
    const { geminiAtivo, modelo } = estado.ia;
    el.classList.toggle('ativo', geminiAtivo);
    el.innerHTML = geminiAtivo
        ? `<div class="ia-status-topo"><span class="ponto"></span>Gemini ativo</div>
           Triagem por IA com <code>${escapeHtml(modelo)}</code>`
        : `<div class="ia-status-topo"><span class="ponto"></span>Triagem por regras</div>
           Defina <code>GEMINI_API_KEY</code> para usar o Gemini.`;
}

function mudarTema(escuro) {
    document.documentElement.dataset.theme = escuro ? 'dark' : 'light';
    const botao = document.getElementById('btn-tema');
    botao.innerHTML = `${svgIcone(escuro ? 'sol' : 'lua')}<span>${escuro ? 'Tema claro' : 'Tema escuro'}</span>`;
    botao.setAttribute('aria-label', escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
}

document.getElementById('btn-tema').addEventListener('click', () => {
    const escuro = document.documentElement.dataset.theme !== 'dark';
    localStorage.setItem('helpdesk.tema', escuro ? 'escuro' : 'claro');
    mudarTema(escuro);
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('helpdesk.tema')) mudarTema(e.matches);
});

function toggleMenu(aberto) {
    sidebar.classList.toggle('aberta', aberto);
    overlay.hidden = !aberto;
}
document.getElementById('btn-abrir-menu').innerHTML = svgIcone('menu');
document.getElementById('btn-fechar-menu').innerHTML = svgIcone('fechar');
document.getElementById('btn-abrir-menu').addEventListener('click', () => toggleMenu(true));
document.getElementById('btn-fechar-menu').addEventListener('click', () => toggleMenu(false));
overlay.addEventListener('click', () => toggleMenu(false));

document.getElementById('btn-novo-chamado').addEventListener('click', () => abrirModalChamado());

document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    const digitando = e.target.closest('input, textarea, select, [contenteditable="true"]');

    if (e.key === 'Escape' && digitando?.matches('[data-busca]')) {
        digitando.blur();
        return;
    }
    if (digitando) return;

    if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (estado.carregado) abrirModalChamado();
    } else if (e.key === '/') {
        const busca = elConteudo.querySelector('[data-busca]');
        if (busca) {
            e.preventDefault();
            busca.focus();
            busca.select();
        }
    } else if (e.key === 'Escape') {
        toggleMenu(false);
    }
});

window.addEventListener('hashchange', () => {
    toggleMenu(false);
    render();
    window.scrollTo({ top: 0 });
    elConteudo.focus({ preventScroll: true });
});

let ultimaAtualizacao = Date.now();
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - ultimaAtualizacao > 30000 && !document.querySelector('dialog[open]')) {
        ultimaAtualizacao = Date.now();
        carregarDados();
    }
});

carregarIcones();
mudarTema(document.documentElement.dataset.theme === 'dark');
observar(render);
render();
carregarStatusIA();
carregarDados();
