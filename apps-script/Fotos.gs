/**
 * Nearme — Adicionar foto a um evento (menu "Nearme" na planilha)
 *
 * Onde colar: na planilha, Extensões → Apps Script → "+" ao lado de Arquivos → Script → nome "Fotos".
 * Cole este código todo, salve e recarregue a planilha. Aparece o menu "Nearme" no topo.
 *
 * Como usar: clicar numa célula da linha do evento (aba Eventos) → Nearme → Adicionar foto ao evento.
 * A foto é reduzida (máx. 1600 px), guardada na pasta "Nearme - Fotos dos eventos" do Drive,
 * partilhada como "qualquer pessoa com o link" e o link vai sozinho para a coluna imagem_url.
 *
 * Nearme → Buscar fotos oficiais: preenche imagem_url dos eventos futuros que não têm foto, com a
 * imagem oficial (og:image) da página do link_externo. Nearme → Ativar busca diária de fotos: faz o
 * mesmo sozinho todos os dias por volta das 6h.
 */

const ABA_EVENTOS = 'Eventos';
const COLUNA_IMAGEM = 'imagem_url';
const PASTA_FOTOS = 'Nearme - Fotos dos eventos';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Nearme')
    .addItem('Adicionar foto ao evento', 'abrirFoto')
    .addItem('Buscar fotos oficiais', 'preencherFotos')
    .addItem('Ativar busca diária de fotos', 'criarGatilhoDiario')
    .addToUi();
}

/* ───────────── Buscar fotos oficiais (og:image da página do evento) ───────────── */

const COLUNA_LINK = 'link_externo';
const TEMPO_MAX_MS = 5 * 60 * 1000;   // o Apps Script para aos 6 min; o que faltar fica para a próxima vez
const LOTE = 8;                       // páginas pedidas em paralelo
const NAVEGADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/**
 * Em cada linha da aba Eventos sem imagem_url (e que ainda não terminou), abre o link_externo,
 * pega a og:image (ou a imagem do evento) e escreve-a na coluna imagem_url.
 * Ignora páginas iniciais (a imagem delas é o logótipo da sala), logótipos e links que falhem.
 */
