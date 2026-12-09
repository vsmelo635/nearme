/* =========================================================
   Nearme — verificação automática do projeto ("npm test")
   Arquivo: scripts/verificar.js

   Como correr, no terminal, dentro da pasta do projeto:
     npm test

   O que confere (sem alterar nenhum arquivo do site):
     a. Sintaxe de todos os .js de js/ e scripts/ (node --check)
     b. data/eventos.json: JSON válido, campos obrigatórios e ids sem repetição
     c. Build do scripts/gerar-paginas.js numa pasta temporária FORA do projeto (apagada no fim)
     d. Cada endereço do sitemap.xml gerado tem o seu arquivo eventos/*.html
     e. sitemap.xml gerado (XML bem formado, formato de sitemap) e robots.txt do projeto

   Resultado: OK, AVISO ou FALHA em cada passo. Só FALHA faz o "npm test" terminar com erro.
   Avisos (ex.: evento sem coordenadas, planilha fora do ar) aparecem, mas não bloqueiam.

   Só usa o que já vem com o Node 18+: não precisa de "npm install".
   ========================================================= */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const SITE = 'https://www.nearme.pt';
// Para o build, a cópia temporária só precisa destas pastas (nada de node_modules, .git, .env...)
const PASTAS_DO_BUILD = ['js', 'data', 'scripts'];
const CAMPOS_OBRIGATORIOS = ['id', 'nome', 'data_inicio', 'local_nome', 'cidade'];
const CAMPOS_COORDENADAS = ['latitude', 'longitude'];   // em falta = aviso (o evento só não aparece no mapa)

const resultados = [];   // { passo, status, texto }

function registar(passo, status, texto, detalhes = []) {
  resultados.push({ passo, status, texto });
  console.log(`[${status}] ${passo}: ${texto}`);
  detalhes.forEach(d => console.log('       - ' + d));
}

function vazio(valor) { return valor === undefined || valor === null || String(valor).trim() === ''; }

/* ---------- a. SINTAXE ---------- */
function verificarSintaxe() {
  const arquivos = ['js', 'scripts'].flatMap(pasta =>
    fs.readdirSync(path.join(RAIZ, pasta)).filter(f => f.endsWith('.js')).map(f => path.join(pasta, f)));
  const erros = [];
  for (const arquivo of arquivos) {
    const r = spawnSync(process.execPath, ['--check', path.join(RAIZ, arquivo)], { encoding: 'utf8' });
    if (r.status !== 0) erros.push(`${arquivo}: ${(r.stderr || '').trim().split('\n').slice(0, 5).join(' | ')}`);
  }
  if (erros.length) registar('a. Sintaxe JS', 'FALHA', `${erros.length} de ${arquivos.length} arquivos com erro`, erros);
  else registar('a. Sintaxe JS', 'OK', `${arquivos.length} arquivos sem erros de sintaxe`);
}

/* ---------- b. data/eventos.json ---------- */
function verificarEventos() {
  const passo = 'b. data/eventos.json';
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data', 'eventos.json'), 'utf8'));
  } catch (erro) {
    return registar(passo, 'FALHA', 'não é um JSON válido: ' + erro.message);
  }
  if (!Array.isArray(dados)) return registar(passo, 'FALHA', 'devia ser uma lista [ ... ] de eventos');

  const faltas = [], semCoordenadas = [], repetidos = [];
  const vistos = new Set();
  dados.forEach((e, i) => {
    const nome = `#${i} ${e.id || '(sem id)'} "${e.nome || ''}"`;
    const falta = CAMPOS_OBRIGATORIOS.filter(k => vazio(e[k]));
    if (falta.length) faltas.push(`${nome}: falta ${falta.join(', ')}`);
    const coord = CAMPOS_COORDENADAS.filter(k => vazio(e[k]) || !Number.isFinite(Number(String(e[k]).replace(',', '.'))));
    if (coord.length) semCoordenadas.push(`${nome}: falta ${coord.join(', ')}`);
    if (!vazio(e.id)) {
      if (vistos.has(e.id)) repetidos.push(`id "${e.id}" repetido ("${e.nome}")`);
      vistos.add(e.id);
    }
  });

  if (faltas.length || repetidos.length) {
    registar(passo, 'FALHA', `${faltas.length} evento(s) sem campos obrigatórios, ${repetidos.length} id(s) repetido(s)`, [...faltas, ...repetidos]);
  } else {
    registar(passo, 'OK', `${dados.length} eventos, campos obrigatórios preenchidos, ids sem repetição`);
  }
  if (semCoordenadas.length) {
    registar(passo, 'AVISO', `${semCoordenadas.length} evento(s) sem latitude/longitude (não aparecem no mapa; corrige na planilha)`, semCoordenadas);
  }
}

