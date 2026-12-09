/* =========================================================
   Nearme — lógica do site (JavaScript puro, sem framework)
   Arquivo: js/app.js
   ========================================================= */
'use strict';

/* ---------- 1. CONFIGURAÇÃO ---------- */
const CONFIG = {
  // Link do Google Apps Script que grava os leads na planilha privada "Nearme — Leads".
  // Enquanto estiver vazio, os formulários funcionam em "modo de teste" (dados vão só pro console).
  LEADS_URL: 'https://script.google.com/macros/s/AKfycbzUSVhD5TaAt3THfAObSN4adABAXeQ8ifH1pjhphbIJcisBtKt5Xqmz1Ym6GDtwjqy7/exec',

  // Link da planilha do Google publicada como CSV (veja o passo a passo).
  // Ex.: 'https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=0&single=true&output=csv'
  // Enquanto estiver vazio, o site usa o arquivo data/eventos.json.
  PLANILHA_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRqkrPJmHQ81SsNhxyRZjhn0v8w65g-je3JUK2V0GSU9zZ8ZYcHQ_fp8WVoxr1Ef1xyE1kmJ35hRrrp/pub?gid=0&single=true&output=csv',

  // Chave grátis do mapa escuro "Dark Matter" da CARTO (pedir em https://carto.com/basemaps/apikey).
  // Enquanto estiver vazio, o site usa o mapa do OpenStreetMap escurecido.
  CARTO_CHAVE: '',

  EVENTOS_URL: 'data/eventos.json',
  CENTRO_PORTUGAL: [39.7, -8.3],
  ZOOM_INICIAL: 7,
};

/* Categorias do briefing. O "id" tem que ser igual ao campo "categoria" do eventos.json */
const CATEGORIAS = [
  { id: 'música',      nome: 'Música',      icone: 'musica' },
  { id: 'festa',       nome: 'Festa',       icone: 'festa' },
  { id: 'cultura',     nome: 'Cultura',     icone: 'cultura' },
  { id: 'gastronomia', nome: 'Gastronomia', icone: 'gastronomia' },
  { id: 'desporto',    nome: 'Desporto',    icone: 'desporto' },
  { id: 'outros',      nome: 'Outros',      icone: 'outros' },
];

const QUANDO = [
  { id: 'todos', nome: 'Qualquer dia' },
  { id: 'hoje',  nome: 'Hoje' },
  { id: 'fim',   nome: 'Fim de semana' },
];

/* Ícones (desenhos SVG simples, no estilo "linha") */
const ICONES = {
  tudo: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  festa: '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
  cultura: '<path d="M3 22h18"/><path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="M12 2 20 7H4z"/>',
  gastronomia: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  desporto: '<circle cx="12" cy="12" r="10"/><path d="m12 7 4 3-1.5 5h-5L8 10z"/>',
  outros: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  pino: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  euro: '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
  navegar: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  externo: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  mapa: '<path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3z"/><path d="M9 3v15M15 6v15"/>',
  seta: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  certo: '<path d="M20 6 9 17l-5-5"/>',
  partilhar: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  guardar: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  sino: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
};

