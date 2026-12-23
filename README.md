# Checklist CAIDI — Observação e Apoio PEA

**Ferramenta de observação para planear o apoio a alunos autistas, com ou sem diagnóstico**

Desenvolvido por: NIDCAIDI/CAIDI
Para: Agrupamento de Escolas Padre Vítor Melícias

> ⚠️ Esta é uma ferramenta pedagógica de observação. Não serve para diagnosticar nem para sinalizar possível autismo.

---

## O que é

Uma aplicação web gratuita, que funciona no computador, no tablet e no telemóvel. Com ela, o professor pode:

- registar o contexto do aluno (horas na turma, apoios na escola e fora da escola, medidas em vigor);
- responder a 49 itens em sete áreas, preenchendo só as áreas que quer observar nessa altura, com perguntas a seguir que aparecem conforme a resposta;
- responder às condições da escola das áreas em que há necessidades;
- ver as sugestões de apoio que correspondem às respostas, com as de segurança primeiro e as restantes em «Ver mais»;
- dizer, em cada sugestão, se isto já se faz («Já está implementada», e quanto ajuda), se vai começar («Ainda não», e quem fica responsável) ou se não é possível (e porquê);
- guardar como PDF um relatório em registo formal, que abre com a síntese das necessidades e prioridades de apoio e pode apoiar a EMAEI na elaboração ou na revisão do relatório técnico-pedagógico.

Não é preciso instalar nada nem criar conta.

## Privacidade

- O nome do aluno, a turma, o nome do professor e os campos de texto livre são processados **apenas no dispositivo** do professor.
- Enquanto o separador do navegador estiver aberto, o preenchimento fica guardado (`sessionStorage`), para não se perder se a página for atualizada. É apagado quando o separador é fechado ou quando se clica em «Limpar Tudo».
- O diagnóstico e as terapias e consultas fora da escola são dados de saúde. Só aparecem no PDF se o professor escolher incluí-los.
- Se a cópia de segurança estiver ligada (ver abaixo), a app guarda na CAIDI uma cópia de cada preenchimento, sem o nome do aluno, a turma, o nome do professor nem (por omissão) os campos de texto livre.
- A página recolhe estatísticas anónimas de visitas (Google Analytics), que não incluem nenhum dado do formulário.

## Como usar

1. Abrir a página da aplicação.
2. Preencher a identificação, incluindo a função de quem preenche e o período considerado (o ano letivo é calculado a partir da data), e, se souber, o contexto e os apoios.
3. Escolher as áreas a observar. A área «Emoções e regulação» e o item 12 (exclusão, troça ou intimidação) estão sempre visíveis. A autonomia pessoal começa fechada a partir do 2.º ciclo.
4. Responder aos itens. Cada item tem «Ajuda para escolher». As perguntas a seguir aparecem conforme a resposta.
5. Responder às condições da escola, no fim dos itens.
6. Clicar em **Ver as sugestões de apoio** e dizer, em cada uma, se isto já se faz. As sugestões que precisam de uma confirmação ficam como possibilidade a ponderar até se responder.
7. Clicar em **Fazer o relatório**, escolher o que entra na síntese (até cinco competências ou fatores facilitadores e até três barreiras), indicar se os apoios implementados respondem às necessidades, registar os contributos do aluno e da família e indicar a data de revisão. Se houver respostas que parecem contraditórias, aparece um aviso no ecrã, que não vai para o PDF.
8. Clicar em **Guardar como PDF** e escolher «Guardar como PDF» na janela de impressão.
9. Para continuar mais tarde ou rever na data de revisão, clicar em **Guardar o preenchimento**. Fica um ficheiro `.json` no computador do professor, com um nome que não identifica o aluno. Esse ficheiro só abre na app, em **Continuar um preenchimento**, no início da página. O ficheiro tem os dados do aluno e deve ser guardado num local seguro.

## Estrutura do projeto

| Ficheiro | Conteúdo |
|---|---|
| `index.html` | Estrutura da página |
| `dados.js` | **Conteúdo da checklist**: áreas, itens, seguimentos, condições da escola, princípios e estratégias |
| `estrategias.js` | **Quando aparece cada estratégia**: uma condição por par «estratégia\|item» |
| `condicoes.js` | As funções que as condições usam (`R.is`, `R.ajuda`, `R.ef`, `R.sit`, `R.tem`…) |
| `app.js` | Funcionamento da aplicação (itens, seguimentos, sugestões, relatório, cópia de segurança, PDF) |
| `rapida.html`, `rapida.js`, `rapida.css` | Versão rápida, em teste. Usa os mesmos dados, regras e relatório, e muda só a forma de preencher. Guarda a mesma cópia na CAIDI, com «(curta)» na coluna `evento` |
| `word.js` | Guarda o relatório em Word (`.docx`), criado no navegador, com o mesmo texto do PDF. Os logótipos do cabeçalho estão em `LOGOS_WORD`, no início do ficheiro |
| `style.css` | Aspeto visual, versão para telemóvel e versão para impressão |
| `copia-google-sheets.gs` | Script do Google Sheets que guarda a cópia de segurança |
| `logo-caidi.png` | Logótipo |

### Tipos de item

