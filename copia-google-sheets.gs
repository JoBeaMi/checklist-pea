// Cópia de segurança da Checklist CAIDI numa folha de Google Sheets.
// Para começar, escolha «prepararFolha» em cima e carregue em Executar. Cria a folha na sua Drive e mostra a ligação.
// Cada cópia é uma linha. A coluna «preenchimento» tem o ficheiro que se abre na app para recuperar um preenchimento.

const NOME_FICHEIRO = 'Checklist CAIDI - Cópias de segurança';
const NOME_FOLHA = 'Copias';
const COLUNAS = ['recebido_em', 'id', 'evento', 'guardado_em', 'data_preenchimento', 'escola', 'nivel', 'periodo', 'funcao', 'versao', 'preenchimento'];
const CAMPOS_PROIBIDOS = ['nomeAluno', 'turma', 'professor'];

function prepararFolha() {
  const folha = obterFolha();
  console.log('Está pronto. A folha está aqui: ' + folha.getParent().getUrl());
}

// Usa a folha já criada. Se ainda não houver, cria-a
function obterFolha() {
  const guardado = PropertiesService.getScriptProperties();
  let ficheiro = null;
  const id = guardado.getProperty('FOLHA_ID');
  if (id) ficheiro = SpreadsheetApp.openById(id);
  if (!ficheiro) {
    ficheiro = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create(NOME_FICHEIRO);
    guardado.setProperty('FOLHA_ID', ficheiro.getId());
  }
  let folha = ficheiro.getSheetByName(NOME_FOLHA);
  if (!folha) folha = ficheiro.insertSheet(NOME_FOLHA);
  if (folha.getLastRow() === 0) {
    folha.appendRow(COLUNAS);
    folha.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold');
    folha.setFrozenRows(1);
  }
  return folha;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.id || !d.preenchimento) return resposta({ ok: false, erro: 'envio inválido' });
    // Garantia extra: apaga os campos que identificam o aluno
    const p = JSON.parse(d.preenchimento);
    CAMPOS_PROIBIDOS.forEach(c => { if (p.campos) p.campos[c] = ''; });
    d.preenchimento = JSON.stringify(p);
    d.recebido_em = new Date();
    obterFolha().appendRow(COLUNAS.map(c => celula(d[c])));
    return resposta({ ok: true });
  } catch (err) {
    console.error(err);
    return resposta({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Um texto que comece por = + - ou @ fica como texto, e não como fórmula
function celula(v) {
  if (v === undefined || v === null) return '';
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

// Para testar se o script está ativo
function doGet() {
  return resposta({ ok: true, mensagem: 'Cópia de segurança da Checklist CAIDI ativa' });
}

function resposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