function icone(nome, classe = '') {
  return `<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;
}

/* ---------- 2. ESTADO (o que o usuário escolheu) ---------- */
const ESTADO_INICIAL = { categoria: 'todas', quando: 'todos', data: '', cidade: 'todas', busca: '' };
let estado = { ...ESTADO_INICIAL };

const POR_PAGINA = 5;  // quantos eventos aparecem de cada vez no carrossel
let pagina = 0;        // página atual do carrossel (0 = primeira)
let eventos = [];     // todos os eventos futuros
let filtrados = [];   // eventos que passam nos filtros
let erroAoCarregar = false;

let mapa = null;
let camadaMarcadores = null;
let precisaAjustarMapa = true;
let eventoParaFocar = null;
let eventoPendente = '';   // evento pedido pelo link (#evento=...) antes de os eventos carregarem
let hashAntesDoEvento = ''; // para onde o endereço volta ao fechar o evento
let veioDaReserva = false; // true = a planilha falhou e estamos a usar o eventos.json
let eventosProntos = false; // true = já se tentou carregar a planilha (com ou sem sucesso)
// true = está a correr dentro da app iOS (a classe "app" é posta por js/app-nativa.js, no <head>)
const NA_APP = document.documentElement.classList.contains('app');

/* ---------- 3. FUNÇÕES DE APOIO ---------- */

// Evita que textos do JSON quebrem o HTML (segurança básica)
function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Só aceita links que começam com http:// ou https://
function linkSeguro(url) {
  return /^https?:\/\//i.test(String(url || '').trim()) ? String(url).trim() : '';
}

// Remove acentos e deixa em minúsculas ("Música" -> "musica")
function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

// Lê "2026-11-14 21:00", "2026-11-14T21:00" ou "14/11/2026 21:00"
// (o Safari não aceita o espaço, por isso trocamos por T)
function lerData(texto) {
  if (!texto) return null;
  const t = String(texto).trim();
  const pt = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (pt) {
    const [, dia, mes, ano, hora = '0', minuto = '0'] = pt;
    return new Date(+ano, +mes - 1, +dia, +hora, +minuto);
  }
  const d = new Date(t.replace(' ', 'T'));
  return isNaN(d) ? null : d;
}

// Lê números escritos com ponto ou vírgula ("38.71" ou "38,71")
function lerNumero(valor) {
  if (valor === null || valor === undefined || String(valor).trim() === '') return NaN;
  return Number(String(valor).trim().replace(',', '.'));
}

// Transforma o texto CSV da planilha numa lista de objetos { nome: ..., cidade: ... }
function lerCSV(texto) {
  texto = texto.replace(/^﻿/, '');
  const linhas = [];
  let linha = [], campo = '', entreAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; }  // aspas dentro do texto
        else entreAspas = false;
      } else campo += c;
    } else if (c === '"') entreAspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha); }
  if (!linhas.length) return [];

  const [cabecalho, ...resto] = linhas;
  const chaves = cabecalho.map(h => normalizar(h).replace(/\s+/g, '_'));
  return resto
    .filter(l => l.some(v => v.trim() !== ''))  // ignora linhas vazias
    .map(l => Object.fromEntries(chaves.map((k, i) => [k, (l[i] ?? '').trim()])));
}

function inicioDoDia(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function fimDoDia(d)    { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function categoriaDe(id) {
  return CATEGORIAS.find(c => c.id === id) || CATEGORIAS[CATEGORIAS.length - 1];
}

/* Formatação de datas em português de Portugal */
const fmtDiaLongo = new Intl.DateTimeFormat('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtDiaCurto = new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' });
const fmtSemana   = new Intl.DateTimeFormat('pt-PT', { weekday: 'short' });
const fmtHora     = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' });
const fmtMes      = new Intl.DateTimeFormat('pt-PT', { month: 'short' });

function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function semPonto(t) { return t.replace('.', ''); }

// Texto completo da data (usado no detalhe do evento)
function textoData(e) {
  const duracaoHoras = (e.fim - e.inicio) / 36e5;
  if (duracaoHoras <= 24) {
    // mesmo dia, ou festa que acaba de madrugada
    return `${maiuscula(fmtDiaLongo.format(e.inicio))} · ${fmtHora.format(e.inicio)} – ${fmtHora.format(e.fim)}`;
  }
  return `De ${fmtDiaCurto.format(e.inicio)} a ${fmtDiaCurto.format(e.fim)} · ${fmtHora.format(e.inicio)} – ${fmtHora.format(e.fim)}`;
}

// Data que aparece no selo do cartão: se o evento dura vários dias e já começou,
// mostra o dia de hoje (ex.: semana inteira de 29/10 a 5/11 -> hoje mostra "3 NOV")
function dataDoSelo(e) {
  const hoje = new Date();
  return (e.inicio < inicioDoDia(hoje) && e.fim >= hoje) ? hoje : e.inicio;
}

// Texto curto (usado no cartão), ex.: "Sáb · 21:00"
function textoDataCurta(e) {
  const hoje = new Date();
  if (e.inicio <= hoje && e.fim >= hoje) return 'A decorrer';
  if (e.inicio.toDateString() === hoje.toDateString()) return `Hoje · ${fmtHora.format(e.inicio)}`;
  return `${maiuscula(semPonto(fmtSemana.format(e.inicio)))} · ${fmtHora.format(e.inicio)}`;
}

/* ---------- 4. CARREGAR EVENTOS ---------- */
// Busca os eventos: primeiro tenta a planilha; se não der, usa o eventos.json
async function obterDados() {
  if (CONFIG.PLANILHA_CSV_URL) {
    try {
      const url = new URL(CONFIG.PLANILHA_CSV_URL);
      url.searchParams.set('_', Date.now()); // evita pegar uma versão antiga guardada
      // rede muito fraca (ex.: telemóvel no metro): desiste ao fim de 10 s e usa a reserva
      const limite = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(10000) : undefined;
      const resposta = await fetch(url, { cache: 'no-store', signal: limite });
      if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
      veioDaReserva = false;
      return lerCSV(await resposta.text());
    } catch (erro) {
      console.warn('Não consegui ler a planilha. A usar o eventos.json.', erro);
    }
  }
  veioDaReserva = true;
  // Na app, sem rede: usa a última lista da planilha guardada no telemóvel (é mais recente que o
  // eventos.json, que fica como último recurso). Só serve se ainda tiver eventos por acontecer.
  if (NA_APP) {
    const copia = lerCache();
    if (copia && prepararEventos(copia).length) return copia;
  }
  const resposta = await fetch(CONFIG.EVENTOS_URL, { cache: 'no-cache' });
  if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
  return resposta.json();
}

/* Cópia dos eventos guardada no navegador (localStorage).
   Na visita seguinte o site mostra essa cópia NA HORA e, quando a planilha chega, troca pela versão nova. */
const CHAVE_CACHE = 'nearme-eventos-v1';

function lerCache() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_CACHE));
    return Array.isArray(guardado?.dados) ? guardado.dados : null;
  } catch (_) { return null; } // modo privado ou dados estragados: ignora
}

function guardarCache(dados) {
  try { localStorage.setItem(CHAVE_CACHE, JSON.stringify({ guardadoEm: Date.now(), dados })); }
  catch (_) { /* sem espaço ou modo privado: não faz mal */ }
}

const VALORES_SIM = ['sim', 's', 'true', 'verdadeiro', 'x', '1'];

// Transforma as linhas da planilha/JSON em eventos prontos a usar
function prepararEventos(dados) {
  const agora = new Date();

  return dados
    .filter(e => e && String(e.nome || '').trim())  // linha sem nome = ignorada
    .map((e, i) => {
      const inicio = lerData(e.data_inicio);
      let fimPlanilha = lerData(e.data_fim);
      // data_fim antes de data_inicio é engano na planilha: ignoramos o fim
      if (fimPlanilha && inicio && fimPlanilha < inicio) {
        console.warn('Evento com data_fim antes de data_inicio (contamos 3 horas de duração):', e.nome);
        fimPlanilha = null;
      }
      // se não tiver data_fim, consideramos 3 horas de duração
      const fim = fimPlanilha || (inicio ? new Date(inicio.getTime() + 3 * 36e5) : null);
      const cat = CATEGORIAS.find(c => normalizar(c.id) === normalizar(e.categoria));
      return {
        ...e,
        id: String(e.id || '').trim() || 'linha-' + (i + 2), // sem id? usa o número da linha
        categoria: cat ? cat.id : 'outros',
        inicio,
        fim,
        lat: lerNumero(e.latitude),
        lng: lerNumero(e.longitude),
        destaque: e.destaque === true || VALORES_SIM.includes(normalizar(e.destaque)),
      };
    })
    // tira eventos sem data, sem coordenadas ou que já acabaram
    .filter(e => {
      const valido = e.inicio && e.fim && !isNaN(e.lat) && !isNaN(e.lng);
      if (!valido) console.warn('Evento ignorado (falta data ou localização):', e.nome);
      return valido && e.fim >= agora;
    })
    .sort((a, b) => a.inicio - b.inicio);
}

// Busca a versão nova dos eventos (planilha ou eventos.json) e guarda a cópia
async function carregarEventos() {
  try {
    const dados = await obterDados();
    const novos = prepararEventos(dados);
    // A planilha falhou e a reserva (eventos.json) só tem eventos que já passaram:
    // é um erro de ligação, não "zero eventos". Mantém o que já estava no ecrã.
    if (veioDaReserva && CONFIG.PLANILHA_CSV_URL && !novos.length) throw new Error('Planilha indisponível e reserva sem eventos futuros');
    eventos = novos;
    erroAoCarregar = false;
    if (!veioDaReserva) guardarCache(dados); // só guarda a cópia quando veio da planilha (dados frescos)
  } catch (erro) {
    // só mostra erro se também não houver cópia guardada para mostrar
    if (!eventos.length) erroAoCarregar = true;
    console.error('Não foi possível carregar os eventos:', erro);
    console.info('Dica: abra o site com o Live Server do VS Code (não dê duplo clique no index.html).');
  }
  eventosProntos = true;
}

/* ---------- 5. FILTROS ---------- */
function intervaloDatas() {
  const agora = new Date();

  if (estado.quando === 'hoje') return [inicioDoDia(agora), fimDoDia(agora)];

  if (estado.quando === 'fim') {
    const diaSemana = agora.getDay(); // 0 = domingo, 6 = sábado
    const sabado = inicioDoDia(agora);
    if (diaSemana === 0) sabado.setDate(sabado.getDate() - 1);
    else sabado.setDate(sabado.getDate() + (6 - diaSemana));
    const domingo = fimDoDia(new Date(sabado.getFullYear(), sabado.getMonth(), sabado.getDate() + 1));
    return [sabado, domingo];
  }

  if (estado.quando === 'data' && estado.data) {
    const [a, m, d] = estado.data.split('-').map(Number);
    const dia = new Date(a, m - 1, d);
    return [inicioDoDia(dia), fimDoDia(dia)];
  }

  return [null, null];
}

// O texto da busca precisa aparecer no nome, local, cidade ou categoria (sem ligar a acentos)
function passaNaBusca(e) {
  const termo = normalizar(estado.busca);
  if (!termo) return true;
  const texto = normalizar([e.nome, e.local_nome, e.cidade, categoriaDe(e.categoria).nome, e.descricao].join(' '));
  return termo.split(/\s+/).every(palavra => texto.includes(palavra));
}

function filtrar() {
  const [ini, fim] = intervaloDatas();
  return eventos.filter(e =>
    (estado.categoria === 'todas' || e.categoria === estado.categoria) &&
    (estado.cidade === 'todas' || e.cidade === estado.cidade) &&
    (!ini || (e.fim >= ini && e.inicio <= fim)) &&
    passaNaBusca(e)
  );
}

/* ---------- 6. DESENHAR A TELA ---------- */

// Links do Google Drive viram um link direto da imagem (a foto tem de estar partilhada como
// "Qualquer pessoa com o link"). Outros links ficam iguais.
function urlImagem(link) {
  const texto = String(link || '').trim();
  const drive = texto.match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]{20,})/);
  return drive ? `https://lh3.googleusercontent.com/d/${drive[1]}` : texto;
}

// Capa: cor da categoria + ícone; se tiver imagem, ela fica por cima
function capa(e) {
  const cat = categoriaDe(e.categoria);
  const url = linkSeguro(urlImagem(e.imagem_url));
  const img = url
    ? `<img src="${esc(url)}" alt="" loading="lazy">`
    : '';
  return `<div class="capa" data-cat="${esc(e.categoria)}">${icone(cat.icone, 'capa-icone')}${img}</div>`;
}

function cartaoEvento(e) {
  const cat = categoriaDe(e.categoria);
  const dia = dataDoSelo(e);
  return `
    <button type="button" class="cartao" data-id="${esc(e.id)}" aria-label="${esc(e.nome)}">
      ${capa(e)}
      <span class="selo-data"><b>${dia.getDate()}</b><small>${semPonto(fmtMes.format(dia)).toUpperCase()}</small></span>
      <span class="cartao-info">
        <h3>${esc(e.nome)}</h3>
        <p>${esc(e.local_nome)} · ${esc(e.cidade)}</p>
        <p class="meta">${cat.nome} · ${esc(textoDataCurta(e))}</p>
      </span>
    </button>`;
}

function renderHero() {
  const trilho = document.getElementById('hero-trilho');
  const pontos = document.getElementById('hero-pontos');

  const slideMarca = `
    <div class="slide slide-marca">
      <div class="slide-conteudo">
        <span class="sobretitulo">Mais que eventos. Experiências.</span>
        <h1>Descobre<br>o que te move</h1>
        <p>Concertos, festas, cultura, gastronomia e desporto perto de ti — tudo num mapa.</p>
        <a href="#mapa" class="botao">Explorar no mapa ${icone('seta', 'icone-sm')}</a>
      </div>
    </div>`;

  // Destaques: os marcados com "sim" na planilha. Se ninguém marcou nenhum,
  // o site escolhe sozinho os 3 próximos eventos que têm foto (o carrossel nunca fica vazio).
  const marcados = eventos.filter(e => e.destaque).slice(0, 4);
  const automaticos = marcados.length ? [] : eventos.filter(e => linkSeguro(urlImagem(e.imagem_url))).slice(0, 3);
  const rotulo = marcados.length ? 'Em destaque' : 'A seguir';
  const destaques = [...marcados, ...automaticos].map(e => `
    <div class="slide">
      ${capa(e)}
      <div class="slide-conteudo">
        <span class="sobretitulo">${rotulo} · ${categoriaDe(e.categoria).nome}</span>
        <h2>${esc(e.nome)}</h2>
        <p>${esc(textoDataCurta(e))} · ${esc(e.local_nome)}, ${esc(e.cidade)}</p>
        <button type="button" class="botao" data-id="${esc(e.id)}">Ver evento ${icone('seta', 'icone-sm')}</button>
      </div>
    </div>`);

  const slides = [slideMarca, ...destaques];
  const html = slides.join('');
  if (trilho.dataset.html === html) return; // nada mudou: não mexe (evita "saltar" o carrossel)
  trilho.dataset.html = html;
  trilho.innerHTML = html;
  trilho.scrollLeft = 0;
  pontos.innerHTML = slides.length > 1
    ? slides.map((_, i) => `<span class="ponto ${i === 0 ? 'ativo' : ''}"></span>`).join('')
    : '';
}