/* ---------- c, d, e. BUILD NUMA PASTA TEMPORÁRIA ---------- */
function verificarBuild() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nearme-verificar-'));
  try {
    for (const pasta of PASTAS_DO_BUILD) fs.cpSync(path.join(RAIZ, pasta), path.join(temp, pasta), { recursive: true });

    const r = spawnSync(process.execPath, [path.join(temp, 'scripts', 'gerar-paginas.js')],
      { cwd: temp, encoding: 'utf8', timeout: 90000 });
    const saida = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').filter(Boolean);
    const sitemapArq = path.join(temp, 'sitemap.xml');

    if (r.error) return registar('c. Build (gerar-paginas.js)', 'FALHA', 'não terminou: ' + r.error.message);
    if (r.status === 2) {
      // O gerador sai com 2 quando a planilha não respondeu e usou a reserva (data/eventos.json)
      registar('c. Build (gerar-paginas.js)', 'AVISO', 'a planilha não respondeu; o build usou a reserva data/eventos.json (na Vercel o deploy falharia de propósito)', saida);
    } else if (r.status !== 0 || !fs.existsSync(sitemapArq)) {
      return registar('c. Build (gerar-paginas.js)', 'FALHA', `terminou com código ${r.status}`, saida);
    } else {
      const avisos = saida.filter(l => l.startsWith('Aviso:'));
      const paginas = fs.readdirSync(path.join(temp, 'eventos')).filter(f => f.endsWith('.html')).length;
      registar('c. Build (gerar-paginas.js)', 'OK', `${paginas} páginas geradas a partir da planilha`);
      if (avisos.length) registar('c. Build (gerar-paginas.js)', 'AVISO', `${avisos.length} aviso(s) do gerador`, avisos);
    }

    const xml = fs.readFileSync(sitemapArq, 'utf8');
    verificarSitemapArquivos(xml, temp);
    verificarSitemapXml(xml);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });   // limpeza: a pasta temporária desaparece sempre
  }
}

// d. Cada <loc> de evento tem de existir como arquivo em eventos/
function verificarSitemapArquivos(xml, temp) {
  const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
  const semArquivo = [];
  for (const loc of locs) {
    if (!loc.startsWith(SITE + '/')) { semArquivo.push(`${loc} (fora de ${SITE})`); continue; }
    const caminho = decodeURI(loc.slice(SITE.length + 1)) || 'index.html';
    // a página inicial não é gerada pelo build: confere no projeto; o resto na pasta temporária
    const existe = caminho === 'index.html' ? fs.existsSync(path.join(RAIZ, 'index.html')) : fs.existsSync(path.join(temp, caminho));
    if (!existe) semArquivo.push(loc);
  }
  if (semArquivo.length) registar('d. Sitemap × arquivos', 'FALHA', `${semArquivo.length} endereço(s) sem arquivo`, semArquivo);
  else registar('d. Sitemap × arquivos', 'OK', `os ${locs.length} endereços do sitemap têm arquivo`);
}

