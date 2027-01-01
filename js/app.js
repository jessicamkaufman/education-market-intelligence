/* Capa do PRISMA (configuração do estudo) + roteamento mínimo.
 * Só existem três telas: a capa (configuração), o estudo de viabilidade de Nova Unidade e o relatório desse estudo.
 * Qualquer outro hash cai na capa — não há rotas para os demais módulos. */
(function () {
  'use strict';

  var ICONES = {
    nova: '<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6M4 20h16" />',
    ranking: '<path d="M5 20V12M12 20V5M19 20V9M3 20h18" />',
    movel: '<path d="M3 16V7h11v9M14 10h4l3 3v3h-2M3 16h2M9 16h6M19 16h2"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>',
    existente: '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/>',
    cursos: '<path d="M4 5h7a3 3 0 013 3v12a2.5 2.5 0 00-2.5-2.5H4zM20 5h-6M20 5v12.5H14"/>',
    inep: '<path d="M12 3l9 4-9 4-9-4 9-4zM6 10v5c0 1.4 2.7 3 6 3s6-1.600 6-3v-5"/>'
  };

  // Configuração do estudo: um card por objeto de análise. Nesta versão só Nova Unidade tem demonstração
  // (estudo de viabilidade); os demais aparecem como parte do escopo, sem link, página ou dados.
  var OBJETOS = [
    { id: 'nova', icone: 'nova', nome: 'Nova Unidade', desc: 'Estudos de viabilidade para implantação de nova unidade.', demo: true },
    { id: 'movel', icone: 'movel', nome: 'Unidade Móvel', desc: 'Estudos de configuração de unidades móveis e oportunidades territoriais para a atuação.' },
    { id: 'existente', icone: 'existente', nome: 'Unidade Existente', desc: 'Estudos de desempenho de unidades existentes e oportunidades educacionais.' },
    { id: 'cursos', icone: 'cursos', nome: 'Portfólio Educacional', desc: 'Estudos de expansão da oferta.' },
    { id: 'inep', icone: 'inep', nome: 'Instrumentos de Avaliação', desc: 'Estudos de adequação a requerimentos de instrumentos de avaliação.' }
  ];
  var SEM_DEMO = 'Sem demonstração nesta versão';
  var lock = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';

  function svgIcone(k) {
    return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES[k] + '</svg>';
  }

  function montarCapa() {
    document.getElementById('objetos').innerHTML = OBJETOS.map(function (o) {
      return '<article role="listitem" class="obj ' + (o.demo ? 'obj--ativo' : 'obj--inativo') + '">' +
        '<span class="obj__ico">' + svgIcone(o.icone) + '</span>' +
        '<h3 class="obj__nome">' + o.nome + '</h3><p class="obj__desc">' + o.desc + '</p>' +
        '<div class="obj__rodape">' +
        (o.demo ? '<span class="tag">Demonstração disponível</span><a class="btn" href="#/nova-unidade">Abrir estudo de viabilidade <span aria-hidden="true">→</span></a>'
                : '<span class="status">' + lock + SEM_DEMO + '</span>') + '</div></article>';
    }).join('');
  }

  var telas = { capa: document.getElementById('view-capa'), estudo: document.getElementById('view-estudo'), relatorio: document.getElementById('view-relatorio') };
  var TITULOS = {
    capa: 'PRISMA Viability & Opportunity Studies · InovaPro (instituição fictícia)',
    estudo: 'Estudo de viabilidade · Nova Unidade — PRISMA (InovaPro fictícia)',
    relatorio: 'Relatório em PowerPoint · Nova Unidade — PRISMA (InovaPro fictícia)'
  };
  var primeira = true;

  function mostrar(nome, sub) {
    Object.keys(telas).forEach(function (k) { telas[k].hidden = (k !== nome); });
    if (nome === 'estudo') window.PRISMA.estudo.iniciar(sub);
    if (nome === 'relatorio') { window.PRISMA.estudo.iniciar(); window.PRISMA.relatorio.iniciar(); }
    if (nome !== 'estudo') document.body.classList.remove('modo-dash');
    document.title = TITULOS[nome];
    var h1 = nome === 'estudo' && sub ? document.getElementById('dash-titulo') : telas[nome].querySelector('h1');
    window.scrollTo(0, 0);
    if (h1 && !primeira) h1.focus({ preventScroll: true });
  }

  function rotear() {
    // Rotas existentes: capa (configuração), #/nova-unidade (primeira tela do estudo), #/nova-unidade/<dashboard> e #/relatorio.
    // Qualquer outro endereço volta à capa: não há rotas para os demais objetos nem para o Ranking.
    var h = location.hash, alvo = 'capa', sub = null, m = /^#\/nova-unidade(?:\/([a-z]+))?$/.exec(h);
    if (m && (!m[1] || window.PRISMA.estudo.IDS.indexOf(m[1]) >= 0)) { alvo = 'estudo'; sub = m[1] || null; }
    else if (h === '#/relatorio') alvo = 'relatorio';
    if (alvo === 'capa' && h !== '' && h !== '#/' && h !== '#') history.replaceState(null, '', location.pathname + location.search + '#/');
    mostrar(alvo, sub);
    primeira = false;
  }

  montarCapa();
  window.addEventListener('hashchange', rotear);
  rotear();
})();