// Bolinhas e passagem automática do carrossel do topo (liga só uma vez)
function iniciarHero() {
  const trilho = document.getElementById('hero-trilho');
  const pontos = document.getElementById('hero-pontos');
  const total = () => trilho.children.length;

  // atualiza as bolinhas quando o usuário desliza
  trilho.addEventListener('scroll', () => {
    const atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
    pontos.querySelectorAll('.ponto').forEach((p, i) => p.classList.toggle('ativo', i === atual));
  }, { passive: true });

  // passa sozinho a cada 6 segundos (para quando o usuário toca)
  const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduzirMovimento) return;
  let pausado = false;
  trilho.addEventListener('pointerdown', () => { pausado = true; });
  setInterval(() => {
    if (pausado || total() < 2 || document.hidden || document.body.dataset.vista !== 'inicio') return;
    const atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
    const proximo = (atual + 1) % total();
    trilho.scrollTo({ left: proximo * trilho.clientWidth, behavior: 'smooth' });
  }, 6000);
}

function renderCategorias() {
  const lista = CATEGORIAS; // sem o botão "Tudo": tocar de novo na categoria ativa volta a mostrar todos

  document.getElementById('categorias-inicio').innerHTML = lista.map(c => {
    const ativo = estado.categoria === c.id;
    return `<button type="button" class="cat ${ativo ? 'ativo' : ''}" data-categoria="${c.id}" aria-pressed="${ativo}">
      <span class="cat-icone">${icone(c.icone)}</span><span class="cat-nome">${c.nome}</span></button>`;
  }).join('');

}

/* Filtros do Mapa: só dois botões ("Tudo" e "Qualquer dia").
   Cada um abre uma lista na vertical: ao passar o rato (computador) ou ao tocar (telemóvel). */
function textoDataEscolhida() {
  const [a, m, d] = estado.data.split('-').map(Number);
  return fmtDiaCurto.format(new Date(a, m - 1, d));
}

