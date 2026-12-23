// Versão rápida da Checklist CAIDI (em teste).
// Usa os mesmos dados, regras e relatório da versão completa (app.js) e troca só a forma de preencher.
// O preenchimento tem o mesmo formato, por isso abre nas duas versões.

const PASSOS = ['Aluno', 'Observação', 'Prioridades', 'Apoios', 'Escola', 'Relatório'];
const RESPOSTA_PROPRIA = ['12', '23b']; // segurança e bem-estar, nunca respondidos em conjunto
const INVERTIDOS = ['9', '36'];         // «Sim» é a resposta sem dificuldade
const ESCOLHE_VALOR = ['9', '36', '10'];
const NOMES_CURTOS = {
    '9': 'Pouco convívio com colegas nas oportunidades que a escola tem',
    '10': 'Necessidade de que lhe expliquem as regras implícitas (ex.: num trabalho de grupo, no recreio)',
    '34b': 'Fazer a rotina de higiene na casa de banho',
    '36': 'Falta de opções alimentares que consiga e aceite comer na escola'
};
const NOMES_NIVEL = { 'Ajuda pontual': 'De vez em quando', 'Ajuda frequente': 'Na maioria das vezes', 'Ajuda sistemática': 'Quase sempre', [NR]: 'Não chega a fazer' };
// Perguntas que mudam as sugestões. Só se fazem nas prioridades
const AFINAR = { '7': ['dificuldade'], '9': ['prefAluno'], '17': ['origem'], '18': ['aconteceu'], '19': ['tipo'], '20': ['apoio'], '23b': ['episodios', 'como'], '25': ['dificuldade'], '26': ['tipoAlt'], '29': ['depois'], '34a': ['acompanhado'], '36': ['variedade'] };
const afina = (id, k) => ['sit', 'onde', 'persp'].includes(k) || (AFINAR[id] || []).includes(k);
const naLinha = k => k === 'efeito' || k === 'risco';

const rap = () => estado.rapida || (estado.rapida = { marcas: {}, areas: {}, passo: 1 });
const nomeCurto = id => NOMES_CURTOS[id] || CONTEUDO.rotulos[id];
const segNos = {}; // id do item -> [{ s, no }]

function botao(texto, cls, aoClicar) {
    const b = el('button', cls, texto);
    b.type = 'button';
    b.addEventListener('click', aoClicar);
    return b;
}

function valorComDificuldade(id) {
    const v = valorDe(id);
    if (ITENS[id].tipo === 'N') return AJUDAS.includes(v) || v === NR;
    if (INVERTIDOS.includes(id)) return ['Às vezes', 'Em parte', 'Não'].includes(v);
    return v === 'Sim' || v === 'Às vezes';
}
const marcado = id => (id in rap().marcas ? rap().marcas[id] : valorComDificuldade(id));

// Valor de um item não assinalado
function valorResto(id, modo) {
    const it = ITENS[id];
    if (modo === 'bem') return it.tipo === 'N' ? 'Sem ajuda individual' : (INVERTIDOS.includes(id) ? 'Sim' : 'Não');
    if (modo === 'na') return NA;
    return it.tipo === 'N' ? NPO : it.opcoes.find(o => SEM_INFO.includes(o));
}
const modosResto = id => ['bem', 'nobs', ...(ITENS[id].opcoes.includes(NA) ? ['na'] : [])];
function textoResto(id) {
    const v = valorDe(id);
    if (!v) return '';
    if (v === NA) return 'não se aplica';
    if (v === valorResto(id, 'bem')) return ITENS[id].tipo === 'N' ? 'sem ajuda' : 'sem dificuldade';
    return 'não observei';
}

const doResto = area => area.itens.filter(id => ITENS[id].tipo !== 'D' && !RESPOSTA_PROPRIA.includes(id));

// ---------- Observação ----------

