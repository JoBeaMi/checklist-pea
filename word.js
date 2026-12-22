// Guarda o relatório em Word (.docx), para o professor o poder editar.
// O ficheiro é criado no próprio navegador, a partir do relatório que está no ecrã, e nada é enviado.

// Logótipos do cabeçalho, da esquerda para a direita. A altura é em centímetros
const LOGOS_WORD = [{ ficheiro: 'logo-caidi.png', altura: 1.6, nome: 'CAIDI' }];

const escXml = t => String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- Ficheiro ZIP sem compressão ----------

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

function criarZip(ficheiros) {
    const enc = new TextEncoder();
    const partes = [], indice = [];
    let pos = 0;
    const campos = xs => { const b = new Uint8Array(xs.reduce((n, [t]) => n + t, 0)); const v = new DataView(b.buffer); let o = 0; xs.forEach(([t, x]) => { if (t === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += t; }); return b; };
    ficheiros.forEach(([nome, conteudo]) => {
        const n = enc.encode(nome);
        const d = typeof conteudo === 'string' ? enc.encode(conteudo) : conteudo;
        const comum = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc32(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
        partes.push(campos([[4, 0x04034B50], ...comum]), n, d);
        indice.push(campos([[4, 0x02014B50], [2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n);
        pos += 30 + n.length + d.length;
    });
    const tam = indice.reduce((s, x) => s + x.length, 0);
    return new Blob([...partes, ...indice, campos([[4, 0x06054B50], [2, 0], [2, 0], [2, ficheiros.length], [2, ficheiros.length], [4, tam], [4, pos], [2, 0]])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ---------- Do relatório para o Word ----------

const pedaco = (t, neg) => t.split('\n').map((l, i) => `<w:r>${neg ? '<w:rPr><w:b/></w:rPr>' : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${escXml(l)}</w:t></w:r>`).join('');
const paragrafo = (runs, estilo, extra) => `<w:p><w:pPr>${estilo ? `<w:pStyle w:val="${estilo}"/>` : ''}${extra || ''}</w:pPr>${runs}</w:p>`;

function runs(no) {
    let x = '';
    no.childNodes.forEach(f => {
        if (f.nodeType === 3) x += pedaco(f.textContent, no.closest('strong, .estado-etiqueta'));
        else if (f.nodeType === 1 && !foraDoWord(f)) x += runs(f);
    });
    return x;
}

// O que não sai no PDF também não sai no Word
function foraDoWord(e) {
    return e.matches('.so-ecra, li.excluido, .vazio-impressao, input, select, textarea, button') || (e.matches('.dado-saude') && !document.getElementById('incluirSaude').checked);
}

const LARGURA = 9638; // largura útil da página, em vigésimos de ponto
function tabela(linhas, colunas, cabecalho, grelha) {
    const borda = l => `<w:${l} w:val="single" w:sz="4" w:space="0" w:color="C9D6D4"/>`;
    const cel = (c, i, cab) => `<w:tc><w:tcPr><w:tcW w:w="${colunas[i]}" w:type="dxa"/>${cab ? '<w:shd w:val="clear" w:color="auto" w:fill="E6F1F0"/>' : ''}</w:tcPr>${c}</w:tc>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${LARGURA}" w:type="dxa"/>${grelha ? `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(borda).join('')}</w:tblBorders>` : ''}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="${grelha ? 100 : 0}" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${colunas.map(c => `<w:gridCol w:w="${c}"/>`).join('')}</w:tblGrid>${linhas.map((l, n) => `<w:tr><w:trPr><w:cantSplit/>${cabecalho && !n ? '<w:tblHeader/>' : ''}</w:trPr>${l.map((c, i) => cel(c, i, cabecalho && !n)).join('')}</w:tr>`).join('')}</w:tbl>${paragrafo('', 'Espaco')}`;
}

function blocos(no) {
    let x = '';
    const filhos = [...no.children].filter(f => !foraDoWord(f));
    for (let i = 0; i < filhos.length; i++) {
        const f = filhos[i];
        const quebra = f.matches('.quebra-antes');
        if (quebra) { x += blocos(f).replace('<w:pPr>', '<w:pPr>§'); x = x.replace(/(<w:pPr>)§(<w:pStyle [^>]*>)?/, '$1$2<w:pageBreakBefore/>'); continue; }
        if (f.matches('.dado-identificacao')) {
            const linhas = [];
            for (; i < filhos.length && filhos[i].matches('.dado-identificacao'); i++) linhas.push([paragrafo(pedaco(filhos[i].children[0].textContent, true), 'Tabela'), paragrafo(pedaco(filhos[i].children[1].textContent), 'Tabela')]);
            i--;
            x += tabela(linhas, [2900, LARGURA - 2900]);
        } else if (f.matches('h4')) x += paragrafo(runs(f), 'Heading1');
        else if (f.matches('h5')) x += paragrafo(runs(f), 'Heading2');
        else if (f.matches('.sinais-categoria')) x += paragrafo(runs(f), 'Heading3');
        else if (f.matches('.subtitulo-forte')) x += paragrafo(runs(f), 'Heading3');
        else if (f.matches('.barreira-titulo')) x += paragrafo(runs(f), 'Barreira');
        else if (f.matches('table')) {
            const linhas = [...f.rows].map((tr, n) => [...tr.cells].map(td => {
                if (!n) return paragrafo(pedaco(td.textContent, true), 'Tabela');
                const partes = [...td.children];
                return partes.length ? partes.map(s => paragrafo(pedaco(s.textContent, td.matches('.com-necessidade') && s.matches('.resposta-principal')), s.matches('.nota-resposta') ? 'Nota' : 'Tabela')).join('') : paragrafo(pedaco(td.textContent), 'Tabela');
            }));
            x += tabela(linhas, [LARGURA / 2, LARGURA / 2], true, true);
        } else if (f.matches('ul')) {
            [...f.children].filter(li => !foraDoWord(li)).forEach(li => { x += li.querySelector('p') ? blocos(li) : paragrafo(runs(li), 'ListBullet'); });
        } else if (f.matches('p, label')) {
            const est = f.matches('.indicador') ? 'Indicador' : f.matches('.apoio-texto') ? 'Apoio' : f.matches('.nota-tabela') ? 'Nota' : f.closest('.relatorio-nota') ? 'Nota' : '';
            if (f.textContent.trim()) x += paragrafo(runs(f), est);
        } else x += blocos(f);
    }
    return x;
}

const estilo = (id, nome, ppr, rpr, extra) => `<w:style w:type="paragraph" ${extra || ''} w:styleId="${id}"><w:name w:val="${nome}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${/^heading/.test(nome) ? '<w:next w:val="Normal"/>' : ''}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
const ESTILOS_WORD = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-PT"/></w:rPr></w:rPrDefault></w:docDefaults>` + [
    estilo('Normal', 'Normal', '<w:spacing w:after="80" w:line="264" w:lineRule="auto"/>', '', 'w:default="1"'),
    estilo('Title', 'Title', '<w:spacing w:before="0" w:after="160"/>', '<w:b/><w:color w:val="2D6A63"/><w:sz w:val="36"/>'),
    estilo('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="2D6A63"/><w:sz w:val="28"/>'),
    estilo('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/>', '<w:b/><w:color w:val="2D6A63"/><w:sz w:val="24"/>'),
    estilo('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="140" w:after="60"/><w:outlineLvl w:val="2"/>', '<w:b/><w:sz w:val="22"/>'),
    estilo('ListBullet', 'List Bullet', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="40"/>', ''),
    estilo('Barreira', 'Barreira', '<w:keepNext/><w:spacing w:before="140" w:after="40"/>', '<w:b/>'),
    estilo('Apoio', 'Apoio', '<w:keepNext/><w:spacing w:before="100" w:after="20"/><w:ind w:left="284"/>', ''),
    estilo('Indicador', 'Indicador', '<w:spacing w:after="20"/><w:ind w:left="567"/>', '<w:color w:val="3D4A48"/><w:sz w:val="20"/>'),
    estilo('Nota', 'Nota', '<w:spacing w:after="80"/>', '<w:color w:val="4A5560"/><w:sz w:val="18"/>'),
    estilo('Tabela', 'Texto de tabela', '<w:spacing w:after="0"/>', '<w:sz w:val="20"/>'),
    estilo('Espaco', 'Espaço', '<w:spacing w:after="0" w:line="120" w:lineRule="exact"/>', '<w:sz w:val="8"/>'),
    estilo('Footer', 'footer', '<w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:color w:val="4A5560"/><w:sz w:val="16"/>')
].join('') + '</w:styles>';

// Converte uma imagem para PNG. O Word não abre todos os formatos que o navegador abre
function imagemPng(ficheiro) {
    return new Promise(ok => {
        const im = new Image();
        im.onload = () => {
            try {
                const c = document.createElement('canvas');
                const esc = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight));
                c.width = Math.round(im.naturalWidth * esc); c.height = Math.round(im.naturalHeight * esc);
                c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                c.toBlob(async b => ok(b ? { dados: new Uint8Array(await b.arrayBuffer()), razao: c.width / c.height } : null), 'image/png');
            } catch (e) { ok(null); }
        };
        im.onerror = () => ok(null);
        im.src = ficheiro;
    });
}

async function criarWord() {
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const logos = (await Promise.all(LOGOS_WORD.map(async l => { const p = await imagemPng(l.ficheiro); return p && Object.assign(p, l); }))).filter(Boolean);
    const desenho = (l, i) => {
        const cy = Math.round(l.altura * 360000), cx = Math.round(cy * l.razao);
        return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i + 1}" name="Logótipo ${i + 1}" descr="Logótipo ${escXml(l.nome)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${i + 1}" name="logo${i + 1}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${i + 1}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    };
    const corpo = paragrafo(pedaco('Relatório de Observação e Planeamento'), 'Title') + blocos(document.getElementById('relatorioConteudo'));
    const campoPagina = c => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
    const fs = [
        ['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${[['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['header1', 'header'], ['footer1', 'footer']].map(([f, t]) => `<Override PartName="/word/${f}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${t}+xml"/>`).join('')}</Types>`],
        ['_rels/.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`],
        ['word/_rels/document.xml.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${['styles.xml', 'numbering.xml', 'header1.xml', 'footer1.xml'].map((f, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${f.replace(/\d?\.xml/, '')}" Target="${f}"/>`).join('')}</Relationships>`],
        ['word/document.xml', `${XML}<w:document ${W}><w:body>${corpo}<w:sectPr><w:headerReference w:type="default" r:id="rId3"/><w:footerReference w:type="default" r:id="rId4"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
        ['word/styles.xml', ESTILOS_WORD],
        ['word/numbering.xml', `${XML}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="425" w:hanging="283"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
        ['word/header1.xml', `${XML}<w:hdr ${W} xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">${paragrafo(logos.map(desenho).join('<w:r><w:t xml:space="preserve">      </w:t></w:r>') || pedaco('CAIDI'), '', '<w:spacing w:after="160"/>')}</w:hdr>`],
        ['word/_rels/header1.xml.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${logos.map((l, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/image" Target="media/logo${i + 1}.png"/>`).join('')}</Relationships>`],
        ['word/footer1.xml', `${XML}<w:ftr ${W}>${paragrafo(`${pedaco('Página ')}${campoPagina('PAGE')}${pedaco(' de ')}${campoPagina('NUMPAGES')}`, 'Footer')}</w:ftr>`],
        ...logos.map((l, i) => [`word/media/logo${i + 1}.png`, l.dados])
    ];
    return criarZip(fs);
}

async function guardarWord() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await criarWord());
    a.download = `Relatório Checklist CAIDI - ${val('nomeAluno')} - ${val('data')}.docx`.replace(/[\\/:*?"<>|]/g, '-');
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

document.addEventListener('DOMContentLoaded', () => document.getElementById('btnWord').addEventListener('click', guardarWord));