function renderFiltrosMapa() {
  const marcado = ativo => `${ativo ? 'ativo' : ''}" role="menuitemradio" aria-checked="${ativo}`;

  // Menu 1: categorias
  const cat = estado.categoria === 'todas' ? { nome: 'Tudo', icone: 'tudo' } : categoriaDe(estado.categoria);
  const itensCategoria = [{ id: 'todas', nome: 'Tudo', icone: 'tudo' }, ...CATEGORIAS].map(c => `
    <button type="button" class="menu-item ${marcado(estado.categoria === c.id)}" data-categoria="${c.id}">
      ${icone(c.icone, 'icone-sm')}<span>${c.nome}</span>
    </button>`).join('');

  // Menu 2: quando + cidade
  const temData = estado.quando === 'data' && estado.data;
  const nomeQuando = temData ? textoDataEscolhida() : QUANDO.find(q => q.id === estado.quando)?.nome || 'Qualquer dia';
  const rotuloQuando = estado.cidade === 'todas' ? nomeQuando : `${nomeQuando} · ${estado.cidade}`;

  const itensQuando = QUANDO.map(q => `
    <button type="button" class="menu-item ${marcado(estado.quando === q.id)}" data-quando="${q.id}">
      <span>${q.nome}</span>
    </button>`).join('');
  const itemData = `
    <label class="menu-item menu-data ${temData ? 'ativo' : ''}">
      ${icone('calendario', 'icone-sm')}<span>${temData ? textoDataEscolhida() : 'Escolher data'}</span>
      <input type="date" class="input-data" value="${esc(estado.data)}" min="${hojeISO()}" aria-label="Escolher data">
    </label>`;

  const cidades = [...new Set(eventos.map(e => e.cidade).filter(Boolean))].sort();
  const itensCidade = ['todas', ...cidades].map(c => `
    <button type="button" class="menu-item ${marcado(estado.cidade === c)}" data-cidade-valor="${esc(c)}">
      ${icone('pino', 'icone-sm')}<span>${c === 'todas' ? 'Todas as cidades' : esc(c)}</span>
    </button>`).join('');

  const seta = '<svg class="icone icone-sm seta-menu" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  document.getElementById('filtros-mapa').innerHTML = `
    <div class="menu-filtro">
      <button type="button" class="menu-botao" data-abrir-menu aria-haspopup="true" aria-expanded="false">
        ${icone(cat.icone, 'icone-sm')}<span>${cat.nome}</span>${seta}
      </button>
      <div class="menu-lista"><div class="menu-caixa" role="menu" aria-label="Categoria">${itensCategoria}</div></div>
    </div>
    <div class="menu-filtro">
      <button type="button" class="menu-botao" data-abrir-menu aria-haspopup="true" aria-expanded="false">
        ${icone('calendario', 'icone-sm')}<span>${esc(rotuloQuando)}</span>${seta}
      </button>
      <div class="menu-lista"><div class="menu-caixa" role="menu" aria-label="Quando e onde">
        <span class="menu-titulo">Quando</span>${itensQuando}${itemData}
        <span class="menu-titulo">Cidade</span>${itensCidade}
      </div></div>
    </div>`;
}

function fecharMenus(excepto) {
  document.querySelectorAll('.menu-filtro.aberto').forEach(m => {
    if (m === excepto) return;
    m.classList.remove('aberto');
    m.querySelector('[data-abrir-menu]').setAttribute('aria-expanded', 'false');
  });
}

function htmlFiltrosData() {
  const chips = QUANDO.map(q => {
    const ativo = estado.quando === q.id;
    return `<button type="button" class="chip ${ativo ? 'ativo' : ''}" data-quando="${q.id}" aria-pressed="${ativo}">${q.nome}</button>`;
  }).join('');

  const temData = estado.quando === 'data' && estado.data;
  let rotulo = 'Escolher data';
  if (temData) {
    const [a, m, d] = estado.data.split('-').map(Number);
    rotulo = fmtDiaCurto.format(new Date(a, m - 1, d));
  }
  const chipData = `
    <label class="chip chip-data ${temData ? 'ativo' : ''}">
      ${icone('calendario', 'icone-sm')}<span>${rotulo}</span>
      <input type="date" class="input-data" value="${esc(estado.data)}" min="${hojeISO()}" aria-label="Escolher data">
    </label>`;

  const cidades = [...new Set(eventos.map(e => e.cidade).filter(Boolean))].sort();
  const selectCidade = `
    <select class="chip chip-select ${estado.cidade !== 'todas' ? 'ativo' : ''}" data-cidade aria-label="Cidade">
      <option value="todas">Todas as cidades</option>
      ${cidades.map(c => `<option value="${esc(c)}" ${estado.cidade === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
    </select>`;

  return chips + chipData + selectCidade;
}

function renderFiltrosData() {
  const html = htmlFiltrosData();
  document.getElementById('datas-inicio').innerHTML = html;
  renderFiltrosMapa();
}

function renderLista() {
  const lista = document.getElementById('lista-eventos');
  const contador = document.getElementById('contador');
  const nav = document.getElementById('carrossel-nav');
  nav.hidden = true;

  if (erroAoCarregar) {
    contador.textContent = '';
    lista.innerHTML = '<p class="vazio">Não foi possível carregar os eventos. Tenta recarregar a página.</p>';
    return;
  }

  contador.textContent = `(${filtrados.length})`;

  if (!filtrados.length) {
    const msg = estado.busca
      ? `Nenhum evento encontrado para “${esc(estado.busca)}”.`
      : 'Não encontrámos eventos com estes filtros.';
    lista.innerHTML = `
      <div class="vazio">
        <p>${msg}</p>
        <button type="button" class="botao botao-sec" data-limpar>Limpar filtros</button>
      </div>`;
    return;
  }

  // Carrossel: mostra só 5 eventos da página atual
  const totalPaginas = Math.ceil(filtrados.length / POR_PAGINA);
  pagina = Math.min(Math.max(pagina, 0), totalPaginas - 1);
  const inicio = pagina * POR_PAGINA;
  lista.innerHTML = filtrados.slice(inicio, inicio + POR_PAGINA).map(cartaoEvento).join('');
  lista.scrollLeft = 0; // no telemóvel, volta ao primeiro cartão da página

  if (totalPaginas > 1) {
    nav.hidden = false;
    document.getElementById('pagina-info').textContent = `${pagina + 1} / ${totalPaginas}`;
    nav.querySelector('[data-pagina="-1"]').disabled = pagina === 0;
    nav.querySelector('[data-pagina="1"]').disabled = pagina === totalPaginas - 1;
  }
}

// Setas do carrossel: anda uma página para trás (-1) ou para a frente (+1)
function mudarPagina(passo) {
  pagina += passo;
  renderLista();
  // se a lista ficou fora do ecrã, traz de volta ao título "Próximos eventos"
  const titulo = document.getElementById('contador').closest('.secao-titulo');
  if (titulo.getBoundingClientRect().top < 0) titulo.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- 7. MAPA (Leaflet) ---------- */
/* O Leaflet (~150 KB) só é baixado quando a pessoa abre o Mapa (ou passa o dedo/rato por cima do botão "Mapa").
   integrity = "impressão digital" do arquivo: se alguém alterar o Leaflet no servidor, o navegador recusa. */
const LEAFLET = {
  css: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  cssHash: 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H',
  js: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  jsHash: 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH',
  // Leaflet.markercluster: junta pinos próximos num círculo com o número de eventos
  grupoCss: 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css',
  grupoCssHash: 'sha384-pmjIAcz2bAn0xukfxADbZIb3t8oRT9Sv0rvO+BR5Csr6Dhqq+nZs59P0pPKQJkEV',
  grupoJs: 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js',
  grupoJsHash: 'sha384-eXVCORTRlv4FUUgS/xmOyr66XBVraen8ATNLMESp92FKXLAMiKkerixTiBvXriZr',
};
// Na app iOS o Leaflet vai dentro da app (scripts/app-copiar.js → www/vendor/leaflet/): o Mapa abre
// mesmo sem internet. São os mesmos ficheiros, por isso as "impressões digitais" (hash) continuam iguais.
if (NA_APP) {
  LEAFLET.css = 'vendor/leaflet/leaflet.css';
  LEAFLET.js = 'vendor/leaflet/leaflet.js';
  LEAFLET.grupoCss = 'vendor/leaflet/MarkerCluster.css';
  LEAFLET.grupoJs = 'vendor/leaflet/leaflet.markercluster.js';
}
let promessaLeaflet = null;

// Acrescenta um <link> de CSS ou um <script> à página e espera que carregue
function carregarArquivo(tipo, url, hash) {
  return new Promise((resolve, reject) => {
    const el = document.createElement(tipo === 'css' ? 'link' : 'script');
    if (tipo === 'css') Object.assign(el, { rel: 'stylesheet', href: url });
    else el.src = url;
    Object.assign(el, { integrity: hash, crossOrigin: 'anonymous' });
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('Não carregou: ' + url));
    document.head.appendChild(el);
  });
}

function carregarLeaflet() {
  if (window.L && L.markerClusterGroup) return Promise.resolve();
  if (promessaLeaflet) return promessaLeaflet; // já está a ser baixado
  promessaLeaflet = (async () => {
    // o CSS não bloqueia: se falhar (ex.: sem internet), o erro do JS logo abaixo já mostra o aviso no mapa
    carregarArquivo('css', LEAFLET.css, LEAFLET.cssHash).catch(erro => console.warn(erro));
    carregarArquivo('css', LEAFLET.grupoCss, LEAFLET.grupoCssHash).catch(erro => console.warn(erro));
    if (!window.L) await carregarArquivo('js', LEAFLET.js, LEAFLET.jsHash);
    // o agrupador só funciona depois do Leaflet; se falhar, o mapa abre na mesma, sem agrupar
    try { await carregarArquivo('js', LEAFLET.grupoJs, LEAFLET.grupoJsHash); }
    catch (erro) { console.warn(erro); }
  })().catch(erro => { promessaLeaflet = null; throw erro; });
  return promessaLeaflet;
}

async function abrirMapa() {
  const caixa = document.getElementById('mapa-leaflet');
  if (!window.L) caixa.dataset.estado = 'a-carregar';
  try {
    await carregarLeaflet();
    caixa.dataset.estado = '';
  } catch (erro) {
    console.error(erro);
    caixa.dataset.estado = 'erro';
    return;
  }
  if (document.body.dataset.vista !== 'mapa') return; // a pessoa já saiu do mapa
  iniciarMapa();
  requestAnimationFrame(ajustarMapa);
}

function iniciarMapa() {
  if (mapa || typeof L === 'undefined') return;

  // O mapa fica limitado a Portugal continental: não dá para afastar além do país nem arrastar para fora
  mapa = L.map('mapa-leaflet', {
    zoomControl: false,
    minZoom: 6,
    maxBounds: [[36.8, -9.7], [42.2, -6.0]],
    maxBoundsViscosity: 1.0,
  }).setView(CONFIG.CENTRO_PORTUGAL, CONFIG.ZOOM_INICIAL);
  L.control.zoom({ position: 'bottomright' }).addTo(mapa);
  const osm = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  if (CONFIG.CARTO_CHAVE) {
    // Mapa escuro "Dark Matter" da CARTO (exige manter a atribuição)
    L.tileLayer(`https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CONFIG.CARTO_CHAVE)}`, {
      maxZoom: 20,
      attribution: `${osm} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
    }).addTo(mapa);
  } else {
    // Sem chave da CARTO: mapa do OpenStreetMap com as cores invertidas pelo CSS (.mapa-escurecido)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'mapa-escurecido',
      attribution: osm,
    }).addTo(mapa);
  }

  // Pinos próximos viram um círculo com o número; ao dar zoom (ou tocar nele) eles separam-se
  camadaMarcadores = L.markerClusterGroup
    ? L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,         // eventos no mesmo sítio abrem em "leque"
        iconCreateFunction: grupo => {
          const n = grupo.getChildCount();
          const tamanho = n < 10 ? 40 : n < 50 ? 48 : 56;
          return L.divIcon({
            className: 'grupo-marcadores',
            html: `<span style="width:${tamanho}px;height:${tamanho}px">${n}</span>`,
            iconSize: [tamanho, tamanho],
          });
        },
      })
    : L.layerGroup();
  camadaMarcadores.addTo(mapa);
  desenharMarcadores();
}

function desenharMarcadores() {
  if (!mapa) return;
  camadaMarcadores.clearLayers();
  const novos = [];

  filtrados.forEach(e => {
    const cat = categoriaDe(e.categoria);
    const marcador = L.marker([e.lat, e.lng], {
      title: e.nome,
      icon: L.divIcon({
        className: 'marcador',
        html: `<span class="pino"><svg viewBox="0 0 24 24">${ICONES[cat.icone]}</svg></span>`,
        iconSize: [40, 40],
        iconAnchor: [20, 48], // a "ponta" da gota fica no local exato
      }),
    });
    marcador.on('click', () => abrirEvento(e.id));
    novos.push(marcador);
  });
  camadaMarcadores.addLayers ? camadaMarcadores.addLayers(novos) : novos.forEach(m => camadaMarcadores.addLayer(m));

  precisaAjustarMapa = true;
  if (document.body.dataset.vista === 'mapa') ajustarMapa();
}

// Dá zoom para mostrar todos os marcadores visíveis
function ajustarMapa() {
  if (!mapa) return;
  mapa.invalidateSize();

  if (eventoParaFocar) {
    const e = eventos.find(x => x.id === eventoParaFocar);
    eventoParaFocar = null;
    if (e) { mapa.setView([e.lat, e.lng], 17); precisaAjustarMapa = false; return; }
  }

  if (!precisaAjustarMapa) return;
  precisaAjustarMapa = false;

  if (filtrados.length) {
    const limites = L.latLngBounds(filtrados.map(e => [e.lat, e.lng]));
    // margens: em cima ficam os filtros, em baixo o menu (no computador ele flutua por cima do mapa)
    const baixo = window.matchMedia('(min-width: 1000px)').matches ? 120 : 50;
    mapa.fitBounds(limites, { paddingTopLeft: [40, 90], paddingBottomRight: [40, baixo], maxZoom: 14 });
  } else {
    mapa.setView(CONFIG.CENTRO_PORTUGAL, CONFIG.ZOOM_INICIAL);
  }
}

/* ---------- 8. DETALHE DO EVENTO ---------- */
const folha = document.getElementById('folha');
let idEventoAberto = ''; // evento que está no painel agora ('' = painel fechado)

// Páginas próprias dos eventos (criadas por scripts/gerar-paginas.js), para o link "Abrir página do evento".
// O ficheiro só é descarregado quando se abre o primeiro evento. Se falhar, o painel fica como sempre (sem o link).
let promessaPaginas = null;
function paginasDosEventos() {
  if (!promessaPaginas) {
    // na app iOS as páginas dos eventos não vão dentro da app: pede a lista ao site (para partilhar o link)
    if (NA_APP) return (promessaPaginas = paginasDoSiteNaApp());
    promessaPaginas = fetch('/eventos/paginas.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return promessaPaginas;
}

// Na app, a lista vem de www.nearme.pt pelo CapacitorHttp (pedido feito pelo iPhone, sem o bloqueio
// de CORS que um fetch normal teria). Se falhar (ex.: sem rede), tenta outra vez da próxima.
async function paginasDoSiteNaApp() {
  try {
    const http = window.Capacitor?.Plugins?.CapacitorHttp;
    if (!http) throw new Error('CapacitorHttp em falta');
    const r = await http.get({ url: 'https://www.nearme.pt/eventos/paginas.json', connectTimeout: 4000, readTimeout: 4000 });
    if (r.status !== 200) throw new Error('HTTP ' + r.status);
    const dados = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    return dados && typeof dados === 'object' ? dados : {};
  } catch (erro) {
    console.warn('Não consegui ler as páginas dos eventos:', erro);
    promessaPaginas = null;
    return {};
  }
}

// Página própria do evento em www.nearme.pt (se existir), senão o link #evento=... do site
async function linkParaPartilhar(e) {
  const paginas = await paginasDosEventos();
  const info = paginas && Object.prototype.hasOwnProperty.call(paginas, e.id) ? paginas[e.id] : null;
  if (info && info.nome === String(e.nome || '').trim() && typeof info.pagina === 'string' && /^[a-z0-9-]+$/.test(info.pagina)) {
    return `https://www.nearme.pt/eventos/${info.pagina}.html`;
  }
  return linkDoEvento(e.id);
}

// Põe o link no painel se este evento tiver página. O id E o nome têm de bater certo:
// os ids "linha-N" (linhas sem id na planilha) mudam quando alguém apaga uma linha.
async function mostrarLinkDaPagina(e) {
  if (NA_APP) return; // na app a página abriria fora da app; o link vai só na partilha
  const paginas = await paginasDosEventos();
  const info = paginas && Object.prototype.hasOwnProperty.call(paginas, e.id) ? paginas[e.id] : null;
  if (!info || info.nome !== String(e.nome || '').trim()) return;
  if (typeof info.pagina !== 'string' || !/^[a-z0-9-]+$/.test(info.pagina)) return;
  // a pessoa pode ter fechado o painel ou aberto outro evento enquanto o ficheiro chegava
  if (folha.hidden || idEventoAberto !== e.id) return;
  const acoes = folha.querySelector('.acoes');
  if (!acoes || acoes.querySelector('.link-pagina')) return;
  acoes.insertAdjacentHTML('beforeend',
    `<a class="botao botao-texto link-pagina" href="/eventos/${info.pagina}.html">${icone('seta')} Abrir página do evento</a>`);
}

// Endereço que vai para a área de transferência (se não houver endereço, usa o local + cidade)
function enderecoCompleto(e) {
  const endereco = String(e.endereco || '').trim();
  if (endereco) return endereco;
  return [e.local_nome, e.cidade].filter(Boolean).join(', ');
}

// Copia um texto (com plano B para navegadores antigos)
async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (_) {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(campo);
    campo.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    campo.remove();
    return ok;
  }
}

// Link direto de um evento, ex.: https://www.nearme.pt/#evento=ne-053
function linkDoEvento(id) {
  // na app o endereço é "capacitor://localhost", que ninguém consegue abrir: partilha o link do site
  const base = document.documentElement.classList.contains('app')
    ? 'https://www.nearme.pt/'
    : `${location.origin}${location.pathname}`;
  return `${base}#evento=${encodeURIComponent(id)}`;
}

// Lê o id do evento que está no endereço (#evento=...). Devolve '' se não houver.
function idDoHash() {
  const m = location.hash.match(/^#evento=(.+)$/);
  if (!m) return '';
  try { return decodeURIComponent(m[1]); } catch (_) { return ''; }
}

// Troca o endereço sem recarregar nem mexer na posição da página
function trocarHash(hash) {
  try { history.replaceState(null, '', hash || location.pathname); } catch (_) { /* navegador muito antigo */ }
}

// Aviso curto em baixo do ecrã (some sozinho)
function avisar(texto) {
  document.querySelector('.aviso-flutuante')?.remove();
  const el = document.createElement('div');
  el.className = 'aviso-flutuante';
  el.setAttribute('role', 'status');
  el.textContent = texto;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), NA_APP ? 1500 : 2600); // na app, mais curto
}

// Botão "Partilhar": no telemóvel abre o menu de partilha (WhatsApp, Instagram...); no computador copia o link
async function partilharEvento(id) {
  const e = eventos.find(x => x.id === String(id));
  if (!e) return;
  // Na app: folha de partilha do iPhone (@capacitor/share) com nome, data e link da página do evento
  const partilha = NA_APP && window.Capacitor?.Plugins?.Share;
  if (partilha) {
    const link = await linkParaPartilhar(e);
    try {
      await partilha.share({ title: e.nome, text: `${e.nome} · ${textoData(e)}`, url: link, dialogTitle: 'Partilhar evento' });
    } catch (erro) {
      if (/cancel/i.test(String(erro?.message || erro))) return; // a pessoa fechou a folha
      avisar((await copiarTexto(link)) ? 'Link copiado!' : 'Não foi possível copiar o link.');
    }
    return;
  }
  const url = linkDoEvento(e.id);
  if (navigator.share) {
    try {
      await navigator.share({ title: e.nome, text: `${e.nome} · ${e.local_nome}, ${e.cidade}`, url });
      return;
    } catch (erro) {
      if (erro.name === 'AbortError') return; // a pessoa fechou o menu
    }
  }
  avisar((await copiarTexto(url)) ? 'Link copiado!' : 'Não foi possível copiar o link.');
}

// Abre o evento pedido pelo link assim que os eventos estiverem carregados
function abrirEventoPendente(ultimaTentativa = false) {
  if (!eventoPendente) return;
  if (eventos.some(x => x.id === eventoPendente)) {
    const id = eventoPendente;
    eventoPendente = '';
    abrirEvento(id);
  } else if (ultimaTentativa) {
    // o evento do link já terminou ou foi retirado
    eventoPendente = '';
    trocarHash('#' + document.body.dataset.vista);
    if (!erroAoCarregar) avisar('Este evento já terminou ou foi retirado.');
  }
}

async function copiarEndereco(botao) {
  const ok = await copiarTexto(botao.dataset.copiar);
  const texto = botao.querySelector('span');
  botao.classList.toggle('copiado', ok);
  botao.querySelector('svg').innerHTML = ICONES[ok ? 'certo' : 'copiar'];
  texto.textContent = ok ? 'Copiado!' : 'Não deu';
  clearTimeout(botao._espera);
  botao._espera = setTimeout(() => {
    botao.classList.remove('copiado');
    botao.querySelector('svg').innerHTML = ICONES.copiar;
    texto.textContent = 'Copiar';
  }, 2000);
}

function abrirEvento(id) {
  const e = eventos.find(x => x.id === String(id));
  if (!e) return;
  const cat = categoriaDe(e.categoria);
  const link = linkSeguro(e.link_externo);
  const comoChegar = `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`;

  document.getElementById('folha-conteudo').innerHTML = `
    <div class="folha-capa">${capa(e)}</div>
    <div class="folha-corpo">
      <span class="tag">${icone(cat.icone, 'icone-sm')} ${cat.nome}</span>
      <h2 id="folha-titulo">${esc(e.nome)}</h2>
      <ul class="detalhes">
        <li>${icone('calendario')}<span>${esc(textoData(e))}</span></li>
        <li>${icone('pino')}<span class="detalhe-texto">${esc(e.local_nome)}<br><small>${esc(e.endereco)}</small></span>
          <button type="button" class="botao-copiar" data-copiar="${esc(enderecoCompleto(e))}" aria-label="Copiar endereço">
            ${icone('copiar', 'icone-sm')}<span>Copiar</span>
          </button></li>
        <li>${icone('euro')}<span>${esc(e.preco || 'Preço a confirmar')}</span></li>
      </ul>
      ${e.descricao ? `<p class="descricao">${esc(e.descricao)}</p>` : ''}
      <div class="acoes">
        <a class="botao" href="${comoChegar}" target="_blank" rel="noopener" data-como-chegar="${e.lat},${e.lng}">${icone('navegar')} Como chegar</a>
        ${link ? `<a class="botao botao-sec" href="${esc(link)}" target="_blank" rel="noopener">${icone('externo')} Bilhetes / mais info</a>` : ''}
        ${NA_APP ? botaoGuardar(e.id) + botaoLembrete(e) : ''}
        <button type="button" class="botao botao-texto" data-ver-mapa="${esc(e.id)}">${icone('mapa')} Ver no mapa</button>
        <button type="button" class="botao botao-texto" data-partilhar="${esc(e.id)}">${icone('partilhar')} Partilhar</button>
      </div>
    </div>`;

  // o endereço passa a ser o link direto deste evento (dá para copiar da barra e partilhar)
  if (!idDoHash()) hashAntesDoEvento = location.hash;
  if (idDoHash() !== e.id) trocarHash('#evento=' + encodeURIComponent(e.id));

  folha.hidden = false;
  document.body.classList.add('sem-scroll');
  folha.querySelector('.folha-fechar').focus();
  idEventoAberto = e.id;
  mostrarLinkDaPagina(e);
}

// reporHash = false quando o endereço já mudou por outra via (ex.: botão "voltar" do navegador)
function fecharEvento(reporHash = true) {
  idEventoAberto = '';
  folha.hidden = true;
  document.body.classList.remove('sem-scroll');
  if (reporHash && idDoHash()) trocarHash(hashAntesDoEvento || '#' + document.body.dataset.vista);
}

/* ---------- 8b. GUARDADOS (só na app) ---------- */
// Os eventos que a pessoa guarda ficam só no telemóvel (localStorage): uma lista com os ids.
const CHAVE_GUARDADOS = 'nearme-guardados-v1';

function lerGuardados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_GUARDADOS));
    return Array.isArray(lista) ? lista.map(String) : [];
  } catch (_) { return []; }
}