// e1. XML bem formado (tags abrem e fecham na ordem certa, sem "<" ou "&" soltos) e formato de sitemap
function verificarSitemapXml(xml) {
  const passo = 'e. sitemap.xml';
  const erros = [];
  if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) erros.push('não começa com a declaração <?xml ... ?>');
  const pilha = [];
  const corpo = xml.replace(/^<\?xml[^?]*\?>/, '');
  const partes = corpo.split(/(<[^>]*>)/);
  for (const parte of partes) {
    if (parte.startsWith('<')) {
      const m = parte.match(/^<(\/?)([A-Za-z][\w:.-]*)[^>]*?(\/?)>$/);
      if (!m) { erros.push(`tag inválida: ${parte.slice(0, 60)}`); continue; }
      const [, fecha, nome, autoFecha] = m;
      if (autoFecha) continue;
      if (!fecha) pilha.push(nome);
      else if (pilha.pop() !== nome) erros.push(`</${nome}> fecha a tag errada`);
    } else if (/<|&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.test(parte)) {
      erros.push(`caractere não escapado: ${parte.trim().slice(0, 60)}`);
    }
  }
  if (pilha.length) erros.push(`tags sem fechar: ${pilha.join(', ')}`);
  if (!/<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(xml)) erros.push('falta <urlset> com o namespace oficial de sitemap');
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
  urls.forEach((u, i) => {
    if (!/<loc>https:\/\/[^<]+<\/loc>/.test(u)) erros.push(`<url> n.º ${i + 1} sem <loc> https válido`);
    const lastmod = u.match(/<lastmod>([^<]*)<\/lastmod>/);
    if (lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(lastmod[1])) erros.push(`<url> n.º ${i + 1} com <lastmod> estranho: ${lastmod[1]}`);
  });
  if (!urls.length) erros.push('o sitemap não tem nenhum <url>');
  if (urls.length > 50000) erros.push(`mais de 50 000 endereços (${urls.length}): o Google não aceita`);

  if (erros.length) registar(passo, 'FALHA', `${erros.length} problema(s)`, erros.slice(0, 20));
  else registar(passo, 'OK', `XML bem formado, ${urls.length} endereços no formato de sitemap`);
}

// e2. robots.txt do projeto: linhas "Campo: valor", tem User-agent e aponta para o sitemap certo
function verificarRobots() {
  const passo = 'e. robots.txt';
  const arquivo = path.join(RAIZ, 'robots.txt');
  if (!fs.existsSync(arquivo)) return registar(passo, 'FALHA', 'robots.txt não existe na raiz do projeto');
  const conhecidos = ['user-agent', 'allow', 'disallow', 'sitemap', 'crawl-delay'];
  const erros = [];
  let temUserAgent = false, sitemap = '';
  fs.readFileSync(arquivo, 'utf8').split(/\r?\n/).forEach((linha, i) => {
    const texto = linha.replace(/#.*/, '').trim();
    if (!texto) return;
    const m = texto.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m || !conhecidos.includes(m[1].toLowerCase())) { erros.push(`linha ${i + 1} não reconhecida: "${linha}"`); return; }
    if (m[1].toLowerCase() === 'user-agent') temUserAgent = true;
    if (m[1].toLowerCase() === 'sitemap') sitemap = m[2].trim();
  });
  if (!temUserAgent) erros.push('falta uma linha "User-agent:"');
  if (sitemap !== `${SITE}/sitemap.xml`) erros.push(`a linha Sitemap devia ser "${SITE}/sitemap.xml" (está "${sitemap || 'em falta'}")`);
  if (erros.length) registar(passo, 'FALHA', `${erros.length} problema(s)`, erros);
  else registar(passo, 'OK', `válido e aponta para ${sitemap}`);
}

/* ---------- PROGRAMA PRINCIPAL ---------- */
function correr(passo, funcao) {
  try { funcao(); } catch (erro) { registar(passo, 'FALHA', 'erro inesperado: ' + erro.message); }
}

console.log('Nearme — verificação do projeto\n');
correr('a. Sintaxe JS', verificarSintaxe);
correr('b. data/eventos.json', verificarEventos);
correr('c. Build (gerar-paginas.js)', verificarBuild);
correr('e. robots.txt', verificarRobots);

const conta = s => resultados.filter(r => r.status === s).length;
console.log(`\nResumo: ${conta('OK')} OK, ${conta('AVISO')} aviso(s), ${conta('FALHA')} falha(s)`);
if (conta('FALHA')) {
  console.log('Há falhas: corrige os pontos marcados com [FALHA] acima.');
  process.exitCode = 1;
} else {
  console.log(conta('AVISO') ? 'Sem falhas (há avisos para rever).' : 'Tudo certo.');
}
