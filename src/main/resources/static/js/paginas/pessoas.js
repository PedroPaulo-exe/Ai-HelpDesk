import { api } from '../api.js';
import { estado, carregarDados } from '../estado.js';
import {
    escapeHtml, formatarCpf, aplicarMascaraCpf, validarCpf, validarEmail, apenasNumeros, formatarData,
    removerAcentos, pluralizar, formatarNumero, debounce,
} from '../util.js';
import {
    svgIcone, criarAvatar, telaVazia, mostrarToast, mostrarErro, abrirModal, headerModal, confirmarAcao,
    exibirErros, limparErros, setCarregando,
} from '../ui.js';

const configPessoas = {
    tecnicos: {
        recurso: 'tecnicos', campoChamado: 'tecnico', icone: 'tecnico',
        singular: 'técnico', pluralTexto: 'técnicos', novo: 'Novo técnico',
        vazio: 'Cadastre os técnicos que vão atender os chamados.',
    },
    clientes: {
        recurso: 'clientes', campoChamado: 'cliente', icone: 'clientes',
        singular: 'cliente', pluralTexto: 'clientes', novo: 'Novo cliente',
        vazio: 'Cadastre as pessoas que abrem chamados no Help Desk.',
    },
};

const textoBusca = { tecnicos: '', clientes: '' };

export function getSubtituloPessoas(tipo) {
    const c = configPessoas[tipo];
    const n = estado[tipo].length;
    return `${pluralizar(n, `${c.singular} cadastrado`, `${c.pluralTexto} cadastrados`)}`;
}

export function renderPessoas(container, tipo) {
    const config = configPessoas[tipo];

    if (!estado[tipo].length) {
        container.innerHTML = `<div class="bloco">${telaVazia({
            icone: config.icone,
            titulo: `Nenhum ${config.singular} cadastrado`,
            texto: config.vazio,
            acao: `<button class="btn btn-primario" data-novo>${svgIcone('mais')}${config.novo}</button>`,
        })}</div>`;
        container.querySelector('[data-novo]').addEventListener('click', () => abrirModalPessoa(tipo));
        return;
    }

    container.innerHTML = `
        <div class="ferramentas">
            <div class="busca">
                ${svgIcone('busca')}
                <input type="search" data-busca placeholder="Buscar por nome, email ou CPF" aria-label="Buscar ${config.pluralTexto}" value="${escapeHtml(textoBusca[tipo])}">
                <kbd aria-hidden="true">/</kbd>
            </div>
            <div class="ferramentas-direita">
                <button type="button" class="btn btn-secundario" data-novo>${svgIcone('mais')}${config.novo}</button>
            </div>
        </div>
        <div data-resultado></div>`;

    const busca = container.querySelector('[data-busca]');
    busca.addEventListener('input', debounce(() => {
        textoBusca[tipo] = busca.value;
        atualizarLista(container, tipo);
    }, 120));
    container.querySelector('[data-novo]').addEventListener('click', () => abrirModalPessoa(tipo));

    atualizarLista(container, tipo);
}