function gravarGuardados(lista) {
  try { localStorage.setItem(CHAVE_GUARDADOS, JSON.stringify(lista)); return true; }
  catch (_) { return false; }
}

function botaoGuardar(id) {
  const guardado = lerGuardados().includes(id);
  return `<button type="button" class="botao botao-sec botao-guardar${guardado ? ' guardado' : ''}" data-guardar="${esc(id)}" aria-pressed="${guardado}">
          ${icone('guardar')}<span>${guardado ? 'Guardado' : 'Guardar'}</span>
        </button>`;
}

// Botão "Guardar" do detalhe do evento: guarda ou tira dos guardados
function alternarGuardado(botao) {
  const id = botao.dataset.guardar;
  const lista = lerGuardados();
  const estava = lista.includes(id);
  if (!gravarGuardados(estava ? lista.filter(x => x !== id) : [...lista, id])) {
    avisar('Não foi possível guardar o evento.');
    return;
  }
  botao.classList.toggle('guardado', !estava);
  botao.setAttribute('aria-pressed', String(!estava));
  botao.querySelector('span').textContent = estava ? 'Guardar' : 'Guardado';
  renderGuardados();
  avisar(estava ? 'Removido dos guardados.' : 'Evento guardado.');
}

// Aba "Guardados": a lista e o número laranja em cima do ícone.
// Só conta os eventos que ainda estão na lista (os que já terminaram desaparecem sozinhos).
function renderGuardados() {
  if (!NA_APP) return;
  const ids = lerGuardados();
  const lista = eventos.filter(e => ids.includes(e.id));
  const total = lista.length;

  const numero = document.getElementById('numero-guardados');
  numero.textContent = total > 99 ? '99+' : String(total);
  numero.closest('a').setAttribute('aria-label', `Guardados (${total})`);
  document.getElementById('contador-guardados').textContent = total ? `(${total})` : '';

  document.getElementById('lista-guardados').innerHTML = total
    ? lista.map(cartaoEvento).join('')
    : `<div class="vazio">
        <p>Ainda não guardaste nenhum evento.</p>
        <p>Abre um evento e toca em “Guardar” para o encontrares aqui.</p>
        <a href="#inicio" class="botao botao-sec">Explorar eventos</a>
      </div>`;
  window.RodaApp?.marcarEstados(); // botão "Guardar" dos painéis do Início (js/roda-app.js)
}