construirItem = function (id) {
    const info = ITENS[id];
    const linha = el('div', `linha-item tipo-${info.tipo}`);
    linha.id = `item_${id}`;
    const corpo = el('div', 'linha-corpo');

    if (info.tipo === 'D') {
        linha.classList.add('sempre');
        const l = el('label', 'linha-nome', 'Interesses do aluno (ex.: dinossauros, mapas, desenho)');
        const t = el('textarea', 'observacao-input');
        t.id = `interesses_${id}`; t.rows = 2; l.htmlFor = t.id;
        const ns = criarOpcao('checkbox', `naosei_${id}`, `naosei_${id}`, 'Não sei', 'Não sei', function () {
            t.disabled = this.checked;
            resp(id).v = this.checked ? 'Não sei' : t.value.trim();
            aposResposta(id);
        });
        t.addEventListener('input', function () { resp(id).v = this.value.trim(); aposResposta(id); });
        linha.append(l, t, ns);
    } else {
        const propria = RESPOSTA_PROPRIA.includes(id);
        const topo = el('div', 'linha-topo');
        if (propria) {
            linha.classList.add('propria');
            const p = el('p', 'linha-nome', `Houve ${minuscula(nomeCurto(id))}?`);
            p.id = `nome_${id}`;
            topo.appendChild(p);
        } else {
            const cb = el('input');
            cb.type = 'checkbox';
            cb.id = `marca_${id}`;
            cb.addEventListener('change', function () { marcar(id, this.checked); });
            const l = el('label', 'linha-nome', nomeCurto(id));
            l.htmlFor = cb.id;
            const tag = botao('', 'resto', () => {
                const ms = modosResto(id);
                const i = ms.findIndex(m => valorResto(id, m) === valorDe(id));
                resp(id).v = valorResto(id, ms[(i + 1) % ms.length]);
                aposResposta(id);
            });
            tag.id = `resto_${id}`;
            topo.append(cb, l, tag);
        }
        linha.appendChild(topo);

        // As opções existem todas, para se poder abrir qualquer preenchimento. Só se mostram as que fazem falta
        const mostrar = o => propria || (info.tipo === 'N' ? o in NOMES_NIVEL : (ESCOLHE_VALOR.includes(id) && o !== valorResto(id, 'bem') && !SEM_INFO.includes(o)));
        const nome = `item_${id}_valor`;
        const lista = el('div', 'grupo-opcoes-lista');
        lista.setAttribute('role', 'radiogroup');
        lista.setAttribute('aria-label', info.tipo === 'N' ? `Com que frequência precisa de ajuda individual para ${minuscula(nomeCurto(id))}?` : nomeCurto(id));
        const NOMES = Object.assign({}, info.tipo === 'N' ? NOMES_NIVEL : {}, id === '9' ? { 'Às vezes': 'Convive às vezes', 'Não': 'Não convive' } : {}, id === '36' ? { 'Em parte': 'Só às vezes há', 'Não': 'Não há' } : {}, id === '10' ? { 'Sim': 'Quase sempre' } : {});
        info.opcoes.forEach((o, i) => {
            const op = criarOpcao('radio', nome, `${nome}_${i}`, o, NOMES[o] || o, function () {
                resp(id).v = this.value;
                if (!propria) rap().marcas[id] = true;
                aposResposta(id);
            });
            op.hidden = !mostrar(o);
            lista.appendChild(op);
        });
        corpo.appendChild(lista);
        lista.hidden = !info.opcoes.some(mostrar);
        linha.appendChild(corpo);
    }

    const segs = el('div', 'seguimentos');
    segNos[id] = info.seg.map(s => ({ s, no: construirSeguimento(id, s) }));
    segNos[id].filter(x => naLinha(x.s.k)).forEach(x => segs.appendChild(x.no));
    const det = botao('Acrescentar detalhe', 'ligacao btn-detalhe', function () {
        const aberto = linha.classList.toggle('com-detalhe');
        this.textContent = aberto ? 'Esconder detalhe' : 'Acrescentar detalhe';
        this.setAttribute('aria-expanded', aberto);
    });
    det.setAttribute('aria-expanded', 'false');
    segs.appendChild(det);
    const detalhe = el('div', 'detalhe');
    if (info.tipo !== 'D') detalhe.appendChild(el('p', 'pergunta-completa', `Pergunta completa. ${info.pergunta}`));
    segNos[id].filter(x => !naLinha(x.s.k)).forEach(x => detalhe.appendChild(x.no));
    segs.appendChild(detalhe);
    linha.appendChild(segs);
    return linha;
};

function marcar(id, on) {
    const modo = rap().areas[areaDoItem(id).nome];
    rap().marcas[id] = on;
    resp(id).v = on ? (ITENS[id].tipo === 'N' || ESCOLHE_VALOR.includes(id) ? '' : 'Sim') : (modo ? valorResto(id, modo) : '');
    document.querySelectorAll(`input[name="item_${id}_valor"]`).forEach(r => { r.checked = r.value === resp(id).v; });
    aposResposta(id);
}

