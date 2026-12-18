import { escapeHtml, formatarNumero, calcularPorcentagem } from './util.js';
import { adicionarTooltip } from './ui.js';

const espacoValor = 44;

export function graficoStatus(container, partes) {
    const total = partes.reduce((s, p) => s + p.valor, 0);
    const visiveis = partes.filter(p => p.valor > 0);
    const descricao = partes.map(p => `${p.rotulo}: ${p.valor}`).join(', ');

    container.innerHTML = `
        <div class="grafico-segmentado" role="group" aria-label="${escapeHtml(descricao)}">
            ${visiveis.map((p, i) => {
                const pct = calcularPorcentagem(p.valor, total);
                return `<div class="segmento" tabindex="0" data-i="${i}"
                    style="flex: ${p.valor} 1 0; background: ${p.cor}"
                    aria-label="${escapeHtml(p.rotulo)}: ${p.valor} (${pct}%)">${pct >= 12 ? `${pct}%` : ''}</div>`;
            }).join('') || '<div class="segmento" style="flex:1; background: var(--surface-3)"></div>'}
        </div>
        <div class="legenda">
            ${partes.map(p => `<span class="legenda-item"><span class="amostra" style="background:${p.cor}"></span>${escapeHtml(p.rotulo)} <strong>${formatarNumero(p.valor)}</strong></span>`).join('')}
        </div>`;

    container.querySelectorAll('.segmento[data-i]').forEach(el => {
        const p = visiveis[Number(el.dataset.i)];
        adicionarTooltip(el, () => ({
            titulo: p.rotulo,
            linhas: [{ cor: p.cor, valor: formatarNumero(p.valor), rotulo: `${calcularPorcentagem(p.valor, total)}% do total` }],
        }));
    });
}

export function graficoBarras(container, itens, { cor = 'var(--cor-grafico-1)', unidade = 'chamados' } = {}) {
    const maximo = Math.max(1, ...itens.map(i => i.valor));
    container.innerHTML = `<div class="barras">
        ${itens.map((item, i) => `
            <div class="barra-linha">
                <span class="barra-rotulo">${item.rotuloHtml ?? escapeHtml(item.rotulo)}</span>
                <div class="barra-trilho">
                    ${item.valor > 0
                        ? `<div class="barra-pilha" tabindex="0" data-i="${i}" aria-label="${escapeHtml(item.rotulo)}: ${item.valor} ${unidade}"
                               style="width: calc((100% - ${espacoValor}px) * ${item.valor / maximo})">
                               <span class="parte" style="flex:1; background:${cor}"></span>
                           </div>`
                        : '<span class="barra-vazia" aria-hidden="true"></span>'}
                    <span class="barra-valor">${formatarNumero(item.valor)}</span>
                </div>
            </div>`).join('')}
    </div>`;

    container.querySelectorAll('.barra-pilha').forEach(el => {
        const item = itens[Number(el.dataset.i)];
        adicionarTooltip(el, () => ({ titulo: item.rotulo, linhas: [{ cor, valor: formatarNumero(item.valor), rotulo: unidade }] }));
    });
}

export function graficoBarrasEmpilhadas(container, linhas, series) {
    const totais = linhas.map(l => l.valores.reduce((s, v) => s + v, 0));
    const maximo = Math.max(1, ...totais);

    container.innerHTML = `
        <div class="legenda" style="margin-bottom:14px">
            ${series.map(s => `<span class="legenda-item"><span class="amostra" style="background:${s.cor}"></span>${escapeHtml(s.nome)}</span>`).join('')}
        </div>
        <div class="barras">
            ${linhas.map((linha, i) => `
                <div class="barra-linha">
                    <span class="barra-rotulo">${linha.rotuloHtml ?? escapeHtml(linha.rotulo)}</span>
                    <div class="barra-trilho">
                        ${totais[i] > 0
                            ? `<div class="barra-pilha" tabindex="0" data-i="${i}"
                                   aria-label="${escapeHtml(linha.rotulo)}: ${series.map((s, j) => `${s.nome} ${linha.valores[j]}`).join(', ')}"
                                   style="width: calc((100% - ${espacoValor}px) * ${totais[i] / maximo})">
                                   ${linha.valores.map((v, j) => v > 0 ? `<span class="parte" style="flex:${v} 1 0; background:${series[j].cor}"></span>` : '').join('')}
                               </div>`
                            : '<span class="barra-vazia" aria-hidden="true"></span>'}
                        <span class="barra-valor">${formatarNumero(totais[i])}</span>
                    </div>
                </div>`).join('')}
        </div>`;

    container.querySelectorAll('.barra-pilha').forEach(el => {
        const i = Number(el.dataset.i);
        adicionarTooltip(el, () => ({
            titulo: linhas[i].rotulo,
            linhas: [
                ...series.map((s, j) => ({ cor: s.cor, valor: formatarNumero(linhas[i].valores[j]), rotulo: s.nome })),
                { valor: formatarNumero(totais[i]), rotulo: 'no total' },
            ],
        }));
    });
}