/* ---------- 8c. FUNÇÕES DO IPHONE (só na app) ---------- */

// Como chegar: abre o Apple Maps. Se a app não sair para o Maps em 1,5 s, abre o Google Maps no navegador.
function abrirComoChegar(link) {
  const [lat, lng] = link.dataset.comoChegar.split(',').map(Number);
  if (!isFinite(lat) || !isFinite(lng)) { window.open(link.href, '_blank'); return; }
  let saiu = false;
  const aoEsconder = () => { if (document.hidden) saiu = true; };
  document.addEventListener('visibilitychange', aoEsconder);
  location.href = `maps://?daddr=${lat},${lng}`;
  setTimeout(() => {
    document.removeEventListener('visibilitychange', aoEsconder);
    if (!saiu && !document.hidden) window.open(link.href, '_blank');
  }, 1500);
}

// Lembretes: notificação local 2 horas antes do início (@capacitor/local-notifications).
// Ficam guardados no telemóvel: { idDoEvento: { nid: número da notificação, em: quando toca } }
const CHAVE_LEMBRETES = 'nearme-lembretes-v1';
const DUAS_HORAS = 2 * 36e5;

function lerLembretes() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE_LEMBRETES));
    return l && typeof l === 'object' && !Array.isArray(l) ? l : {};
  } catch (_) { return {}; }
}
function gravarLembretes(l) {
  try { localStorage.setItem(CHAVE_LEMBRETES, JSON.stringify(l)); } catch (_) { /* sem espaço */ }
}
function lembreteAtivo(id) { const l = lerLembretes()[id]; return !!l && l.em > Date.now(); }

// número fixo para cada evento (o iPhone identifica as notificações por um número)
function idNotificacao(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.codePointAt(0)) | 0;
  return (Math.abs(h) % 2000000000) + 1;
}

function botaoLembrete(e) {
  const ativo = lembreteAtivo(e.id);
  return `<button type="button" class="botao botao-sec botao-lembrete${ativo ? ' ativo' : ''}" data-lembrete="${esc(e.id)}" aria-pressed="${ativo}">
          ${icone('sino')}<span>${ativo ? 'Lembrete ativo' : 'Lembrar-me'}</span>
        </button>`;
}

async function alternarLembrete(botao) {
  const notif = window.Capacitor?.Plugins?.LocalNotifications;
  const e = eventos.find(x => x.id === botao.dataset.lembrete);
  if (!notif || !e) return;
  const marcar = ativo => {
    botao.classList.toggle('ativo', ativo);
    botao.setAttribute('aria-pressed', String(ativo));
    botao.querySelector('span').textContent = ativo ? 'Lembrete ativo' : 'Lembrar-me';
  };
  const lista = lerLembretes();
  try {
    if (lembreteAtivo(e.id)) {
      await notif.cancel({ notifications: [{ id: lista[e.id].nid }] });
      delete lista[e.id];
      gravarLembretes(lista);
      marcar(false);
      avisar('Lembrete cancelado.');
      return;
    }
    const quando = new Date(e.inicio.getTime() - DUAS_HORAS);
    if (quando <= new Date()) {
      avisar(e.inicio > new Date() ? 'Faltam menos de 2 horas.' : 'Este evento já começou.');
      return;
    }
    // só agora (quando a pessoa toca no botão) é que se pede autorização
    let permissao = await notif.checkPermissions();
    if (permissao.display !== 'granted' && permissao.display !== 'denied') permissao = await notif.requestPermissions();
    if (permissao.display !== 'granted') { avisar('Ativa as notificações nas Definições.'); return; }
    const nid = idNotificacao(e.id);
    await notif.schedule({ notifications: [{
      id: nid,
      title: `Daqui a 2 horas: ${e.nome}`,
      body: `Começa às ${fmtHora.format(e.inicio)} · ${[e.local_nome, e.cidade].filter(Boolean).join(', ')}`,
      schedule: { at: quando, allowWhileIdle: true },
      extra: { evento: e.id },
    }] });
    lista[e.id] = { nid, em: quando.getTime() };
    gravarLembretes(lista);
    marcar(true);
    avisar('Vamos lembrar-te 2 horas antes.');
  } catch (erro) {
    console.warn('Lembrete:', erro);
    avisar('Não foi possível criar o lembrete.');
  }
}

// Aviso discreto quando a app está sem rede e mostra a lista guardada
function mostrarSemLigacao() {
  const sem = NA_APP && veioDaReserva && !!CONFIG.PLANILHA_CSV_URL && eventos.length > 0;
  document.body.classList.toggle('sem-ligacao', sem);
  const el = document.getElementById('aviso-sem-ligacao');
  if (el) el.hidden = !sem;
}

// Voltou a rede: vai buscar a lista nova da planilha
async function aoVoltarARede() {
  if (!veioDaReserva) return;
  await carregarEventos();
  renderHero();
  atualizar();
  mostrarSemLigacao();
}

/* Prepara a página para a app (só corre dentro da app; o site fica como está):
   - barra de abas com Início, Mapa e Guardados (como no protótipo);
   - o Início é o carrossel giratório (js/roda-app.js, protótipo v6.1);
   - os formulários de Novidades e Divulgar passam para uma folha que sobe de baixo
     (abre-se no último painel do carrossel ou com os links #novidades / #divulgar);
   - na Política de Privacidade, explica o que muda na app (sem Google Analytics). */