function confirmarArea(area, modo) {
    rap().areas[area.nome] = modo;
    doResto(area).filter(id => !marcado(id)).forEach(id => { rap().marcas[id] = false; resp(id).v = valorResto(id, modo); });
    document.getElementById(`categoria_${AREAS.indexOf(area)}`).classList.remove('rever');
    area.itens.forEach(atualizarItem);
    aposMudanca();
}

// O que falta num item assinalado ou com resposta própria
function falta(id) {
    if (RESPOSTA_PROPRIA.includes(id)) return !valorDe(id);
    if (ITENS[id].tipo === 'D' || !marcado(id)) return false;
    return !valorDe(id) || (ITENS[id].tipo === 'C' && !segDe(id, 'efeito'));
}

construirChecklist = function () {
    const c = document.getElementById('checklist');
    AREAS.forEach((area, i) => {
        const cat = el('div', 'categoria');
        cat.id = `categoria_${i}`;
        cat.appendChild(el('h4', 'categoria-header', area.nome));
        const fechado = el('div', 'area-fechada-resumo');
        fechado.appendChild(el('p', null, 'Área não observada.'));
        fechado.appendChild(botao('Abrir esta área', 'ligacao', () => alternarArea(area.nome, true)));
        cat.appendChild(fechado);
        const corpo = el('div', 'area-itens');
        const grupo = (titulo, ids) => {
            if (!ids.length) return;
            const g = el('div', 'grupo-itens');
            if (titulo) g.appendChild(el('p', 'grupo-titulo', titulo));
            ids.forEach(id => g.appendChild(construirItem(id)));
            corpo.appendChild(g);
        };
        const resto = doResto(area);
        grupo('Precisa de ajuda individual para…', resto.filter(id => ITENS[id].tipo === 'N'));
        grupo('Notou, ou alguém lhe referiu…', resto.filter(id => ITENS[id].tipo !== 'N'));
        const acoes = el('div', 'area-acoes');
        acoes.appendChild(el('p', 'grupo-titulo', 'E os que não assinalou?'));
        const bs = el('div', 'grupo-opcoes-lista');
        bs.appendChild(criarOpcao('radio', `resto_area_${i}`, `resto_area_${i}_bem`, 'bem', 'Sem dificuldades', () => confirmarArea(area, 'bem')));
        bs.appendChild(criarOpcao('radio', `resto_area_${i}`, `resto_area_${i}_nobs`, 'nobs', 'Não observei', () => confirmarArea(area, 'nobs')));
        acoes.appendChild(bs);
        const rever = botao('Rever um a um', 'ligacao btn-rever', () => cat.classList.toggle('rever'));
        acoes.appendChild(rever);
        if (area.nome !== AREA_FIXA) acoes.appendChild(botao('Não observei nada desta área', 'ligacao btn-fechar', () => alternarArea(area.nome, false)));
        corpo.appendChild(acoes);
        grupo(area.nome === AREA_FIXA || area.nome === 'Interação social' ? 'Responda sempre' : '', area.itens.filter(id => RESPOSTA_PROPRIA.includes(id)));
        grupo('', area.itens.filter(id => ITENS[id].tipo === 'D'));
        cat.appendChild(corpo);
        c.appendChild(cat);
    });
};

atualizarItem = function (id) {
    const linha = document.getElementById(`item_${id}`);
    const v = valorDe(id);
    const on = RESPOSTA_PROPRIA.includes(id) ? v === 'Sim' || v === 'Não sei' : (ITENS[id].tipo === 'D' ? !!v : marcado(id));
    linha.classList.toggle('marcada', on);
    if (!falta(id)) linha.classList.remove('por-avaliar');
    const cb = document.getElementById(`marca_${id}`);
    if (cb) cb.checked = marcado(id);
    const tag = document.getElementById(`resto_${id}`);
    if (tag) {
        tag.textContent = on ? '' : textoResto(id);
        tag.hidden = on || !v;
        tag.setAttribute('aria-label', `${nomeCurto(id)}, ${textoResto(id)}. Carregue para mudar`);
    }
    segNos[id].forEach(({ s, no }) => {
        no.hidden = !seguimentoVisivel(id, s);
        if (s.tipo === 'risco') {
            const r = segDe(id, s.k) || {};
            no.querySelectorAll('.sub-risco').forEach(sub => { sub.hidden = sub.dataset.quando !== r.v; });
        }
    });
};