function atualizarLista(container, tipo) {
    const config = configPessoas[tipo];
    const resultado = container.querySelector('[data-resultado]');
    const termos = removerAcentos(textoBusca[tipo].trim()).split(/\s+/).filter(Boolean);

    const lista = estado[tipo]
        .filter(p => {
            if (!termos.length) return true;
            const alvo = removerAcentos(`${p.nome} ${p.email} ${p.cpf} ${formatarCpf(p.cpf)}`);
            return termos.every(t => alvo.includes(t));
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    if (!lista.length) {
        resultado.innerHTML = `<div class="bloco">${telaVazia({
            icone: 'busca',
            titulo: `Nenhum ${config.singular} encontrado`,
            texto: 'Tente buscar por outro nome, email ou CPF.',
        })}</div>`;
        return;
    }

    resultado.innerHTML = `<div class="grade-pessoas">${lista.map(p => htmlCardPessoa(p, config)).join('')}</div>`;

    resultado.querySelectorAll('[data-editar]').forEach(b => b.addEventListener('click', () => {
        abrirModalPessoa(tipo, estado[tipo].find(p => p.id === Number(b.dataset.editar)));
    }));
    resultado.querySelectorAll('[data-excluir]').forEach(b => b.addEventListener('click', () => {
        deletarPessoa(tipo, estado[tipo].find(p => p.id === Number(b.dataset.excluir)));
    }));
    resultado.querySelectorAll('[data-ver]').forEach(b => b.addEventListener('click', () => {
        location.hash = `#/chamados?${config.campoChamado}=${b.dataset.ver}&status=todos`;
    }));
}

function htmlCardPessoa(p, config) {
    const chamados = estado.chamados.filter(c => c[config.campoChamado] === p.id);
    const ativos = chamados.filter(c => c.status !== 2).length;
    const admin = (p.perfis || []).includes('ADMIN');
    return `<article class="bloco pessoa">
        <div class="pessoa-topo">
            ${criarAvatar(p.id, p.nome, 'lg')}
            <div style="min-width:0;flex:1">
                <div class="pessoa-nome">${escapeHtml(p.nome)}${admin ? `<span class="badge badge-admin">${svgIcone('escudo')}Admin</span>` : ''}</div>
                <div class="pessoa-email" title="${escapeHtml(p.email)}">${escapeHtml(p.email)}</div>
            </div>
            <div class="pessoa-acoes">
                <button type="button" class="btn-icone" data-editar="${p.id}" aria-label="Editar ${escapeHtml(p.nome)}" title="Editar">${svgIcone('editar')}</button>
                <button type="button" class="btn-icone perigo" data-excluir="${p.id}" aria-label="Excluir ${escapeHtml(p.nome)}" title="Excluir">${svgIcone('lixo')}</button>
            </div>
        </div>
        <dl class="pessoa-dados">
            <div><dt>Chamados ativos</dt><dd>${formatarNumero(ativos)}</dd></div>
            <div><dt>Total de chamados</dt><dd>${formatarNumero(chamados.length)}</dd></div>
            <div><dt>CPF</dt><dd class="mono">${escapeHtml(formatarCpf(p.cpf))}</dd></div>
            <div><dt>Cadastrado em</dt><dd>${escapeHtml(formatarData(p.dataCriacao))}</dd></div>
        </dl>
        ${chamados.length
            ? `<button type="button" class="pessoa-link" data-ver="${p.id}">Ver ${chamados.length === 1 ? 'o chamado' : `os ${formatarNumero(chamados.length)} chamados`}</button>`
            : `<span class="pessoa-sem-chamados">Nenhum chamado vinculado</span>`}
    </article>`;
}

async function deletarPessoa(tipo, pessoa) {
    const config = configPessoas[tipo];
    const vinculados = estado.chamados.filter(c => c[config.campoChamado] === pessoa.id).length;

    if (vinculados) {
        await confirmarAcao({
            titulo: `Não é possível excluir ${pessoa.nome}`,
            mensagem: `Existem ${pluralizar(vinculados, 'chamado vinculado', 'chamados vinculados')} a este ${config.singular}. Reatribua ou exclua esses chamados antes.`,
            apenasAviso: true,
        });
        return;
    }

    const ok = await confirmarAcao({
        titulo: `Excluir ${pessoa.nome}?`,
        mensagem: `O cadastro do ${config.singular} será removido permanentemente.`,
        textoConfirmar: 'Excluir',
        perigo: true,
    });
    if (!ok) return;

    try {
        await api.excluir(config.recurso, pessoa.id);
        mostrarToast(`${pessoa.nome} foi excluído(a)`);
        await carregarDados();
    } catch (erro) {
        mostrarErro(erro, 'Não foi possível excluir');
    }
}

export function abrirModalPessoa(tipo, pessoa = null) {
    const config = configPessoas[tipo];
    const editando = pessoa !== null;
    const p = pessoa || { nome: '', cpf: '', email: '' };

    abrirModal({
        classe: 'modal',
        html: `<form class="modal-form" novalidate autocomplete="off">
            ${headerModal(editando ? `Editar ${config.singular}` : config.novo,
                editando ? `Cadastrado em ${formatarData(p.dataCriacao)}` : 'Todos os campos são obrigatórios.')}
            <div class="modal-corpo">
                <div class="alerta" data-alerta hidden></div>
                <div class="campo">
                    <label for="p-nome">Nome completo</label>
                    <input id="p-nome" name="nome" class="entrada" maxlength="100" value="${escapeHtml(p.nome)}" placeholder="Ex.: Maria da Silva">
                </div>
                <div class="grade-form">
                    <div class="campo">
                        <label for="p-cpf">CPF</label>
                        <input id="p-cpf" name="cpf" class="entrada mono" inputmode="numeric" maxlength="14" value="${escapeHtml(formatarCpf(p.cpf))}" placeholder="000.000.000-00">
                    </div>
                    <div class="campo">
                        <label for="p-email">Email</label>
                        <input id="p-email" name="email" type="email" class="entrada" value="${escapeHtml(p.email)}" placeholder="nome@empresa.com">
                    </div>
                </div>
                <div class="campo">
                    <label for="p-senha">Senha ${editando ? '<span class="dica">(opcional)</span>' : ''}</label>
                    <div class="entrada-com-botao">
                        <input id="p-senha" name="senha" type="password" class="entrada" autocomplete="new-password"
                               placeholder="${editando ? 'Deixe em branco para manter a senha atual' : 'Mínimo de 3 caracteres'}">
                        <button type="button" class="btn-icone" data-ver-senha aria-label="Mostrar senha" aria-pressed="false">${svgIcone('olho')}</button>
                    </div>
                    <p class="dica">A senha é guardada com hash BCrypt e nunca é exibida.</p>
                </div>
            </div>
            <footer class="modal-rodape">
                <button type="button" class="btn btn-secundario" data-fechar>Cancelar</button>
                <button type="submit" class="btn btn-primario" data-salvar>${editando ? 'Salvar alterações' : `Cadastrar ${config.singular}`}</button>
            </footer>
        </form>`,
        aoAbrir: (dialogo, fechar) => {
            const form = dialogo.querySelector('form');
            const { nome, cpf, email, senha } = form.elements;
            const alerta = form.querySelector('[data-alerta]');

            cpf.addEventListener('input', () => {
                const fim = cpf.selectionStart === cpf.value.length;
                cpf.value = aplicarMascaraCpf(cpf.value);
                if (fim) cpf.setSelectionRange(cpf.value.length, cpf.value.length);
            });
            cpf.addEventListener('blur', () => {
                if (apenasNumeros(cpf.value).length === 11 && !validarCpf(cpf.value)) {
                    exibirErros(form, [{ field: 'cpf', message: 'CPF inválido: confira os dígitos' }]);
                }
            });

            const verSenha = form.querySelector('[data-ver-senha]');
            verSenha.addEventListener('click', () => {
                const mostrar = senha.type === 'password';
                senha.type = mostrar ? 'text' : 'password';
                verSenha.setAttribute('aria-pressed', String(mostrar));
                verSenha.setAttribute('aria-label', mostrar ? 'Esconder senha' : 'Mostrar senha');
                verSenha.innerHTML = svgIcone(mostrar ? 'olhoFechado' : 'olho');
            });

            form.addEventListener('input', e => {
                const campo = e.target.closest('.campo.erro');
                if (campo) {
                    campo.classList.remove('erro');
                    campo.querySelector('.msg-erro')?.remove();
                }
            });

            form.addEventListener('submit', async e => {
                e.preventDefault();
                limparErros(form);
                alerta.hidden = true;

                const erros = [];
                if (!nome.value.trim()) erros.push({ field: 'nome', message: 'Nome é obrigatório' });
                if (!apenasNumeros(cpf.value)) erros.push({ field: 'cpf', message: 'CPF é obrigatório' });
                else if (!validarCpf(cpf.value)) erros.push({ field: 'cpf', message: 'CPF inválido: confira os dígitos' });
                if (!email.value.trim()) erros.push({ field: 'email', message: 'Email é obrigatório' });
                else if (!validarEmail(email.value)) erros.push({ field: 'email', message: 'Email inválido' });
                if (!editando && !senha.value) erros.push({ field: 'senha', message: 'Senha é obrigatória no cadastro' });
                else if (senha.value && senha.value.length < 3) erros.push({ field: 'senha', message: 'Senha deve ter no mínimo 3 caracteres' });
                if (erros.length) { exibirErros(form, erros); return; }

                const corpo = {
                    nome: nome.value.trim(),
                    cpf: apenasNumeros(cpf.value),
                    email: email.value.trim(),
                    senha: senha.value || null,
                };

                const salvar = form.querySelector('[data-salvar]');
                setCarregando(salvar, true, 'Salvando...');
                try {
                    if (editando) await api.atualizar(config.recurso, p.id, corpo);
                    else await api.criar(config.recurso, corpo);
                    fechar();
                    mostrarToast(editando ? 'Cadastro atualizado' : `${corpo.nome} foi cadastrado(a)`);
                    await carregarDados();
                } catch (erro) {
                    setCarregando(salvar, false);
                    const campos = erro.campos.length ? erro.campos
                        : /cpf/i.test(erro.message) ? [{ field: 'cpf', message: erro.message }]
                        : /email/i.test(erro.message) ? [{ field: 'email', message: erro.message }]
                        : /senha/i.test(erro.message) ? [{ field: 'senha', message: erro.message }]
                        : [];
                    if (!exibirErros(form, campos)) {
                        alerta.innerHTML = svgIcone('erro');
                        alerta.append(erro.message);
                        alerta.hidden = false;
                    }
                }
            });

            nome.focus();
        },
    });
}