function prepararApp() {
  const nav = document.querySelector('.nav-baixo');
  nav.querySelectorAll('[data-vista="novidades"], [data-vista="divulgar"]').forEach(a => a.remove());
  nav.insertAdjacentHTML('beforeend', `
    <a href="#guardados" data-vista="guardados">
      ${icone('guardar')}<span class="numero-aba" id="numero-guardados" aria-hidden="true">0</span>
      <span>Guardados</span>
    </a>`);
  // cada ícone fica dentro de uma "pílula" (fica laranja na aba ativa)
  nav.querySelectorAll('a').forEach(a => {
    const pilula = document.createElement('span');
    pilula.className = 'aba-icone';
    a.querySelector('svg').before(pilula);
    pilula.append(...a.querySelectorAll('svg, .numero-aba'));
  });

  document.getElementById('vista-mapa').insertAdjacentHTML('afterend', `
    <section id="vista-guardados" class="vista" aria-label="Eventos guardados">
      <div class="secao-titulo"><h2>Guardados <span class="contador" id="contador-guardados"></span></h2></div>
      <div class="lista-guardados" id="lista-guardados"></div>
      <p class="rodape-app"><a href="#privacidade">Política de Privacidade</a> · <a href="mailto:nearmept01@gmail.com">Contacto</a></p>
    </section>`);

  // Folha dos formulários de leads. Os formulários são os mesmos do site (mudam só de sítio):
  // todos os campos, o consentimento e o envio para o Apps Script continuam iguais.
  document.body.insertAdjacentHTML('beforeend', `
    <div class="leads-fundo" id="leads-fundo" data-fechar-leads></div>
    <section class="leads-folha" id="leads-folha" role="dialog" aria-modal="true" aria-label="Novidades e divulgação" aria-hidden="true">
      <button type="button" class="leads-puxar" data-fechar-leads aria-label="Fechar"></button>
      <div class="leads-seg" role="tablist">
        <button type="button" role="tab" data-leads="novidades">Novidades</button>
        <button type="button" role="tab" data-leads="divulgar">Divulgar evento</button>
      </div>
    </section>`);
  const folhaLeads = document.getElementById('leads-folha');
  ['novidades', 'divulgar'].forEach(nome => {
    const painel = document.querySelector(`#vista-${nome} .painel-form`);
    painel.id = 'app-' + nome;
    folhaLeads.append(painel);
  });

  document.body.insertAdjacentHTML('beforeend',
    '<div class="aviso-sem-ligacao" id="aviso-sem-ligacao" role="status" hidden>Sem ligação: a mostrar eventos guardados</div>');

  // tocar na notificação do lembrete abre o evento
  window.Capacitor?.Plugins?.LocalNotifications?.addListener('localNotificationActionPerformed', acao => {
    const id = acao?.notification?.extra?.evento;
    if (!id) return;
    eventoPendente = String(id);
    abrirEventoPendente();
  });

  const titulo = [...document.querySelectorAll('#vista-privacidade h2')].find(h => h.textContent.includes('Cookies'));
  titulo?.insertAdjacentHTML('afterend',
    '<p><strong>Na app.</strong> A app do Nearme não usa o Google Analytics nem cookies de estatística, não tem contas e não te segue entre apps. Os eventos que guardas e os lembretes ficam só no teu telemóvel: não os recebemos. Política completa da app em <strong>www.nearme.pt/privacidade.html</strong>.</p>');
}