atualizarProgresso = function () {
    AREAS.forEach((area, i) => {
        const modo = rap().areas[area.nome];
        const resto = doResto(area);
        const feita = resto.every(id => marcado(id) || valorDe(id));
        document.getElementById(`categoria_${i}`).classList.toggle('confirmada', feita);
        ['bem', 'nobs'].forEach(m => { document.getElementById(`resto_area_${i}_${m}`).checked = feita && modo === m; });
    });
};
atualizarEscola = function () {};

aposMudanca = function () {
    atualizarProgresso();
    guardarEstado();
    esconderAviso();
    if (rap().passo === 4) construirSugestoes();
    if (rap().passo === 6) construirRelatorio();
};

// ---------- Prioridades ----------

const candidatas = () => candidatosBarreiras(respostasEfetivas());
const seguranca = id => RESPOSTA_PROPRIA.includes(id) || RISCOS.includes((segDe(id, 'risco') || {}).v);
function prioridades() {
    const ids = candidatas().map(c => c.item);
    return estado.sintese.barreiras.map(k => k.slice(5)).filter(id => ids.includes(id));
}

function construirPrioridades() {
    const c = document.getElementById('prioridades');
    const cs = candidatas().sort((a, b) => seguranca(b.item) - seguranca(a.item));
    c.innerHTML = '';
    if (!cs.length) { c.appendChild(el('p', 'mensagem-vazia', 'Não assinalou nenhuma necessidade. Pode seguir para o relatório.')); return; }
    if (!rap().prioTocadas) estado.sintese.barreiras = cs.length <= MAX_BARREIRAS ? cs.map(x => x.k) : prioridades().map(id => `item:${id}`);
    const conta = el('p', 'conta-prioridades');
    conta.setAttribute('aria-live', 'polite');
    const lista = el('div', 'lista-prioridades');
    const refrescar = () => {
        const n = prioridades().length;
        conta.textContent = `${n} de ${Math.min(MAX_BARREIRAS, cs.length)} escolhidas`;
        lista.querySelectorAll('input').forEach(i => { i.disabled = !i.checked && n >= MAX_BARREIRAS; });
    };
    cs.forEach(x => {
        const l = el('label', 'cartao-prioridade');
        const cb = el('input');
        cb.type = 'checkbox';
        cb.id = `prio_${x.item}`;
        cb.checked = estado.sintese.barreiras.includes(x.k);
        cb.addEventListener('change', function () {
            rap().prioTocadas = true;
            estado.sintese.barreiras = this.checked ? [...estado.sintese.barreiras, x.k] : estado.sintese.barreiras.filter(k => k !== x.k);
            guardarEstado(); esconderAviso(); refrescar();
        });
        const t = el('span');
        const v = valorDe(x.item);
        const nota = ITENS[x.item].tipo === 'N' ? (v === NR ? 'não chega a fazer' : `ajuda ${minuscula(NOMES_NIVEL[v])}`) : (ITENS[x.item].tipo === 'C' ? minuscula(segDe(x.item, 'efeito') || '') : '');
        t.appendChild(el('strong', null, nomeCurto(x.item)));
        if (nota) t.appendChild(el('span', 'nota-prioridade', nota));
        l.append(cb, t);
        if (seguranca(x.item)) t.appendChild(el('span', 'etiqueta-seguranca', 'Segurança e bem-estar'));
        lista.appendChild(l);
    });
    c.append(conta, lista);
    refrescar();
    guardarEstado();
}

// ---------- Apoios ----------

// Sugestões das prioridades, mais as de segurança de qualquer item.
// As prioridades passam para o início, para uma ação partilhada aparecer nelas e não num item que não foi escolhido
const calcularTodas = calcularSugestoes;
calcularSugestoes = function () {
    const esc = prioridades();
    const ordem = [...ORDEM_ITENS];
    const primeiro = [...esc, ...RESPOSTA_PROPRIA.filter(id => !esc.includes(id))];
    ORDEM_ITENS.splice(0, ordem.length, ...primeiro, ...ordem.filter(id => !primeiro.includes(id)));
    let todas;
    try { todas = calcularTodas(); } finally { ORDEM_ITENS.splice(0, ordem.length, ...ordem); }
    const comunicacao = esc.some(id => areaDoItem(id).nome === 'Comunicação');
    return todas.map(b => {
        const e = esc.includes(b.item);
        const proprias = b.proprias.filter(s => {
            if (s.modo === 'depende') return false;
            if (s.grupo === 'opcional') return false;
            if (s.grupo === 'adaptacoes') return comunicacao;
            return e || s.seguranca || (b.item === '12' && s.grupo === 'primeiras');
        });
        return { item: b.item, proprias, partilhadas: e ? b.partilhadas : [], prioridade: e };
    }).filter(b => b.proprias.length || b.partilhadas.length);
};

