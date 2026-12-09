/* =========================================================
   Nearme — página de erro 404 (404.html)
   Arquivo: js/erro-404.js

   Mostra até 3 eventos que ainda não acabaram, com link para a página de cada um.
     - Eventos: data/eventos.json (o mesmo arquivo de reserva que o js/app.js usa)
     - Páginas: eventos/paginas.json (criado pelo scripts/gerar-paginas.js, o mesmo que o js/app.js usa
       para o link "Abrir página do evento"). Assim só aparecem eventos cuja página existe mesmo.
       Se o paginas.json falhar, o link é montado com a mesma regra do gerador: <slug>-<data>.html
   Se algo falhar, a lista fica escondida e a página continua a mostrar o título e o botão de voltar.

   As datas da planilha estão na hora de Portugal ("2026-11-14 21:00", sem fuso).
   Tal como no scripts/gerar-paginas.js, guardamos esses números como se fossem UTC só para formatar
   o texto e calculamos à parte o desvio de Lisboa (+00:00 no inverno, +01:00 no verão)
   para saber se o evento já acabou, qualquer que seja o fuso do telemóvel de quem visita.
   ========================================================= */
'use strict';

(function () {
  const FUSO = 'Europe/Lisbon';
  const MAXIMO = 3;

  const ICONES = {
    calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pino: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  };

  /* ---------- Funções de apoio (iguais às do js/app.js e do scripts/gerar-paginas.js) ---------- */

  // Evita que textos do JSON quebrem o HTML (segurança básica)
  function esc(texto) {
    return String(texto ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function sem(texto) { return String(texto ?? '').trim(); }

  // "Pura Loucura!" -> "pura-loucura"
  function criarSlug(texto) {
    return sem(texto)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/g, '');
  }

  // "2026-11-14 21:00" ou "14/11/2026 21:00" -> data "falsa" em UTC com os números de Lisboa
  function lerData(texto) {
    const t = sem(texto);
    let m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
    m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)));
    return null;
  }

  // Desvio de Lisboa naquele dia, em minutos (0 ou 60). Navegador antigo sem suporte: 0 (hora de inverno)
  function desvioLisboa(dataFalsaUTC) {
    try {
      const nome = new Intl.DateTimeFormat('en-US', { timeZone: FUSO, timeZoneName: 'longOffset' })
        .formatToParts(dataFalsaUTC).find(p => p.type === 'timeZoneName').value;   // "GMT" ou "GMT+01:00"
      const m = nome.match(/([+-])(\d{2}):(\d{2})/);
      return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
    } catch (_) { return 0; }
  }

  // Momento real (para comparar com "agora")
  function momentoReal(d) { return new Date(d.getTime() - desvioLisboa(d) * 60000); }

  // Fim do evento; sem data_fim (ou com data_fim antes do início), 3 horas de duração (mesma regra do site)
  function fimDoEvento(e, ini) {
    const fim = lerData(e.data_fim);
    if (!fim || fim < ini) return new Date(ini.getTime() + 3 * 36e5);
    return fim;
  }

  const fmt = opcoes => new Intl.DateTimeFormat('pt-PT', { timeZone: 'UTC', ...opcoes });
  const fmtDia = fmt({ weekday: 'short', day: 'numeric', month: 'long' });
  const fmtDiaMes = fmt({ day: 'numeric', month: 'long' });
  const fmtHora = fmt({ hour: '2-digit', minute: '2-digit' });
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // "Sáb., 28 de novembro · 21:00" ou, se já começou, "A decorrer até 29 de novembro"
  function textoData(e, agora) {
    if (momentoReal(e.inicio) <= agora) return `A decorrer até ${fmtDiaMes.format(e.fim)}`;
    return `${maiuscula(fmtDia.format(e.inicio))} · ${fmtHora.format(e.inicio)}`;
  }

  function icone(desenho) {
    return `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${desenho}</svg>`;
  }

  async function lerJSON(url) {
    const resposta = await fetch(url, { cache: 'no-cache' });
    if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
    return resposta.json();
  }

  // Endereço da página do evento, ou '' se não houver página
  function paginaDoEvento(e, paginas) {
    if (paginas) {
      // o id E o nome têm de bater certo (os ids "linha-N" mudam quando se apaga uma linha da planilha)
      const info = Object.prototype.hasOwnProperty.call(paginas, e.id) ? paginas[e.id] : null;
      if (!info || info.nome !== e.nome || typeof info.pagina !== 'string' || !/^[a-z0-9-]+$/.test(info.pagina)) return '';
      return `/eventos/${info.pagina}.html`;
    }
    // sem o paginas.json: mesma regra do scripts/gerar-paginas.js ("nome-do-evento-2026-11-14")
    return `/eventos/${criarSlug(e.nome) || criarSlug(e.id) || 'evento'}-${e.inicio.toISOString().slice(0, 10)}.html`;
  }

  /* ---------- Programa principal ---------- */
  async function mostrarProximos() {
    const [dados, paginas] = await Promise.all([
      lerJSON('/data/eventos.json'),
      lerJSON('/eventos/paginas.json').catch(() => null),   // opcional: sem ele montamos o link à mão
    ]);
    if (!Array.isArray(dados)) return;

    const agora = new Date();
    const proximos = dados
      .filter(e => e && sem(e.nome))
      .map((e, i) => {
        const inicio = lerData(e.data_inicio);
        return { id: sem(e.id) || 'linha-' + (i + 2), nome: sem(e.nome), local: sem(e.local_nome) || sem(e.cidade), inicio, fim: inicio && fimDoEvento(e, inicio) };
      })
      .filter(e => e.inicio && momentoReal(e.fim) >= agora)   // tira os que já acabaram (hora de Lisboa)
      .sort((a, b) => a.inicio - b.inicio)
      .map(e => ({ ...e, pagina: paginaDoEvento(e, paginas) }))
      .filter(e => e.pagina)
      .slice(0, MAXIMO);
    if (!proximos.length) return;

    document.getElementById('lista-proximos').innerHTML = proximos.map(e => `
      <li>
        <a href="${esc(e.pagina)}">
          <span class="nome">${esc(e.nome)}</span>
          <span class="info">${icone(ICONES.calendario)}<span>${esc(textoData(e, agora))}</span></span>
          ${e.local ? `<span class="info">${icone(ICONES.pino)}<span>${esc(e.local)}</span></span>` : ''}
        </a>
      </li>`).join('');
    document.getElementById('proximos').hidden = false;
  }

  document.getElementById('ano').textContent = new Date().getFullYear();

  // Se o logo não carregar, aparece o logótipo em texto (igual ao js/app.js)
  const logo = document.querySelector('.logo-img');
  if (logo) {
    const semImagem = () => logo.closest('.logo').classList.add('sem-imagem');
    if (logo.complete && logo.naturalWidth === 0) semImagem();
    else logo.addEventListener('error', semImagem);
  }

  // Falhou? A lista fica escondida; o título e o botão de voltar continuam lá
  mostrarProximos().catch(erro => console.warn('Não consegui carregar os próximos eventos:', erro));
})();
