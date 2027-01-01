/* Página 2 — Nova Unidade › Estudo de viabilidade (modo individual).
 * Primeira tela: escolha do município (somente Minas Gerais) e botões grandes, um para cada dashboard:
 *   Diagnóstico (3) · Análise (4) · Conclusões e referências (2). Cada botão leva ao dashboard próprio, que ocupa uma tela inteira de computador
 *   (sem rolagem): o conteúdo é desenhado numa área-base e ampliado/reduzido para caber na janela. Detalhes só em janelas abertas por botão.
 * A nota e a classificação de viabilidade aparecem uma única vez (dashboard "Análise · Viabilidade") e, resumidas, em "Conclusões".
 * Todo visual termina com uma linha de fonte no padrão "Instituição — Dado · Período" (classe pn__f / fonte), sem o prefixo "Fonte:". */
(function () {
  'use strict';
  var U = window.PRISMA.util, MET = window.PRISMA.metodologia, MG = window.MG, FT = window.PRISMA.fontes, AN = window.PRISMA.analises;
  var esc = U.esc, SEM = U.SEM;
  var ESTADO = { codigo: null, tela: null, nivel: 'segmento', topN: 5 };
  var cache = {}, DLG = {}, PREF = '';
  var BASE_W = 1280, BASE_H = 600;
  var GRUPO_CONC = 'Conclusões e referências';

  var ABAS = [
    { id: 'territorio', grupo: 'Diagnóstico', nome: 'Contexto territorial', icone: 'mapa', pergunta: 'Como é o território: perfil demográfico, posição na rede urbana e economia municipal?' },
    { id: 'mercado', grupo: 'Diagnóstico', nome: 'Mercado de trabalho e atividade econômica', icone: 'pasta', pergunta: 'Como estão o emprego formal e as empresas ligados ao portfólio da InovaPro no território?' },
    { id: 'demanda', grupo: 'Diagnóstico', nome: 'Demanda revelada, desempenho e concorrência', icone: 'pessoas', pergunta: 'Que demanda já existe entre os residentes, como é o desempenho e quem concorre?' },
    { id: 'viabilidade', grupo: 'Análise', nome: 'Viabilidade', icone: 'balanca', pergunta: 'Quais são as condições de viabilidade para implantar uma nova unidade InovaPro neste território?' },
    { id: 'oportunidades', grupo: 'Análise', nome: 'Oportunidades educacionais', icone: 'alvo', pergunta: 'Se for implantada uma unidade, quais ofertas educacionais teriam prioridade?' },
    { id: 'infra', grupo: 'Análise', nome: 'Infraestrutura e produção', icone: 'predio', pergunta: 'Que produção educacional e que infraestrutura a unidade teria?' },
    { id: 'similaridade', grupo: 'Análise', nome: 'Similaridade com unidades existentes', icone: 'copia', pergunta: 'Quais unidades e municípios-sede da rede mais se parecem com este território?' },
    { id: 'conclusoes', grupo: GRUPO_CONC, nome: 'Síntese executiva', icone: 'check', pergunta: 'Qual é a leitura final: viabilidade, oferta prioritária, infraestrutura e similaridade?' }
  ];
  var FONTES_TELA = { id: 'fontes', grupo: GRUPO_CONC, nome: 'Fontes de dados', icone: 'livro', pergunta: 'De onde vêm os dados e quando foram atualizados no aplicativo?' };
  var ICONES = {
    mapa: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    pasta: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>',
    pessoas: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.700 6 6M16 5.500a3 3 0 010 5.500M18 14.500c1.800.8 3 2.600 3 5.500"/>',
    balanca: '<path d="M12 4v16M6 20h12M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
    alvo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    predio: '<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8.500 8h2M8.500 12h2M8.500 16h2"/>',
    copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500M4 21h16"/>',
    livro: '<path d="M4 5h7a3 3 0 013 3v12a2.5 2.5 0 00-2.5-2.5H4zM20 5h-6M20 5v12.5H14"/>'
  };
  function svgIcone(k, n) { return '<svg viewBox="0 0 24 24" width="' + (n || 28) + '" height="' + (n || 28) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONES[k] + '</svg>'; }
  function aba(id) { return id === 'fontes' ? FONTES_TELA : ABAS.filter(function (t) { return t.id === id; })[0]; }
  var ORDEM = ABAS.map(function (t) { return t.id; }).concat(['fontes']);

  function mun(cod) { return MG.municipios.filter(function (m) { return m.codigo === cod; })[0]; }
  function calc(cod) {
    if (!cache[cod]) {
      var m = mun(cod), opp = AN.oportunidades(m, 'segmento'), infra = AN.infraestrutura(m, opp);
      cache[cod] = { m: m, av: MET.avaliar(m), opp: opp, infra: infra, sim: AN.similaridade(m, opp, infra), comb: AN.combinacoes(m), res: AN.residentes(m) };
    }
    return cache[cod];
  }
  function atual() { return ESTADO.codigo ? calc(ESTADO.codigo) : null; }
  function avaliacao(cod) { return calc(cod).av; }

  /* ---------- formatação ---------- */
  function n0(v) { return U.num(v, 0); }
  function n1(v) { return U.num(v, 1); }
  function sinal(v) { return U.ok(v) ? (v > 0 ? '+' : '') + n0(v) : SEM; }
  var MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  function periodoCaged(cg) { var a = String(cg.de), b = String(cg.ate); return MESES[+a.slice(4) - 1] + '–' + MESES[+b.slice(4) - 1] + '/' + b.slice(0, 4); }
  function juntar(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }
  var MIN = { de: 1, da: 1, do: 1, das: 1, dos: 1, e: 1, em: 1, para: 1, a: 1, o: 1 };
  function nomeProprio(t) { // nomes em CAIXA ALTA (INEP/CNAP) viram "Título"; siglas curtas ficam em caixa alta
    t = String(t || '').trim();
    if (t !== t.toUpperCase()) return t;
    return t.toLowerCase().replace(/[^\s\-\/]+/g, function (w, i) {
      if (w.length <= 3 && !/[aeiouáéíóúâêôãõ]/.test(w)) return w.toUpperCase();
      return (i > 0 && MIN[w]) ? w : w.charAt(0).toUpperCase() + w.slice(1);
    });
  }

  /* ---------- fontes (padrão "Instituição — Dado · Período") ---------- */
  var R = FT.REF;
  var F = {
    regic: [R.regic], rais: [R.rais, R.caged], prod: [R.prod], inep: [R.inep], cnap: [R.cnap], fis: [R.fis],
    viabInd: [R.popEst, R.censo, R.rf, R.rais, R.caged, R.regic, R.inep, R.cnap, R.prod],
    opp: [R.rais, R.caged, R.rf, R.prod, R.inep, R.cnap],
    terr: [R.censo, R.popEst, R.rais, R.caged, R.rf, R.regic, R.inep, R.cnap],
    oferta: [R.rais, R.caged, R.rf, R.inep, R.cnap, R.prod, R.dir]
  };
  function refsHtml(refs, ressalva) {
    var a = refs instanceof Array ? refs : [refs];
    return a.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + (ressalva ? '<span class="fonte__r">' + esc(ressalva) + '</span>' : '');
  }
  function fonte(t, ressalva) { return '<div class="fonte">' + refsHtml(t, ressalva) + '</div>'; }
  function fontePn(t, ressalva) { return '<div class="pn__f">' + refsHtml(t, ressalva) + '</div>'; }

  /* ---------- blocos de HTML ---------- */
  function guardar(titulo, html) { var k = PREF + 'd' + Object.keys(DLG).length; DLG[k] = { titulo: titulo, html: html }; return k; }
  function btnDet(titulo, html, rotulo) { return '<button type="button" class="det-btn" data-dlg="' + guardar(titulo, html) + '"><span aria-hidden="true">+</span>' + esc(rotulo || titulo) + '</button>'; }
  function btnInfo(titulo, texto) { return '<button type="button" class="info-i" data-dlg="' + guardar(titulo, '<p class="txt">' + esc(texto) + '</p>') + '" aria-label="' + esc('O que é: ' + titulo) + '" title="' + esc('O que é: ' + titulo) + '">i</button>'; }
  function pn(titulo, corpo, o) {
    o = o || {};
    return '<section class="pn ' + (o.cls || '') + '"><div class="pn__h"><h3>' + esc(titulo) + (o.info || '') + '</h3>' + (o.selo ? U.selo(o.selo) : '') + '</div>' + (o.sub ? '<p class="pn__s">' + o.sub + '</p>' : '') + '<div class="pn__b">' + corpo + '</div>' + (o.acao ? '<div class="pn__a">' + o.acao + '</div>' : '') + (o.fonte ? fontePn(o.fonte, o.ressalva) : '') + '</section>';
  }
  function kp(rotulo, valor, sub, o) {
    o = o || {};
    return '<div class="kp ' + (o.cls || '') + '"><span class="kp__r">' + esc(rotulo) + (o.info || '') + '</span><strong>' + esc(valor) + '</strong><small>' + esc(sub || '\u00a0') + '</small>' + (o.extra || '') + '</div>';
  }
  function fxBar(v, f) { var lo = f[0], hi = f[f.length - 1], p = hi > lo ? Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)) : 50; return '<div class="fx" aria-hidden="true"><i style="left:' + p.toFixed(1) + '%"></i></div>'; }
  function kps(arr, cls) { return '<div class="kps ' + (cls || '') + '">' + arr.join('') + '</div>'; }
  function tab(cols, linhas, cls) {
    return '<div class="tw"><table class="tb ' + (cls || '') + '"><thead><tr>' + cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : '') + '>' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      linhas.map(function (l) { return '<tr>' + l.map(function (c, i) { return (i === 0 ? '<th scope="row">' : '<td' + (cols[i].num ? ' class="num"' : '') + '>') + c + (i === 0 ? '</th>' : '</td>'); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function dl(pares) { return '<dl class="kv2">' + pares.map(function (p) { return '<div><dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd></div>'; }).join('') + '</dl>'; }
  function chips(arr, max) {
    if (!arr.length) return '<span class="muted">Nenhum registrado</span>';
    var v = max ? arr.slice(0, max) : arr, resto = max && arr.length > max ? '<li class="mais">+' + (arr.length - max) + '</li>' : '';
    return '<ul class="chips">' + v.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + resto + '</ul>';
  }
  function vazio(t) { return '<p class="muted">' + esc(t || SEM) + '</p>'; }
  function badge(cls, t) { return '<span class="idx idx--' + cls + '">' + esc(t) + '</span>'; }
  function barras(itens, o) { return U.barras(itens, o); }
  function dlgTitulo(t) { return '<h4 class="sub sub--0">' + esc(t) + '</h4>'; }
  function seloSim() { return '<span class="selo selo--sim" title="Valor criado para a demonstração (InovaPro é fictícia)">Valor simulado</span>'; }

  /* ---------- 1. Contexto territorial: demografia, rede urbana, economia e turismo (nível macro) ---------- */
  var GRUPOS_REGIC = [['Centro Local', 1, 1], ['Centro de Zona', 2, 3], ['Centro Sub-Regional', 4, 5], ['Capital Regional', 6, 8], ['Metrópole', 9, 11]];
  function escadaRegic(rank) {
    var ativo = -1; GRUPOS_REGIC.forEach(function (g, i) { if (rank >= g[1] && rank <= g[2]) ativo = i; });
    return '<ol class="escada" aria-hidden="true">' + GRUPOS_REGIC.map(function (g, i) { return '<li class="' + (i === ativo ? 'on' : (i < ativo ? 'ate' : '')) + '" style="--h:' + (22 + i * 13) + 'px"><i></i><span>' + g[0] + '</span></li>'; }).join('') + '</ol>';
  }
  var VAB_SETORES = [['agropecuaria', 'Agropecuária', 'var(--serie-concorrencia)'], ['industria', 'Indústria', 'var(--serie-demanda)'], ['servicos', 'Serviços', 'var(--serie-mercado)'], ['administracaoPublica', 'Administração pública', 'var(--serie-rede)']];
  function vabBloco(pib) {
    if (!pib || !pib.vab) return vazio('Composição do VAB sem dados.');
    var tot = VAB_SETORES.reduce(function (s, k) { return s + (pib.vab[k[0]] || 0); }, 0);
    if (!tot) return vazio('Composição do VAB sem dados.');
    return '<div class="empil" role="img" aria-label="Composição do valor adicionado bruto">' + VAB_SETORES.map(function (k) { var p = (pib.vab[k[0]] || 0) / tot * 100; return '<span style="width:' + p.toFixed(2) + '%;background:' + k[2] + '" title="' + esc(k[1] + ': ' + U.pct(p, 1)) + '"></span>'; }).join('') + '</div>' +
      '<ul class="leg">' + VAB_SETORES.map(function (k) { return '<li><i style="background:' + k[2] + '"></i>' + esc(k[1]) + ' <b>' + U.pct((pib.vab[k[0]] || 0) / tot * 100, 0) + '</b></li>'; }).join('') + '</ul>';
  }
  var TXT_PORTE = 'O porte turístico proporcional compara o município com os demais de Minas Gerais em três medidas, todas por 10 mil habitantes: prestadores cadastrados no Cadastur, meios de hospedagem e leitos. Cada medida vira uma posição de 0 a 100 entre os municípios, e o porte é a média simples das três. Aqui a escala é mostrada de 0 a 10; não é um percentual. É uma posição relativa: 0 indica o município com menor oferta turística proporcional à população em Minas Gerais e 10, o de maior oferta, de modo que quanto maior a nota, mais oferta turística o município tem em relação ao seu tamanho. Só é calculado quando as três medidas existem.';
  var ESC_CURTA = { 1: 'Até fund. incompleto', 2: 'Fund. completo', 3: 'Médio completo', 4: 'Superior completo' };
  function telaTerritorio(c) {
    var m = c.m, d = m.indDemografico || {}, pib = m.pib, t = m.turismo || {}, A = MG.fontes.populacaoEstimada, tot = m.escolaridade.reduce(function (s, e) { return s + (e.pessoas || 0); }, 0);
    var serie = [{ rotulo: 'Censo 2022', valor: m.popCenso, cor: 'var(--serie-rede)', texto: n0(m.popCenso) }].concat(A.anos.map(function (a) { return { rotulo: 'Estimativa ' + a, valor: m.popSerie[a], texto: n0(m.popSerie[a]) }; }));
    var homens = m.piramide.reduce(function (s, f) { return s + (f.homens || 0); }, 0), mulh = m.piramide.reduce(function (s, f) { return s + (f.mulheres || 0); }, 0), tsx = homens + mulh;
    var refPib = R.pib;
    var dDem = '<div class="g2">' + '<div>' + dlgTitulo('Distribuição por faixa etária e sexo') + U.piramide(m.piramide) + '</div><div>' +
      dlgTitulo('Distribuição por sexo') + barras([{ rotulo: 'Mulheres', valor: mulh, texto: tsx ? U.pct(mulh / tsx * 100, 1) : SEM }, { rotulo: 'Homens', valor: homens, texto: tsx ? U.pct(homens / tsx * 100, 1) : SEM }], { cor: 'var(--serie-demanda)' }) +
      dlgTitulo('Escolaridade da população de 18 anos ou mais') + barras(m.escolaridade.map(function (e) { return { rotulo: e.nivel, valor: tot ? e.pessoas / tot * 100 : null, texto: tot ? U.pct(e.pessoas / tot * 100, 1) : SEM }; }), { max: 100, cor: 'var(--serie-mercado)' }) +
      dlgTitulo('Evolução da população') + barras(serie, { cor: 'var(--serie-demanda)' }) + '</div></div>' + fonte([R.censo, R.popEst]);
    var demog = pn('Perfil demográfico', kps([
      kp('População estimada', n0(m.ind.pop), 'habitantes'), kp('Crescimento populacional', U.pct(m.ind.cagr, 2), 'ao ano'),
      kp('Índice de envelhecimento', U.ok(d.indice_envelhecimento) ? n1(d.indice_envelhecimento) : SEM, 'pessoas 60+ por 100 de 0–14')], 'kps--3'),
      { selo: 'publico', acao: btnDet('Perfil demográfico: distribuições', dDem, 'Ver distribuições (idade, sexo, escolaridade, evolução)'), fonte: [R.popEst, R.censo] });
    var rede = pn('Posição na rede urbana', '<div class="regic"><div><strong class="regic__v">' + esc(m.regic.rotulo || SEM) + '</strong><span class="muted">Classificação REGIC' + (m.regic.categoria ? ' · ' + esc(m.regic.categoria) : '') + '</span></div>' + escadaRegic(m.regic.rank || 0) + '</div>' +
      dl([['Arranjo populacional', m.regic.arranjo || 'Município isolado'], ['Região imediata', m.regiaoImediata], ['Região intermediária', m.regiaoIntermediaria]]), { selo: 'publico', fonte: [R.regic] });
    var dEco = dlgTitulo('Valor adicionado bruto por setor' + (pib && pib.vabAno ? ' · ' + pib.vabAno : '')) + (pib && pib.vab ? tab([{ t: 'Setor' }, { t: 'VAB', num: true }], VAB_SETORES.map(function (k) { return [esc(k[1]), U.brlMil(pib.vab[k[0]])]; })) : vazio()) +
      (pib && pib.atividades.length ? dlgTitulo('Atividades de maior VAB') + '<ol class="lista-n">' + pib.atividades.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' : '') +
      dlgTitulo('Arranjos Produtivos Locais reconhecidos') + chips(m.apls) + fonte([refPib, R.apl]);
    var eco = pn('Economia municipal', kps([kp('PIB nominal', pib ? U.brlMil(pib.pibMil) : SEM, 'valor do município'), kp('PIB per capita', pib ? U.brl(pib.perCapita) : SEM, 'por habitante'),
      kp('Arranjos Produtivos Locais', String(m.apls.length), m.apls.length ? 'reconhecidos no município' : 'nenhum reconhecido')], 'kps--3') + '<h4 class="sub">Composição do valor adicionado bruto' + (pib && pib.vabAno ? ' · ' + pib.vabAno : '') + '</h4>' + vabBloco(pib), { selo: 'publico', acao: btnDet('Economia municipal: detalhes', dEco, 'Ver detalhes (VAB, atividades e APLs)'), fonte: [refPib, R.apl] });
    var por10 = function (v) { return U.ok(v) && m.ind.pop ? U.num(v / m.ind.pop * 10000, 1) + ' por 10 mil hab.' : 'sem dados'; };
    var prest = (t.prestadores || []).slice(0, 4);
    var dPorte = kps([kp('Prestadores cadastrados', U.ok(t.cadastur) ? n0(t.cadastur) : SEM, por10(t.cadastur)), kp('Meios de hospedagem', U.ok(t.hospedagens) ? n0(t.hospedagens) : SEM, por10(t.hospedagens)), kp('Leitos', U.ok(t.leitos) ? n0(t.leitos) : SEM, por10(t.leitos))], 'kps--3') + fonte([R.cadastur, R.sismapa]);
    var tur = pn('Turismo', '<div class="tur2"><div class="tur2__a">' + kps([kp('Instância de Governança Regional', t.igr || 'Não identificada', 'região turística do município', { cls: 'kp--txt' }), kp('Porte turístico proporcional', U.ok(t.porte) ? n1(t.porte / 10) + ' / 10' : SEM, 'nota de 0 a 10', { info: btnInfo('Porte turístico proporcional', TXT_PORTE) })], 'kps--2') +
      '</div><div class="tur2__b">' +
      '<h4 class="sub">Principais tipos de prestador (Cadastur)</h4>' + (prest.length ? barras(prest.map(function (p) { return { rotulo: p.nome, valor: p.quantidade, texto: n0(p.quantidade) }; }), { cor: 'var(--serie-mercado)' }) : vazio('Nenhum prestador cadastrado.')) + '</div></div>',
      { selo: 'publico', cls: 'pn--tur', acao: btnDet('Porte turístico proporcional: detalhamento', dPorte, 'Ver detalhamento do porte'), fonte: [R.igr, R.cadastur, R.sismapa] });
    return '<div class="cv__g cv--terr">' + demog + rede + eco + tur + '</div>';
  }

  /* ---------- 2. Mercado de trabalho formal e atividade econômica vinculados à InovaPro ---------- */
  function fluxo(cg) {
    var mx = Math.max(cg.admissoes || 0, cg.desligamentos || 0, 1), w = function (v) { return ((v || 0) / mx * 100).toFixed(1) + '%'; };
    return '<div class="fl" role="img" aria-label="Admissões e desligamentos"><div class="fl__l"><span>Admissões</span><div class="fl__t"><i style="width:' + w(cg.admissoes) + ';background:var(--cor-favoravel)"></i></div><b>' + n0(cg.admissoes) + '</b></div><div class="fl__l"><span>Desligamentos</span><div class="fl__t"><i style="width:' + w(cg.desligamentos) + ';background:var(--cor-desfavoravel)"></i></div><b>' + n0(cg.desligamentos) + '</b></div></div>';
  }
  function telaMercado(c) {
    var m = c.m, o = m.ocupacoesPortfolio, cg = m.caged, a = m.atividadeRel, per = periodoCaged(cg), nMei = a.mei, nNao = Math.max(0, a.estabelecimentos - a.mei);
    var ocup = '<div class="g2c"><div><h4 class="sub">Mais vínculos</h4>' + (o.top.length ? tab([{ t: 'Ocupação (CBO)' }, { t: 'Vínculos', num: true }], o.top.slice(0, 5).map(function (t) { return [esc(t.titulo), n0(t.vinculos)]; }), 'tb--mini') : vazio()) + '</div>' +
      '<div><h4 class="sub">Maior remuneração mediana</h4>' + ((o.topRemuneracao || []).length ? tab([{ t: 'Ocupação (CBO)' }, { t: 'Mediana', num: true }], o.topRemuneracao.slice(0, 5).map(function (t) { return [esc(t.titulo), U.brl(t.remuneracao)]; }), 'tb--mini') : vazio()) + '</div></div>';
    var trab = pn('Mercado de trabalho formal vinculado à InovaPro',
      '<div class="mb mb--1">' + kps([
        kp('Vínculos formais ativos', n0(o.vinculos), m.rais.total ? U.prop(o.vinculos / m.rais.total, 1) + ' do emprego formal' : 'vínculos ativos'),
        kp('Remuneração mediana', U.brl(o.remuneracaoMediana), 'dos vínculos ativos'),
        kp('Saldo de vínculos', sinal(cg.saldo), 'admissões − desligamentos', { cls: cg.saldo > 0 ? 'kp--fav' : (cg.saldo < 0 ? 'kp--desf' : '') })], 'kps--3') + '</div>' +
      '<div class="mb mb--2"><h4 class="sub">Admissões e desligamentos no período</h4>' + fluxo(cg) + '</div>' +
      '<div class="mb mb--3">' + ocup + '</div>',
      { selo: 'calculado', sub: 'Ocupações (CBO) do Portfólio InovaPro 2025–2027 com ao menos 5 vínculos ativos.', fonte: [R.rais, R.caged], ressalva: 'Recorte: CBOs do Portfólio InovaPro 2025–2027.' });
    var cnaes = a.cnaes.length ? barras(a.cnaes.map(function (x) { return { rotulo: x.nome, valor: x.estabelecimentos, texto: n0(x.estabelecimentos) + ' · ' + U.prop(a.estabelecimentos ? x.estabelecimentos / a.estabelecimentos : null, 0) }; }), { cor: 'var(--serie-mercado)' }) : vazio();
    var ativ = pn('Atividade econômica vinculada à InovaPro',
      '<div class="mb mb--1">' + kps([
        kp('Estabelecimentos ativos', n0(a.estabelecimentos), 'vinculados ao portfólio'),
        kp('Participação no total do município', m.estabelecimentos.total ? U.prop(a.estabelecimentos / m.estabelecimentos.total, 1) : SEM, 'de ' + n0(m.estabelecimentos.total) + ' estabelecimentos')], 'kps--2') + '</div>' +
      '<div class="mb mb--2"><h4 class="sub">Porte dos estabelecimentos vinculados</h4><div class="empil" role="img" aria-label="MEI e não MEI"><span style="width:' + (a.estabelecimentos ? nMei / a.estabelecimentos * 100 : 0).toFixed(2) + '%;background:var(--serie-demanda)"></span><span style="flex:1;background:var(--serie-concorrencia)"></span></div>' +
      '<ul class="leg leg--2"><li><i style="background:var(--serie-demanda)"></i>MEI <b>' + n0(nMei) + '</b> <em>' + (a.estabelecimentos ? U.prop(nMei / a.estabelecimentos, 0) : SEM) + '</em></li><li><i style="background:var(--serie-concorrencia)"></i>Não MEI <b>' + n0(nNao) + '</b> <em>' + (a.estabelecimentos ? U.prop(nNao / a.estabelecimentos, 0) : SEM) + '</em></li></ul></div>' +
      '<div class="mb mb--3"><h4 class="sub">Principais CNAEs vinculados · estabelecimentos e % do total vinculado</h4>' + cnaes + '</div>',
      { selo: 'calculado', sub: 'Atividades (CNAE) do Portfólio InovaPro 2025–2027; os cinco CNAEs com mais estabelecimentos ativos.', fonte: [R.rf], ressalva: 'Recorte: CNAEs do Portfólio InovaPro 2025–2027.' });
    return '<div class="cv__g cv--merc">' + trab + ativ + '</div>';
  }

  /* ---------- 3. Demanda revelada, desempenho e concorrência ---------- */
  var TXT_DEMANDA = 'A demanda revelada representa os residentes distintos do município que se matricularam, nos últimos 12 meses, em ações educacionais de unidades da InovaPro sediadas em outros municípios. A taxa é o número desses residentes por mil habitantes de 14 anos ou mais. Quanto maior, maior a procura já observada pela InovaPro entre quem mora no município. Os valores são sintéticos: vêm das matrículas da rede simulada, cuja residência é sorteada pela população e pela divisão regional do IBGE. Por isso, refletem sobretudo a proximidade de uma unidade.';
  function pilha(r) {
    return '<div class="pil"><span class="pil__a" style="width:' + r.aprovacao.toFixed(1) + '%" title="Aprovação ' + U.pct(r.aprovacao, 1) + '"><b>' + U.pct(r.aprovacao, 0) + '</b></span><span class="pil__r" style="width:' + r.reprovacao.toFixed(1) + '%" title="Reprovação ' + U.pct(r.reprovacao, 1) + '"></span><span class="pil__e" style="width:' + r.evasao.toFixed(1) + '%" title="Evasão ' + U.pct(r.evasao, 1) + '"></span></div>';
  }
  function telaDemanda(c) {
    var m = c.m, R = c.res, cc = m.concorrencia, ct = m.concorrentes || { tecnicos: { instituicoes: [], cursos: [] }, aprendizagem: { instituicoes: [], cursos: [] } }, tem = R.total > 0;
    var pct = function (arr) { return barras(arr.map(function (x) { return { rotulo: x.rotulo, valor: x.pct, texto: n0(x.n) + ' · ' + U.pct(x.pct, 0) }; }), { max: 100, cor: 'var(--serie-demanda)' }); };
    var dPerfil = tem ? '<div class="g2"><div>' + dlgTitulo('Distribuição por sexo') + pct(R.sexo) + '</div><div>' + dlgTitulo('Distribuição por escolaridade') + pct(R.escolaridade) + '</div><div>' + dlgTitulo('Distribuição por faixa etária') + pct(R.idade) + '</div><div>' + dlgTitulo('Distribuição por situação ocupacional') + pct(R.ocupacao) + '</div></div><p class="nota">Residentes distintos do município matriculados em unidades InovaPro de outros municípios. Contagem de pessoas sintéticas: cada distribuição soma ' + n0(R.total) + (R.total < 30 ? '. Com menos de 30 pessoas, os percentuais variam muito.' : '.') + '</p>' + fonte(F.prod) : vazio('Sem residentes matriculados em outros municípios: perfil não calculado.');
    var faixa = kps([
      kp('Residentes atendidos', n0(R.total), 'em unidades de outros municípios'),
      kp('Taxa de demanda revelada', R.taxaMil != null ? U.num(R.taxaMil, 2) : SEM, 'residentes por mil hab. de 14 anos ou mais', { info: btnInfo('Demanda revelada', TXT_DEMANDA) }),
      kp('Matrículas dos residentes', n0(R.matriculas), 'últimos 12 meses')], 'kps--3');
    var topo = pn('Demanda revelada', faixa, { selo: 'simulado', cls: 'pn--faixa', acao: tem ? btnDet('Perfil dos residentes atendidos', dPerfil, 'Ver perfil dos residentes') : '', fonte: F.prod });
    var uni = pn('Unidades onde estudam', tem ? barras(R.unidades.map(function (u) { return { rotulo: u.nome, valor: u.residentes, texto: n0(u.residentes) }; }), { cor: 'var(--serie-rede)' }) : vazio('Sem residentes atendidos.'), { selo: 'simulado', sub: 'Residentes distintos por unidade', fonte: F.prod });
    var cur = pn('Cursos com mais matriculados', tem ? barras(R.cursos.map(function (u) { return { rotulo: u.nome, valor: u.matriculas, texto: n0(u.matriculas) }; }), { cor: 'var(--serie-demanda)' }) : vazio('Sem matrículas de residentes.'), { selo: 'simulado', sub: 'Matrículas dos residentes', fonte: F.prod });
    var des = pn('Desempenho dos residentes', tem ? '<div class="des"><div><span class="des__r">Residentes de ' + esc(m.nome) + '</span>' + pilha(R.desempenho) + '</div><div><span class="des__r">Rede InovaPro</span>' + pilha(R.rede) + '</div>' +
      '<ul class="leg leg--3"><li><i class="c-fav"></i>Aprovação <b>' + U.pct(R.desempenho.aprovacao, 1) + '</b></li><li><i class="c-mod"></i>Reprovação <b>' + U.pct(R.desempenho.reprovacao, 1) + '</b></li><li><i class="c-desf"></i>Evasão <b>' + U.pct(R.desempenho.evasao, 1) + '</b></li></ul></div>' : vazio('Sem matrículas de residentes.'), { selo: 'simulado', sub: 'Resultado das matrículas com desfecho', fonte: F.prod });
    var tecT = ct.tecnicos, apr = ct.aprendizagem;
    var resto = cc.matriculasTecnicas - tecT.cursos.reduce(function (s, x) { return s + x.matriculas; }, 0);   // fecha a lista com o total do município
    var dTec = (tecT.cursos.length ? tab([{ t: 'Instituição' }, { t: 'Curso técnico' }, { t: 'Matrículas', num: true }], tecT.cursos.map(function (x) { return [esc(nomeProprio(x.instituicao)), esc(x.curso), n0(x.matriculas)]; }).concat(resto > 0 ? [['Demais instituições', 'Demais cursos', n0(resto)]] : [])) : vazio()) + '<p class="nota">Cursos técnicos relacionados ao portfólio.</p>' + fonte(F.inep);
    var dApr = (apr.cursos.length ? tab([{ t: 'Instituição' }, { t: 'Programa de aprendizagem' }], apr.cursos.map(function (x) { return [esc(nomeProprio(x.instituicao)), esc(x.curso)]; })) : vazio()) + '<p class="nota">Autorizações vigentes com ocupações do portfólio.</p>' + fonte(F.cnap);
    var tec = pn('Concorrência: cursos técnicos', (tecT.instituicoes.length ? barras(tecT.instituicoes.slice(0, 3).map(function (x) { return { rotulo: nomeProprio(x.nome), valor: x.matriculas, texto: n0(x.matriculas) + ' matrículas' }; }), { cor: 'var(--serie-concorrencia)' }) : vazio('Nenhum concorrente identificado.')),
      { selo: 'calculado', cls: 'pn--conc', sub: n0(cc.matriculasTecnicas) + ' matrículas técnicas relacionadas', acao: btnDet('Concorrência: cursos técnicos', dTec, 'Detalhar cursos'), fonte: F.inep });
    var apre = pn('Concorrência: aprendizagem', (apr.instituicoes.length ? barras(apr.instituicoes.slice(0, 3).map(function (x) { return { rotulo: nomeProprio(x.nome), valor: x.cursos, texto: n0(x.cursos) + ' cursos' }; }), { cor: 'var(--serie-concorrencia)' }) : vazio('Nenhum concorrente identificado.')),
      { selo: 'calculado', cls: 'pn--conc', sub: n0(cc.autorizacoesAprendizagem) + ' cursos autorizados', acao: btnDet('Concorrência: aprendizagem', dApr, 'Detalhar cursos'), fonte: F.cnap });
    return '<div class="cv__g cv--dem">' + topo + uni + cur + des + tec + apre + '</div>';
  }

  /* ---------- 4. Viabilidade (único lugar com a nota e a classificação final) ---------- */
  function nivelCls(av) { return av && av.classe ? 'n' + av.classe.nivel : 'sem'; }
  function escala5(nota) {
    var pos = U.ok(nota) ? Math.max(0, Math.min(100, nota * 10)) : null;
    var niv = [['Muito<br>desfav.', 'n1'], ['Desfav.', 'n2'], ['Interm.', 'n3'], ['Favoráveis', 'n4'], ['Muito<br>fav.', 'n5']];
    return '<div class="escala5" aria-hidden="true"><div class="escala5__seg">' + niv.map(function (n) { return '<span class="esc--' + n[1] + '">' + n[0] + '</span>'; }).join('') + '</div>' +
      (pos != null ? '<i class="escala5__pino" style="left:' + pos + '%"></i>' : '') + '<div class="escala5__ticks"><span>0</span><span>2</span><span>4</span><span>6</span><span>8</span><span>10</span></div></div>';
  }
  function chipPontos(p) { return '<span class="idx idx--' + U.clsPontos(p) + '" title="Pontos do indicador: 0, 5 ou 10">' + (U.ok(p) ? String(Math.round(p * 10) / 10).replace('.', ',') : SEM) + '</span>'; }
  function refTexto(i) {
    var b = i.bench, f = function (v) { return U.valorIndicador(i.fmt, v); };
    if (i.regra === 'componentes') return 'ver componentes';
    if (i.regra === 'percentis') return 'P25 ' + f(b.p25) + ' · P50 ' + f(b.p50);
    if (i.regra === 'competicao') return 'máx. ' + f(b.max);
    return 'mín. ' + f(b.min) + ' · med. ' + f(b.mediana);
  }
  function refIndicador(i) {
    var b = i.bench;
    var bTxt = i.regra === 'percentis' ? 'P25 ' + U.valorIndicador(i.fmt, b.p25) + ' · P50 ' + U.valorIndicador(i.fmt, b.p50) + ' (' + b.n + ' municípios sem sede)'
      : (i.regra === 'componentes' ? '' : 'Sedes: mín ' + U.valorIndicador(i.fmt, b.min) + ' · mediana ' + U.valorIndicador(i.fmt, b.mediana) + ' · máx ' + U.valorIndicador(i.fmt, b.max));
    var comp = i.componentes ? '<ul class="comp">' + i.componentes.map(function (cp) { return '<li>' + esc(cp.nome) + ': <b>' + (U.ok(cp.valor) ? cp.valor.toFixed(3).replace('.', ',') : SEM) + '</b> (sedes: mín ' + cp.bench.min.toFixed(3).replace('.', ',') + ' · mediana ' + cp.bench.mediana.toFixed(3).replace('.', ',') + ') ' + chipPontos(cp.pontos) + '</li>'; }).join('') + '</ul>' : '';
    return '<div class="ref"><b>' + esc(i.nome) + '</b> ' + U.selo(i.origem) + (i.regra === 'componentes' ? comp : U.regua(b, i.valor, i.regra)) + '<p class="nota">' + esc(bTxt) + (i.contagem === 0 ? ' · nenhum residente observado: pontuação sempre 0' : '') + '</p><p class="nota">' + esc(i.explicacao) + '</p>' + fonte(i.fonte) + '</div>';
  }
  function telaViabilidade(c) {
    var m = c.m, av = c.av, cls = nivelCls(av), circ = 2 * Math.PI * 62;
    var parcial = av.parcial ? '<p class="alerta">Avaliação parcial: itens sem dados ficam fora do cálculo' + (av.indicadoresIncompletos.length ? ' (' + esc(av.indicadoresIncompletos.join('; ')) + ')' : '') + '.</p>' : '';
    var dFaixas = '<p class="txt">' + esc(MET.INFO_TEXTO) + '</p>' + fonte(F.viabInd);
    var esq = '<section class="pn pn--score score--' + cls + '" aria-live="polite"><div class="pn__h"><h3>Condições de viabilidade</h3></div>' +
      '<p class="pn__s">Município candidato: <b>' + esc(m.nome) + '</b> · Benchmark: <b>' + MG.sedes.length + ' municípios-sede</b> da rede InovaPro</p>' +
      '<div class="gauge"><svg viewBox="0 0 140 140" aria-hidden="true"><circle class="gauge__trk" cx="70" cy="70" r="62"/><circle class="gauge__val" cx="70" cy="70" r="62" transform="rotate(-90 70 70)" style="stroke-dasharray:' + circ.toFixed(1) + ';stroke-dashoffset:' + (U.ok(av.global) ? (circ * (1 - av.global / 10)).toFixed(1) : circ.toFixed(1)) + '"/></svg><div class="gauge__txt"><strong>' + U.nota(av.global) + '</strong><span>de 10</span></div></div>' +
      '<h4 class="score__cls">' + esc(av.classe ? av.classe.rotulo : SEM) + '</h4><p class="muted sm">' + (av.dimensoes.length - av.dimensoesIndisponiveis.length) + ' de ' + av.dimensoes.length + ' dimensões calculadas, com o mesmo peso.</p>' + escala5(av.global) + parcial +
      '<div class="pn__a">' + btnDet('Como a avaliação é calculada', dFaixas, 'Como é calculada') + '</div></section>';
    var linhas = '';
    av.dimensoes.forEach(function (d, n) {
      d.indicadores.forEach(function (i, k) {
        var det = guardar(d.nome + ' · ' + i.nome, '<p class="txt"><b>Pergunta da dimensão.</b> ' + esc(d.pergunta) + '</p><p class="txt">' + esc(d.explicacao) + '</p>' + refIndicador(i));
        linhas += '<tr class="' + (k === 0 ? 'ini' : '') + '">' + (k === 0 ? '<th scope="rowgroup" rowspan="' + d.indicadores.length + '" class="dimc"><div class="dimc__w"><span class="dimc__n">' + (n + 1) + '</span><span class="dimc__t">' + esc(d.nome) + '</span><span class="idx idx--' + U.clsNota(d.nota) + '">' + U.nota(d.nota) + '</span></div></th>' : '') +
          '<td class="indn"><button type="button" class="lnk" data-dlg="' + det + '">' + esc(i.nome) + '</button>' + (i.origem === 'simulado' ? seloSim() : '') + '</td><td class="num">' + esc(U.valorIndicador(i.fmt, i.valor)) + '</td><td class="ref-c">' + esc(refTexto(i)) + '</td><td class="num">' + chipPontos(i.pontos) + '</td></tr>';
      });
    });
    var dir = '<section class="pn pn--tab"><div class="pn__h"><h3>Detalhamento por dimensão e indicador</h3></div><div class="tw tw--fit"><table class="tb tb--viab"><thead><tr><th scope="col">Dimensão</th><th scope="col">Indicador</th><th scope="col" class="num">Valor observado</th><th scope="col">Municípios-sede</th><th scope="col" class="num">Pontos</th></tr></thead><tbody>' + linhas + '</tbody></table></div>' +
      '<p class="nota">Clique em um indicador para ver a regra, a origem e a posição frente às sedes. Pontos: 0, 5 ou 10 (concorrência: 0 ou 5). Itens do portfólio e concorrência: calculados.</p>' + fontePn(F.viabInd) + '</section>';
    return '<div class="cv__g cv--viab">' + esq + dir + '</div>';
  }

  /* ---------- 5. Oportunidades educacionais (matriz de convergência) ---------- */
  function heat(v) { return !U.ok(v) ? 'sem' : (v >= 6.7 ? 'fav' : (v >= 3.3 ? 'mod' : 'desf')); }
  /* faixa de 1 a 5 pela nota de 0 a 10, as mesmas faixas da classificação de viabilidade (0–2, 2–4, 4–6, 6–8, 8–10) */
  function banda(n) { return !U.ok(n) ? 0 : (n < 2 ? 1 : (n < 4 ? 2 : (n < 6 ? 3 : (n < 8 ? 4 : 5)))); }
  var NIVEIS = [['eixo', 'Eixo'], ['segmento', 'Segmento'], ['tipo', 'Tipo de curso'], ['combinado', 'Tipo de curso por Segmento']];
  function tile(n, extra) {
    if (!U.ok(n)) return '<span class="mx__t mx__t--sem ' + (extra || '') + '"><b>—</b></span>';
    return '<span class="mx__t mx__t--n' + banda(n) + ' ' + (extra || '') + '"><b>' + U.nota(n) + '</b></span>';
  }
  function matrizOportunidades(c, nivel, N) {
    var m = c.m, nota = 'Notas de 0 a 10. — = sem dado (fator ausente, não zero).', html;
    var legenda = '<div class="leg-h"><span class="leg-h__t">Menos favorável</span><span class="leg-h__e" aria-hidden="true"><i class="esc--n1"><b>0 a 2</b></i><i class="esc--n2"><b>2 a 4</b></i><i class="esc--n3"><b>4 a 6</b></i><i class="esc--n4"><b>6 a 8</b></i><i class="esc--n5"><b>8 a 10</b></i></span><span class="leg-h__t">Mais favorável</span></div>';
    if (nivel === 'combinado') {
      nota = 'Notas de 0 a 10. A nota do curso compara os cursos da mesma combinação. — = curso único na combinação, sem outro para comparar; não indica falta de demanda nem baixa oportunidade. ' + U.SEM_CURSO + ' = menos de dois fatores diferenciam os cursos.';
      var lst = c.comb.slice(0, N);
      html = '<div class="mx mx--comb" style="--nr:' + lst.length + ';--rhmax:104px"><div class="mx__h">Segmento</div><div class="mx__h mx__h--c">Resultado do Segmento</div><div class="mx__h">Tipo de curso melhor posicionado</div><div class="mx__h">Cursos pontuados</div>' +
        lst.map(function (x) {
          return '<div class="mx__n"><span class="pos">' + x.posicao + '</span><span><b>' + esc(x.segmento) + '</b><small>' + esc(x.eixo) + '</small></span></div><div class="mx__c">' + tile(x.total, 'mx__t--tot') + '</div>' +
            '<div class="mx__tp"><span>' + esc(x.tipo || SEM) + '</span>' + tile(x.tipoNota) + '</div>' +
            '<div class="mx__ks">' + (x.cursos.length ? x.cursos.map(function (k) { return '<span class="mx__k mx__k--n' + banda(k.nota) + '"><span>' + esc(k.nome) + '</span><b>' + U.notaCurso(k) + '</b></span>'; }).join('') : '<span class="muted sm">' + U.SEM_CURSO + '</span>') + '</div>';
        }).join('') + '</div>';
    } else {
      var lista, fatores, rot = nivel === 'eixo' ? 'Eixo' : (nivel === 'tipo' ? 'Tipo de curso' : 'Segmento');
      if (nivel === 'tipo') { var t = AN.oportunidadesTipo(m); lista = t.ranking.slice(0, N); fatores = AN.FATORES.filter(function (f) { return t.fatores.indexOf(f.id) >= 0; }); nota += ' Tipo de curso usa 3 fatores (mercado de trabalho, interesse do público e execução); resultado com ao menos 2 deles.'; }
      else { var o = AN.oportunidades(m, nivel); lista = o.ranking.slice(0, N); fatores = AN.FATORES; nota += ' Resultado integrado com ao menos 4 dos 5 fatores.'; }
      html = '<div class="mx" style="--nf:' + fatores.length + ';--nr:' + lista.length + '"><div class="mx__h"><span class="mx__ht">' + rot + '</span><span class="mx__hs"></span></div>' + fatores.map(function (f) { return '<div class="mx__h mx__h--c"><span class="mx__ht">' + esc(f.nome) + '</span><span class="mx__hs">' + U.selo(f.origem) + '</span></div>'; }).join('') + '<div class="mx__h mx__h--c"><span class="mx__ht">Resultado integrado</span><span class="mx__hs">' + U.selo('calculado') + '</span></div>' +
        lista.map(function (x) {
          return '<div class="mx__n"><span class="pos">' + x.posicao + '</span><span><b>' + esc(x.nome) + '</b>' + (x.eixo && nivel === 'segmento' ? '<small>' + esc(x.eixo) + '</small>' : '') + '</span></div>' +
            fatores.map(function (f) { var v = x.fatores[f.id]; return '<div class="mx__c">' + tile(U.ok(v) ? v / 10 : null) + '</div>'; }).join('') +
            '<div class="mx__c mx__c--tot"><span class="mx__b"><i class="mx__bi mx__bi--n' + banda(x.total) + '" style="width:' + (U.ok(x.total) ? Math.max(4, x.total * 10) : 0) + '%"></i><b>' + U.nota(x.total) + '</b></span></div>';
        }).join('') + '</div>';
    }
    return html + legenda + '<p class="nota">' + esc(nota) + '</p>';
  }
  function telaOportunidades(c) {
    var dMet = '<p class="txt">Cada componente recebe uma posição de 0 a 100 entre as categorias do mesmo nível: (posição − 1) ÷ (n − 1) × 100. Empatados recebem a mesma posição (a menor do grupo), e componentes com valores todos iguais não entram. O fator é a média dos seus componentes, e o resultado integrado é a média simples dos fatores disponíveis, com pesos iguais e ao menos 4 dos 5. Dado ausente não vira zero. A remuneração mediana só entra com ao menos ' + MG.fontes.rais.minimoRemuneracoes + ' remunerações válidas.</p>' +
      '<p class="txt"><b>Tipo de curso:</b> avaliado para o município como um todo, por mercado de trabalho, interesse e execução (ao menos 2 dos 3). Aperfeiçoamento não tem relação com o emprego formal: não usa mercado de trabalho e a nota é multiplicada por 0,30. Tipos técnicos são multiplicados por 0,70 quando a escolaridade compatível está abaixo do P25 de Minas Gerais.</p>' +
      '<p class="txt"><b>Cursos:</b> posição entre os cursos da mesma combinação de segmento e tipo, em até quatro fatores (sem concorrência), com ao menos 2 que os diferenciem. Sem isso, o curso não é recomendado. Curso único na combinação não tem nota, por falta de comparador.</p>' +
      '<ul class="fat">' + AN.FATORES.map(function (f) { return '<li><b>' + esc(f.nome) + '</b> <span class="selos">' + U.selo(f.origem) + '</span><small>' + f.comps.map(function (k) { return esc(k.nome) + (k.dir < 0 ? ' (menor é melhor)' : ''); }).join(' · ') + '</small></li>'; }).join('') + '</ul>' +
      '<p class="nota">' + U.selo('calculado') + ' combina dados públicos (RAIS, CAGED, Receita Federal, INEP e CNAP), sem ajuste nem variação, com a ligação simulada dos cursos da InovaPro às ocupações, às atividades econômicas e aos cursos técnicos. ' + U.selo('simulado') + ' interesse e execução, criados para a demonstração. Os componentes públicos usam totais: volume econômico maior não significa especialização local. Em 500 redes sorteadas com as mesmas regras, o primeiro segmento coincidiu com o apresentado em 38% dos casos, em média. As recomendações demonstram a metodologia em cenários sintéticos, sem validade preditiva no mercado real.</p>' + fonte(F.opp);
    var ctl = '<div class="ctl"><label>Nível de análise<select id="ctl-nivel">' + NIVEIS.map(function (n) { return '<option value="' + n[0] + '"' + (n[0] === ESTADO.nivel ? ' selected' : '') + '>' + n[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>Quantidade exibida<select id="ctl-topn">' + [3, 4, 5, 6, 7].map(function (n) { return '<option' + (n === ESTADO.topN ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<span class="ctl__e">' + btnDet('Como é calculado', dMet, 'Como é calculado') + '</span></div>';
    return '<div class="cv__g cv--opp"><section class="pn pn--tab"><div class="pn__h"><h3>Oferta prioritária · resultados por ' + esc(NIVEIS.filter(function (n) { return n[0] === ESTADO.nivel; })[0][1]) + '</h3></div>' + ctl + '<div id="opp-tab">' + matrizOportunidades(c, ESTADO.nivel, ESTADO.topN) + '</div>' + fontePn(F.opp) + '</section></div>';
  }

  /* ---------- 6. Infraestrutura e produção ---------- */
  function faixaTxt(a, u) { return 'faixa empírica ' + n0(a[0]) + '–' + n0(a[1]) + (u || ''); }
  function textoReferencia(I) {
    var d = I.dim;
    if (!d.confiavel) return d.mensagem;
    return 'A unidade é estimada em ~ ' + n0(d.ambientes) + ' ambientes pedagógicos, com faixa empírica de ' + n0(d.ambFaixa[0]) + ' a ' + n0(d.ambFaixa[1]) + ' ambientes. A área pedagógica de referência é de ~ ' + n0(d.area) + ' m², correspondendo a uma área construída total de ~ ' + n0(d.construida[1]) + ' m², com faixa empírica de ' + n0(d.construida[0]) + ' a ' + n0(d.construida[2]) + ' m².';
  }
  function textoReferenciaCurta(I) {
    var d = I.dim;
    if (!d.confiavel) return d.mensagem;
    return 'Referência empírica de ~ ' + n0(d.ambientes) + ' ambientes (faixa de ' + n0(d.ambFaixa[0]) + ' a ' + n0(d.ambFaixa[1]) + '), ~ ' + n0(d.area) + ' m² de área pedagógica e ~ ' + n0(d.construida[1]) + ' m² de área construída (faixa de ' + n0(d.construida[0]) + ' a ' + n0(d.construida[2]) + ' m²).';
  }
  var TXT_FIS_EXTRAP = 'As matrículas projetadas estão na amplitude das unidades da rede, por isso há estimativa física. Mas elas próprias são extrapoladas pela população, o que aumenta a incerteza.';
  function textoExtrapolacao(d) { return 'A população de 14 anos ou mais está ' + (d.extrapolada === 'acima' ? 'acima da maior' : 'abaixo da menor') + ' sede usada no modelo. As matrículas e as horas são uma extrapolação e têm incerteza maior do que a faixa indica.'; }
  function telaInfra(c) {
    var I = c.infra, d = I.dim;
    var prod = pn('Produção educacional projetada', kps([
      kp('Matrículas anuais projetadas', '~ ' + n0(d.M), (d.extrapolada ? 'estimativa extrapolada · ' : '') + faixaTxt(d.faixaM), { extra: fxBar(d.M, d.faixaM) }), kp('Carga horária institucional anual', '~ ' + n0(d.chInst), faixaTxt(d.chInstFaixa) + ' h', { extra: fxBar(d.chInst, d.chInstFaixa) }), kp('Horas-turma anuais projetadas', '~ ' + n0(d.ch), faixaTxt(d.chFaixa) + ' h', { extra: fxBar(d.ch, d.chFaixa) })], 'kps--3 kps--big') + (d.extrapolada ? '<p class="pn__t">' + esc(textoExtrapolacao(d)) + '</p>' : ''),
      { selo: 'calculado', sub: 'Produção de um ano, estimada pela população de 14 anos ou mais e pela rede. Faixa empírica: erros observados na validação; a das horas é conservadora.', fonte: [R.censo, R.prod] });
    var semEst = function (r) { return kp(r, 'Estimativa indisponível', 'Faixa empírica: indisponível', { cls: 'kp--ind' }); };
    var fis = pn('Infraestrutura projetada', !d.confiavel ? kps([semEst('Ambientes pedagógicos estimados'), semEst('Área pedagógica estimada'), semEst('Área construída estimada')], 'kps--3 kps--big') + '<p class="pn__t">' + esc(d.mensagem) + '</p>' : kps([
      kp('Ambientes pedagógicos estimados', '~ ' + n0(d.ambientes), faixaTxt(d.ambFaixa), { extra: fxBar(d.ambientes, d.ambFaixa) }), kp('Área pedagógica estimada', '~ ' + n0(d.area) + ' m²', faixaTxt(d.areaFaixa.map(Math.round), ' m²'), { extra: fxBar(d.area, d.areaFaixa) }), kp('Área construída estimada', '~ ' + n0(d.construida[1]) + ' m²', faixaTxt([d.construida[0], d.construida[2]].map(Math.round), ' m²'), { extra: fxBar(d.construida[1], [d.construida[0], d.construida[2]]) })], 'kps--3 kps--big') + (d.extrapolada ? '<p class="pn__t">' + TXT_FIS_EXTRAP + '</p>' : ''),
      { selo: 'calculado', sub: 'Espaço físico necessário para a produção projetada.', fonte: F.fis });
    var dCur = '<p class="txt">Cada curso recomendado indica os tipos de ambiente que normalmente exige.</p>' +
      tab([{ t: 'Segmento' }, { t: 'Tipo de curso' }, { t: 'Curso recomendado' }, { t: 'Ambientes pedagógicos' }], I.cursosDirecionadores.map(function (x) {
        return [esc(x.segmento), esc(x.tipo || SEM), esc(x.curso), x.ambientes.map(function (a) { return esc(a.tipo) + ' <small>(' + esc(a.papel.toLowerCase()) + ')</small>'; }).join(' · ')];
      })) + '<div class="fonte-linhas">' + fonte([R.fis, R.prod]) + '</div>';
    var totAmb = I.linhas.reduce(function (s, l) { return s + l.qtd; }, 0);
    var amb = pn('Ambientes pedagógicos', '<p class="pn__t">Cursos direcionadores: <b>' + I.nCursos + ' cursos</b> de ' + I.segmentosDir.length + ' segmentos. Cada curso recomendado indica o tipo de ambiente de que precisa; a maioria usa a sala convencional.</p>' +
      (!d.confiavel ? tab([{ t: 'Ambiente' }, { t: 'Cursos direcionadores' }], I.linhas.map(function (l) { return [esc(l.tipo), esc(l.uso)]; }), 'tb--amb2') : tab([{ t: 'Ambiente' }, { t: 'Qtd.', num: true }, { t: 'Cursos direcionadores' }], I.linhas.map(function (l) { return [esc(l.tipo), String(l.qtd), esc(l.uso)]; }).concat([['<b>Total recomendado</b>', '<b>' + totAmb + '</b>', '<b>' + I.nCursos + ' cursos</b>']]), 'tb--amb')),
      { selo: 'calculado', cls: 'pn--amb', acao: btnDet('Cursos direcionadores de ambientes pedagógicos', dCur, 'Ver ambientes por curso'), fonte: [R.fis, R.prod] });
    var ref = pn('Referência preliminar de infraestrutura', '<p class="pn__t">' + esc(textoReferenciaCurta(I)) + '</p>', { cls: 'pn--nota', fonte: F.fis });
    return '<div class="cv__g cv--inf"><div class="cv__col cv__col--a">' + prod + fis + '</div><div class="cv__col cv__col--b">' + amb + ref + '</div></div>';
  }

  /* ---------- 7. Similaridade com unidades existentes ---------- */
  var BANDA = { proxima: ['Referência próxima', 'fav'], pouco_proxima: ['Referência pouco próxima', 'mod'], sem_referencia_suficiente: ['Sem referência suficientemente próxima', 'desf'] };
  var BANDA_CURTA = { proxima: 'Próxima', pouco_proxima: 'Pouco próxima', sem_referencia_suficiente: 'Insuficientemente próxima' };
  function cartaoSim(titulo, origem, lista, ehOferta, expl, fnt) {
    if (lista.indisponivel) return '<section class="pn sim"><div class="pn__h"><h3>' + esc(titulo) + '</h3>' + U.selo(origem) + '</div><div class="pn__b"><p class="sim__ref">Estimativa indisponível</p><p class="muted sm">' + esc(lista.mensagem) + '</p></div>' + fontePn(fnt) + '</section>';
    var p = lista.top[0];
    var linhas = lista.top.map(function (x, i) { return [(i + 1) + 'º ' + esc(x.nome), ehOferta ? U.nota(x.nota) + ' de 10' : esc(x.pctTexto), badge(BANDA[x.faixa][1], BANDA_CURTA[x.faixa])]; });
    var det = tab([{ t: 'Referência' }, { t: ehOferta ? 'Fator de aderência' : 'Percentil' }, { t: 'Classificação' }], linhas) + '<p class="nota">' + esc(expl) + '</p>' + fonte(fnt);
    return '<section class="pn sim"><div class="pn__h"><h3>' + esc(titulo) + '</h3>' + U.selo(origem) + '</div><div class="pn__b"><p class="sim__ref">' + esc(p.nome) + '</p><p class="muted sm">' + (ehOferta ? 'Fator de aderência ' + U.nota(p.nota) + ' de 10' : esc(p.pctTexto)) + '</p><p>' + badge(BANDA[p.faixa][1], BANDA[p.faixa][0]) + '</p>' + (lista.top.length > 1 ? '<ul class="sim__out"><small>Outras referências</small>' + lista.top.slice(1).map(function (x, i) { return '<li>' + (i + 2) + 'º <b>' + esc(x.nome) + '</b></li>'; }).join('') + '</ul>' : '') + '</div><div class="pn__a">' + btnDet(titulo + ': 3 referências mais próximas', det, 'Ver as 3 referências') + '</div>' + fontePn(fnt) + '</section>';
  }
  function interpretacao() {
    return '<section class="pn pn--interp"><div class="pn__h"><h3>Como interpretar as similaridades</h3></div>' + tab([{ t: 'Tipo de similaridade' }, { t: 'Próxima' }, { t: 'Pouco próxima' }, { t: 'Insuficientemente próxima' }], [
      ['Territorial, operacional e física', badge('fav', 'Até P50'), badge('mod', 'Acima de P50 até P90'), badge('desf', 'Acima de P90')],
      ['Oferta educacional', badge('fav', '7 a 10'), badge('mod', '3 a menos de 7'), badge('desf', 'Abaixo de 3')]], 'tb--interp') +
      '<p class="nota">As quatro análises são independentes e nunca se combinam em uma nota única. P50 e P90 são percentis da distância de cada unidade da rede (na territorial, de cada município-sede) à mais parecida com ela; não são probabilidade de sucesso. Operação e oferta variam muito com o sorteio da rede sintética: demonstram o método.</p></section>';
  }
  function telaSimilaridade(c) {
    var S = c.sim;
    return '<div class="cv__g cv--sim"><div class="sims">' + cartaoSim('Similaridade territorial', 'calculado', S.territorial, false, 'Média das diferenças entre indicadores territoriais de mesmo peso (porte, crescimento, atividade e diversificação econômica, mercado de trabalho, centralidade e concorrência) do município e de cada sede. O percentil compara essa diferença com a que separa cada município-sede da sede mais parecida com ele.', F.terr) +
      cartaoSim('Similaridade de operação educacional', 'calculado', S.operacao, false, 'Distância, em escala logarítmica e com pesos iguais, entre matrículas anuais, carga horária institucional por matrícula e matrículas por turma projetadas e as de cada unidade. O percentil compara essa distância com a que separa cada unidade da rede da mais parecida com ela.', F.prod) +
      cartaoSim('Similaridade de oferta educacional', 'calculado', S.oferta, true, 'O fator de aderência (0 a 10) resume dois critérios: a cobertura, parte das matrículas projetadas na oferta prioritária (Segmento e Tipo de curso) que está em combinações já executadas pela unidade, e a composição, semelhança entre as proporções projetadas e as executadas. A ordem segue a cobertura, depois a composição e, por último, o peso dessas combinações na oferta da unidade; por isso, o fator nem sempre diminui do 1º ao 3º.', F.prod) +
      cartaoSim('Similaridade de dimensionamento físico', 'calculado', S.fisica, false, 'Média das diferenças, em escala logarítmica e com pesos iguais, entre ambientes pedagógicos e área pedagógica projetados e os de cada unidade; a área construída não entra. O percentil compara essa média com a que separa cada unidade da rede da mais parecida com ela.', F.fis) + '</div>' + interpretacao() + '</div>';
  }

  /* ---------- 8. Conclusões · Síntese executiva ---------- */
  function sintese(c) {
    var m = c.m, av = c.av, dims = av.dimensoes.filter(function (d) { return d.nota != null; }), ord = dims.slice().sort(function (a, b) { return b.nota - a.nota; });
    var fortes = ord.filter(function (d) { return d.nota >= 7.5; }), restr = ord.filter(function (d) { return d.nota <= 2.5; });
    var fortes2 = fortes.length ? fortes : (ord.length ? [ord[0]] : []), atencao = restr.length ? restr : (ord.length ? [ord[ord.length - 1]] : []);
    atencao = atencao.filter(function (d) { return fortes2.indexOf(d) < 0; });
    var zeros = []; av.dimensoes.forEach(function (d) { d.indicadores.forEach(function (i) { if (i.pontos === 0) zeros.push({ dim: d.nome, nome: i.nome }); }); });
    var oferta = c.comb.slice(0, 3), I = c.infra, S = c.sim, cid = av.classe ? av.classe.id : null;
    var prox = { muito_alta: 'Avançar para o detalhamento da oferta, da infraestrutura e da carga horária projetada.', alta: 'Avançar para o detalhamento da oferta e da infraestrutura, acompanhando os pontos de atenção.',
      intermediaria: 'Aprofundar os diagnósticos antes de decidir; avaliar formatos alternativos de presença, como oferta itinerante.', baixa: 'Não priorizar a implantação agora; reavaliar quando os pontos de atenção mudarem ou considerar presença por oferta itinerante.', muito_baixa: 'Não recomendar a implantação nas condições atuais.' };
    var frase = { muito_alta: 'condições muito favoráveis de viabilidade', alta: 'condições favoráveis de viabilidade', intermediaria: 'condições intermediárias de viabilidade', baixa: 'condições desfavoráveis de viabilidade', muito_baixa: 'condições muito desfavoráveis de viabilidade' };
    var conds = [];
    if (restr.length) conds.push('Resultado desfavorável em ' + juntar(restr.map(function (d) { return d.nome; })) + '.');
    if (fortes.length) conds.push('Resultado favorável em ' + juntar(fortes.map(function (d) { return d.nome; })) + '.');
    if (!fortes.length && !restr.length) conds.push('Sem dimensão com resultado extremo: nenhum fator isolado define a decisão.');
    if (av.parcial) conds.push('Avaliação parcial: itens sem dados ficaram fora do cálculo.');
    var rationale = cid ? m.nome + ' apresenta ' + frase[cid] + ' para a implantação de uma nova unidade InovaPro, com pontuação ' + U.nota(av.global) + '/10.' : 'Não há dados suficientes para avaliar ' + m.nome + '.';
    return { lead: av.classe ? m.nome + ' apresenta ' + av.classe.rotulo.toLowerCase() + ' para a implantação de uma nova unidade InovaPro.' : rationale,
      fortes: fortes2, atencao: atencao, restritivas: restr, favoraveis: fortes, zeros: zeros, oferta: oferta, infra: I, similar: S.territorial.top[0], proximo: cid ? prox[cid] : null, parcial: av.parcial,
      condicoes: conds, rationale: rationale, headline: av.classe ? av.classe.rotulo : 'Evidências insuficientes',
      aviso: 'Território, mercado de trabalho, concorrência e centralidade vêm de fontes públicas; demanda revelada, execução, ambientes e rede InovaPro são valores simulados para esta demonstração.' };
  }
  function detalheOferta(c, x, i) {
    var fav = [], aten = [];
    AN.FATORES.forEach(function (f) { var v = x.fatores[f.id]; if (v == null) return; if (v >= 67) fav.push(f.nome + ' · ' + U.nota(v / 10)); else if (v < 33) aten.push(f.nome + ' · ' + U.nota(v / 10)); });
    var m = c.m, tot = m.escolaridade.reduce(function (s, e) { return s + (e.pessoas || 0); }, 0), sup = m.escolaridade.filter(function (e) { return e.ordem >= 3; }).reduce(function (s, e) { return s + (e.pessoas || 0); }, 0);
    var li = function (a, v) { return a.length ? '<ul class="lista">' + a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="muted">' + v + '</p>'; };
    return '<p class="txt"><b>' + (i + 1) + 'º · ' + esc(x.segmento) + '</b> — tipo de curso ' + esc(x.tipo || SEM) + '. Resultado do segmento ' + U.nota(x.total) + ' de 10.</p>' +
      (x.cursos.length ? dlgTitulo('Cursos do portfólio mais bem pontuados') + '<ul class="lista">' + x.cursos.map(function (k) { return '<li>' + esc(k.nome) + ' · <b>' + U.notaCurso(k) + '</b></li>'; }).join('') + '</ul>' + (x.cursos.some(function (k) { return k.motivo === 'unico'; }) ? '<p class="nota">— = curso único na combinação, sem outro para comparar. Isso não indica falta de demanda nem baixa oportunidade.</p>' : '') : dlgTitulo('Cursos do portfólio') + '<p class="nota">' + U.SEM_CURSO + ': menos de dois fatores diferenciam os cursos desta combinação, por falta de dado ou por valores iguais. O segmento e o tipo de curso continuam indicados, mas nenhum curso é destacado.</p>') +
      dlgTitulo('Evidências que sustentam esta proposta') + li(fav, 'Nenhum fator com resultado alto.') +
      dlgTitulo('Pontos de atenção') + li(aten, 'Nenhum fator com resultado baixo.') + dlgTitulo('Adequação ao público') +
      '<p class="txt">' + (tot ? U.prop(sup / tot, 0) + ' da população de 18 anos ou mais tem ensino médio completo ou mais' : 'Escolaridade sem dados') + '; índice de envelhecimento ' + (m.indDemografico && U.ok(m.indDemografico.indice_envelhecimento) ? n1(m.indDemografico.indice_envelhecimento) : SEM) + '.</p>' +
      dlgTitulo('Aderência às Diretrizes InovaPro') + '<ul class="lista">' + (AN.diretrizes(x).length ? AN.diretrizes(x).map(function (d) { return '<li><b>' + d.id + ' · ' + esc(d.nome) + '.</b> ' + esc(d.texto) + ' <em>' + esc(d.motivo) + '</em></li>'; }).join('') : '<li class="muted">Nenhuma diretriz identificada nesta recomendação. As diretrizes não filtram nem ordenam as ofertas: apenas apontam a aderência dos cursos recomendados.</li>') + '</ul>';
  }
  function telaConclusoes(c) {
    var s = sintese(c), av = c.av, cls = nivelCls(av), I = c.infra, d = I.dim, S = c.sim;
    var nv = av.classe ? av.classe.nivel : 0, curto = function (x) { return String(x).replace(' relacionado ao portfólio', '').replace(' formal', ''); };
    var dimsLi = av.dimensoes.map(function (dm) { var k = U.clsNota(dm.nota); return '<li class="d--' + k + '"><span>' + esc(curto(dm.nome)) + '</span><i><b style="width:' + (U.ok(dm.nota) ? Math.max(3, dm.nota * 10) : 0) + '%"></b></i><em>' + U.nota(dm.nota) + '</em></li>'; }).join('');
    var pts = function (arr) { return arr.length ? '<ul>' + arr.map(function (dm) { return '<li>' + esc(curto(dm.nome)) + ' · <b>' + U.nota(dm.nota) + '</b></li>'; }).join('') + '</ul>' : '<ul><li>—</li></ul>'; };
    var atenc = s.atencao.slice(0, 3); 
    var viab = '<section class="pn pn--viabc" style="--c:var(--cor-nivel-' + (nv || 3) + ');--f:var(--cor-nivel-' + (nv || 3) + '-fundo)"><div class="pn__h"><h3>Condições de viabilidade</h3></div>' +
      '<div class="vc__top"><div class="vc__tile"><div class="vc__n"><strong>' + U.nota(av.global) + '</strong><span>/10</span></div><em>' + esc(av.classe ? av.classe.rotulo : SEM) + '</em></div><ul class="vc__dims">' + dimsLi + '</ul></div>' +
      '<div class="vc__cards"><div class="vc__c vc__c--fav"><h5>Pontos favoráveis</h5>' + pts(s.fortes.slice(0, 3)) + '</div><div class="vc__c vc__c--desf"><h5>Pontos de atenção</h5>' + pts(atenc) + (s.parcial ? '<p>Avaliação parcial: itens sem dados ficaram fora do cálculo.</p>' : '') + '</div></div>' +
      '<p class="vc__prox"><b>Próximo passo:</b> ' + esc(s.proximo || SEM) + '</p></section>';
    var cards = s.oferta.map(function (x, i) {
      return '<article class="of"><div class="of__c"><h4><span class="of__n">' + (i + 1) + 'º</span>' + esc(x.segmento) + ' <span class="idx idx--' + heat(x.total) + '">' + U.nota(x.total) + '</span></h4><p class="muted sm">' + esc(x.tipo || SEM) + (U.ok(x.tipoNota) ? ' · ' + U.nota(x.tipoNota) : '') + '</p>' +
        '<ul class="lista lista--s">' + (x.cursos.length ? '' : '<li class="muted">' + U.SEM_CURSO + '</li>') + x.cursos.slice(0, 2).map(function (k) { return '<li><span title="' + esc(k.nome) + '">' + esc(k.nome) + '</span> <b>' + U.notaCurso(k) + '</b></li>'; }).join('') + '</ul>' +
        '<p class="dir">' + (AN.diretrizes(x).length ? AN.diretrizes(x).map(function (q) { return '<span title="' + esc(q.nome) + '">' + q.id + '</span>'; }).join('') : '<em>Sem diretriz identificada</em>') + '</p>' + btnDet((i + 1) + 'º ' + x.segmento + ': evidências e diretrizes', detalheOferta(c, x, i), 'Evidências e diretrizes') + '</div></article>';
    }).join('');
    var oferta = pn('Oferta prioritária', '<div class="ofs">' + (cards || vazio('Nenhuma oferta prioritária identificada.')) + '</div>', { sub: 'Até três combinações de Segmento e Tipo de curso, com cursos do portfólio e diretrizes atendidas (D1, D2 e D5).' });
    var prod = pn('Produção e infraestrutura projetadas', tab([{ t: 'Indicador' }, { t: 'Valor principal', num: true }, { t: 'Faixa empírica', num: true }], [
      [(d.extrapolada ? 'Matrículas anuais (extrapoladas)' : 'Matrículas anuais projetadas'), '~ ' + n0(d.M), n0(d.faixaM[0]) + '–' + n0(d.faixaM[1])], ['CH institucional anual', '~ ' + n0(d.chInst), n0(d.chInstFaixa[0]) + '–' + n0(d.chInstFaixa[1])], ['Horas-turma anuais', '~ ' + n0(d.ch), n0(d.chFaixa[0]) + '–' + n0(d.chFaixa[1])]
    ].concat(!d.confiavel ? ['Ambientes pedagógicos', 'Área pedagógica (m²)', 'Área construída (m²)'].map(function (r) { return [r, 'Estimativa indisponível', 'Indisponível']; }) : [
      ['Ambientes pedagógicos', '~ ' + n0(d.ambientes), d.ambFaixa[0] + '–' + d.ambFaixa[1]], ['Área pedagógica (m²)', '~ ' + n0(d.area), n0(d.areaFaixa[0]) + '–' + n0(d.areaFaixa[1])], ['Área construída (m²)', '~ ' + n0(d.construida[1]), n0(d.construida[0]) + '–' + n0(d.construida[2])]])) + (d.confiavel ? '' : '<p class="nota" title="' + esc(d.mensagem) + '">Porte fora da amplitude das unidades da rede: sem estimativa física confiável.</p>'));
    var mini = function (r, ref) { return !ref ? '<div class="mini"><span class="mini__r">' + r + '</span><strong>Não disponível</strong><span class="muted sm">Sem estimativa física confiável</span></div>' : '<div class="mini"><span class="mini__r">' + r + '</span><strong>' + esc(ref.nome) + '</strong>' + badge(BANDA[ref.faixa][1], BANDA_CURTA[ref.faixa]) + '</div>'; };
    var sim = pn('Similaridade com unidades existentes', '<div class="minis">' + mini('Territorial', S.territorial.top[0]) + mini('Operação educacional', S.operacao.top[0]) + mini('Oferta educacional', S.oferta.top[0]) + mini('Dimensionamento físico', S.fisica.top[0]) + '</div>', { sub: 'Referência mais próxima em cada análise; elas não se combinam em nota única.', });
    return '<div class="cv__g cv--conc">' + viab + oferta + prod + sim + '</div>';
  }

  /* ---------- Fontes (lista com datas de atualização) ---------- */
  function telaFontes() {
    var col = new Intl.Collator('pt-BR', { numeric: true }), gs = FT.GRUPOS.slice().sort(function (a, b) { return col.compare(a.label, b.label); });
    return '<div class="cv__g cv--fon"><section class="pn pn--tab"><div class="tw tw--fit"><table class="tb tb--fon"><thead><tr><th scope="col">Fonte</th><th scope="col">Última atualização no aplicativo</th><th scope="col">Status</th></tr></thead><tbody>' +
      gs.map(function (g) { return '<tr><th scope="row">' + esc(g.label) + (g.nota ? '<small>' + esc(g.nota) + '</small>' : '') + '</th><td>' + esc(g.atualizado) + '</td><td>' + badge('fav', 'OK') + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
  }

  var RENDER = { territorio: telaTerritorio, mercado: telaMercado, demanda: telaDemanda, viabilidade: telaViabilidade, oportunidades: telaOportunidades, infra: telaInfra, similaridade: telaSimilaridade, conclusoes: telaConclusoes, fontes: telaFontes };

  /* ---------- seletor de município (campo com lista e seta) ---------- */
  var el = {};
  function semAcento(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function porNome(txt) { var q = semAcento(txt); return MG.municipios.filter(function (m) { return semAcento(m.nome) === q; })[0]; }
  var combo = { aberto: false, itens: [], ativo: -1 };
  function comboFiltrar(todos) {
    var q = todos ? '' : semAcento(el.busca.value);
    var lst = MG.municipios.filter(function (m) { return !q || semAcento(m.nome).indexOf(q) >= 0; });
    lst.sort(function (a, b) { var ia = semAcento(a.nome).indexOf(q), ib = semAcento(b.nome).indexOf(q); return (q ? (ia === 0 ? 0 : 1) - (ib === 0 ? 0 : 1) : 0) || a.nome.localeCompare(b.nome, 'pt-BR'); });
    return lst;
  }
  function comboDesenhar() {
    el.lista.innerHTML = combo.itens.length ? combo.itens.map(function (m, i) {
      return '<li role="option" id="op-' + m.codigo + '" data-cod="' + m.codigo + '" aria-selected="' + (i === combo.ativo ? 'true' : 'false') + '" class="' + (i === combo.ativo ? 'on ' : '') + (m.codigo === ESTADO.codigo ? 'sel' : '') + '"><span>' + esc(m.nome) + '</span><small>' + U.num(m.ind.pop) + ' hab.</small></li>';
    }).join('') : '<li class="vazio" role="option" aria-disabled="true">Nenhum município encontrado</li>';
    var a = el.lista.querySelector('.on'); if (a) { el.busca.setAttribute('aria-activedescendant', a.id); a.scrollIntoView({ block: 'nearest' }); } else el.busca.removeAttribute('aria-activedescendant');
  }
  function comboAbrir(todos) {
    combo.itens = comboFiltrar(todos);
    combo.ativo = todos ? Math.max(0, combo.itens.map(function (m) { return m.codigo; }).indexOf(ESTADO.codigo)) : (combo.itens.length ? 0 : -1);
    combo.aberto = true; el.lista.hidden = false; el.busca.setAttribute('aria-expanded', 'true'); el.seta.setAttribute('aria-expanded', 'true'); el.combo.classList.add('combo--aberto');
    comboDesenhar();
  }
  function comboFechar() { combo.aberto = false; el.lista.hidden = true; el.busca.setAttribute('aria-expanded', 'false'); el.seta.setAttribute('aria-expanded', 'false'); el.combo.classList.remove('combo--aberto'); el.busca.removeAttribute('aria-activedescendant'); }
  function comboEscolher(cod) { escolher(cod); comboFechar(); }
  function iniciarCombo() {
    el.seta.addEventListener('mousedown', function (e) { e.preventDefault(); });
    el.seta.addEventListener('click', function () { if (combo.aberto) { comboFechar(); } else { el.busca.focus({ preventScroll: true }); comboAbrir(true); } });
    el.busca.addEventListener('focus', function () { el.busca.select(); });
    var jaFoco = true;
    el.busca.addEventListener('mousedown', function () { jaFoco = document.activeElement === el.busca; });
    el.busca.addEventListener('mouseup', function (e) { if (!jaFoco) { e.preventDefault(); jaFoco = true; } });
    el.busca.addEventListener('click', function () { if (!combo.aberto) comboAbrir(true); });
    el.busca.addEventListener('input', function () {
      var m = porNome(el.busca.value);
      comboAbrir(false);
      if (m && m.codigo !== ESTADO.codigo) escolher(m.codigo);
      el.aviso.textContent = TXT_AVISO;
    });
    el.busca.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!combo.aberto) { comboAbrir(true); return; }
        if (!combo.itens.length) return;
        combo.ativo = (combo.ativo + (e.key === 'ArrowDown' ? 1 : -1) + combo.itens.length) % combo.itens.length; comboDesenhar();
      } else if (e.key === 'Enter') {
        if (combo.aberto && combo.ativo >= 0 && combo.itens[combo.ativo]) { e.preventDefault(); comboEscolher(combo.itens[combo.ativo].codigo); }
      } else if (e.key === 'Escape') {
        if (combo.aberto) { e.preventDefault(); comboFechar(); el.busca.value = mun(ESTADO.codigo).nome; }
      } else if (e.key === 'Tab') { comboFechar(); }
    });
    el.busca.addEventListener('blur', function () {
      setTimeout(function () {
        if (document.activeElement === el.busca) return;
        comboFechar();
        var m = porNome(el.busca.value);
        if (!m) { if (el.busca.value.trim()) el.aviso.textContent = 'Município não encontrado entre os 48 da lista; mantido ' + mun(ESTADO.codigo).nome + '.'; el.busca.value = mun(ESTADO.codigo).nome; }
      }, 120);
    });
    el.lista.addEventListener('mousedown', function (e) { e.preventDefault(); });
    el.lista.addEventListener('click', function (e) { var li = e.target.closest('li[data-cod]'); if (li) comboEscolher(li.getAttribute('data-cod')); });
    document.addEventListener('mousedown', function (e) { if (combo.aberto && !el.combo.contains(e.target)) { comboFechar(); el.busca.value = mun(ESTADO.codigo).nome; } });
  }
  var TXT_AVISO = '48 municípios disponíveis na demonstração: digite o nome ou use a seta para ver a lista.';

  function infoMunicipio(c) {
    var m = c.m;
    el.info.innerHTML = '<div class="mun-info__nome"><strong>' + esc(m.nome) + '</strong><span>/ MG</span></div><ul class="chips"><li>Região imediata: ' + esc(m.regiaoImediata) + '</li><li>' + U.num(m.ind.pop) + ' hab. (' + MG.fontes.populacaoEstimada.ano + ')</li><li>' + esc(m.regic.rotulo) + '</li></ul>';
  }
  function botoes() {
    var grupos = [['Diagnóstico', 3], ['Análise', 4], [GRUPO_CONC, 2]], todos = ABAS.concat([FONTES_TELA]), h = '';
    grupos.forEach(function (g) {
      var lst = todos.filter(function (t) { return t.grupo === g[0]; });
      h += '<div class="grp grp--' + lst.length + '"><h2 class="grp__t">' + esc(g[0]) + '</h2><div class="grp__b">' + lst.map(function (t) {
        return '<a class="dbtn" href="#/nova-unidade/' + t.id + '"><span class="dbtn__i">' + svgIcone(t.icone, 30) + '</span><span class="dbtn__n">' + esc(t.nome) + '</span><span class="dbtn__p">' + esc(t.pergunta) + '</span><span class="dbtn__go" aria-hidden="true">Abrir →</span></a>';
      }).join('') + '</div></div>';
    });
    el.botoes.innerHTML = h;
  }
  function escalar(stage, cv) {
    if (window.innerWidth < 900) { cv.style.transform = ''; cv.style.width = ''; cv.style.height = ''; return; }
    var W = stage.clientWidth, H = stage.clientHeight, s = Math.min(W / BASE_W, H / BASE_H);
    cv.style.width = (W / s).toFixed(1) + 'px'; cv.style.height = (H / s).toFixed(1) + 'px'; cv.style.transform = 'scale(' + s.toFixed(4) + ')';
  }
  function escala() { if (!el.stage || el.dash.hidden) return; escalar(el.stage, el.cv); }
  function desenharTela() {
    var c = atual(); if (!c) return;
    var t = aba(ESTADO.tela), i = ORDEM.indexOf(ESTADO.tela);
    DLG = {}; PREF = '';
    el.dkicker.textContent = t.grupo; el.dtitulo.textContent = t.nome; el.dperg.textContent = t.pergunta;
    el.dmun.innerHTML = '<strong>' + esc(c.m.nome) + '</strong><span>/ MG</span>';
    var ant = i > 0 ? ORDEM[i - 1] : null, prox = i >= 0 && i < ORDEM.length - 1 ? ORDEM[i + 1] : null;
    el.dant.hidden = !ant; if (ant) { el.dant.href = '#/nova-unidade/' + ant; el.dant.title = aba(ant).nome; }
    el.dprox.hidden = !prox; if (prox) { el.dprox.href = '#/nova-unidade/' + prox; el.dprox.title = aba(prox).nome; }
    el.cv.innerHTML = RENDER[ESTADO.tela](c);
    document.title = t.nome + ' · ' + c.m.nome + ' — PRISMA (InovaPro fictícia)';
    escala();
  }
  function mostrar(id) {
    var dash = !!id && !!RENDER[id];
    ESTADO.tela = dash ? id : null;
    el.home.hidden = dash; el.dash.hidden = !dash; el.topbar.hidden = dash;
    document.body.classList.toggle('modo-dash', dash);
    if (dash) { desenharTela(); window.scrollTo(0, 0); } else { infoMunicipio(atual()); }
  }
  function escolher(cod) {
    if (!cod || !mun(cod)) return;
    ESTADO.codigo = cod; window.PRISMA.estado = ESTADO;
    el.busca.value = mun(cod).nome; el.aviso.textContent = TXT_AVISO;
    infoMunicipio(atual());
    if (ESTADO.tela) desenharTela();
  }
  function abrirDialogo(k) {
    var d = DLG[k]; if (!d) return;
    el.dlgT.textContent = d.titulo; el.dlgC.innerHTML = d.html; el.dlg.showModal(); el.dlgC.scrollTop = 0;
  }

  /* ---------- download dos dashboards (um arquivo HTML, sem dependências externas) ---------- */
  function lerTexto(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); }); }
  function lerDataUrl(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); }).then(function (b) { return new Promise(function (ok, ko) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = ko; fr.readAsDataURL(b); }); });
  }
  var JS_EXPORT = '(function(){var BW=1280,BH=600,tabs=[].slice.call(document.querySelectorAll("[data-tab]")),ps=[].slice.call(document.querySelectorAll("[data-pane]")),dlg=document.getElementById("dlg"),D=JSON.parse(document.getElementById("dlg-dados").textContent),O=JSON.parse(document.getElementById("opp-dados").textContent),atual=ps[0].getAttribute("data-pane");' +
    'function fit(){var p=document.querySelector("[data-pane=\\""+atual+"\\"]"),st=p.parentNode,cv=p;if(innerWidth<900){cv.style.transform="";cv.style.width="";cv.style.height="";return}var W=st.clientWidth,H=st.clientHeight,s=Math.min(W/BW,H/BH);cv.style.width=(W/s).toFixed(1)+"px";cv.style.height=(H/s).toFixed(1)+"px";cv.style.transform="scale("+s.toFixed(4)+")"}' +
    'function mostrar(id){atual=id;ps.forEach(function(p){p.hidden=p.getAttribute("data-pane")!==id;p.parentNode.hidden=p.hidden});tabs.forEach(function(t){t.classList.toggle("on",t.getAttribute("data-tab")===id)});var t=tabs.filter(function(x){return x.classList.contains("on")})[0];document.getElementById("dash-titulo").textContent=t.textContent;fit()}' +
    'tabs.forEach(function(t){t.addEventListener("click",function(){mostrar(t.getAttribute("data-tab"))})});addEventListener("resize",fit);' +
    'document.addEventListener("click",function(e){var b=e.target.closest("[data-dlg]");if(b&&D[b.getAttribute("data-dlg")]){var d=D[b.getAttribute("data-dlg")];document.getElementById("dlg-titulo").textContent=d.titulo;document.getElementById("dlg-corpo").innerHTML=d.html;dlg.showModal()}if(e.target===dlg||e.target.closest("[data-fechar]"))dlg.close()});' +
    'document.addEventListener("change",function(e){if(e.target.id==="ctl-nivel"||e.target.id==="ctl-topn"){var n=document.getElementById("ctl-nivel").value,q=document.getElementById("ctl-topn").value;document.getElementById("opp-tab").innerHTML=O[n+"|"+q]}});mostrar(atual)})();';
  function exportarDashboards() {
    var c = atual(); if (!c) return Promise.reject(new Error('Sem município'));
    var guardaDlg = DLG, guardaPref = PREF, guardaNivel = ESTADO.nivel, guardaTop = ESTADO.topN, guardaTela = ESTADO.tela;
    return Promise.all([lerTexto('css/tema.css'), lerTexto('css/styles.css'), lerDataUrl('assets/logo-inovapro.png')]).then(function (r) {
      var all = {}, panes = '', tabs = '', opp = {};
      try {
        ORDEM.forEach(function (id, k) {
          DLG = {}; PREF = id + '-'; ESTADO.nivel = 'segmento'; ESTADO.topN = 5;
          var html = RENDER[id](c); Object.keys(DLG).forEach(function (q) { all[q] = DLG[q]; });
          panes += '<div class="stage"' + (k ? ' hidden' : '') + '><div class="cv" data-pane="' + id + '"' + (k ? ' hidden' : '') + '>' + html + '</div></div>';
          tabs += '<button type="button" class="exp-tab" data-tab="' + id + '">' + esc(aba(id).nome) + '</button>';
        });
        NIVEIS.forEach(function (n) { [3, 4, 5, 6, 7].forEach(function (q) { DLG = {}; PREF = 'o-'; opp[n[0] + '|' + q] = matrizOportunidades(c, n[0], q); }); });
      } finally { DLG = guardaDlg; PREF = guardaPref; ESTADO.nivel = guardaNivel; ESTADO.topN = guardaTop; ESTADO.tela = guardaTela; }
      var js = JS_EXPORT;
      var safe = function (o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ''); };
      return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dashboards · ' + esc(c.m.nome) + ' — PRISMA (InovaPro fictícia)</title><style>' + r[0] + '\n' + r[1] +
        '\n.exp-tabs{display:flex;gap:6px;flex-wrap:wrap;padding:6px 20px;background:var(--cor-superficie);border-bottom:1px solid var(--cor-linha)}.exp-tab{font:inherit;font-size:12.5px;font-weight:600;color:var(--cor-primaria);background:var(--cor-superficie);border:1.5px solid var(--cor-primaria-borda);border-radius:999px;padding:4px 12px;cursor:pointer}.exp-tab.on{background:var(--cor-primaria);color:var(--cor-sobre-primaria);border-color:var(--cor-primaria)}.stage[hidden]{display:none}</style></head>' +
        '<body class="modo-dash"><section class="dash-screen"><header class="dash-bar"><div class="dash-bar__t"><span class="dash-bar__k">PRISMA · Estudo de viabilidade · Nova Unidade</span><h1 id="dash-titulo"></h1></div><div class="dash-bar__m"><strong>' + esc(c.m.nome) + '</strong><span>/ MG</span></div><img class="topbar__logo" src="' + r[2] + '" alt="InovaPro"></header>' +
        '<nav class="exp-tabs" aria-label="Dashboards">' + tabs + '</nav>' + panes + '<footer class="dash-foot">Amostra para portfólio · InovaPro é uma instituição fictícia · Dados públicos mantidos; demais valores simulados.</footer></section>' +
        '<dialog id="dlg" class="dlg"><div class="dlg__h"><h2 id="dlg-titulo"></h2><button type="button" class="dlg__x" data-fechar aria-label="Fechar">×</button></div><div class="dlg__c" id="dlg-corpo"></div></dialog>' +
        '<script type="application/json" id="dlg-dados">' + safe(all) + '</script><script type="application/json" id="opp-dados">' + safe(opp) + '</script><script>' + js + '</script></body></html>';
    });
  }

  var pronto = false;
  function iniciar(id) {
    if (!pronto) {
      pronto = true;
      el = { busca: document.getElementById('busca-mun'), lista: document.getElementById('lista-mun'), seta: document.getElementById('combo-seta'), combo: document.getElementById('combo'), aviso: document.getElementById('aviso-mun'), info: document.getElementById('mun-info'), botoes: document.getElementById('botoes'),
        home: document.getElementById('est-home'), dash: document.getElementById('est-dash'), topbar: document.getElementById('est-topbar'), stage: document.getElementById('dash-stage'), cv: document.getElementById('dash-cv'),
        dkicker: document.getElementById('dash-kicker'), dtitulo: document.getElementById('dash-titulo'), dperg: document.getElementById('dash-pergunta'), dmun: document.getElementById('dash-mun'), dant: document.getElementById('dash-ant'), dprox: document.getElementById('dash-prox'),
        dlg: document.getElementById('dlg'), dlgT: document.getElementById('dlg-titulo'), dlgC: document.getElementById('dlg-corpo') };
      ESTADO.codigo = ESTADO.codigo || (mun('3167202') ? '3167202' : MG.municipios[0].codigo);
      window.PRISMA.estado = ESTADO;
      el.busca.value = mun(ESTADO.codigo).nome; el.aviso.textContent = TXT_AVISO;
      botoes(); iniciarCombo();
      el.cv.addEventListener('click', function (e) { var b = e.target.closest('[data-dlg]'); if (b) abrirDialogo(b.getAttribute('data-dlg')); });
      el.cv.addEventListener('change', function (e) {
        if (e.target.id === 'ctl-nivel') { ESTADO.nivel = e.target.value; desenharTela(); document.getElementById('ctl-nivel').focus(); }
        if (e.target.id === 'ctl-topn') { ESTADO.topN = +e.target.value; desenharTela(); document.getElementById('ctl-topn').focus(); }
      });
      el.dlg.addEventListener('click', function (e) { if (e.target === el.dlg || e.target.closest('[data-fechar]')) el.dlg.close(); });
      window.addEventListener('resize', escala);
      if (window.ResizeObserver) new ResizeObserver(escala).observe(el.stage);
    }
    mostrar(id || null);
  }

  window.PRISMA.estudo = { iniciar: iniciar, atual: atual, sintese: function (c) { return sintese(c); }, avaliacao: avaliacao, escolher: escolher, TXT_FIS_EXTRAP: TXT_FIS_EXTRAP, exportarDashboards: exportarDashboards,
    util: { periodoCaged: periodoCaged, nomeProprio: nomeProprio, heat: heat, banda: banda, juntar: juntar, sinal: sinal, VAB_SETORES: VAB_SETORES, BANDA: BANDA, BANDA_CURTA: BANDA_CURTA, GRUPOS_REGIC: GRUPOS_REGIC, NIVEIS: NIVEIS },
    ABAS: ABAS, IDS: ORDEM.slice(), aba: aba };
})();