function escolhaChips(nome, opcoes, atual, aoMudar, multi) {
    const l = el('div', 'grupo-opcoes-lista');
    opcoes.forEach(([v, t], i) => {
        const op = criarOpcao(multi ? 'checkbox' : 'radio', nome, `${nome}_${i}`.replace(/[^\w-]/g, '_'), v, t, function () {
            aoMudar(multi ? [...l.querySelectorAll('input:checked')].map(x => x.value) : this.value);
        });
        op.querySelector('input').checked = multi ? (atual || []).includes(v) : atual === v;
        l.appendChild(op);
    });
    return l;
}

cartao = function (s) {
    const m = estado.marcacoes[s.id] || {};
    const c = el('div', 'cartao-rapido' + (s.seguranca ? ' cartao-seguranca' : ''));
    const t = el('p', 'cartao-texto');
    if (s.seguranca) t.appendChild(el('span', 'etiqueta-seguranca', 'Segurança'));
    t.appendChild(document.createTextNode(s.L.texto));
    c.appendChild(t);
    if (s.modo === 'confirmar') {
        c.appendChild(el('p', 'rotulo-campo', s.regra.confirmacao));
        c.appendChild(escolhaChips(`conf_${s.chave}`, CONFIRMA.map(x => [x, x]), estado.confirmacoes[s.chave], v => { estado.confirmacoes[s.chave] = v; aposMudanca(); }));
        return c;
    }
    const mudar = (k, v) => { estado.marcacoes[s.id] = Object.assign(estado.marcacoes[s.id] || {}, { [k]: v }); aposMudanca(); };
    const nome = `marc_${s.id}`;
    const decisao = escolhaChips(nome, [['pratica', 'Já se faz'], ['nao', 'Vamos fazer'], ['impossivel', 'Não dá']], m.estado, v => mudar('estado', v));
    if (m.estado) decisao.appendChild(botao('Limpar', 'ligacao', () => { delete estado.marcacoes[s.id]; aposMudanca(); }));
    c.appendChild(decisao);
    if (m.estado === 'pratica') {
        if (s.L.finalidade === 'Averiguação') {
            c.appendChild(el('p', 'rotulo-campo', 'A informação recolhida é suficiente?'));
            c.appendChild(escolhaChips(`${nome}_info`, [['Sim', 'Sim'], ['Ainda não', 'Ainda não']], m.info, v => mudar('info', v)));
        } else {
            c.appendChild(el('p', 'rotulo-campo', 'Quanto ajuda?'));
            c.appendChild(escolhaChips(`${nome}_aj`, AJUDA, m.ajuda, v => mudar('ajuda', v)));
        }
    }
    if (m.estado === 'nao') {
        c.appendChild(el('p', 'rotulo-campo', 'Quem fica responsável?'));
        const quem = [...new Set([...(s.L.responsavel || '').split(/,\s*| ou /).filter(Boolean).map(x => (x === 'Professores' ? 'Docentes da turma' : maiuscula(x))), 'Docente titular', 'Docente de educação especial'])];
        const outro = m.responsavel && !quem.includes(m.responsavel);
        const l = escolhaChips(`${nome}_resp`, quem.map(x => [x, x]), m.responsavel, v => mudar('responsavel', v));
        const inp = el('input', 'campo-texto campo-outro');
        inp.type = 'text'; inp.id = `${nome}_outro`.replace(/[^\w-]/g, '_'); inp.placeholder = 'Outra pessoa'; inp.setAttribute('aria-label', 'Outra pessoa responsável');
        inp.value = outro ? m.responsavel : '';
        inp.addEventListener('input', function () { m.responsavel = this.value; estado.marcacoes[s.id] = m; l.querySelectorAll('input').forEach(i => { i.checked = false; }); guardarEstado(); });
        l.appendChild(inp);
        c.appendChild(l);
    }
    if (m.estado === 'impossivel') {
        c.appendChild(el('p', 'rotulo-campo', 'Porquê?'));
        c.appendChild(escolhaChips(`${nome}_mot`, MOTIVOS, m.motivos, v => mudar('motivos', v), true));
    }
    return c;
};

