// Cópia de segurança da Checklist CAIDI numa folha de Google Sheets.
// Cada envio acrescenta uma linha. A coluna «preenchimento» tem o ficheiro completo
// (sem nome do aluno, turma nem nome do professor), que se pode abrir na app em «Continuar um preenchimento».

const NOME_FOLHA = 'Copias';
const COLUNAS = ['recebido_em', 'id', 'evento', 'guardado_em', 'data_preenchimento', 'escola', 'nivel', 'periodo', 'funcao', 'versao', 'preenchimento'];
const CAMPOS_PROIBIDOS = ['nomeAluno', 'turma', 'professor'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.id || !d.preenchimento) return resposta({ ok: false, erro: 'envio inválido' });
    // Garantia extra: apaga do preenchimento os campos que identificam o aluno
    const p = JSON.parse(d.preenchimento);
    CAMPOS_PROIBIDOS.forEach(c => { if (p.campos) p.campos[c] = ''; });
    d.preenchimento = JSON.stringify(p);
    d.recebido_em = new Date();

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let folha = ss.getSheetByName(NOME_FOLHA);
    if (!folha) folha = ss.insertSheet(NOME_FOLHA);
    if (folha.getLastRow() === 0) {
      folha.appendRow(COLUNAS);
      folha.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold');
      folha.setFrozenRows(1);
    }
    folha.appendRow(COLUNAS.map(c => (d[c] !== undefined && d[c] !== null ? d[c] : '')));
    return resposta({ ok: true });
  } catch (err) {
    return resposta({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Para testar se o script está ativo
function doGet() {
  return resposta({ ok: true, mensagem: 'Cópia de segurança da Checklist CAIDI ativa' });
}

function resposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