function preencherFotos() {
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;   // já está a correr
  const inicio = Date.now();
  try {
    const aba = SpreadsheetApp.getActive().getSheetByName(ABA_EVENTOS);
    const dados = aba.getDataRange().getValues();
    const cab = dados[0].map(c => String(c).trim());
    const col = nome => cab.indexOf(nome);
    const cImg = col(COLUNA_IMAGEM), cLink = col(COLUNA_LINK);
    const cIni = col('data_inicio'), cFim = col('data_fim');
    if (cImg < 0 || cLink < 0) throw new Error('Faltam as colunas "' + COLUNA_IMAGEM + '" ou "' + COLUNA_LINK + '" na aba ' + ABA_EVENTOS + '.');

    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const pendentes = [];
    for (let i = 1; i < dados.length; i++) {
      const linha = dados[i];
      const link = String(linha[cLink] || '').trim();
      if (String(linha[cImg] || '').trim() || !/^https?:\/\//i.test(link)) continue;
      const fim = paraData(cFim >= 0 && linha[cFim] ? linha[cFim] : (cIni >= 0 ? linha[cIni] : ''));
      if (fim && fim < hoje) continue;          // evento já terminou
      if (ePaginaInicial(link)) continue;       // og:image seria o logótipo da sala
      pendentes.push({ linha: i + 1, link: link });
    }

    let encontradas = 0, semFoto = 0;
    for (let k = 0; k < pendentes.length && Date.now() - inicio < TEMPO_MAX_MS; k += LOTE) {
      const lote = pendentes.slice(k, k + LOTE);
      const paginas = UrlFetchApp.fetchAll(lote.map(p => pedido(p.link)));
      lote.forEach((p, j) => {
        const foto = fotoDaPagina(paginas[j], p.link);
        if (foto) {
          aba.getRange(p.linha, cImg + 1).setValue(foto);
          encontradas++;
        } else {
          semFoto++;
        }
      });
    }

    const faltam = pendentes.length - encontradas - semFoto;
    const resumo = 'Fotos encontradas: ' + encontradas + '. Sem foto oficial: ' + semFoto + '.' +
      (faltam ? ' Ficaram ' + faltam + ' por ver (acabou o tempo) — corre outra vez.' : '');
    console.log(resumo);
    try { SpreadsheetApp.getUi().alert(resumo); } catch (e) { /* a correr pelo gatilho diário: sem janela */ }
  } finally {
    trava.releaseLock();
  }
}

/** Cria (uma só vez) o gatilho que corre preencherFotos todos os dias entre as 6h e as 7h. */
function criarGatilhoDiario() {
  ScriptApp.getProjectTriggers()
    .filter(g => g.getHandlerFunction() === 'preencherFotos')
    .forEach(g => ScriptApp.deleteTrigger(g));
  ScriptApp.newTrigger('preencherFotos').timeBased().everyDays(1).atHour(6).create();
  try { SpreadsheetApp.getUi().alert('Busca diária ativada: todos os dias por volta das 6h.'); } catch (e) {}
}

function pedido(url) {
  return { url: url, muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: true,
           headers: { 'User-Agent': NAVEGADOR, 'Accept-Language': 'pt-PT,pt;q=0.9' } };
}

/** Lê "2026-11-20 21:00" ou uma data já convertida pela planilha. */
function paraData(v) {
  if (v instanceof Date) return v;
  const m = String(v || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59) : null;
}

/** Página inicial = sem caminho, ou só com o idioma (/pt/, /en/). */
function ePaginaInicial(url) {
  const caminho = url.replace(/^https?:\/\/[^\/]+/i, '').replace(/[?#].*$/, '');
  return /^\/?((pt|en|pt-pt|es|fr)\/?)?(index\.(html?|php))?$/i.test(caminho);
}

function fotoDaPagina(resposta, link) {
  if (resposta.getResponseCode() !== 200) return '';
  const html = resposta.getContentText();
  const candidatas = [
    meta(html, 'og:image:secure_url'), meta(html, 'og:image'),
    meta(html, 'twitter:image'), meta(html, 'twitter:image:src'),
    imagemJsonLd(html), imagemComIdDoEvento(html, link)
  ];
  for (let i = 0; i < candidatas.length; i++) {
    let url = candidatas[i];
    if (!url) continue;
    url = url.replace(/&amp;/g, '&');
    const dobrado = url.match(/.+(https?:\/\/.*)$/i);   // corrige "https://site.pthttps://cdn…" (erro de alguns sites)
    if (dobrado) url = dobrado[1];
    url = absoluto(url, link);
    if (pareceLogotipo(url)) continue;
    if (imagemAbre(url)) return url;
  }
  return '';
}

function meta(html, nome) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (let i = 0; i < tags.length; i++) {
    const chave = (tags[i].match(/(?:property|name)\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (chave && chave.toLowerCase() === nome) {
      const valor = (tags[i].match(/content\s*=\s*["']([^"']+)["']/i) || [])[1];
      if (valor) return valor.trim();
    }
  }
  return '';
}

/** Imagem declarada no bloco JSON-LD do tipo Event. */
function imagemJsonLd(html) {
  const blocos = html.match(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || [];
  for (let i = 0; i < blocos.length; i++) {
    try {
      const pilha = [JSON.parse(blocos[i].replace(/^<script[^>]*>|<\/script>$/gi, ''))];
      while (pilha.length) {
        const o = pilha.pop();
        if (!o || typeof o !== 'object') continue;
        if (Array.isArray(o)) { pilha.push.apply(pilha, o); continue; }
        if (/Event/i.test([].concat(o['@type'] || []).join(' ')) && o.image) {
          const im = [].concat(o.image)[0];
          return typeof im === 'string' ? im : (im.url || im.contentUrl || '');
        }
        Object.keys(o).forEach(k => pilha.push(o[k]));
      }
    } catch (e) { /* JSON inválido: ignora */ }
  }
  return '';
}

/** Imagem principal cujo endereço tem o número do evento (ex.: MEO Arena …/agenda/x/15718 → eventId=15718). */
function imagemComIdDoEvento(html, link) {
  const id = (link.replace(/[?#].*$/, '').match(/\/(\d{4,})\/?$/) || [])[1];
  if (!id) return '';
  const fontes = html.match(/<img\b[^>]*\ssrc\s*=\s*["'][^"']+["']/gi) || [];
  for (let i = 0; i < fontes.length; i++) {
    const src = fontes[i].match(/src\s*=\s*["']([^"']+)["']/i)[1].replace(/&amp;/g, '&');
    if (new RegExp('(\\D|%3D)' + id + '(\\D|$)').test(src)) {
      return src.replace(/([?&])W=\d+&H=\d+/, '$1W=1200&H=0').replace(/&errorpic=[^&]*/, '');
    }
  }
  return '';
}

function absoluto(url, base) {
  if (/^https?:\/\//i.test(url)) return url;
  const origem = base.match(/^https?:\/\/[^\/]+/i)[0];
  if (url.indexOf('//') === 0) return 'https:' + url;
  if (url.charAt(0) === '/') return origem + url;
  return base.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + url;
}

function pareceLogotipo(url) {
  // inclui as imagens de partilha genéricas do site (ex.: tema WordPress …/themes/…/og-image.jpg)
  return /logo|favicon|apple-touch-icon|\.svg(\?|$)|\/defaults?\/|default_|placeholder|generico|og-image|\/wp-content\/themes\/|\/static\/img\/1200x630/i.test(url);
}

/** Confirma que o link responde 200 e é mesmo uma imagem. */
function imagemAbre(url) {
  try {
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': NAVEGADOR } });
    const tipo = String(r.getHeaders()['Content-Type'] || r.getHeaders()['content-type'] || '');
    return r.getResponseCode() === 200 && /^image\//i.test(tipo);
  } catch (e) {
    return false;
  }
}

function abrirFoto() {
  const ui = SpreadsheetApp.getUi();
  const aba = SpreadsheetApp.getActiveSheet();
  const linha = aba.getActiveCell().getRow();

  if (aba.getName() !== ABA_EVENTOS || linha < 2) {
    ui.alert('Clica primeiro numa célula da linha do evento, na aba "' + ABA_EVENTOS + '".');
    return;
  }

  const cabecalho = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0];
  const colNome = cabecalho.indexOf('nome') + 1;
  const nomeEvento = colNome ? String(aba.getRange(linha, colNome).getValue() || '') : '';
  if (!nomeEvento) {
    ui.alert('Esta linha ainda não tem o nome do evento. Preenche o nome primeiro.');
    return;
  }

  const modelo = HtmlService.createTemplate(JANELA_HTML);
  modelo.linha = linha;
  modelo.nomeEvento = nomeEvento;
  const janela = modelo.evaluate().setWidth(420).setHeight(430);
  ui.showModalDialog(janela, 'Adicionar foto');
}

/** Recebe a foto (já reduzida) da janela, guarda no Drive e escreve o link na planilha. */
function guardarFoto(base64, tipo, nomeArquivo, linha) {
  const aba = SpreadsheetApp.getActive().getSheetByName(ABA_EVENTOS);
  const cabecalho = aba.getRange(1, 1, 1, aba.getLastColumn()).getValues()[0];
  const coluna = cabecalho.indexOf(COLUNA_IMAGEM) + 1;
  if (!coluna) throw new Error('Não encontrei a coluna "' + COLUNA_IMAGEM + '" na aba ' + ABA_EVENTOS + '.');

  const pastas = DriveApp.getFoldersByName(PASTA_FOTOS);
  const pasta = pastas.hasNext() ? pastas.next() : DriveApp.createFolder(PASTA_FOTOS);

  const blob = Utilities.newBlob(Utilities.base64Decode(base64), tipo, nomeArquivo);
  const arquivo = pasta.createFile(blob);
  arquivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const link = 'https://lh3.googleusercontent.com/d/' + arquivo.getId();
  aba.getRange(linha, coluna).setValue(link);
  return link;
}

/* Janela que abre na planilha (HTML + JavaScript que corre no navegador) */
const JANELA_HTML = `
<!DOCTYPE html>
<html>
<head>
<base target="_top">
<style>
  body { font-family: Arial, sans-serif; margin: 0; padding: 16px; color: #202124; }
  p { margin: 0 0 12px; font-size: 14px; }
  .evento { font-weight: bold; }
  label.escolher {
    display: block; padding: 18px; border: 2px dashed #FF6A13; border-radius: 12px;
    text-align: center; cursor: pointer; color: #F04A0C; font-weight: bold;
  }
  input[type=file] { display: none; }
  #previa { display: none; width: 100%; height: 180px; object-fit: cover; border-radius: 12px; margin-top: 12px; }
  button {
    margin-top: 14px; width: 100%; padding: 12px; border: 0; border-radius: 999px;
    background: #FF6A13; color: #fff; font-size: 15px; font-weight: bold; cursor: pointer;
  }
  button:disabled { background: #ccc; cursor: default; }
  #estado { margin-top: 10px; font-size: 13px; min-height: 18px; text-align: center; }
  .erro { color: #d93025; } .ok { color: #188038; }
</style>
</head>
<body>
  <p>Foto para: <span class="evento"><?= nomeEvento ?></span></p>
  <label class="escolher">Escolher foto do computador
    <input type="file" id="arquivo" accept="image/*">
  </label>
  <img id="previa" alt="">
  <button id="enviar" disabled>Guardar foto</button>
  <div id="estado"></div>

<script>
  const LINHA = <?= linha ?>;
  const LADO_MAX = 1600;   // reduz fotos grandes: o site abre mais rápido
  let fotoBase64 = null;

  const campo = document.getElementById('arquivo');
  const previa = document.getElementById('previa');
  const botao = document.getElementById('enviar');
  const estado = document.getElementById('estado');

  function mostrar(texto, tipo) { estado.textContent = texto; estado.className = tipo || ''; }

  campo.addEventListener('change', () => {
    const arquivo = campo.files[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) { mostrar('Escolhe um arquivo de imagem (JPG, PNG…).', 'erro'); return; }
    mostrar('A preparar a foto…');
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
      const tela = document.createElement('canvas');
      tela.width = Math.round(img.width * escala);
      tela.height = Math.round(img.height * escala);
      const ctx = tela.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, tela.width, tela.height);
      ctx.drawImage(img, 0, 0, tela.width, tela.height);
      const dataUrl = tela.toDataURL('image/jpeg', 0.85);
      fotoBase64 = dataUrl.split(',')[1];
      previa.src = dataUrl;
      previa.style.display = 'block';
      botao.disabled = false;
      mostrar('');
    };
    img.onerror = () => mostrar('Não consegui abrir esta imagem. Tenta outra.', 'erro');
    img.src = URL.createObjectURL(arquivo);
  });

  botao.addEventListener('click', () => {
    if (!fotoBase64) return;
    botao.disabled = true;
    mostrar('A guardar…');
    const nome = 'evento-linha-' + LINHA + '-' + Date.now() + '.jpg';
    google.script.run
      .withSuccessHandler(() => {
        mostrar('Foto guardada! O site mostra-a em até 5 minutos.', 'ok');
        setTimeout(() => google.script.host.close(), 1800);
      })
      .withFailureHandler(erro => {
        mostrar('Erro: ' + erro.message, 'erro');
        botao.disabled = false;
      })
      .guardarFoto(fotoBase64, 'image/jpeg', nome, LINHA);
  });
</script>
</body>
</html>`;