// Monta o passo dos apoios. As perguntas ficam no sítio e só os cartões voltam a ser desenhados
function montarApoios() {
    const c = document.getElementById('sugestoesConteudo');
    c.innerHTML = '';
    const r = respostasEfetivas();
    const blocos = [...prioridades().map(id => [id, true]), ...RESPOSTA_PROPRIA.filter(id => necessidade(id, r) && !prioridades().includes(id)).map(id => [id, false])];
    blocos.forEach(([id, prio]) => {
        const b = el('div', 'bloco-prioridade');
        b.appendChild(el('h4', null, nomeCurto(id)));
        const perguntas = segNos[id].filter(x => afina(id, x.s.k));
        if (perguntas.length) {
            const a = el('div', 'afinar');
            perguntas.forEach(x => a.appendChild(x.no));
            b.appendChild(a);
        }
        b.appendChild(el('div', 'cartoes')).dataset.item = id;
        if (prio) {
            const ch = el('div', 'chegam-rapido');
            ch.appendChild(el('p', 'rotulo-campo', 'Os apoios que já existem chegam para esta situação?'));
            ch.appendChild(escolhaChips(`chegam_${id}`, CHEGAM.map(x => [x, x]), estado.sintese.chegam[`item:${id}`], v => { estado.sintese.chegam[`item:${id}`] = v; guardarEstado(); }));
            b.appendChild(ch);
        }
        c.appendChild(b);
    });
    const o = el('div', 'bloco-prioridade outros-apoios');
    o.appendChild(el('h4', null, 'Segurança noutros itens'));
    o.appendChild(el('div', 'cartoes')).dataset.item = 'outros';
    c.appendChild(o);
    construirSugestoes();
}

construirSugestoes = function () {
    const foco = document.activeElement && document.activeElement.id;
    const caixas = [...document.querySelectorAll('#sugestoesConteudo .cartoes')];
    const abertos = caixas.filter(x => x.querySelector('details[open]')).map(x => x.dataset.item);
    const lista = calcularSugestoes();
    const com = caixas.map(x => x.dataset.item);
    caixas.forEach(x => { x.innerHTML = ''; });
    const caixa = id => caixas.find(x => x.dataset.item === (com.includes(id) ? id : 'outros'));
    lista.forEach(b => {
        const alvo = caixa(b.item);
        b.proprias.filter(s => s.grupo !== 'mais' || !b.prioridade).forEach(s => {
            const destino = s.grupo === 'adaptacoes' ? caixa(prioridades().find(id => areaDoItem(id).nome === 'Comunicação')) : alvo;
            destino.appendChild(cartao(s));
        });
    });
    lista.filter(b => b.prioridade).forEach(b => {
        const alvo = caixa(b.item);
        b.partilhadas.forEach(x => alvo.appendChild(el('p', 'nota-partilhada', `Também ajuda aqui: «${x.L.texto}», que já está em «${nomeCurto(x.itens[0])}».`)));
        const mais = b.proprias.filter(s => s.grupo === 'mais');
        if (!mais.length) return;
        const d = el('details', 'ver-mais');
        d.open = abertos.includes(b.item);
        d.appendChild(el('summary', null, `Ver mais sugestões (${mais.length})`));
        mais.forEach(s => d.appendChild(cartao(s)));
        alvo.appendChild(d);
    });
    caixas.forEach(x => {
        if (x.dataset.item === 'outros') x.parentNode.hidden = !x.childElementCount;
        else if (!x.childElementCount) x.appendChild(el('p', 'mensagem-vazia', 'Não há sugestões próprias para esta situação.'));
    });
    if (foco && document.getElementById(foco) !== document.activeElement) { const f = document.getElementById(foco); if (f) f.focus({ preventScroll: true }); }
};

// Devolve as perguntas às linhas da observação
function devolverPerguntas() {
    ORDEM_ITENS.forEach(id => {
        const d = document.querySelector(`#item_${id} .detalhe`);
        segNos[id].filter(x => !naLinha(x.s.k)).forEach(x => d.appendChild(x.no));
    });
}

// ---------- Condições da escola ----------