export function montarTabela(container, colunas, linhas) {
    container.innerHTML = `<table class="tabela-grafico">
        <thead><tr>${colunas.map((c, i) => `<th class="${i > 0 ? 'num' : ''}">${escapeHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>${linhas.map(l => `<tr>${l.map((v, i) => `<td class="${i > 0 ? 'num' : ''}">${escapeHtml(typeof v === 'number' ? formatarNumero(v) : v)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

const svgNS = 'http://www.w3.org/2000/svg';

function calcularEscala(maximo, divisoes = 4) {
    const bruto = Math.max(1, maximo) / divisoes;
    const pot = 10 ** Math.floor(Math.log10(bruto));
    const passo = [1, 2, 2.5, 5, 10].map(m => m * pot).find(p => p >= bruto && (p >= 1 || p === bruto)) || bruto;
    const passoInt = Math.max(1, Math.ceil(passo));
    return { passo: passoInt, topo: passoInt * divisoes, divisoes };
}

function gerarCurva(pts) {
    if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m.push(d[0]);
    for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    m.push(d[n - 2]);
    for (let i = 0; i < n - 1; i++) {
        if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
        const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
        if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    let c = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
        const h = (pts[i + 1][0] - pts[i][0]) / 3;
        c += ` C${pts[i][0] + h},${pts[i][1] + m[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - m[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
    }
    return c;
}

export function graficoLinha(container, pontos, { unidade = 'chamados', cor = 'var(--cor-grafico-linha)' } = {}) {
    const L = 640, A = 250, esq = 40, dir = 10, cima = 10, baixo = 30;
    const w = L - esq - dir, h = A - cima - baixo;
    const { passo, topo, divisoes } = calcularEscala(Math.max(...pontos.map(p => p.valor)));
    const x = (i) => esq + (pontos.length === 1 ? w / 2 : (i * w) / (pontos.length - 1));
    const y = (v) => cima + h - (v / topo) * h;
    const pts = pontos.map((p, i) => [x(i), y(p.valor)]);
    const linha = gerarCurva(pts);
    const id = 'ga' + Math.random().toString(36).slice(2, 8);
    const cabem = Math.max(3, Math.floor((container.clientWidth || 600) / 85));
    const cadaQuantos = Math.max(1, Math.ceil((pontos.length - 1) / (cabem - 1)));
    const larguraFaixa = w / Math.max(1, pontos.length - 1);

    container.innerHTML = `<div class="grafico-area">
        <svg viewBox="0 0 ${L} ${A}" preserveAspectRatio="none" role="img" aria-label="${escapeHtml(pontos.map(p => `${p.rotulo}: ${p.valor}`).join(', '))}">
            <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stop-color="${cor}" stop-opacity="0.45"/><stop offset="1" stop-color="${cor}" stop-opacity="0.02"/>
            </linearGradient></defs>
            ${Array.from({ length: divisoes + 1 }, (_, k) => `<line class="grade" x1="${esq}" x2="${L - dir}" y1="${y(k * passo)}" y2="${y(k * passo)}"/>`).join('')}
            <path d="${linha} L${pts.at(-1)[0]},${cima + h} L${pts[0][0]},${cima + h} Z" fill="url(#${id})"/>
            <path d="${linha}" fill="none" stroke="${cor}" stroke-width="2" vector-effect="non-scaling-stroke"/>
            <line class="guia" x1="0" x2="0" y1="${cima}" y2="${cima + h}" hidden/>
        </svg>
        <div class="eixo-y">${Array.from({ length: divisoes + 1 }, (_, k) => `<span style="top:${(y(k * passo) / A) * 100}%">${formatarNumero(k * passo)}</span>`).join('')}</div>
        <div class="eixo-x">${pontos.map((p, i) => (pontos.length - 1 - i) % cadaQuantos === 0
            ? `<span style="left:${(x(i) / L) * 100}%">${escapeHtml(p.rotuloCurto ?? p.rotulo)}</span>` : '').join('')}</div>
        <div class="alvos">${pontos.map((p, i) => `<span class="alvo" tabindex="0" data-i="${i}"
            style="left:${((x(i) - larguraFaixa / 2) / L) * 100}%; width:${(larguraFaixa / L) * 100}%"
            aria-label="${escapeHtml(p.rotulo)}: ${p.valor} ${unidade}"><span class="ponto-area" style="top:${(pts[i][1] / A) * 100}%"></span></span>`).join('')}</div>
    </div>`;

    container.querySelectorAll('.alvo').forEach(el => {
        const p = pontos[Number(el.dataset.i)];
        adicionarTooltip(el, () => ({ titulo: p.rotulo, linhas: [{ cor, valor: formatarNumero(p.valor), rotulo: unidade }] }));
    });
}

export function colunas(container, itens, { unidade = 'chamados' } = {}) {
    const { passo, topo, divisoes } = calcularEscala(Math.max(...itens.map(i => i.valor)));
    container.innerHTML = `<div class="colunas" style="--qtd-divisoes:${divisoes}">
        <div class="colunas-eixo">${Array.from({ length: divisoes + 1 }, (_, k) => `<span>${formatarNumero((divisoes - k) * passo)}</span>`).join('')}</div>
        <div class="colunas-area">
            ${Array.from({ length: divisoes + 1 }, (_, k) => `<span class="colunas-grade" style="top:calc((100% - 24px) * ${k / divisoes})"></span>`).join('')}
            ${itens.map((it, i) => `<div class="colg">
                <div class="colg-trilho">${it.valor > 0
                    ? `<span class="colg-barra" tabindex="0" data-i="${i}" style="height:${(it.valor / topo) * 100}%; background:${it.cor}" aria-label="${escapeHtml(it.rotulo)}: ${it.valor} ${unidade}"></span>`
                    : ''}</div>
                <span class="colg-rotulo" title="${escapeHtml(it.rotulo)}">${escapeHtml(it.rotuloCurto ?? it.rotulo)}</span>
            </div>`).join('')}
        </div>
    </div>`;
    container.querySelectorAll('.colg-barra').forEach(el => {
        const it = itens[Number(el.dataset.i)];
        adicionarTooltip(el, () => ({ titulo: it.rotulo, linhas: [{ cor: it.cor, valor: formatarNumero(it.valor), rotulo: unidade }] }));
    });
}