// Abre a folha dos formulários (só na app) no separador pedido: 'novidades' ou 'divulgar'
function abrirLeads(nome) {
  const folhaLeads = document.getElementById('leads-folha');
  if (!folhaLeads) return;
  folhaLeads.querySelectorAll('[data-leads]').forEach(b => {
    const on = b.dataset.leads === nome;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
  folhaLeads.querySelectorAll('.painel-form').forEach(p => { p.hidden = p.id !== 'app-' + nome; });
  folhaLeads.scrollTop = 0;
  folhaLeads.classList.add('on');
  folhaLeads.setAttribute('aria-hidden', 'false');
  document.getElementById('leads-fundo').classList.add('on');
}

function fecharLeads() {
  const folhaLeads = document.getElementById('leads-folha');
  if (!folhaLeads?.classList.contains('on')) return;
  document.activeElement?.blur(); // esconde o teclado do iPhone
  folhaLeads.classList.remove('on');
  folhaLeads.setAttribute('aria-hidden', 'true');
  document.getElementById('leads-fundo').classList.remove('on');
}

/* ---------- 9. NAVEGAÇÃO ENTRE "PÁGINAS" (#inicio, #mapa…) ---------- */
const VISTAS = ['inicio', 'mapa', 'novidades', 'divulgar', 'privacidade', ...(NA_APP ? ['guardados'] : [])];

function mostrarVista() {
  // Link direto de um evento (#evento=...): fica na vista atual e abre o evento por cima
  const idEvento = idDoHash();
  if (idEvento) {
    const atual = document.body.dataset.vista;
    hashAntesDoEvento = '#' + atual;
    document.querySelector(`.nav-baixo a[data-vista="${atual}"]`)?.classList.add('ativo');
    if (atual === 'mapa') abrirMapa();
    eventoPendente = idEvento;
    abrirEventoPendente();
    return;
  }
  if (!folha.hidden) fecharEvento(false); // o endereço mudou com um evento aberto: fecha-o
  if (NA_APP) fecharLeads();

  const pedida = location.hash.slice(1);
  let vista = VISTAS.includes(pedida) ? pedida : 'inicio';
  // na app, Novidades e Divulgar abrem numa folha por cima do Início
  let formulario = '';
  if (NA_APP && (vista === 'novidades' || vista === 'divulgar')) {
    formulario = vista;
    vista = 'inicio';
    trocarHash('#inicio'); // assim, tocar outra vez no mesmo link volta a abrir a folha
  }

  document.querySelectorAll('.vista').forEach(s => s.classList.toggle('ativa', s.id === 'vista-' + vista));
  document.querySelectorAll('.nav-baixo a').forEach(a => {
    const ativo = a.dataset.vista === vista;
    a.classList.toggle('ativo', ativo);
    if (ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.dataset.vista = vista;
  window.scrollTo(0, 0);
  if (formulario) abrirLeads(formulario);

  if (vista === 'mapa') abrirMapa();
  if (vista === 'guardados') renderGuardados();
}

/* ---------- 10. ATUALIZAR TUDO QUANDO UM FILTRO MUDA ---------- */
function atualizar() {
  filtrados = filtrar();
  pagina = 0; // filtro novo -> carrossel volta ao início
  renderCategorias();
  renderFiltrosData();
  renderLista();
  desenharMarcadores();
  renderGuardados();
  window.RodaApp?.atualizar(); // carrossel do Início da app (js/roda-app.js)
}

/* ---------- 11. FORMULÁRIOS (leads) ---------- */
async function enviarFormulario(ev) {
  ev.preventDefault();
  const form = ev.currentTarget;
  const msg = form.querySelector('.form-msg');
  const botao = form.querySelector('button[type="submit"]');

  // validação simples dos campos obrigatórios
  if (!form.checkValidity()) {
    const invalido = form.querySelector(':invalid');
    const faltaAceitar = invalido?.name === 'consentimento';
    mostrarMensagem(msg, faltaAceitar ? 'Marca a caixa a aceitar a Política de Privacidade.' : 'Verifica os campos obrigatórios.', 'erro');
    invalido?.focus();
    return;
  }

  const dados = Object.fromEntries(new FormData(form));
  if (dados._gotcha) return; // robô de spam preencheu o campo escondido
  delete dados._gotcha;
  dados.data_cadastro = new Date().toISOString();

  if (!CONFIG.LEADS_URL) {
    console.info('Lead recebido (modo de teste):', dados);
    mostrarMensagem(msg, 'Modo de teste: os dados aparecem na consola.', 'aviso');
    form.reset();
    return;
  }

  botao.disabled = true;
  botao.textContent = 'A enviar…';
  const resultado = await enviarLead(dados);
  botao.disabled = false;
  botao.textContent = botao.dataset.texto;

  if (resultado === 'ok') {
    form.reset();
    mostrarMensagem(msg, form.dataset.sucesso, 'ok');
  } else if (resultado === 'email') {
    // O Google recusou o e-mail: não guardamos para reenviar, a pessoa corrige e envia de novo
    mostrarMensagem(msg, 'Este e-mail não parece válido. Verifica-o e tenta de novo.', 'erro');
    form.querySelector('[name="email"]')?.focus();
  } else if (resultado === 'limite') {
    mostrarMensagem(msg, 'Já recebemos vários pedidos com este e-mail. Tenta de novo daqui a uma hora.', 'erro');
  } else {
    // Não chegou: guarda no navegador e tenta de novo sozinho (ao voltar a internet ou na próxima visita)
    guardarLeadPendente(dados);
    mostrarMensagem(msg, 'Não conseguimos enviar agora. Guardámos os teus dados e tentamos de novo automaticamente.', 'aviso');
    form.reset();
  }
}

/* Envia um lead para o Google Apps Script (grava uma linha na planilha privada "Nearme — Leads").
   Devolve 'ok' só quando o Google confirma que gravou; 'email' ou 'limite' quando o Google recusou
   o lead de propósito (não adianta reenviar); em qualquer outro caso devolve 'falhou'. */
async function enviarLead(dados) {
  if (!navigator.onLine) return 'falhou';              // sem internet: nem tenta
  const controlo = new AbortController();
  const limite = setTimeout(() => controlo.abort(), 15000); // desiste ao fim de 15 segundos
  try {
    // Pedido "normal" (sem no-cors): assim conseguimos ver se o Google respondeu com erro.
    const resposta = await fetch(CONFIG.LEADS_URL, {
      method: 'POST',
      body: new URLSearchParams(dados),
      signal: controlo.signal,
    });
    if (!resposta.ok) return 'falhou';                  // ex.: 404 ou 500 = não gravou
    // O nosso Apps Script responde {"ok":true} depois de gravar a linha.
    // {"ok":false,"erro":"email"|"limite"} = recusado de propósito; {"ok":false} sozinho = falha do Google.
    // (Se um dia a resposta deixar de ser JSON, confiamos no "200 OK".)
    try {
      const corpo = await resposta.json();
      if (corpo && corpo.ok === false) {
        return corpo.erro === 'email' || corpo.erro === 'limite' ? corpo.erro : 'falhou';
      }
    } catch (_) { /* resposta sem JSON: fica valendo o 200 OK */ }
    return 'ok';
  } catch (erro) {
    // Demorou demais, a ligação caiu ou o Google não respondeu: NÃO temos confirmação.
    // Conta como "falhou": o lead fica guardado no navegador e é reenviado sozinho.
    // (Na pior das hipóteses fica uma linha repetida na planilha — melhor do que perder o contacto.)
    console.warn('Lead sem confirmação do Google; fica guardado para reenviar:', erro);
    return 'falhou';
  } finally {
    clearTimeout(limite);
  }
}

/* Leads que não chegaram ficam guardados aqui até conseguirmos enviar */
const CHAVE_LEADS = 'nearme-leads-pendentes';

function lerLeadsPendentes() {
  try { return JSON.parse(localStorage.getItem(CHAVE_LEADS)) || []; } catch (_) { return []; }
}
function gravarLeadsPendentes(lista) {
  try {
    if (lista.length) localStorage.setItem(CHAVE_LEADS, JSON.stringify(lista));
    else localStorage.removeItem(CHAVE_LEADS);
  } catch (_) { /* modo privado: não dá para guardar */ }
}
function guardarLeadPendente(dados) {
  gravarLeadsPendentes([...lerLeadsPendentes(), dados].slice(-20)); // no máximo 20
}

let enviandoPendentes = false;
async function reenviarLeadsPendentes() {
  if (enviandoPendentes || !CONFIG.LEADS_URL) return;
  const pendentes = lerLeadsPendentes();
  if (!pendentes.length) return;
  enviandoPendentes = true;
  const ficam = [];
  for (const lead of pendentes) {
    // só fica na lista o que falhou por erro de ligação; os recusados ('email'/'limite') saem
    if ((await enviarLead(lead)) === 'falhou') ficam.push(lead);
  }
  gravarLeadsPendentes(ficam);
  enviandoPendentes = false;
}

function mostrarMensagem(el, texto, tipo) {
  el.textContent = texto;
  el.className = 'form-msg ' + tipo;
}

/* ---------- 12. CLIQUES E EVENTOS ---------- */
document.addEventListener('click', ev => {
  // Menus do Mapa: tocar no botão abre/fecha; tocar fora fecha
  const menu = ev.target.closest('.menu-filtro');
  fecharMenus(menu);
  const botaoMenu = ev.target.closest('[data-abrir-menu]');
  if (botaoMenu) {
    const abrir = !menu.classList.contains('aberto');
    menu.classList.toggle('aberto', abrir);
    botaoMenu.setAttribute('aria-expanded', String(abrir));
    return;
  }

  // Funções do iPhone (só na app): Como chegar no Apple Maps e lembrete
  const chegar = ev.target.closest('[data-como-chegar]');
  if (chegar && NA_APP) { ev.preventDefault(); abrirComoChegar(chegar); return; }
  const lembrete = ev.target.closest('[data-lembrete]');
  if (lembrete && NA_APP) { alternarLembrete(lembrete); return; }

  // Folha dos formulários (só na app): trocar de separador ou fechar
  const separador = ev.target.closest('[data-leads]');
  if (separador) { abrirLeads(separador.dataset.leads); return; }
  if (ev.target.closest('[data-fechar-leads]')) { fecharLeads(); return; }

  const alvo = ev.target.closest('[data-guardar], [data-copiar], [data-partilhar], [data-id], [data-categoria], [data-quando], [data-cidade-valor], [data-limpar], [data-fechar], [data-ver-mapa], [data-pagina], .input-data');
  if (!alvo) return;

  if (alvo.dataset.pagina) { mudarPagina(Number(alvo.dataset.pagina)); return; }
  if (alvo.dataset.cidadeValor) { estado.cidade = alvo.dataset.cidadeValor; atualizar(); return; }

  if (alvo.matches('.input-data')) {
    try { alvo.showPicker(); } catch (_) { /* navegadores antigos abrem sozinhos */ }
    return;
  }
  if (alvo.hasAttribute('data-fechar')) { fecharEvento(); return; }
  if (alvo.dataset.guardar) { alternarGuardado(alvo); return; }
  if (alvo.hasAttribute('data-copiar')) { copiarEndereco(alvo); return; }
  if (alvo.dataset.partilhar) { partilharEvento(alvo.dataset.partilhar); return; }

  if (alvo.dataset.verMapa) {
    eventoParaFocar = alvo.dataset.verMapa;
    fecharEvento();
    if (location.hash === '#mapa') mostrarVista(); else location.hash = 'mapa';
    return;
  }
  if (alvo.dataset.id) { abrirEvento(alvo.dataset.id); return; }

  if (alvo.dataset.categoria) {
    const escolhida = alvo.dataset.categoria;
    // no menu do Mapa escolhe direto; nos ícones do Início, tocar de novo na ativa volta para "Tudo"
    estado.categoria = (estado.categoria === escolhida && !alvo.closest('.menu-filtro')) ? 'todas' : escolhida;
    atualizar();
    return;
  }
  if (alvo.dataset.quando) {
    estado.quando = alvo.dataset.quando;
    estado.data = '';
    atualizar();
    return;
  }
  if (alvo.hasAttribute('data-limpar')) {
    estado = { ...ESTADO_INICIAL };
    document.getElementById('busca').value = '';
    atualizar();
  }
});

/* Barra de busca: filtra enquanto a pessoa escreve */
const campoBusca = document.getElementById('busca');
if (window.matchMedia('(max-width: 480px)').matches) campoBusca.placeholder = NA_APP ? 'Pesquisar' : 'Procurar'; // texto curto no telemóvel
let esperaBusca = null;
campoBusca.addEventListener('input', () => {
  clearTimeout(esperaBusca);
  esperaBusca = setTimeout(() => {   // espera 200 ms para não refazer a lista a cada letra
    estado.busca = campoBusca.value.trim();
    atualizar();
    // se estiver em "Novidades" ou "Divulgar", volta ao início para ver os resultados
    if (estado.busca && !['inicio', 'mapa'].includes(document.body.dataset.vista)) location.hash = 'inicio';
  }, 200);
});
// Enter: esconde o teclado do telemóvel e leva até a lista de eventos
document.getElementById('form-busca').addEventListener('submit', ev => {
  ev.preventDefault();
  campoBusca.blur();
  if (document.body.dataset.vista === 'inicio') {
    document.getElementById('contador').closest('.secao-titulo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

document.addEventListener('change', ev => {
  const alvo = ev.target;
  if (alvo.matches('.input-data')) {
    estado.data = alvo.value;
    estado.quando = alvo.value ? 'data' : 'todos';
    atualizar();
  } else if (alvo.matches('[data-cidade]')) {
    estado.cidade = alvo.value;
    atualizar();
  }
});

document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && !folha.hidden) fecharEvento();
  if (ev.key === 'Escape' && NA_APP) fecharLeads();
  if (ev.key === 'Escape') fecharMenus();
});

window.addEventListener('hashchange', mostrarVista);

// Imagem que não carrega: o logo vira texto e a foto do evento some (fica a cor da categoria).
// Fica aqui, e não em onerror="..." no HTML, porque a política de segurança (CSP) bloqueia código no HTML.
document.addEventListener('error', ev => {
  const img = ev.target;
  if (!(img instanceof HTMLImageElement)) return;
  if (img.classList.contains('logo-img')) img.closest('.logo')?.classList.add('sem-imagem');
  else if (img.closest('.capa')) img.remove();
}, true);

/* ---------- 13. INÍCIO ---------- */
async function iniciar() {
  if (NA_APP) prepararApp();
  document.getElementById('ano').textContent = new Date().getFullYear();

  // o logo pode ter falhado antes deste script carregar
  const logo = document.querySelector('.logo-img');
  if (logo && logo.complete && logo.naturalWidth === 0) logo.closest('.logo').classList.add('sem-imagem');

  document.querySelectorAll('form[data-lead]').forEach(form => {
    const botao = form.querySelector('button[type="submit"]');
    botao.dataset.texto = botao.textContent;
    form.addEventListener('submit', enviarFormulario);
  });

  iniciarHero();
  mostrarVista();
  // categorias e filtros não dependem dos eventos: aparecem já
  renderCategorias();
  renderFiltrosData();

  // 1) mostra já a cópia guardada da última visita (se houver)...
  const copia = lerCache();
  if (copia) {
    eventos = prepararEventos(copia);
    renderHero();
    atualizar();
    abrirEventoPendente();
  }
  // 2) ...e depois troca pela versão nova da planilha, sem perder a página do carrossel nem a busca
  const paginaAntes = pagina;
  await carregarEventos();
  renderHero();
  atualizar();
  if (copia) { pagina = paginaAntes; renderLista(); }
  abrirEventoPendente(true);
  if (NA_APP) {
    mostrarSemLigacao();
    window.addEventListener('online', aoVoltarARede);
  }

  // leads que ficaram por enviar numa visita anterior
  reenviarLeadsPendentes();
  window.addEventListener('online', reenviarLeadsPendentes);
}

// Começa a baixar o mapa assim que a pessoa aponta/toca num link para o Mapa (abre mais rápido)
['pointerover', 'touchstart', 'focusin'].forEach(tipo => {
  document.addEventListener(tipo, ev => {
    if (ev.target.closest?.('a[href="#mapa"]')) carregarLeaflet().catch(() => {});
  }, { passive: true });
});

iniciar();