function construirCondicoes() {
    const c = document.getElementById('escola');
    c.innerHTML = '';
    const daPrio = new Set(prioridades().map(id => areaDoItem(id).nome));
    const todas = condicoesEscola().map(x => {
        const lista = x.area === 'Escola e família' ? CONTEUDO.escolaFamilia : AREAS.find(a => a.nome === x.area).escola;
        return Object.assign(x, { chave: `${x.area}|${lista.indexOf(x.t)}` });
    });
    const principais = todas.filter(x => daPrio.has(x.area) || x.area === 'Escola e família');
    const outras = todas.filter(x => !principais.includes(x));
    const linha = x => {
        const l = el('div', 'linha-condicao');
        l.appendChild(el('p', null, condicaoFormal(x)));
        const g = escolhaChips(`cond_${x.chave}`, [['Em parte', 'Falha às vezes'], ['Não', 'Não existe']], estado.escola[x.chave], v => { estado.escola[x.chave] = v; guardarEstado(); construirCondicoes(); });
        const v = estado.escola[x.chave];
        if (v) g.appendChild(botao(['Em parte', 'Não'].includes(v) ? 'Limpar' : (v === 'Sim' ? 'assegurada' : 'não sei'), 'ligacao', () => { delete estado.escola[x.chave]; guardarEstado(); construirCondicoes(); }));
        l.appendChild(g);
        return l;
    };
    principais.forEach(x => c.appendChild(linha(x)));
    const a = el('div', 'area-acoes');
    a.appendChild(el('p', 'grupo-titulo', 'E as que não assinalou?'));
    const resto = principais.filter(x => !['Em parte', 'Não'].includes(estado.escola[x.chave]));
    const igual = v => (resto.length && resto.every(x => estado.escola[x.chave] === v) ? v : null);
    a.appendChild(escolhaChips('cond_resto', [['Sim', 'Estão asseguradas'], ['Não sei', 'Não sei']], igual('Sim') || igual('Não sei'), v => { resto.forEach(x => { estado.escola[x.chave] = v; }); guardarEstado(); construirCondicoes(); }));
    c.appendChild(a);
    if (outras.length) {
        const d = el('details', 'bloco-opcional');
        d.open = outras.some(x => estado.escola[x.chave]);
        d.appendChild(el('summary', null, `Condições das outras áreas (${outras.length}, opcional)`));
        outras.forEach(x => d.appendChild(linha(x)));
        c.appendChild(d);
    }
}

// ---------- Relatório ----------

const relatorioCompleto = construirRelatorio;
construirRelatorio = function () {
    relatorioCompleto();
    // Num apoio que já se faz não se pergunta o responsável, por isso não se escreve «a definir»
    document.querySelectorAll('#relatorioConteudo .indicador').forEach(p => {
        if (p.textContent === 'Responsável: a definir.' && /^(Apreciação|Realizada)/.test((p.previousSibling || {}).textContent || '')) p.remove();
    });
    // Aqui os itens não têm número à vista
    document.querySelectorAll('.avisos-coerencia li').forEach(li => { li.textContent = li.textContent.replace(/o item (\w+) continua/, (t, id) => `«${nomeCurto(id)}» continua`); });
    // Junta numa só linha os itens sem informação e sem ação prevista
    const curtas = [' Não foi possível observar.', ' Informação insuficiente para apreciação.'];
    const lis = [...document.querySelectorAll('#relatorioConteudo .secao-sintese .lista-duas-colunas li')].filter(li => curtas.some(f => li.textContent.endsWith(f)));
    if (lis.length > 2) {
        const nomes = lis.map(li => minuscula(curtas.reduce((t, f) => (t.endsWith(f) ? t.slice(0, -f.length) : t), li.textContent).replace(/\.$/, '')));
        lis[0].textContent = `Itens não observados ou sem informação suficiente para apreciação: ${nomes.join(' · ')}.`;
        lis.slice(1).forEach(li => li.remove());
    }
};

// Cópia na CAIDI, igual à da versão completa. Só volta a seguir se houver alterações
const copiaCompleta = guardarCopia;
let ultimaCopia = '';
guardarCopia = function (evento) {
    const agora = JSON.stringify([dadosAtuais().campos, estado.respostas, estado.marcacoes, estado.escola, estado.sintese, estado.contexto]);
    if (agora === ultimaCopia) return;
    ultimaCopia = agora;
    copiaCompleta(`${evento} (curta)`);
};

function sugerirFortes() {
    if (rap().fortes || estado.sintese.fortes.length) return;
    const cs = candidatosFortes(respostasEfetivas());
    const areas = new Set();
    const comp = cs.filter(c => {
        if (!c.k.startsWith('item:')) return false;
        const a = areaDoItem(c.k.slice(5)).nome;
        if (areas.has(a)) return false;
        areas.add(a);
        return true;
    });
    estado.sintese.fortes = [...cs.filter(c => c.k === 'interesses'), ...cs.filter(c => c.k.startsWith('estr:')).slice(0, 2), ...comp].slice(0, MAX_FORTES).map(c => c.k);
    rap().fortes = true;
}

// ---------- Passos ----------