| Tipo | Para que serve | Respostas |
|---|---|---|
| `N` | O que o aluno faz | Sem ajuda individual · Ajuda pontual · Ajuda frequente · Ajuda sistemática · Não realizou a atividade… · Não foi possível observar · Não se aplica |
| `C` | O que se observou | Sim · Não · Não tenho informação suficiente. Com «Sim», o efeito na participação |
| `P` | Participação, situações e bem-estar | As respostas de cada item (Sim · Às vezes · Não · Não sei, e outras) |
| `D` | Interesses | Texto livre ou «Não sei» |

### Editar itens e estratégias

O conteúdo vem dos documentos de trabalho da checklist (itens v2.12, as sete matrizes das estratégias e a revisão em registo formal da versão 2.13).

- Em `dados.js`, `itens` tem cada item com a pergunta, as opções, os critérios («Ajuda para escolher») e os seguimentos (`seg`). Cada seguimento tem uma chave (`k`), a pergunta (`p`), as opções (`o`) e a condição em que aparece (`se`).
- Em `dados.js`, `rotulos`, `frasesCompetencias`, `descricaoC`, `descricaoP`, `situacoes` e `escolaRelatorio` têm os textos formais que o relatório usa.
- Em `dados.js`, `linhas` tem as estratégias, com o identificador (`id`), o item, o texto, a finalidade, os indicadores de implementação (`implementacao`) e de eficácia (`eficacia`), o responsável possível e quem consultar. Uma ação partilhada por vários itens tem o mesmo `id` em todos e aparece uma só vez.
- Em `estrategias.js`, cada par `'id|item'` tem a condição `quando`, e pode ter `confirmacao` (a pergunta «Confirma que…?»), `primeiro`, `depois`, `verMais`, `opcional` e `planoDepende`.

```js
'cantina-ambiente|13': {
  quando: R => R.sit('13', 'Cantina') && (R.tem('13', 'quem', 'O aluno') || R.ef('13', 'dificulta', 'interrompe'))
}
```

Se mudar os números ou a ordem dos itens, convém mudar também a versão (`versao`), porque as cópias guardadas usam os números dos itens.

## Cópia de segurança na CAIDI

Para que nenhum preenchimento se perca, a app pode guardar uma cópia numa folha de Google Sheets da CAIDI, sempre que o professor faz o relatório ou guarda o preenchimento. A cópia não leva o nome do aluno, a turma nem o nome do professor. Com `COPIA_COM_TEXTOS_LIVRES = false` (no início de `app.js`), também não leva os campos de texto livre.

### Ligar a cópia (com a conta Google da CAIDI)

1. Em https://script.google.com, criar um projeto e colar o conteúdo de `copia-google-sheets.gs`.
2. Escolher a função `prepararFolha` e carregar em **Executar**. Autorizar quando o Google pedir. O registo de execução mostra a ligação da folha, que fica na Drive com o nome «Checklist CAIDI - Cópias de segurança».
3. Carregar em **Implementar → Nova implementação**, escolher **Aplicação Web**, com «Executar como» a própria conta e «Quem tem acesso» **Qualquer pessoa**.
4. Pôr o URL que termina em `/exec` em `const ENDPOINT_COPIA = '…';`, no início de `app.js`.
5. Fazer um relatório de teste e confirmar que aparece uma linha no separador `Copias`.

Para mudar o script sem mudar o URL, usar **Implementar → Gerir implementações → Editar → Nova versão**.

«Qualquer pessoa» quer dizer que qualquer pessoa pode acrescentar uma linha à folha. Não quer dizer que a pode ler.

### Recuperar o preenchimento de um professor

1. Perguntar ao professor a escola, o dia (e, se souber, a hora) em que fez o relatório, o nível de ensino e o período.
2. Na folha `Copias`, encontrar a linha pela `escola` e pela `data_preenchimento` ou pelo `guardado_em`. O mesmo preenchimento pode ter várias linhas com o mesmo `id`. A mais recente é a última.
3. Copiar o conteúdo da célula `preenchimento` para um ficheiro de texto com a extensão `.json` (por exemplo, `preenchimento.json`) e enviá-lo ao professor.
4. O professor abre a app, carrega em **Continuar um preenchimento**, escolhe o ficheiro e volta a escrever o nome do aluno, a turma e o seu nome (e os textos livres, se a cópia não os tiver).

## Publicação

A aplicação é um site estático (HTML, CSS e JavaScript, sem dependências) e pode ser publicada gratuitamente no **GitHub Pages**:

1. No repositório, ir a **Settings → Pages**.
2. Em «Source», escolher **Deploy from a branch**, ramo `main`, pasta `/ (root)`.
3. O endereço fica `https://<utilizador-ou-organização>.github.io/checklist-pea/`.

Se o repositório mudar de dono, o endereço muda também. Convém atualizar as ligações partilhadas com as escolas.

Para testar localmente, basta abrir o `index.html` no navegador.

## Créditos e licença

Criado por **Joana Miguel e Joana Carvalho**
NIDCAIDI — Núcleo de Investigação e Desenvolvimento
CAIDI — Centro de Apoio e Intervenção no Desenvolvimento Infantil

© CAIDI 2025 — Todos os direitos reservados
Uso exclusivo: Agrupamento de Escolas Padre Vítor Melícias