function esconderAviso() { document.getElementById('avisoPasso').hidden = true; }
function avisar(texto, continuar) {
    const a = document.getElementById('avisoPasso');
    a.innerHTML = '';
    a.appendChild(el('p', null, texto));
    if (continuar) a.appendChild(botao('Continuar mesmo assim', 'ligacao', continuar));
    a.hidden = false;
}

function irPara(n, semFoco) {
    const antes = rap().passo;
    rap().passo = n;
    esconderAviso();
    if (n === 6) sugerirFortes();
    if (n !== 4) devolverPerguntas();
    document.querySelectorAll('.passo').forEach(s => { s.hidden = Number(s.dataset.passo) !== n; });
    if (n === 3) construirPrioridades();
    if (n === 4) montarApoios();
    if (n === 5) construirCondicoes();
    if (n === 6) { document.getElementById('notaFortes').hidden = !rap().fortes; construirRelatorio(); }
    rap().maximo = Math.max(rap().maximo || 1, n);
    document.querySelectorAll('#listaPassos button').forEach((b, i) => {
        b.disabled = i + 1 > rap().maximo;
        if (i + 1 === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    document.getElementById('btnAnterior').hidden = n === 1;
    document.getElementById('btnSeguinte').hidden = n === PASSOS.length;
    document.getElementById('btnSeguinte').textContent = n === 5 ? 'Ver o relatório' : 'Seguinte';
    guardarEstado();
    if (semFoco) return;
    if (n === 6) guardarCopia('relatorio');
    window.scrollTo(0, 0);
    if (antes !== n) document.querySelector(`.passo[data-passo="${n}"] h3`).focus({ preventScroll: true });
}

function emFaltaIdentificacao() {
    const cs = CAMPOS_IDENTIFICACAO.map(id => document.getElementById(id));
    cs.forEach(c => c.classList.toggle('campo-em-falta', !c.value.trim()));
    return cs.filter(c => !c.value.trim());
}

function seguinte() {
    const n = rap().passo;
    const avancar = () => irPara(n + 1);
    if (n === 1) {
        const f = emFaltaIdentificacao();
        if (f.length) { avisar(`Falta preencher ${listaE(f.map(c => minuscula(document.querySelector(`label[for="${c.id}"]`).textContent)))}.`); f[0].focus(); return; }
    }
    if (n === 2) {
        const abertos = itensAbertos();
        const itens = abertos.filter(falta);
        const areas = AREAS.filter(a => areaAberta(a.nome) && doResto(a).some(id => !marcado(id) && !valorDe(id)));
        itens.forEach(id => document.getElementById(`item_${id}`).classList.add('por-avaliar'));
        if (itens.length || areas.length) {
            const p = [];
            if (itens.length) p.push(`${itens.length === 1 ? 'Há um item' : `Há ${itens.length} itens`} por completar, a amarelo.`);
            if (areas.length) p.push(`Falta dizer o que fazer com os itens não assinalados em ${listaE(areas.map(a => minuscula(a.nome)))}.`);
            avisar(p.join(' '), avancar);
            const alvo = itens.length ? document.getElementById(`item_${itens[0]}`) : document.querySelector(`#categoria_${AREAS.indexOf(areas[0])} .area-acoes`);
            alvo.scrollIntoView({ block: 'center' });
            return;
        }
    }
    if (n === 3 && candidatas().length && !prioridades().length) { avisar('Escolha pelo menos uma prioridade para ver sugestões.', avancar); return; }
    avancar();
}

document.addEventListener('DOMContentLoaded', function () {
    const ol = document.getElementById('listaPassos');
    PASSOS.forEach((p, i) => { const li = el('li'); li.appendChild(botao(p, 'passo-botao', () => irPara(i + 1))); ol.appendChild(li); });
    document.getElementById('btnAnterior').addEventListener('click', () => irPara(rap().passo - 1));
    document.getElementById('btnSeguinte').addEventListener('click', seguinte);
    document.getElementById('btnVerOpcoes').addEventListener('click', function () {
        const on = document.body.classList.toggle('ver-opcoes');
        this.textContent = on ? 'Esconder as outras opções' : 'Mudar o que entra na primeira página';
    });
    ['btnPDF', 'btnWord'].forEach(id => document.getElementById(id).addEventListener('click', () => guardarCopia('relatorio')));
    document.getElementById('btnCompleta').addEventListener('click', () => { guardarEstado(); aSair = true; location.href = 'index.html'; });
    irPara(Math.min(rap().passo || 1, PASSOS.length), true);
});
