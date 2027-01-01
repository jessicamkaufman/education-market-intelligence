/* Página 3 — Relatório em PowerPoint.
 * O arquivo é montado sobre o MODELO DA INOVAPRO (templates/template.pptx, 20 × 11,25 pol.): a capa, o sumário, os slides de conteúdo e o
 * encerramento vêm do modelo (fundos, logo, faixa inferior, fontes Prompt); o gerador troca os textos e acrescenta os elementos do estudo.
 * Uma única especificação de slides (coordenadas em polegadas, as mesmas do modelo) alimenta a prévia em HTML e o XML do .pptx.
 * Tudo roda no navegador; nada é enviado para fora. As cores vêm de css/tema.css. */
(function () {
  'use strict';
  var RF = window.PRISMA.fontes.REF, U = window.PRISMA.util, E = window.PRISMA.estudo, MG = window.MG, FT = window.PRISMA.fontes, AN = window.PRISMA.analises;
  var SEM = U.SEM, SW = 20, SH = 11.25, EMU = 914400;
  var X0 = 1.5, W = 17, Y0 = 2.05, Y1 = 9.85, YB = 9.98; /* YB: limite inferior dos visuais (a faixa do modelo começa em 10,125 pol.) */
  var MODELO = 'templates/template.pptx';
  var F_LEVE = 'Prompt Light', F_NEG = 'Prompt Bold';
  var AUTORA = 'Jessica Marcela Kaufman';
  var RODAPE = 'InovaPro é uma instituição fictícia · Dados públicos mantidos; demais valores simulados';

  /* ---------- cores do tema (css/tema.css) ---------- */
  var C = null;
  function cores() {
    if (C) return C;
    var cs = getComputedStyle(document.documentElement), cv = document.createElement('canvas').getContext('2d');
    function hex(v) {
      cv.fillStyle = 'black'; cv.fillStyle = cs.getPropertyValue('--' + v).trim();
      var r = cv.fillStyle; if (r.charAt(0) === '#') return r.slice(1).toUpperCase();
      return r.match(/[\d.]+/g).slice(0, 3).map(function (n) { return ('0' + Math.round(+n).toString(16)).slice(-2); }).join('').toUpperCase();
    }
    var mapa = { pri: 'cor-primaria', priCla: 'cor-primaria-clara', priSua: 'cor-primaria-suave', priBor: 'cor-primaria-borda', sobre: 'cor-sobre-primaria', txt: 'cor-texto', txt2: 'cor-texto-2',
      lin: 'cor-linha', tri: 'cor-trilha', sup: 'cor-superficie', fav: 'cor-favoravel', favF: 'cor-favoravel-fundo', mod: 'cor-moderado', modF: 'cor-moderado-fundo', desf: 'cor-desfavoravel',
      desfF: 'cor-desfavoravel-fundo', sem: 'cor-sem-dados', semF: 'cor-sem-dados-fundo', realF: 'cor-selo-real-fundo', realT: 'cor-selo-real-texto', simF: 'cor-selo-sim-fundo', simT: 'cor-selo-sim-texto', calF: 'cor-indisp-selo-fundo', calT: 'cor-indisp-selo-texto',
      sDem: 'serie-demanda', sMer: 'serie-mercado', sCon: 'serie-concorrencia', sRede: 'serie-rede', sHom: 'serie-homens', sMul: 'serie-mulheres',
      zeb: 'cor-tabela-listra', zebH: 'cor-tabela-cabecalho', n1: 'cor-nivel-1', n1F: 'cor-nivel-1-fundo', n2: 'cor-nivel-2', n2F: 'cor-nivel-2-fundo', n3: 'cor-nivel-3', n3F: 'cor-nivel-3-fundo', n4: 'cor-nivel-4', n4F: 'cor-nivel-4-fundo', n5: 'cor-nivel-5', n5F: 'cor-nivel-5-fundo' };
    C = {}; Object.keys(mapa).forEach(function (k) { C[k] = hex(mapa[k]); });
    return C;
  }
  /* cor da classificação de viabilidade em cinco níveis (muito baixa → muito alta) */
  function porNivel(classe) { var c = cores(), n = classe ? classe.nivel : 0; return n ? { c: c['n' + n], f: c['n' + n + 'F'] } : { c: c.sem, f: c.semF }; }
  function mistura(hex, base, pct) {
    var a = [0, 2, 4].map(function (i) { return parseInt(hex.substr(i, 2), 16); }), b = [0, 2, 4].map(function (i) { return parseInt(base.substr(i, 2), 16); });
    return a.map(function (v, i) { return ('0' + Math.round(b[i] + (v - b[i]) * pct / 100).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function porClasse(cls) { var c = cores(); return cls === 'fav' ? { c: c.fav, f: c.favF } : (cls === 'mod' ? { c: c.mod, f: c.modF } : (cls === 'desf' ? { c: c.desf, f: c.desfF } : { c: c.sem, f: c.semF })); }

  /* ---------- especificação de slide ---------- */
  function Slide(tipo, titulo, pergunta) { this.tipo = tipo; this.titulo = titulo || ''; this.pergunta = pergunta || ''; this.itens = []; }
  Slide.prototype.rect = function (x, y, w, h, o) { this.itens.push({ k: 'r', x: x, y: y, w: w, h: h, o: o || {} }); return this; };
  Slide.prototype.texto = function (x, y, w, h, paras, o) {
    if (typeof paras === 'string') paras = [{ t: paras }];
    this.itens.push({ k: 't', x: x, y: y, w: w, h: h, p: paras, o: o || {} }); return this;
  };
  /* largura estimada (pol.) de um texto em Prompt, uma fonte larga */
  function larg(t, sz, neg) { return String(t).length * sz / 72 * (neg ? .57 : .52); }
  function ajusta(t, w, sz, neg, min) { while (sz > (min || 9) && larg(t, sz, neg) > w) sz -= .5; return sz; }

  /* ---------- componentes ---------- */
  function T(s, x, y, w, h, t, sz, o) { o = o || {}; return s.texto(x, y, w, h, [{ t: t, sz: sz, b: o.b, c: o.c, al: o.al }], { anchor: o.anchor || 't' }); }
  function pill(s, x, y, w, h, t, fill, col, sz, b) {
    s.rect(x, y, w, h, { fill: fill, r: h / 2 });
    return s.texto(x, y, w, h, [{ t: t, sz: sz || 11, b: b !== false, c: col, al: 'ctr' }], { anchor: 'm' });
  }
  function selo(s, xd, y, origem) {
    var c = cores(), sim = origem === 'simulado', cal = origem === 'calculado';
    pill(s, xd - 1.25, y, 1.25, .34, cal ? 'Calculado' : (sim ? 'Simulado' : 'Público'), cal ? c.calF : (sim ? c.simF : c.realF), cal ? c.calT : (sim ? c.simT : c.realT), 10.5);
  }
  /* Fonte única do slide: um só bloco no pé da área de trabalho, sem repetir em cada visual. Devolve o limite inferior dos visuais. */
  function fonteSlide(s, refs, ress) {
    var c = cores(), sz = 9, txt = 'Fonte: ' + (refs instanceof Array ? refs : [refs]).join('; ') + '.' + (ress ? ' ' + ress : ''), cpl = W / (sz / 72 * .54), n = Math.ceil(txt.length / cpl), hh = n * .15 + .05;
    s.texto(X0, YB - hh, W, hh, [{ t: txt, sz: sz, c: c.txt2 }], { anchor: 'b' });
    return YB - hh - .16;
  }
  function painel(s, x, y, w, h, titulo, origem, refs, ress) {
    var c = cores();
    s.rect(x, y, w, h, { fill: c.sup, line: c.lin, lw: 1, r: .16 });
    T(s, x + .3, y + .2, w - (origem ? 1.9 : .6), .5, titulo, ajusta(titulo, w - (origem ? 1.9 : .6), 18.5, true, 12), { b: true, c: c.txt, anchor: 'm' });
    if (origem) selo(s, x + w - .3, y + .28, origem);
    return y + .85;
  }
  function kpis(s, y, h, arr) {
    var yfim = y + h;
    var c = cores(), n = arr.length, g = .3, w = (W - g * (n - 1)) / n, kf = Math.min(1, h / 1.5);
    arr.forEach(function (k, i) {
      var cx = X0 + i * (w + g), si = k.o === 'simulado', ca = k.o === 'calculado';
      s.rect(cx, y, w, h, { fill: c.sup, line: c.lin, lw: 1, r: .14 });
      s.rect(cx + .3, y, w - .6, .07, { fill: c.pri });
      T(s, cx + .28, y + .2 * kf, w - .56, .34 * kf, k.r, ajusta(k.r, w - .56, 14.5), { c: c.txt2, anchor: 'm' });
      T(s, cx + .28, y + .55 * kf, w - .56 - (k.o ? 1.0 : 0), .62 * kf, k.v, ajusta(k.v, w - .56 - (k.o ? 1.0 : 0), 28, true, 15), { b: true, c: c.pri, anchor: 'm' });
      T(s, cx + .28, y + 1.17 * kf, w - .56, .3 * kf, k.s || '', ajusta(k.s || '', w - .56, 13.5, false, 9.5), { c: c.txt2, anchor: 'm' });
      if (k.o) pill(s, cx + w - .28 - .9, y + .71 * kf, .9, .3 * kf, ca ? 'Calculado' : (si ? 'Simulado' : 'Público'), ca ? c.calF : (si ? c.simF : c.realF), ca ? c.calT : (si ? c.simT : c.realT), 9.5);
    });
    return yfim;
  }
  function barras(s, x, y, w, itens, o) {
    o = o || {}; var c = cores(), rh = o.rh || .44, lw = o.lw || w * .42, vw = o.vw || 1.15, max = o.max || Math.max.apply(null, itens.map(function (i) { return i.valor || 0; }).concat([1]));
    itens.forEach(function (it, i) {
      var yy = y + i * rh, tw = w - lw - vw - .25, f = Math.max(0, Math.min(1, (it.valor || 0) / max));
      T(s, x, yy, lw - .1, rh, it.rotulo, (o.quebra ? (o.sz || 14) : ajusta(it.rotulo, lw - .1, o.sz || 14, false, 9.5)), { c: c.txt, anchor: 'm' });
      s.rect(x + lw, yy + rh / 2 - .09, tw, .18, { fill: c.tri, r: .09 });
      if (f > 0) s.rect(x + lw, yy + rh / 2 - .09, Math.max(.18, tw * f), .18, { fill: it.cor || o.cor || c.sDem, r: .09 });
      T(s, x + w - vw, yy, vw, rh, it.texto, o.sz ? Math.min(o.sz, 14) : 14, { b: true, c: c.txt, al: 'r', anchor: 'm' });
    });
    return y + itens.length * rh;
  }
  function tabela(s, x, y, w, cols, linhas, o) {
    o = o || {}; var c = cores(), rh = o.rh || .5, sz = o.sz || 13.5, tot = cols.reduce(function (a, k) { return a + k.w; }, 0), xs = [], acc = 0;
    cols.forEach(function (k) { xs.push(x + acc / tot * w); acc += k.w; });
    s.rect(x, y, w, .42, { fill: c.zebH, r: .06 });
    cols.forEach(function (k, j) { T(s, xs[j] + .1, y, k.w / tot * w - .2, .42, k.t.toUpperCase(), 10.5, { b: true, c: c.pri, al: k.al, anchor: 'm' }); });
    linhas.forEach(function (l, i) {
      var yy = y + .48 + i * rh;
      if (i % 2 === 1 && o.zebra !== false) s.rect(x, yy, w, rh, { fill: c.zeb });
      l.forEach(function (cel, j) {
        var cw = cols[j].w / tot * w - .2, txt = cel && cel.t != null ? cel.t : cel;
        if (cel && cel.chip) { var pc2 = porClasse(cel.chip); pill(s, xs[j] + .1, yy + rh / 2 - .17, Math.min(cw, larg(txt, 11.5, true) + .4), .34, txt, pc2.f, pc2.c, 11.5); }
        else s.texto(xs[j] + .1, yy, cw, rh, [{ t: txt, sz: ajusta(String(txt), cw * 1.8, sz, j === 0, 9), b: j === 0, c: c.txt, al: cols[j].al }], { anchor: 'm' });
      });
    });
    s.rect(x, y + .48 + linhas.length * rh, w, .015, { fill: c.lin });
    return y + .48 + linhas.length * rh;
  }
  function chips(s, x, y, w, arr, o) {
    o = o || {}; var c = cores(), sz = o.sz || 12, h = .4, g = .15, xx = x, yy = y;
    arr.forEach(function (t) {
      var cw = Math.min(w, larg(t, sz) + .5);
      if (xx + cw > x + w + .001) { xx = x; yy += h + g; }
      pill(s, xx, yy, cw, h, t, c.priCla, c.pri, sz, false); xx += cw + g;
    });
    return yy + h;
  }
  function chipsEq(s, x, y, w, arr, o) {
    o = o || {}; var c = cores(), sz = o.sz || 12, h = .42, g = .18, n = arr.length, MAXL = 5, linhas = Math.max(1, Math.ceil(n / MAXL)), cols = Math.ceil(n / linhas), cw = (w - g * (cols - 1)) / cols, i = 0;
    for (var l = 0; l < linhas; l++) {
      var k = Math.min(cols, n - i);
      for (var q = 0; q < k; q++, i++) pill(s, x + q * (cw + g), y + l * (h + g), cw, h, arr[i], c.priCla, c.pri, ajusta(arr[i], cw - .3, sz, false, 9), false);
    }
    return y + linhas * (h + g) - g;
  }
  function kv(s, x, y, w, r, v, big) {
    var c = cores();
    T(s, x, y, w, .3, r.toUpperCase(), 10, { b: true, c: c.txt2, anchor: 'm' });
    T(s, x, y + .32, w, .6, v, ajusta(v, w * 1.8, big || 17, true, 11), { b: true, c: c.txt, anchor: 't' });
  }
  function notaCaixa(s, x, y, w, h, nota, tam) {
    var pc2 = porClasse(U.clsNota(nota));
    s.rect(x, y, w, h, { fill: pc2.f, r: .12 });
    s.texto(x, y, w, h, [{ t: U.nota(nota), sz: tam || 24, b: true, c: pc2.c, al: 'ctr' }, { t: 'de 10', sz: 10, c: pc2.c, al: 'ctr' }], { anchor: 'm' });
  }
  function num(v, c) { return U.num(v, c == null ? 0 : c); }
  /* matriz de oportunidades: células coloridas pela faixa de viabilidade da nota (0–2, 2–4, 4–6, 6–8, 8–10: vermelho escuro → verde escuro) e resultado integrado em barra */
  function tileP(s, x, y, w, h, n) {
    var c = cores();
    if (!U.ok(n)) { s.rect(x, y, w, h, { fill: c.semF, r: .1 }); T(s, x, y, w, h, '—', 14, { b: true, c: c.sem, al: 'ctr', anchor: 'm' }); return; }
    s.rect(x, y, w, h, { fill: c['n' + X.banda(n)], r: .1 });
    T(s, x, y, w, h, U.nota(n), 15, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' });
  }
  function matrizP(s, x, y, w, fatores, linhas, o) {
    o = o || {}; var c = cores(), rh = o.rh || .62, g = .08, nf = fatores.length, nw = w * (o.nw || .24), tw = w * .17, fw = (w - nw - tw - g * (nf + 1)) / nf, hh = o.hh || .62;
    T(s, x, y, nw, hh, (o.rot || 'Segmento').toUpperCase(), 10.5, { b: true, c: c.pri, anchor: 'm' });
    fatores.forEach(function (f, j) {
      var fx = x + nw + g + j * (fw + g);
      T(s, fx, y, fw, hh, f.nome.toUpperCase(), 9, { b: true, c: c.pri, al: 'ctr', anchor: 'm' });
    });
    var tx = x + nw + g + nf * (fw + g);
    T(s, tx, y, tw, hh, 'RESULTADO INTEGRADO', 9, { b: true, c: c.pri, al: 'ctr', anchor: 'm' });
    linhas.forEach(function (z, i) {
      var yy = y + hh + .06 + i * (rh + g);
      s.rect(x, yy, nw - .1, rh, { fill: c.priSua, line: c.lin, lw: .75, r: .1 });
      s.rect(x + .1, yy + rh / 2 - .17, .34, .34, { fill: c.pri, r: .17 }); T(s, x + .1, yy + rh / 2 - .17, .34, .34, String(z.posicao), 11, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' });
      T(s, x + .55, z.eixo ? yy + .02 : yy, nw - .7, z.eixo ? rh * .58 : rh, z.nome, ajusta(z.nome, nw - .7, 14, true, 10), { b: true, c: c.txt, anchor: 'm' });
      if (z.eixo) T(s, x + .55, yy + rh * .56, nw - .7, rh * .38, z.eixo, ajusta(z.eixo, nw - .7, 10, false, 8), { c: c.txt2, anchor: 'm' });
      fatores.forEach(function (f, j) { var v = z.fatores[f.id]; tileP(s, x + nw + g + j * (fw + g), yy, fw, rh, U.ok(v) ? v / 10 : null); });
      s.rect(tx, yy, tw, rh, { fill: c.tri, r: .1 });
      if (U.ok(z.total)) { s.rect(tx, yy, Math.max(.95, tw * z.total / 10), rh, { fill: c['n' + X.banda(z.total)], r: .1 }); T(s, tx + .14, yy, .9, rh, U.nota(z.total), 17, { b: true, c: c.sobre, anchor: 'm' }); }
      else T(s, tx, yy, tw, rh, '—', 17, { b: true, c: c.sem, al: 'ctr', anchor: 'm' });
    });
    return y + hh + .06 + linhas.length * (rh + g);
  }
  function legendaMatriz(s, x, y) {
    var c = cores(), sw = 1.3, g = .06, tot = 1.9 + 5 * (sw + g) + 1.9, x0 = x + (W - tot) / 2;
    T(s, x0, y, 1.8, .3, 'Menos favorável', 10.5, { b: true, c: c.txt, al: 'r', anchor: 'm' });
    ['0 a 2', '2 a 4', '4 a 6', '6 a 8', '8 a 10'].forEach(function (t, i) { var lx = x0 + 1.9 + i * (sw + g); s.rect(lx, y + .02, sw, .26, { fill: c['n' + (i + 1)], r: .05 }); T(s, lx, y + .02, sw, .26, t, 9.5, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' }); });
    T(s, x0 + 1.9 + 5 * (sw + g) + .1, y, 1.8, .3, 'Mais favorável', 10.5, { b: true, c: c.txt, anchor: 'm' });
  }


  /* ---------- conteúdo dos slides ----------
   * Estrutura do relatório: capa · sumário · resumo executivo (texto) · diagnóstico (território, mercado de trabalho,
   * atividade econômica, demanda/desempenho/concorrência) · viabilidade · oportunidades · infraestrutura e produção · similaridade · conclusões ·
   * notas metodológicas · encerramento. */
  var X = E.util;
  function refTexto(i) {
    var b = i.bench, f = function (v) { return U.valorIndicador(i.fmt, v); };
    if (i.regra === 'componentes') return 'ver componentes';
    if (i.regra === 'percentis') return 'P25 ' + f(b.p25) + ' · P50 ' + f(b.p50);
    if (i.regra === 'competicao') return 'máx. ' + f(b.max);
    return 'mín. ' + f(b.min) + ' · med. ' + f(b.mediana);
  }
  function rot(s, x, y, w, t) { T(s, x, y, w, .3, t.toUpperCase(), 10, { b: true, c: cores().txt2, anchor: 'm' }); }
  function chipN(v) { var n = U.ok(v) ? v / 10 : null; return { t: n == null ? '—' : U.nota(n), chip: X.heat(n) }; }
  function chipT(v) { return { t: U.ok(v) ? U.nota(v) : '—', chip: X.heat(v) }; }
  function para(t, sz, gap, c0) { return { t: t, sz: sz || 12.5, c: c0, gap: gap || 0 }; }

  function montar() {
    var c = cores(), dados = E.atual(), m = dados.m, av = dados.av, I = dados.infra, S = dados.sim, R = dados.res, sint = E.sintese(dados), slides = [], sec = {}, n0 = function (v) { return U.num(v, 0); };
    var d = I.dim, juntar = X.juntar, anoPop = MG.fontes.populacaoEstimada.ano;
    function conteudo(secao, titulo, perg) { var sd = new Slide('conteudo', titulo, perg || ''); slides.push(sd); sec[secao] = sec[secao] || [slides.length, slides.length]; sec[secao][1] = slides.length; return sd; }
    var dataHoje = new Date().toLocaleDateString('pt-BR'), hw = (W - .3) / 2, tw3 = (W - .6) / 3;

    /* 1. Capa */
    var cap = new Slide('capa', m.nome, 'Estudo de viabilidade para nova unidade');
    T(cap, 1.12, 8.05, 12, .5, 'Minas Gerais · PRISMA Viability & Opportunity Studies · ' + dataHoje, 17, { c: c.txt2, anchor: 'm' });
    cap.texto(3.6, 10.1, 5.6, .8, [{ t: 'InovaPro é uma instituição fictícia.', sz: 11, c: c.txt2 }, { t: 'Dados públicos mantidos; demais valores simulados.', sz: 11, c: c.txt2 }], { anchor: 'm' });
    T(cap, 1.12, 8.5, 12, .4, 'Autoria: ' + AUTORA, 14, { c: c.txt2, anchor: 'm' });
    slides.push(cap);

    /* 2. Sumário (preenchido ao final) */
    var sum = new Slide('conteudo', 'Sumário', ''); slides.push(sum);

    /* 3. Resumo executivo — somente texto, sem visuais */
    var rs = conteudo('resumo', 'Resumo executivo', 'Leitura final do estudo para ' + m.nome + '.');
    var p1 = 'Este estudo avalia a viabilidade de implantar uma nova unidade da InovaPro em ' + m.nome + ', município de Minas Gerais na região imediata de ' + m.regiaoImediata + ', com ' + n0(m.ind.pop) + ' habitantes estimados em ' + anoPop +
      (m.regic && m.regic.rotulo ? ' e classificado como ' + m.regic.rotulo + ' na rede urbana (REGIC ' + MG.fontes.regic.ano + ')' : '') + '. A análise busca responder a três perguntas: o território reúne condições de mercado de trabalho, demanda e centralidade para sustentar uma unidade? Se reúne, quais ofertas educacionais teriam prioridade? E que produção e infraestrutura a unidade teria, em comparação com a rede InovaPro existente?';
    var resultado = av.classe ? 'O resultado é de ' + av.classe.rotulo.toLowerCase() + ', com nota ' + U.nota(av.global) + ' de 10.' : 'Não há dados suficientes para uma avaliação final de viabilidade.';
    var dest = [];
    if (sint.fortes.length) dest.push('os melhores resultados estão em ' + juntar(sint.fortes.map(function (z) { return z.nome; })));
    if (sint.atencao.length) dest.push('os pontos de atenção estão em ' + juntar(sint.atencao.map(function (z) { return z.nome; })));
    var dem = R.total > 0 ? 'Na demanda revelada, ' + n0(R.total) + ' residentes distintos já estudam em unidades da InovaPro de outros municípios (' + U.num(R.taxaMil, 2) + ' por mil habitantes de 14 anos ou mais), com ' + n0(R.matriculas) + ' matrículas nos últimos 12 meses.' : 'Nenhum residente estuda hoje em unidades da InovaPro de outros municípios, o que mantém a demanda revelada em zero.';
    var of3 = sint.oferta.length ? 'A oferta prioritária reúne ' + juntar(sint.oferta.map(function (x) { return x.segmento + (x.tipo ? ' (' + x.tipo.toLowerCase() + ')' : ''); })) + '. ' : '';
    var metodo = 'A avaliação compara o município com os 34 municípios-sede da rede InovaPro em seis dimensões de mesmo peso (escala demográfica, base produtiva e empresarial, mercado de trabalho, centralidade territorial, espaço competitivo e demanda revelada): cada indicador recebe 0, 5 ou 10 pontos conforme sua posição frente às sedes, e a nota final, de 0 a 10, é a média das dimensões. ';
    var metodo2 = 'A oferta é ordenada por cinco fatores (mercado de trabalho formal, atividade econômica, interesse do público, execução da InovaPro e espaço competitivo), normalizados de 0 a 100 por posição relativa entre os segmentos e combinados em média simples quando ao menos quatro têm dado; escolhe-se então o tipo de curso mais bem posicionado em cada segmento e, nele, os cursos do portfólio com maior pontuação. ';
    var metodo3 = ' A produção projetada decorre de uma regressão pela população de 14 anos ou mais, ajustada às sedes da rede InovaPro simulada, e os ambientes pedagógicos e a área são estimados por regressões sobre o logaritmo das matrículas projetadas, apenas quando elas estão na amplitude observada nas unidades da rede, com os tipos de ambiente definidos pelos cursos recomendados.';
    var p2 = metodo + resultado + (dest.length ? ' ' + dest[0].charAt(0).toUpperCase() + dest[0].slice(1) + (dest[1] ? '; ' + dest[1] : '') + '.' : '') + ' ' + dem + ' ' + metodo2 + of3 + 'Para sustentá-la, projeta-se uma produção de cerca de ' + n0(d.M) + ' matrículas anuais e ' + n0(d.ch) + ' horas-turma por ano' + (d.extrapolada ? ' (estimativa extrapolada, porque a população está ' + (d.extrapolada === 'acima' ? 'acima da maior' : 'abaixo da menor') + ' sede da rede)' : '') + (!d.confiavel ? '. O porte projetado está fora da amplitude de matrículas das unidades da rede, por isso não há estimativa confiável de ambientes e áreas, o que não significa inviabilidade.' : ', que pedem cerca de ' + n0(d.ambientes) + ' ambientes pedagógicos, com área pedagógica de ~ ' + n0(d.area) + ' m² e área construída de ~ ' + n0(d.construida[1]) + ' m².');
    p2 += metodo3;
    var p3 = (sint.rationale || '') + ' ' + (sint.proximo || '') + (sint.similar ? ' A unidade existente mais próxima em termos territoriais é ' + sint.similar.nome + '; as quatro análises de similaridade são independentes e servem de referência para a implantação.' : '') + (sint.parcial ? ' A avaliação é parcial: itens sem dados ficaram fora do cálculo.' : '');
    var rsz = Math.max(15, Math.min(19.5, Math.floor(19.5 * Math.sqrt(2500 / Math.max(2500, p1.length + p2.length + p3.length)) * 2) / 2));
    rs.texto(X0, Y0 + .1, W, 6.9, [para(p1, rsz, 0), para(p2, rsz, 14), para(p3, rsz, 14)], { anchor: 't' });
    rs.texto(X0, YB - .5, W, .5, [para(sint.aviso, 10.5, 0, c.txt2)], { anchor: 'b' });

    /* 4. Contexto territorial · perfil demográfico */
    var s = conteudo('diag', 'Contexto territorial', 'Perfil demográfico: população, estrutura etária e escolaridade.'), dm = m.indDemografico || {}, A = MG.fontes.populacaoEstimada;
    var VB = fonteSlide(s, [RF.popEst, RF.censo]);
    var yk = kpis(s, Y0, 1.5, [{ r: 'População estimada', v: n0(m.ind.pop), s: 'habitantes', o: 'publico' }, { r: 'Crescimento populacional', v: U.pct(m.ind.cagr, 2), s: 'ao ano', o: 'publico' },
      { r: 'Índice de envelhecimento', v: U.ok(dm.indice_envelhecimento) ? U.num(dm.indice_envelhecimento, 1) : SEM, s: 'pessoas 60+ por 100 de 0–14', o: 'publico' }]);
    var py = yk + .32, ph = VB - py, by2 = painel(s, X0, py, hw, ph, 'Distribuição por faixa etária e sexo', 'publico', [RF.censo]);
    var pmax = Math.max.apply(null, m.piramide.map(function (f) { return Math.max(f.homens || 0, f.mulheres || 0); }).concat([1])), ph1 = Math.min(.29, (ph - 1.45) / m.piramide.length), mid = X0 + hw / 2, lado = hw / 2 - 1.0;
    T(s, mid - .5 - 1.4, by2 - .1, 1.4, .3, 'Homens', 11, { b: true, c: c.txt2, al: 'r', anchor: 'm' }); T(s, mid + .5, by2 - .1, 1.4, .3, 'Mulheres', 11, { b: true, c: c.txt2, anchor: 'm' });
    m.piramide.forEach(function (f, k) {
      var yy2 = by2 + .25 + (m.piramide.length - 1 - k) * ph1, wh = (f.homens || 0) / pmax * lado, wm = (f.mulheres || 0) / pmax * lado;
      s.rect(mid - .5 - wh, yy2 + .02, wh, ph1 - .05, { fill: c.sHom }); s.rect(mid + .5, yy2 + .02, wm, ph1 - .05, { fill: c.sMul });
      T(s, mid - .5, yy2, 1.0, ph1, f.faixa, 9.5, { c: c.txt2, al: 'ctr', anchor: 'm' });
    });
    var tot = m.escolaridade.reduce(function (a, z) { return a + (z.pessoas || 0); }, 0), hx = X0 + hw + .3;
    by2 = painel(s, hx, py, hw, ph, 'Escolaridade e evolução da população', 'publico', [RF.censo, RF.popEst]);
    rot(s, hx + .3, by2 - .1, hw - .6, 'Escolaridade da população de 18 anos ou mais');
    var ey2 = barras(s, hx + .3, by2 + .25, hw - .6, m.escolaridade.map(function (z) { return { rotulo: z.nivel, valor: tot ? z.pessoas / tot * 100 : 0, texto: tot ? U.pct(z.pessoas / tot * 100, 1) : SEM, cor: c.sMer }; }), { rh: .42, max: 100, lw: (hw - .6) * .5 });
    rot(s, hx + .3, ey2 + .2, hw - .6, 'Evolução da população');
    barras(s, hx + .3, ey2 + .55, hw - .6, [{ rotulo: 'Censo 2022', valor: m.popCenso, texto: n0(m.popCenso), cor: c.sRede }].concat(A.anos.map(function (a) { return { rotulo: 'Estimativa ' + a, valor: m.popSerie[a], texto: n0(m.popSerie[a]), cor: c.sDem }; })), { rh: .4, lw: (hw - .6) * .36, vw: 1.5 });

    /* 5. Contexto territorial · rede urbana, economia municipal e turismo */
    s = conteudo('diag', 'Contexto territorial · Economia', 'Posição na rede urbana, economia municipal e turismo.');
    var pib = m.pib, tur = m.turismo || {};
    VB = fonteSlide(s, [RF.pib, RF.apl, RF.igr, RF.cadastur, RF.sismapa, RF.regic]);
    py = kpis(s, Y0, 1.5, [{ r: 'PIB nominal', v: pib ? U.brlMil(pib.pibMil) : SEM, s: 'valor do município', o: 'publico' }, { r: 'PIB per capita', v: pib ? U.brl(pib.perCapita) : SEM, s: 'por habitante', o: 'publico' },
      { r: 'Arranjos Produtivos Locais', v: String(m.apls.length), s: m.apls.length ? 'reconhecidos no município' : 'nenhum reconhecido', o: 'publico' }, { r: 'Porte turístico proporcional', v: U.ok(tur.porte) ? U.num(tur.porte / 10, 1) + ' / 10' : SEM, s: 'nota de 0 a 10', o: 'publico' }]);
    py += .32; ph = VB - py; var lw5 = 7.2, rw5 = W - lw5 - .3;
    by2 = painel(s, X0, py, lw5, ph, 'Posição na rede urbana', 'publico', [RF.regic]);
    var rk = m.regic.rank || 0, ativo = -1; X.GRUPOS_REGIC.forEach(function (g, i) { if (rk >= g[1] && rk <= g[2]) ativo = i; });
    T(s, X0 + .3, by2 - .1, lw5 - .6, .55, m.regic.rotulo || SEM, ajusta(m.regic.rotulo || SEM, lw5 - .6, 24, true, 14), { b: true, c: c.pri, anchor: 'm' });
    T(s, X0 + .3, by2 + .45, lw5 - .6, .3, 'Classificação REGIC' + (m.regic.categoria ? ' · ' + m.regic.categoria : ''), 12, { c: c.txt2, anchor: 'm' });
    var cw5 = (lw5 - .6 - .8) / 5;
    X.GRUPOS_REGIC.forEach(function (g, i) {
      var hh = .35 + i * .22, cx5 = X0 + .3 + i * (cw5 + .2), base = by2 + 1.65;
      s.rect(cx5, base - hh, cw5, hh, { fill: i === ativo ? c.pri : (i < ativo ? c.priBor : c.tri), r: .06 });
      T(s, cx5 - .05, base + .06, cw5 + .1, .4, g[0], 9.5, { c: i === ativo ? c.pri : c.txt2, b: i === ativo, al: 'ctr', anchor: 't' });
    });
    [['Arranjo populacional', m.regic.arranjo || 'Município isolado'], ['Região imediata', m.regiaoImediata], ['Região intermediária', m.regiaoIntermediaria]].forEach(function (q, i) { kv(s, X0 + .3, by2 + 2.2 + i * .66, lw5 - .6, q[0], q[1], 15); });
    var rx5 = X0 + lw5 + .3; by2 = painel(s, rx5, py, rw5, ph, 'Economia municipal e turismo', 'publico', [RF.pib, RF.apl, RF.igr, RF.cadastur, RF.sismapa]);
    rot(s, rx5 + .3, by2 - .1, rw5 - .6, 'Composição do valor adicionado bruto' + (pib && pib.vabAno ? ' · ' + pib.vabAno : ''));
    var cvab = [c.sCon, c.sDem, c.sMer, c.sRede], vt = pib && pib.vab ? X.VAB_SETORES.reduce(function (a, k) { return a + (pib.vab[k[0]] || 0); }, 0) : 0, vx = rx5 + .3, vw5 = rw5 - .6;
    if (vt) {
      X.VAB_SETORES.forEach(function (k, i) { var ww = (pib.vab[k[0]] || 0) / vt * vw5; if (ww > 0) { s.rect(vx, by2 + .28, ww, .46, { fill: cvab[i] }); vx += ww; } });
      X.VAB_SETORES.forEach(function (k, i) { var lx = rx5 + .3 + (i % 2) * (vw5 / 2), ly = by2 + .88 + Math.floor(i / 2) * .34; s.rect(lx, ly + .09, .2, .2, { fill: cvab[i], r: .04 }); T(s, lx + .3, ly, vw5 / 2 - .4, .34, k[1] + '  ' + U.pct((pib.vab[k[0]] || 0) / vt * 100, 0), 12, { c: c.txt, anchor: 'm' }); });
    } else T(s, rx5 + .3, by2 + .3, vw5, .4, 'Composição do VAB sem dados.', 12.5, { c: c.txt2, anchor: 'm' });
    rot(s, rx5 + .3, by2 + 1.65, vw5, 'Atividades de maior VAB');
    s.texto(rx5 + .3, by2 + 1.95, vw5, .5, [para(pib && pib.atividades.length ? pib.atividades.join(' · ') : SEM, 12, 0, c.txt)], { anchor: 't' });
    rot(s, rx5 + .3, by2 + 2.5, vw5, 'Arranjos Produtivos Locais');
    s.texto(rx5 + .3, by2 + 2.8, vw5, .5, [para(m.apls.length ? m.apls.slice(0, 4).join(' · ') + (m.apls.length > 4 ? ' · +' + (m.apls.length - 4) : '') : 'Nenhum APL reconhecido.', 12, 0, m.apls.length ? c.txt : c.txt2)], { anchor: 't' });
    rot(s, rx5 + .3, by2 + 3.3, vw5, 'Turismo');
    T(s, rx5 + .3, by2 + 3.6, vw5, .4, 'IGR: ' + (tur.igr || 'não identificada') + ' · ' + (U.ok(tur.hospedagens) ? n0(tur.hospedagens) + ' meios de hospedagem' : 'hospedagem sem dados'), 12, { c: c.txt, anchor: 't' });

    /* 6. Mercado de trabalho formal vinculado à InovaPro */
    s = conteudo('diag', 'Mercado de trabalho formal vinculado à InovaPro', 'Ocupações (CBO) do Portfólio InovaPro 2025–2027.');
    var o = m.ocupacoesPortfolio, cg = m.caged, per = X.periodoCaged(cg);
    VB = fonteSlide(s, [RF.rais, RF.caged], 'Recorte: CBOs do Portfólio InovaPro 2025–2027, com ao menos 5 vínculos ativos.');
    py = kpis(s, Y0, 1.5, [{ r: 'Vínculos formais ativos', v: n0(o.vinculos), s: m.rais.total ? U.prop(o.vinculos / m.rais.total, 1) + ' do emprego formal' : 'vínculos ativos', o: 'calculado' }, { r: 'Remuneração mediana', v: U.brl(o.remuneracaoMediana), s: 'dos vínculos ativos', o: 'calculado' },
      { r: 'Admissões', v: n0(cg.admissoes), s: 'contratações no período', o: 'calculado' }, { r: 'Desligamentos', v: n0(cg.desligamentos), s: 'desligamentos no período', o: 'calculado' }, { r: 'Saldo', v: X.sinal(cg.saldo), s: 'admissões − desligamentos', o: 'calculado' }]);
    py += .32; ph = VB - py;
    by2 = painel(s, X0, py, hw, ph, 'Ocupações relacionadas com mais vínculos', 'calculado', [RF.rais], 'Recorte: CBOs do Portfólio InovaPro 2025–2027.');
    if (o.top.length) barras(s, X0 + .3, by2 - .05, hw - .6, o.top.slice(0, 5).map(function (t) { return { rotulo: t.titulo, valor: t.vinculos, texto: n0(t.vinculos), cor: c.sMer }; }), { rh: .8, lw: (hw - .6) * .55 }); else T(s, X0 + .3, by2, hw - .6, .5, SEM, 13, { c: c.txt2 });
    by2 = painel(s, hx, py, hw, ph, 'Ocupações relacionadas com maior remuneração', 'calculado', [RF.rais], 'Recorte: CBOs do Portfólio InovaPro 2025–2027.');
    if ((o.topRemuneracao || []).length) barras(s, hx + .3, by2 - .05, hw - .6, o.topRemuneracao.slice(0, 5).map(function (t) { return { rotulo: t.titulo, valor: t.remuneracao, texto: U.brl(t.remuneracao), cor: c.sDem }; }), { rh: .8, lw: (hw - .6) * .48, vw: 1.8 }); else T(s, hx + .3, by2, hw - .6, .5, SEM, 13, { c: c.txt2 });

    /* 7. Atividade econômica vinculada à InovaPro */
    s = conteudo('diag', 'Atividade econômica vinculada à InovaPro', 'Atividades (CNAE) do Portfólio InovaPro 2025–2027.');
    var a = m.atividadeRel, nMei = a.mei, nNao = Math.max(0, a.estabelecimentos - a.mei);
    VB = fonteSlide(s, [RF.rf], 'Recorte: CNAEs do Portfólio InovaPro 2025–2027; os cinco com mais estabelecimentos ativos.');
    py = kpis(s, Y0, 1.5, [{ r: 'Estabelecimentos ativos', v: n0(a.estabelecimentos), s: 'vinculados ao portfólio', o: 'calculado' }, { r: 'Participação no total do município', v: m.estabelecimentos.total ? U.prop(a.estabelecimentos / m.estabelecimentos.total, 1) : SEM, s: 'de ' + n0(m.estabelecimentos.total) + ' estabelecimentos', o: 'calculado' },
      { r: 'MEI', v: n0(nMei), s: a.estabelecimentos ? U.prop(nMei / a.estabelecimentos, 0) + ' dos vinculados' : '', o: 'calculado' }, { r: 'Não MEI', v: n0(nNao), s: a.estabelecimentos ? U.prop(nNao / a.estabelecimentos, 0) + ' dos vinculados' : '', o: 'calculado' }]);
    py += .32; ph = VB - py; var lw7 = 5.0; by2 = painel(s, X0, py, lw7, ph, 'Porte dos estabelecimentos', 'calculado', [RF.rf], 'Recorte: CNAEs do Portfólio InovaPro 2025–2027.');
    var fm = a.estabelecimentos ? nMei / a.estabelecimentos : 0, dp7 = Math.min(lw7 - 1.2, py + ph - .95 - by2 - .75), px7 = X0 + (lw7 - dp7) / 2, py7 = by2 + .05;
    s.rect(px7, py7, dp7, dp7, { fill: c.sCon, pie: 1 }); if (fm > 0) s.rect(px7, py7, dp7, dp7, { fill: c.sDem, pie: fm >= 1 ? 1 : fm });
    var ly7 = py7 + dp7 + .22, lh7 = (lw7 - .6) / 2;
    s.rect(X0 + .3, ly7 + .08, .24, .24, { fill: c.sDem, r: .04 }); T(s, X0 + .62, ly7, lh7 - .35, .4, 'MEI ' + n0(nMei) + ' · ' + (a.estabelecimentos ? U.prop(fm, 0) : SEM), 13, { c: c.txt, anchor: 'm' });
    s.rect(X0 + .3 + lh7, ly7 + .08, .24, .24, { fill: c.sCon, r: .04 }); T(s, X0 + .62 + lh7, ly7, lh7 - .35, .4, 'Não MEI ' + n0(nNao) + ' · ' + (a.estabelecimentos ? U.prop(1 - fm, 0) : SEM), 13, { c: c.txt, anchor: 'm' });
    var rx7 = X0 + lw7 + .3, rw7 = W - lw7 - .3; by2 = painel(s, rx7, py, rw7, ph, 'Principais CNAEs vinculados', 'calculado', [RF.rf], 'Recorte: CNAEs do Portfólio InovaPro 2025–2027; os cinco com mais estabelecimentos ativos.');
    if (a.cnaes.length) barras(s, rx7 + .3, by2 - .05, rw7 - .6, a.cnaes.map(function (z) { return { rotulo: z.nome, valor: z.estabelecimentos, texto: n0(z.estabelecimentos) + ' · ' + U.prop(a.estabelecimentos ? z.estabelecimentos / a.estabelecimentos : null, 0), cor: c.sMer }; }), { rh: .8, lw: (rw7 - .6) * .62, vw: 1.6, sz: 12.5, quebra: true });
    else T(s, rx7 + .3, by2, rw7 - .6, .5, SEM, 13, { c: c.txt2 });

    /* 8. Demanda revelada, desempenho e concorrência */
    s = conteudo('diag', 'Demanda revelada, desempenho e concorrência', '');
    var cc = m.concorrencia, ct = m.concorrentes || { tecnicos: { instituicoes: [] }, aprendizagem: { instituicoes: [] } }, tem = R.total > 0;
    VB = fonteSlide(s, [RF.prod, RF.inep, RF.cnap]);
    var yk8 = kpis(s, Y0, 1.5, [{ r: 'Residentes atendidos', v: n0(R.total), s: 'em unidades de outros municípios', o: 'simulado' }, { r: 'Taxa de demanda revelada', v: R.taxaMil != null ? U.num(R.taxaMil, 2) : SEM, s: 'residentes por mil hab. de 14 anos ou mais', o: 'simulado' },
      { r: 'Matrículas dos residentes', v: n0(R.matriculas), s: 'últimos 12 meses', o: 'simulado' }]);
    var r2y = yk8 + .32, r2h = 2.95, r3y = r2y + r2h + .22, r3h = VB - r3y;
    by2 = painel(s, X0, r2y, tw3, r2h, 'Unidades onde estudam', 'simulado', [RF.prod]);
    if (tem) barras(s, X0 + .3, by2 - .05, tw3 - .6, R.unidades.slice(0, 4).map(function (z) { return { rotulo: z.nome, valor: z.residentes, texto: n0(z.residentes), cor: c.sRede }; }), { rh: .42, sz: 12, lw: (tw3 - .6) * .5, vw: .8 });
    else T(s, X0 + .3, by2, tw3 - .6, .5, 'Sem residentes atendidos.', 12.5, { c: c.txt2 });
    var x2 = X0 + tw3 + .3; by2 = painel(s, x2, r2y, tw3, r2h, 'Cursos com mais matriculados', 'simulado', [RF.prod]);
    if (tem) barras(s, x2 + .3, by2 - .05, tw3 - .6, R.cursos.slice(0, 3).map(function (z) { return { rotulo: z.nome, valor: z.matriculas, texto: n0(z.matriculas), cor: c.sDem }; }), { rh: .5, sz: 12, lw: (tw3 - .6) * .5, vw: .8 });
    else T(s, x2 + .3, by2, tw3 - .6, .5, 'Sem matrículas de residentes.', 12.5, { c: c.txt2 });
    var x3 = X0 + 2 * (tw3 + .3); by2 = painel(s, x3, r2y, tw3, r2h, 'Desempenho dos residentes', 'simulado', [RF.prod]);
    function pilhaPpt(yy, rot2, r) {
      T(s, x3 + .3, yy, tw3 - .6, .28, rot2, 11.5, { c: c.txt2, anchor: 'm' });
      var bw = tw3 - .6, wa = bw * r.aprovacao / 100, wr = bw * r.reprovacao / 100, bh = .2;
      s.rect(x3 + .3, yy + .32, wa, bh, { fill: c.fav }); s.rect(x3 + .3 + wa, yy + .32, wr, bh, { fill: c.mod }); s.rect(x3 + .3 + wa + wr, yy + .32, bw - wa - wr, bh, { fill: c.desf });
    }
    if (tem) {
      pilhaPpt(by2 - .12, 'Residentes de ' + m.nome, R.desempenho); pilhaPpt(by2 + .5, 'Rede InovaPro', R.rede);
      [['Aprovação', c.fav, 'aprovacao'], ['Reprovação', c.mod, 'reprovacao'], ['Evasão', c.desf, 'evasao']].forEach(function (q, i) {
        var lx = x3 + .3 + i * ((tw3 - .6) / 3), cw8 = (tw3 - .6) / 3 - .1, ly = by2 + 1.12, rv = R.rede[q[2]];
        if (rv == null) rv = 100 - R.rede.aprovacao - R.rede.reprovacao;
        s.rect(lx, ly + .05, .18, .18, { fill: q[1], r: .03 });
        T(s, lx + .26, ly, cw8 - .26, .28, q[0], 11, { b: true, c: c.txt, anchor: 'm' });
        T(s, lx, ly + .28, cw8, .26, 'Município ' + U.pct(R.desempenho[q[2]], 1), 10, { c: c.txt, anchor: 'm' });
        T(s, lx, ly + .52, cw8, .26, 'Rede ' + U.pct(rv, 1), 10, { c: c.txt2, anchor: 'm' });
      });
    } else T(s, x3 + .3, by2, tw3 - .6, .5, 'Sem matrículas de residentes.', 12.5, { c: c.txt2 });
    by2 = painel(s, X0, r3y, hw, r3h, 'Concorrência: cursos técnicos', 'calculado', [RF.inep]);
    var tecI = ct.tecnicos.instituicoes.slice(0, 3);
    if (tecI.length) barras(s, X0 + .3, by2 - .15, hw - .6, tecI.map(function (z) { return { rotulo: X.nomeProprio(z.nome), valor: z.matriculas, texto: n0(z.matriculas), cor: c.sCon }; }), { rh: .38, sz: 12, lw: (hw - .6) * .55, vw: 1.0 }); else T(s, X0 + .3, by2, hw - .6, .5, 'Nenhum concorrente identificado.', 12.5, { c: c.txt2 });
    T(s, X0 + .3, r3y + r3h - .52, hw - .6, .3, n0(cc.matriculasTecnicas) + ' matrículas técnicas relacionadas', 10.5, { c: c.txt2, anchor: 'm' });
    by2 = painel(s, hx, r3y, hw, r3h, 'Concorrência: aprendizagem', 'calculado', [RF.cnap]);
    var apI = ct.aprendizagem.instituicoes.slice(0, 3);
    if (apI.length) barras(s, hx + .3, by2 - .15, hw - .6, apI.map(function (z) { return { rotulo: X.nomeProprio(z.nome), valor: z.cursos, texto: n0(z.cursos), cor: c.sCon }; }), { rh: .38, sz: 12, lw: (hw - .6) * .55, vw: 1.0 }); else T(s, hx + .3, by2, hw - .6, .5, 'Nenhum concorrente identificado.', 12.5, { c: c.txt2 });
    T(s, hx + .3, r3y + r3h - .52, hw - .6, .3, n0(cc.autorizacoesAprendizagem) + ' cursos autorizados', 10.5, { c: c.txt2, anchor: 'm' });

    /* 9. Viabilidade — nota, classificação e resultado por dimensão */
    s = conteudo('viab', 'Viabilidade', 'Quais são as condições de viabilidade para implantar uma nova unidade neste território?');
    VB = fonteSlide(s, [RF.popEst, RF.censo, RF.rf, RF.rais, RF.caged, RF.regic, RF.inep, RF.cnap, RF.prod]);
    var pcl = porNivel(av.classe), lw9 = 6.6, H9 = VB - Y0;
    s.rect(X0, Y0, lw9, H9, { fill: c.sup, line: pcl.c, lw: 2.25, r: .16 });
    T(s, X0 + .35, Y0 + .22, lw9 - .7, .35, 'CONDIÇÕES DE VIABILIDADE · ' + m.nome.toUpperCase(), ajusta('CONDIÇÕES DE VIABILIDADE · ' + m.nome.toUpperCase(), lw9 - .7, 11.5, true, 9), { b: true, c: c.pri, anchor: 'm' });
    var dg = 3.0, dx = X0 + .4, dy = Y0 + .85, curto9 = function (x) { return String(x).replace(' relacionado ao portfólio', '').replace(' formal', ''); };
    s.rect(dx, dy, dg, dg, { fill: c.tri, anel: 1, esp: .11 });
    if (U.ok(av.global) && av.global > 0) s.rect(dx, dy, dg, dg, { fill: pcl.c, anel: Math.max(0, Math.min(1, av.global / 10)), esp: .11 });
    s.texto(dx, dy + .55, dg, 1.2, [{ runs: [{ t: U.nota(av.global), sz: 48, b: true, c: pcl.c }], al: 'ctr' }], { anchor: 'm' });
    T(s, dx, dy + 1.75, dg, .35, 'de 10', 14, { c: c.txt2, al: 'ctr', anchor: 'm' });
    var tx9 = dx + dg + .35, tw9 = lw9 - (tx9 - X0) - .35, rot9 = av.classe ? av.classe.rotulo : SEM;
    T(s, tx9, dy + .15, tw9, .3, 'CLASSIFICAÇÃO', 10.5, { b: true, c: c.txt2, anchor: 'm' });
    T(s, tx9, dy + .5, tw9, 1.25, rot9, 19, { b: true, c: pcl.c, anchor: 't' });
    s.texto(tx9, dy + 1.85, tw9, 1.0, [para((av.dimensoes.length - av.dimensoesIndisponiveis.length) + ' de ' + av.dimensoes.length + ' dimensões calculadas, com o mesmo peso.', 11.5, 0, c.txt2), para('Faixas: 0, 2, 4, 6, 8 e 10.', 11.5, 3, c.txt2)], { anchor: 't' });
    var segs = [['Muito desfavoráveis', c.n1, c.sobre], ['Desfavoráveis', c.n2, c.sobre], ['Intermediárias', c.n3, c.sobre], ['Favoráveis', c.n4, c.sobre], ['Muito favoráveis', c.n5, c.sobre]], sw = (lw9 - .7) / 5, ey = Y0 + 4.35;
    segs.forEach(function (g, i) { s.rect(X0 + .35 + i * sw, ey, sw - .04, .38, { fill: g[1] }); T(s, X0 + .35 + i * sw, ey, sw - .04, .38, g[0], 9, { b: true, c: g[2], al: 'ctr', anchor: 'm' }); });
    if (U.ok(av.global)) s.rect(X0 + .35 + (lw9 - .7) * Math.max(0, Math.min(1, av.global / 10)) - .035, ey - .1, .07, .58, { fill: c.txt });
    var cw9 = (lw9 - .7 - .2) / 2, cy9 = Y0 + 5.2, ch9 = H9 - 5.2 - .25,
      fv9 = sint.fortes.slice(0, 3).map(function (z) { return '• ' + curto9(z.nome) + ' · ' + U.nota(z.nota); }), at9 = sint.atencao.slice(0, 3).map(function (z) { return '• ' + curto9(z.nome) + ' · ' + U.nota(z.nota); });
    if (sint.parcial) at9.push('• Avaliação parcial: itens sem dados ficaram fora do cálculo');
    [['Pontos favoráveis', c.favF, c.fav, fv9, X0 + .35], ['Pontos de atenção', c.desfF, c.desf, at9, X0 + .35 + cw9 + .2]].forEach(function (q) {
      s.rect(q[4], cy9, cw9, ch9, { fill: q[1], r: .12 });
      T(s, q[4] + .2, cy9 + .12, cw9 - .4, .3, q[0].toUpperCase(), 10.5, { b: true, c: q[2], anchor: 'm' });
      s.texto(q[4] + .2, cy9 + .5, cw9 - .4, ch9 - .55, (q[3].length ? q[3] : ['—']).map(function (x, i) { return para(x, 13.5, i ? 5 : 0, c.txt); }), { anchor: 't' });
    });
    var rx9 = X0 + lw9 + .3, rw9 = W - lw9 - .3; by2 = painel(s, rx9, Y0, rw9, H9, 'Resultado por dimensão (mesmo peso)'); var st9 = (H9 - (by2 - Y0) - .15) / av.dimensoes.length;
    av.dimensoes.forEach(function (dm2, n) {
      var ry = by2 + n * st9 + (st9 - 1.0) / 2, pc2 = porClasse(U.clsNota(dm2.nota)), bx = rx9 + 1.05, bw = rw9 - 1.05 - 1.75;
      s.rect(rx9 + .3, ry + .2, .5, .5, { fill: c.pri, r: .25 }); T(s, rx9 + .3, ry + .2, .5, .5, String(n + 1), 13, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' });
      T(s, bx, ry, bw, .4, dm2.nome, ajusta(dm2.nome, bw, 16, true, 10.5), { b: true, c: c.txt, anchor: 'm' });
      s.rect(bx, ry + .5, bw, .2, { fill: c.tri, r: .1 }); if (U.ok(dm2.nota)) s.rect(bx, ry + .5, Math.max(.2, bw * dm2.nota / 10), .2, { fill: pc2.c, r: .1 });
      pill(s, rx9 + rw9 - .3 - 1.2, ry + .2, 1.2, .5, U.nota(dm2.nota), pc2.f, pc2.c, 15);
    });

    /* 10. Viabilidade — detalhamento por dimensão e indicador */
    s = conteudo('viab', 'Viabilidade · Dimensões e indicadores', 'Valor observado frente aos municípios-sede da rede e pontos do indicador (0, 5 ou 10).');
    VB = fonteSlide(s, [RF.popEst, RF.censo, RF.rf, RF.rais, RF.caged, RF.regic, RF.inep, RF.cnap, RF.prod]);
    var linhas10 = [];
    av.dimensoes.forEach(function (dm2, n) {
      dm2.indicadores.forEach(function (i, k) {
        linhas10.push([k === 0 ? (n + 1) + ' · ' + dm2.nome + ' · ' + U.nota(dm2.nota) : '', i.nome + (i.origem === 'simulado' ? ' (valor simulado)' : (i.origem === 'calculado' ? ' (calculado)' : '')), { t: U.valorIndicador(i.fmt, i.valor) }, refTexto(i), { t: U.ok(i.pontos) ? String(Math.round(i.pontos * 10) / 10).replace('.', ',') : '–', chip: U.clsPontos(i.pontos) }]);
      });
    });
    tabela(s, X0, Y0, W, [{ t: 'Dimensão', w: 4.2 }, { t: 'Indicador', w: 5.8 }, { t: 'Valor observado', w: 2.3, al: 'r' }, { t: 'Municípios-sede', w: 3.7 }, { t: 'Pontos', w: 1.0 }], linhas10, { rh: Math.min(.6, (VB - Y0 - .62) / Math.max(linhas10.length, 1)), sz: 13 });

    /* 11. Oportunidades educacionais (um único slide): matriz de segmentos e oferta prioritária por tipo de curso */
    s = conteudo('opp', 'Oportunidades educacionais', 'Se for implantada uma unidade, quais ofertas educacionais teriam prioridade?');
    VB = fonteSlide(s, [RF.rais, RF.caged, RF.rf, RF.prod, RF.inep, RF.cnap], 'Resultado integrado com ao menos 4 dos 5 fatores; o tipo de curso usa 3 fatores (ao menos 2). — = sem dado; em curso, — = único na combinação, sem comparação (não indica baixa oportunidade).');
    var segR = AN.oportunidades(m, 'segmento').ranking.slice(0, 5);
    rot(s, X0, Y0 - .04, W, 'Oferta prioritária · segmentos (top 5) · cinco fatores, notas de 0 a 10');
    var yE = matrizP(s, X0, Y0 + .24, W, AN.FATORES, segR, { rot: 'Segmento (eixo)', rh: .54, hh: .5 });
    rot(s, X0, yE + .08, W, 'Tipo de curso selecionado em cada segmento e cursos do portfólio mais bem pontuados · top 3');
    var cy11 = yE + .4, cwid = [3.9, 2.0, 3.9, 7.2].map(function (w0) { return w0 * W / 17; }), cxs = [X0], hh11 = .4, rh11 = .68;
    cwid.forEach(function (w0, i) { if (i) cxs.push(cxs[i - 1] + cwid[i - 1]); });
    ['Segmento', 'Resultado do Segmento', 'Tipo de curso selecionado', 'Cursos pontuados'].forEach(function (h, i) { T(s, cxs[i], cy11, cwid[i] - .1, hh11, h.toUpperCase(), 9, { b: true, c: c.pri, al: i === 1 ? 'ctr' : 'l', anchor: 'm' }); });
    dados.comb.slice(0, 3).forEach(function (z, i) {
      var yy = cy11 + hh11 + .04 + i * (rh11 + .07);
      s.rect(X0, yy, W, rh11, { fill: c.priSua, line: c.lin, lw: .75, r: .1 });
      s.rect(X0 + .12, yy + rh11 / 2 - .17, .34, .34, { fill: c.pri, r: .17 }); T(s, X0 + .12, yy + rh11 / 2 - .17, .34, .34, String(z.posicao), 11, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' });
      T(s, X0 + .6, yy + .02, cwid[0] - .7, rh11 * .58, z.segmento, ajusta(z.segmento, cwid[0] - .7, 13.5, true, 10), { b: true, c: c.txt, anchor: 'm' });
      T(s, X0 + .6, yy + rh11 * .56, cwid[0] - .7, rh11 * .38, z.eixo, ajusta(z.eixo, cwid[0] - .7, 10, false, 8), { c: c.txt2, anchor: 'm' });
      tileP(s, cxs[1] + .35, yy + .1, cwid[1] - .7, rh11 - .2, z.total);
      T(s, cxs[2] + .1, yy + .05, cwid[2] - 1.6, rh11 - .1, z.tipo || SEM, ajusta(z.tipo || SEM, cwid[2] - 1.6, 13, true, 9), { b: true, c: c.txt, anchor: 'm' });
      tileP(s, cxs[2] + cwid[2] - 1.35, yy + .1, 1.1, rh11 - .2, z.tipoNota);
      var rr = []; z.cursos.forEach(function (k, q) { if (q) rr.push({ t: '   ·   ', sz: 10.5, c: c.txt2 }); rr.push({ t: k.nome, sz: 10.5, c: c.txt }); rr.push({ t: '  ' + U.notaCurso(k), sz: 10.5, b: true, c: c.pri }); });
      s.texto(cxs[3], yy + .04, cwid[3] - .15, rh11 - .08, [rr.length ? { runs: rr } : para(U.SEM_CURSO, 10.5, 0, c.txt2)], { anchor: 'm' });
    });
    legendaMatriz(s, X0, cy11 + hh11 + .04 + 3 * (rh11 + .07) + .02);

    /* 12. Infraestrutura e produção */
    s = conteudo('infra', 'Infraestrutura e produção', 'Que produção educacional e que infraestrutura a unidade teria?');
    VB = fonteSlide(s, [RF.censo, RF.prod, RF.fis]);
    rot(s, X0, Y0, W, 'Produção educacional projetada');
    var yi = kpis(s, Y0 + .32, 1.25, [{ r: 'Matrículas anuais projetadas', v: '~ ' + n0(d.M), s: (d.extrapolada ? 'extrapolada · ' : '') + 'faixa empírica ' + n0(d.faixaM[0]) + '–' + n0(d.faixaM[1]), o: 'calculado' }, { r: 'Carga horária institucional anual', v: '~ ' + n0(d.chInst), s: 'faixa empírica ' + n0(d.chInstFaixa[0]) + '–' + n0(d.chInstFaixa[1]) + ' h', o: 'calculado' },
      { r: 'Horas-turma anuais projetadas', v: '~ ' + n0(d.ch), s: 'faixa empírica ' + n0(d.chFaixa[0]) + '–' + n0(d.chFaixa[1]) + ' h', o: 'calculado' }]) + .3;
    rot(s, X0, yi, W, 'Infraestrutura projetada');
    yi = kpis(s, yi + .32, 1.25, !d.confiavel ? ['Ambientes pedagógicos estimados', 'Área pedagógica estimada', 'Área construída estimada'].map(function (r) { return { r: r, v: 'Estimativa indisponível', s: 'faixa empírica: indisponível', o: 'calculado' }; }) : [{ r: 'Ambientes pedagógicos estimados', v: '~ ' + n0(d.ambientes), s: 'faixa empírica ' + d.ambFaixa[0] + '–' + d.ambFaixa[1], o: 'calculado' }, { r: 'Área pedagógica estimada', v: '~ ' + n0(d.area) + ' m²', s: 'faixa empírica ' + n0(d.areaFaixa[0]) + '–' + n0(d.areaFaixa[1]) + ' m²', o: 'calculado' },
      { r: 'Área construída estimada', v: '~ ' + n0(d.construida[1]) + ' m²', s: 'faixa empírica ' + n0(d.construida[0]) + '–' + n0(d.construida[2]) + ' m²', o: 'calculado' }]) + .32;
    if (!d.confiavel || d.extrapolada) { T(s, X0, yi - .22, W, .5, d.confiavel ? E.TXT_FIS_EXTRAP : d.mensagem, 11.5, { c: c.txt2, anchor: 't' }); yi += .4; }
    by2 = painel(s, X0, yi, W, VB - yi, 'Ambientes pedagógicos', null);
    var yc = chipsEq(s, X0 + .3, by2 - .12, W - .6, I.linhas.map(function (l) { return l.tipo + (l.qtd == null ? '' : ' · ' + l.qtd); }), { sz: 13 });
    /* texto: os ambientes são direcionados pelos cursos recomendados; lista, para cada tipo de ambiente, os cursos que o direcionam */
    var intro12 = 'Os ambientes são direcionados pelos ' + I.nCursos + ' cursos recomendados para a unidade (segmentos ' + (juntar(I.segmentosDir) || SEM) + '). Cada curso define o tipo de ambiente de que precisa: os práticos pedem um ambiente específico e os demais usam a sala convencional. Cursos que direcionam cada ambiente:';
    var yt12 = yc + .2, hAv12 = VB - .16 - yt12, sz12 = 12.5, cap12 = 999, col12 = 1;
    function ll12f() { return I.linhas.map(function (l) { var u = l.usos.length ? l.usos : ['aulas teóricas'], lst = u.length > cap12 ? u.slice(0, cap12).join('; ') + '; e mais ' + (u.length - cap12) + (u.length - cap12 === 1 ? ' curso' : ' cursos') : u.join('; '); return { cab: l.tipo + (l.qtd == null ? '' : ' (' + l.qtd + ')') + ': ', cur: lst + '.' }; }); }
    function lin12(q, z, w) { return Math.ceil((q.cab.length + q.cur.length) / (w / (z / 72 * .6))); }
    function alt12(z, ll, nc) { var w = (W - .6 - (nc > 1 ? .4 : 0)) / nc, hi = Math.ceil(intro12.length / ((W - .6) / (z / 72 * .6))) * z * 1.3 / 72 + .08, cols = [0, 0], k = Math.ceil(ll.length / nc);
      ll.forEach(function (q, i) { cols[Math.min(nc - 1, Math.floor(i / k))] += lin12(q, z, w) * z * 1.3 / 72 + 4 / 72; }); return hi + Math.max(cols[0], cols[1]); }
    function cabe12() { return alt12(sz12, ll12f(), col12) <= hAv12; }
    while (!cabe12() && sz12 > 11) sz12 -= .5;
    if (!cabe12() && I.linhas.length > 3) { col12 = 2; sz12 = 12; while (!cabe12() && sz12 > 10.5) sz12 -= .5; }
    while (!cabe12() && cap12 > 3) cap12 = cap12 === 999 ? Math.max.apply(null, I.linhas.map(function (l) { return l.usos.length; })) - 1 : cap12 - 1;
    var ll12 = ll12f(), k12 = Math.ceil(ll12.length / col12), hi12 = Math.ceil(intro12.length / ((W - .6) / (sz12 / 72 * .6))) * sz12 * 1.3 / 72 + .08;
    s.texto(X0 + .3, yt12, W - .6, hi12, [{ runs: [{ t: intro12, sz: sz12, c: c.txt2 }] }], { anchor: 't' });
    for (var cc = 0; cc < col12; cc++) {
      var parte = ll12.slice(cc * k12, (cc + 1) * k12), cw12 = (W - .6 - (col12 > 1 ? .4 : 0)) / col12;
      if (parte.length) s.texto(X0 + .3 + cc * (cw12 + .4), yt12 + hi12, cw12, hAv12 - hi12, parte.map(function (q, i) { return { runs: [{ t: q.cab, sz: sz12, b: true, c: c.pri }, { t: q.cur, sz: sz12, c: c.txt }], gap: i ? 4 : 0 }; }), { anchor: 't' });
    }


    /* 13. Similaridade com unidades existentes */
    s = conteudo('sim', 'Similaridade com unidades existentes', 'Quais unidades e municípios-sede da rede mais se parecem com este território?');
    var BD = { proxima: ['Referência próxima', 'fav', 'Próxima'], pouco_proxima: ['Referência pouco próxima', 'mod', 'Pouco próxima'], sem_referencia_suficiente: ['Sem referência suficientemente próxima', 'desf', 'Insuficiente'] }, qh = 2.72;
    VB = fonteSlide(s, [RF.censo, RF.popEst, RF.rais, RF.caged, RF.rf, RF.regic, RF.inep, RF.cnap, RF.prod, RF.fis]);
    [['Similaridade territorial', 'calculado', S.territorial, false, [RF.censo, RF.popEst, RF.rais, RF.caged, RF.rf, RF.regic, RF.inep, RF.cnap]], ['Similaridade de operação educacional', 'calculado', S.operacao, false, [RF.prod]], ['Similaridade de oferta educacional', 'calculado', S.oferta, true, [RF.prod]], ['Similaridade de dimensionamento físico', 'calculado', S.fisica, false, [RF.fis]]].forEach(function (q, n) {
      var qx = X0 + (n % 2) * (hw + .3), qy = Y0 + Math.floor(n / 2) * (qh + .2);
      painel(s, qx, qy, hw, qh, q[0], q[1], q[4]);
      if (q[2].indisponivel) {
        T(s, qx + .3, qy + .72, hw - .6, .45, 'Estimativa indisponível', 20, { b: true, c: c.pri, anchor: 'm' });
        T(s, qx + .3, qy + 1.2, hw - .6, .8, q[2].mensagem, 12.5, { c: c.txt2, anchor: 't' });
        return;
      }
      var pr = q[2].top[0], bd = BD[pr.faixa], bc = porClasse(bd[1]);
      T(s, qx + .3, qy + .72, hw - 3.9, .45, pr.nome, ajusta(pr.nome, hw - 3.9, 20, true, 12), { b: true, c: c.pri, anchor: 'm' });
      pill(s, qx + hw - .3 - 3.2, qy + .74, 3.2, .4, bd[0], bc.f, bc.c, 10.5);
      T(s, qx + .3, qy + 1.12, hw - .6, .28, q[3] ? 'Fator de aderência ' + U.nota(pr.nota) + ' de 10' : pr.pctTexto, 11.5, { c: c.txt2, anchor: 'm' });
      s.rect(qx + .3, qy + 1.45, hw - .6, .015, { fill: c.lin });
      q[2].top.forEach(function (z, i) {
        if (i === 0) return;
        var ry = qy + 1.47 + (i - 1) * .33, bb = BD[z.faixa], nomeL = (i + 1) + 'º ' + z.nome, meio = q[3] ? 'Fator ' + U.nota(z.nota) : String(z.pctTexto).replace(/ entre (os|as) .*$/, '');
        T(s, qx + .3, ry, hw - 4.6, .38, nomeL, ajusta(nomeL, hw - 4.6, 13, true, 10), { b: true, c: c.txt, anchor: 'm' });
        T(s, qx + hw - .3 - 4.2, ry, 2.2, .38, meio, ajusta(meio, 2.2, 12.5, false, 9), { c: c.txt2, anchor: 'm' });
        T(s, qx + hw - .3 - 2.0, ry, 2.0, .38, bb[2], 12, { b: true, c: porClasse(bb[1]).c, al: 'r', anchor: 'm' });
      });
    });
    var yt13 = Y0 + 2 * qh + .2 + .18;
    rot(s, X0, yt13, W, 'Como interpretar as similaridades');
    tabela(s, X0, yt13 + .27, W, [{ t: 'Tipo de similaridade', w: 4.2 }, { t: 'Próxima', w: 3.8 }, { t: 'Pouco próxima', w: 4.6 }, { t: 'Insuficientemente próxima', w: 4.4 }], [
      ['Territorial, operacional e física', { t: 'Até P50', chip: 'fav' }, { t: 'Acima de P50 até P90', chip: 'mod' }, { t: 'Acima de P90', chip: 'desf' }],
      ['Oferta educacional', { t: '7 a 10', chip: 'fav' }, { t: '3 a menos de 7', chip: 'mod' }, { t: 'Abaixo de 3', chip: 'desf' }]], { rh: .4, sz: 11.5, zebra: false });

    /* 14. Conclusões · viabilidade, dimensionamento e similaridade */
    s = conteudo('conc', 'Conclusões · Síntese executiva', 'Qual é a leitura final: viabilidade, dimensionamento, similaridade e oferta prioritária?');
    kpis(s, Y0, 1.6, [{ r: 'Viabilidade', v: U.nota(av.global) + ' / 10', s: av.classe ? av.classe.rotulo : SEM }, { r: 'Matrículas anuais', v: '~ ' + n0(d.M), s: d.extrapolada ? 'estimativa extrapolada' : 'projetadas' }, { r: 'CH institucional anual', v: '~ ' + n0(d.chInst), s: 'horas' },
      { r: 'Ambientes pedagógicos', v: d.confiavel ? '~ ' + n0(d.ambientes) : 'Indisponível', s: d.confiavel ? 'estimados' : 'sem estimativa confiável' }, { r: 'Área pedagógica', v: d.confiavel ? '~ ' + n0(d.area) + ' m²' : 'Indisponível', s: d.confiavel ? 'estimada' : 'sem estimativa confiável' }]);
    var cy14 = Y0 + 1.85, ch14 = YB - cy14, vx = X0 + .35, vw = hw - .7;
    s.rect(X0, cy14, hw, ch14, { fill: c.sup, line: pcl.c, lw: 2.25, r: .16 });
    T(s, vx, cy14 + .15, vw, .45, 'Condições de viabilidade', 17, { b: true, c: c.txt, anchor: 'm' });
    s.rect(vx, cy14 + .75, 2.7, 1.95, { fill: pcl.f, r: .14 });
    s.texto(vx, cy14 + .85, 2.7, 1.0, [{ runs: [{ t: U.nota(av.global), sz: 46, b: true, c: pcl.c }, { t: ' /10', sz: 14, c: pcl.c }], al: 'ctr' }], { anchor: 'm' });
    T(s, vx + .1, cy14 + 1.85, 2.5, .75, sint.headline || SEM, ajusta(sint.headline || SEM, 2.5, 14, true, 10), { b: true, c: pcl.c, al: 'ctr', anchor: 't' });
    var bx14 = vx + 2.95, bw14 = vw - 2.95, curto = function (t) { return String(t).replace(' relacionado ao portfólio', '').replace(' formal', ''); };
    av.dimensoes.forEach(function (dm2, n) {
      var ry = cy14 + .75 + n * .35, pc2 = porClasse(U.clsNota(dm2.nota));
      T(s, bx14, ry, bw14 * .52, .3, curto(dm2.nome), ajusta(curto(dm2.nome), bw14 * .52, 11.5, false, 9), { c: c.txt, anchor: 'm' });
      s.rect(bx14 + bw14 * .54, ry + .09, bw14 * .34, .13, { fill: c.tri, r: .06 }); if (U.ok(dm2.nota)) s.rect(bx14 + bw14 * .54, ry + .09, Math.max(.13, bw14 * .34 * dm2.nota / 10), .13, { fill: pc2.c, r: .06 });
      T(s, bx14 + bw14 * .9, ry, bw14 * .1, .3, U.nota(dm2.nota), 11.5, { b: true, c: pc2.c, al: 'r', anchor: 'm' });
    });
    var bw2 = (vw - .2) / 2, by14 = cy14 + 3.0, bh14 = 1.6, fv = sint.fortes.slice(0, 3).map(function (z) { return '• ' + curto(z.nome) + ' · ' + U.nota(z.nota); }), at = sint.atencao.slice(0, 3).map(function (z) { return '• ' + curto(z.nome) + ' · ' + U.nota(z.nota); });
    if (sint.parcial) at.push('• Avaliação parcial: itens sem dados ficaram fora do cálculo');
    [['Pontos favoráveis', c.favF, c.fav, fv, vx], ['Pontos de atenção', c.desfF, c.desf, at, vx + bw2 + .2]].forEach(function (q) {
      s.rect(q[4], by14, bw2, bh14, { fill: q[1], r: .12 });
      T(s, q[4] + .2, by14 + .1, bw2 - .4, .3, q[0].toUpperCase(), 10.5, { b: true, c: q[2], anchor: 'm' });
      s.texto(q[4] + .2, by14 + .45, bw2 - .4, bh14 - .5, (q[3].length ? q[3] : ['—']).map(function (t, i) { return para(t, 12, i ? 3 : 0, c.txt); }), { anchor: 't' });
    });
    var py14 = by14 + bh14 + .2;
    s.rect(vx, py14, vw, cy14 + ch14 - .22 - py14, { fill: c.priSua, line: c.priBor, lw: 1, r: .12 });
    s.texto(vx + .2, py14 + .08, vw - .4, cy14 + ch14 - .22 - py14 - .16, [{ runs: [{ t: 'Próximo passo: ', sz: 12.5, b: true, c: c.pri }, { t: sint.proximo || SEM, sz: 12.5, c: c.txt }] }], { anchor: 'm' });
    by2 = painel(s, hx, cy14, hw, ch14, 'Similaridade com unidades existentes');
    T(s, hx + .3, by2 - .1, hw - .6, .3, 'Referência mais próxima em cada análise; elas não se combinam em nota única.', 12, { c: c.txt2, anchor: 'm' });
    var mh14 = (cy14 + ch14 - by2 - .45 - .15 - .2) / 2;
    [['Territorial', S.territorial, false], ['Operação educacional', S.operacao, false], ['Oferta educacional', S.oferta, true], ['Dimensionamento físico', S.fisica, false]].forEach(function (q, i) {
      var mx = hx + .3 + (i % 2) * ((hw - .6) / 2 + .1), my = by2 + .35 + Math.floor(i / 2) * (mh14 + .15), mw = (hw - .6) / 2 - .1;
      s.rect(mx, my, mw, mh14, { fill: c.priSua, line: c.priBor, lw: 1, r: .12 });
      T(s, mx + .2, my + .1, mw - .4, .3, q[0].toUpperCase(), 10.5, { b: true, c: c.txt2, anchor: 'm' });
      if (q[1].indisponivel) {
        T(s, mx + .2, my + .36, mw - .4, .5, 'Não disponível', 17, { b: true, c: c.txt, anchor: 'm' });
        T(s, mx + .2, my + .9, mw - .4, mh14 - 1, q[1].mensagem, 10.5, { c: c.txt2, anchor: 't' });
        return;
      }
      var rf = q[1].top[0], bd = BD[rf.faixa], bc = porClasse(bd[1]);
      T(s, mx + .2, my + .36, mw - .4, .5, rf.nome, ajusta(rf.nome, mw - .4, 17, true, 10), { b: true, c: c.txt, anchor: 'm' });
      pill(s, mx + .2, my + .88, Math.min(mw - .4, larg(bd[2], 11.5, true) + .5), .32, bd[2], bc.f, bc.c, 11.5);
      T(s, mx + .2, my + 1.25, mw - .4, .3, q[2] ? 'Fator de aderência ' + U.nota(rf.nota) + ' de 10' : rf.pctTexto, 10.5, { c: c.txt2, anchor: 'm' });
      var mais = q[1].top.slice(1).map(function (z, k) { return (k + 2) + 'º ' + z.nome.replace('InovaPro ', ''); }).join('  ·  ');
      T(s, mx + .2, my + 1.55, mw - .4, mh14 - 1.6, 'Outras referências: ' + mais, ajusta('Outras referências: ' + mais, (mw - .4) * 1.9, 10.5, false, 8.5), { c: c.txt2, anchor: 't' });
    });

    /* 15. Conclusões · oferta prioritária e diretrizes */
    s = conteudo('conc', 'Conclusões · Oferta prioritária', 'Até três combinações de Segmento e Tipo de curso, com cursos recomendados e as diretrizes da InovaPro atendidas.');
    var ofs = sint.oferta, ow = (W - .3 * (Math.max(ofs.length, 1) - 1)) / Math.max(ofs.length, 1), oh = YB - Y0, szE = 12.5, cplE = (ow - .9) / (szE / 72 * .52);
    if (!ofs.length) T(s, X0, Y0, W, .5, 'Nenhuma oferta prioritária identificada.', 14, { c: c.txt2, anchor: 'm' });
    var inf15 = ofs.map(function (x) {
      var ev = [], at = [];
      AN.FATORES.forEach(function (f) { var v = x.fatores[f.id]; if (v == null) return; if (v >= 67) ev.push(f.nome + ' · ' + U.nota(v / 10)); else if (v < 33) at.push(f.nome + ' · ' + U.nota(v / 10)); });
      return { ev: ev, at: at, tEv: ev.length ? 'Favorável: ' + ev.join(' · ') : 'Nenhum fator com resultado alto.', tAt: at.length ? 'Atenção: ' + at.join(' · ') : 'Nenhum fator com resultado baixo.', dz: AN.diretrizes(x) };
    });
    var lin15 = function (t) { return Math.ceil(t.length / cplE); };
    var hEv = Math.max.apply(null, inf15.map(function (q) { return lin15(q.tEv); }).concat([1])) * szE * 1.25 / 72 + .26, hAt = Math.max.apply(null, inf15.map(function (q) { return lin15(q.tAt); }).concat([1])) * szE * 1.25 / 72 + .26;
    /* fonte das diretrizes: a mesma nos três cartões, a maior que cabe no cartão mais cheio */
    var tz = 13, mz = 11.5, availD = oh - (3.5 + .36 + hEv + .12 + hAt + .22 + .36) - .18;
    function altD(dz, a, b2) { return dz.reduce(function (acc, q) { return acc + Math.ceil(String(q.id + ' · ' + q.nome).length / ((ow - .6) / (a / 72 * .56))) * a * 1.22 / 72 + Math.ceil(q.motivo.length / ((ow - .6) / (b2 / 72 * .52))) * b2 * 1.22 / 72 + .12; }, 0); }
    while (tz > 10.5 && inf15.some(function (q) { return q.dz.length && altD(q.dz, tz, mz) > availD; })) { tz -= .5; mz -= .5; }
    ofs.forEach(function (x, i) {
      var ox = X0 + i * (ow + .3), oy = Y0, pcs = porClasse(X.heat(x.total)), q15 = inf15[i], cplD = (ow - .6) / 5;
      s.rect(ox, oy, ow, oh, { fill: c.sup, line: c.lin, lw: 1, r: .16 });
      /* cabeçalho colorido pela faixa do resultado integrado */
      s.rect(ox + .2, oy + .2, ow - .4, 1.3, { fill: pcs.c, r: .12 });
      s.rect(ox + .42, oy + .55, .62, .62, { fill: c.sobre, r: .31 }); T(s, ox + .42, oy + .55, .62, .62, (i + 1) + 'º', 14, { b: true, c: pcs.c, al: 'ctr', anchor: 'm' });
      T(s, ox + 1.25, oy + .3, ow - 1.25 - 1.55, .55, x.segmento, ajusta(x.segmento, ow - 1.25 - 1.55, 17, true, 11), { b: true, c: c.sobre, anchor: 'm' });
      pill(s, ox + ow - .4 - 1.1, oy + .4, 1.1, .46, U.nota(x.total), c.sobre, pcs.c, 15);
      var sub15 = x.eixo + ' · ' + (x.tipo || SEM) + (U.ok(x.tipoNota) ? ' ' + U.nota(x.tipoNota) : ''); T(s, ox + 1.25, oy + .88, ow - 1.25 - .5, .4, sub15, ajusta(sub15, ow - 1.25 - .5, 11.5, false, 9), { c: c.sobre, anchor: 'm' });
      var yy = oy + 1.66; rot(s, ox + .3, yy, ow - .6, 'Cursos recomendados');
      (x.cursos.length ? x.cursos : [null]).forEach(function (k, q) {
        var ry = oy + 1.99 + q * .47;
        s.rect(ox + .3, ry, ow - .6, .4, { fill: c.priSua, line: c.priBor, lw: .75, r: .08 });
        if (!k) { T(s, ox + .45, ry, ow - .9, .4, U.SEM_CURSO, 11.5, { c: c.txt2, anchor: 'm' }); return; }
        var pk = porClasse(X.heat(k.nota)), tn = ow - .6 - 1.2 - .25;
        T(s, ox + .45, ry, tn, .4, k.nome, ajusta(k.nome, tn, 13.5, false, 9.5), { c: c.txt, anchor: 'm' });
        pill(s, ox + ow - .3 - .1 - .8, ry + .04, .8, .32, U.notaCurso(k), pk.f, pk.c, 12);
      });
      var ye = oy + 3.5; rot(s, ox + .3, ye, ow - .6, 'Evidências e pontos de atenção');
      [['Favorável', q15.ev, 'Nenhum fator com resultado alto.', c.favF, c.fav, ye + .36, hEv], ['Atenção', q15.at, 'Nenhum fator com resultado baixo.', c.desfF, c.desf, ye + .36 + hEv + .12, hAt]].forEach(function (b) {
        var tem15 = b[1].length, cor15 = tem15 ? b[4] : c.sem;
        s.rect(ox + .3, b[5], ow - .6, b[6], { fill: tem15 ? b[3] : c.semF, r: .1 }); s.rect(ox + .3, b[5] + .08, .07, b[6] - .16, { fill: cor15, r: .03 });
        s.texto(ox + .52, b[5], ow - .9, b[6], [{ runs: tem15 ? [{ t: b[0] + ': ', sz: szE, b: true, c: cor15 }, { t: b[1].join(' · '), sz: szE, c: c.txt }] : [{ t: b[2], sz: szE, c: c.txt2 }] }], { anchor: 'm' });
      });
      var yd = ye + .36 + hEv + .12 + hAt + .22; rot(s, ox + .3, yd, ow - .6, 'Diretrizes InovaPro');
      var dp = [], dz = q15.dz, avail = oy + oh - (yd + .36) - .18;
      dz.forEach(function (q, k) { dp.push({ t: q.id + ' · ' + q.nome, sz: tz, b: true, c: c.pri, gap: k ? 7 : 0 }); dp.push({ t: q.motivo, sz: mz, c: c.txt2, gap: 1 }); });
      s.texto(ox + .3, yd + .36, ow - .6, avail, dp.length ? dp : [para('Nenhuma diretriz identificada nesta recomendação. As diretrizes não filtram nem ordenam as ofertas; apenas apontam a aderência dos cursos recomendados.', 12, 0, c.txt2)], { anchor: 't' });
    });

    /* 16–17. Notas metodológicas — iguais para todos os municípios (descrevem método e constantes da rede simulada; sem fontes) */
    var BLOCOS = [];
    function bloco(sd, x, y, w, h, titulo, sub, itens) { BLOCOS.push({ sd: sd, x: x, y: y, w: w, h: h, titulo: titulo, sub: sub, itens: itens }); }
    function desenhaBlocos() {
      var tam = 13, pesos = BLOCOS.map(function (B) { return B.itens.reduce(function (a, q) { return a + (q[0] || '').length + q[1].length; }, 0) + 420; }), pt = pesos.reduce(function (a, v) { return a + v; }, 0), xx = BLOCOS[0].x, wt = W - .3 * (BLOCOS.length - 1);
      BLOCOS.forEach(function (B, i) { B.x = xx; B.w = wt * (.5 / BLOCOS.length + .5 * pesos[i] / pt); xx += B.w + .3; });
      function alt(B, z) { var tw = B.w - .5, cpl = tw / (z / 72 * .525), n = B.itens.reduce(function (a, q) { return a + Math.ceil(((q[0] ? q[0].length + 1 : 0) + q[1].length) / cpl); }, 0); return n * z * 1.22 / 72 + (B.itens.length - 1) * 6 / 72; }
      BLOCOS.forEach(function (B) { var disp = B.h - .85 - .16 - .2; while (tam > 8.5 && alt(B, tam) > disp) tam -= .25; });
      BLOCOS.forEach(function (B) {
        var b = painel(B.sd, B.x, B.y, B.w, B.h, B.titulo), tw = B.w - .5, disp = B.h - (b - B.y) - .16 - .2;
        T(B.sd, B.x + .25, b - .15, tw, .3, B.sub, 11, { b: true, c: c.txt2, anchor: 'm' });
        B.sd.texto(B.x + .25, b + .24, tw, disp, B.itens.map(function (q, i) { return { runs: [{ t: q[0] ? q[0] + ' ' : '', sz: tam, b: true, c: c.pri }, { t: q[1], sz: tam, c: c.txt }], gap: i ? 6 : 0 }; }), { anchor: 't' });
      });
      BLOCOS.length = 0;
    }
    /* Coeficientes e faixas vêm da própria rede sintética (REDE.modelos). VAL guarda só o que é medido fora do app, na validação: retirada de uma sede ou unidade por vez e 500 redes sorteadas. */
    var MD = window.REDE.modelos, NH = YB - Y0, x2 = function (v, k) { return U.num(v, k == null ? 2 : k); }, pc = function (v) { return U.num(v * 100, 0) + '%'; };
    var VAL = { r2Mat: .71, erroMat: 24, r2Amb: .23, erroAmb: 32, r2Area: .19, erroArea: 30, cobMat: 72, cobFis: 78, cobHoras: 92, viab: 94, seg1: 38, seg3: 13, simTer: 100, simOp: 6, simOf: 4, simFis: 45 };
    s = conteudo('met', 'Nota metodológica (1/2)', 'Viabilidade e oportunidades educacionais. Dados territoriais são públicos; os da rede InovaPro são sintéticos.');
    bloco(s, X0, Y0, W / 2, NH, 'Viabilidade', 'Posição do município frente aos municípios-sede · nota de 0 a 10', [
      ['Pontuação dos indicadores:', 'a referência são os 34 municípios-sede da rede. Vale 0 abaixo do mínimo das sedes; 5 do mínimo até abaixo da mediana; 10 a partir da mediana. Valor igual ao corte recebe a pontuação maior.'],
      ['Concorrência:', 'vale 5 até o máximo observado nas sedes e 0 acima dele. Nunca vale 10: baixa concorrência apenas deixa de penalizar.'],
      ['Demanda revelada (sintética):', 'residentes distintos matriculados em unidades de outros municípios, por habitante de 14 anos ou mais. A referência são os ' + U.num(window.REDE.demanda.taxasNaoSede.length, 0) + ' municípios sem sede com demanda positiva: 0 abaixo do P25; 5 do P25 até abaixo do P50; 10 a partir do P50. Sem residentes, vale sempre 0.'],
      ['Seis dimensões:', '(1) escala demográfica: população e crescimento; (2) base produtiva: estabelecimentos ligados ao portfólio (com MEI), sua participação no total e diversificação; (3) mercado formal: vínculos ligados ao portfólio por habitante de 14 anos ou mais e movimentação (admissões e desligamentos por vínculo); (4) centralidade: REGIC; (5) espaço competitivo: matrículas técnicas e autorizações de aprendizagem, relativas ao público; (6) demanda revelada.'],
      ['Diversificação:', '1 − HHI das seções CNAE, calculado para estabelecimentos e para vínculos. Cada componente é pontuado e o indicador é a média dos dois; por isso, pode valer 2,5 ou 7,5.'],
      ['Agregação:', 'a dimensão é a média simples dos indicadores e a nota final, a média simples das dimensões, todas com o mesmo peso. Dado ausente sai do cálculo, nunca vira zero, e a avaliação é marcada como parcial.'],
      ['Classes:', 'abaixo de 2, muito desfavoráveis; de 2 a menos de 4, desfavoráveis; de 4 a menos de 6, intermediárias; de 6 a menos de 8, favoráveis; 8 ou mais, muito favoráveis.'],
      ['Independência:', 'a nota não usa os resultados de Oportunidades nem os altera.'],
      ['Efeito dos dados sintéticos:', 'os indicadores internos do aplicativo real não são usados. A residência dos alunos é sorteada pela população e pela divisão regional do IBGE, com pesos que são premissa; a demanda reflete sobretudo a proximidade de uma unidade.'],
      ['Sensibilidade:', 'em 500 redes sorteadas com as mesmas regras, a classe coincide com a apresentada em ' + VAL.viab + '% dos casos, em média. Isso mede o efeito do sorteio, não a validade preditiva no mercado real.']]);
    bloco(s, X0 + W / 2, Y0, W / 2, NH, 'Oportunidades educacionais', 'Comparação entre segmentos do mesmo município · nota de 0 a 10', [
      ['Cinco fatores de mesmo peso:', 'mercado de trabalho (vínculos, remuneração mediana e saldo; a mediana exige ao menos ' + window.MG.fontes.rais.minimoRemuneracoes + ' remunerações válidas); atividade econômica (estabelecimentos sem MEI e MEI); interesse (residentes matriculados); execução (aprovação e evasão); espaço competitivo (concorrência técnica e em aprendizagem).'],
      ['Origem:', 'mercado, atividade e concorrência usam valores públicos sem variação, ligados aos cursos por uma associação própria da demonstração. Interesse e execução são sintéticos; a execução é a mediana das unidades, igual para todos os municípios. Um fator do aplicativo real, baseado em dado interno, foi omitido.'],
      ['Posição de 0 a 100:', 'calculada por componente, entre os segmentos: (posição − 1) ÷ (n − 1) × 100. Empatados recebem a mesma posição, a menor do grupo. Em evasão e concorrência a escala é invertida. Componente com valores todos iguais não entra. O fator é a média dos seus componentes.'],
      ['Resultado do segmento:', 'média dos fatores disponíveis, de 0 a 10, com ao menos 4 dos 5. Dado ausente não vira zero. A matriz usa cinco cores, com cortes em 2, 4, 6 e 8.'],
      ['Tipo de curso:', 'avaliado para o município como um todo, não dentro de cada segmento, por mercado, interesse e execução (ao menos 2 dos 3). Aperfeiçoamento não tem relação com o emprego formal: não usa mercado e a nota é multiplicada por 0,30. Tipos técnicos são multiplicados por 0,70 se a escolaridade compatível estiver abaixo do P25 de Minas Gerais. Cada segmento recebe o tipo de maior nota entre os que oferta.'],
      ['Cursos:', 'até três por combinação de segmento e tipo. A nota é a posição entre os cursos da combinação em até quatro fatores (sem concorrência). “—” é curso único, sem comparador. Se menos de 2 fatores distinguem os cursos, a evidência é insuficiente e nenhum é recomendado. Nenhum dos dois casos indica falta de demanda.'],
      ['Diretrizes:', 'apenas informam; não mudam nota nem ordem. D1: interesse e mercado com 60 ou mais de 100. D2 e D5: a combinação tem curso com o tema.'],
      ['Volume não é especialização:', 'os componentes públicos usam totais. Segmentos grandes tendem a pontuar mais, sem que isso indique especialização econômica local.'],
      ['Sensibilidade:', 'nas 500 redes, o primeiro segmento coincide com o apresentado em ' + VAL.seg1 + '% dos casos e os três prioritários, em ' + VAL.seg3 + '%. As recomendações são instáveis: demonstram a metodologia em cenários sintéticos, sem validade preditiva no mercado real.']]);
    desenhaBlocos();
    s = conteudo('met', 'Nota metodológica (2/2)', 'Produção, infraestrutura e similaridade. Modelos ajustados à rede sintética; não descrevem unidades reais.');
    bloco(s, X0, Y0, W / 2, NH, 'Produção e infraestrutura', 'Regressões, faixas empíricas e limites de uso', [
      ['Rede sintética:', '36 unidades em 34 municípios, geradas com semente fixa. O volume anual é uma estimativa: supõe ritmo constante de matrículas desde o lançamento de cada curso, pois o Catálogo InovaPro não informa o período do seu total.'],
      ['Matrículas:', 'ln(matrículas) = ' + x2(MD.matriculas.a).replace('-', '−') + ' + ' + x2(MD.matriculas.b, 3) + ' × ln(população de 14 anos ou mais), em ' + MD.matriculas.n + ' sedes. R² de ' + x2(MD.matriculas.r2) + ' na escala logarítmica; fora da amostra, ' + x2(VAL.r2Mat) + ', com erro mediano de ' + VAL.erroMat + '%.'],
      ['Turmas e horas:', pc(MD.producao.prioritaria) + ' das matrículas vão para as combinações prioritárias e o restante, para a oferta complementar. Turmas = matrículas ÷ mediana de alunos por turma; horas-turma = turmas × horas por turma; carga horária = matrículas × horas por matrícula.'],
      ['Infraestrutura:', 'ambientes = ' + x2(MD.fisico.amb[0], 1).replace('-', '−') + ' + ' + x2(MD.fisico.amb[1], 1) + ' × ln(matrículas); área pedagógica (m²) = ' + x2(MD.fisico.area[0], 0).replace('-', '−') + ' + ' + x2(MD.fisico.area[1], 0) + ' × ln(matrículas), em 36 unidades. São modelos fracos: R² de ' + x2(MD.fisico.ambR2) + ' e ' + x2(MD.fisico.areaR2) + '; fora da amostra, ' + x2(VAL.r2Amb) + ' e ' + x2(VAL.r2Area) + ', com erros medianos de ' + VAL.erroAmb + '% e ' + VAL.erroArea + '%. Servem de referência preliminar, não de projeto. Área construída = ' + x2(MD.fisico.razaoConstruida[1]) + ' × área pedagógica.'],
      ['Validação e faixa empírica:', 'cada sede ou unidade é prevista por um modelo ajustado sem ela. O erro mediano é a mediana de |observado ÷ previsto − 1|. A faixa resume esses erros: P15 a P85 em matrículas (sedes de até 200 mil habitantes de 14 anos ou mais) e P10 a P90 em ambientes e área. Em teste independente, conteve ' + VAL.cobMat + '% e ' + VAL.cobFis + '% dos casos, em média, nas 500 redes sintéticas.'],
      ['Faixa das horas:', 'multiplica os extremos P10 e P90 dos erros de matrículas e de produção. É conservadora: em teste nas 500 redes sintéticas, conteve cerca de ' + VAL.cobHoras + '% dos casos, e não 80%, sem incluir a incerteza da escolha da oferta prioritária. A de área construída também combina extremos.'],
      ['Não confundir:', 'o intervalo de confiança mede a incerteza da média condicional (em matrículas, a de ln(matrículas), e não a média aritmética na escala original); o de predição, a de uma nova unidade, sob as hipóteses do modelo. A faixa empírica mostra erros observados e não é nenhum dos dois.'],
      ['Extrapolação:', 'fora da amplitude de população das sedes, matrículas e horas são “extrapoladas” e a cobertura acima não vale. Fora de ' + U.num(MD.fisico.dominio[0], 0) + ' a ' + U.num(MD.fisico.dominio[1], 0) + ' matrículas, não há estimativa física, o que não significa inviabilidade.'],
      ['Ambientes por tipo:', 'cerca de 1 curso para cada 3 turmas (mínimo de 4). O total é repartido conforme o ambiente principal de cada curso, com ao menos 1 por tipo.']]);
    bloco(s, X0 + W / 2, Y0, W / 2, NH, 'Similaridade', 'Unidades de referência · quatro análises independentes', [
      ['Finalidade:', 'indica as três unidades mais parecidas em cada análise. As quatro nunca se combinam em uma nota única.'],
      ['Territorial (34 sedes):', 'distância de Gower com 10 componentes de mesmo peso: porte (população e estabelecimentos ligados ao portfólio), crescimento, participação desses estabelecimentos, diversificação de estabelecimentos e de vínculos, densidade e movimentação do mercado formal, REGIC e concorrência técnica e em aprendizagem. Cada diferença é dividida pela amplitude entre as sedes.'],
      ['Operação (36 unidades):', 'distância euclidiana entre os logaritmos padronizados de matrículas, carga horária por matrícula e matrículas por turma.'],
      ['Dimensionamento físico (36 unidades):', 'média das diferenças logarítmicas absolutas de ambientes e área pedagógica, com pesos iguais. Sem estimativa física, não há comparação.'],
      ['Oferta (36 unidades):', 'compara as combinações prioritárias de segmento e tipo com as que a unidade executa. Cobertura: parcela das matrículas projetadas em combinações executadas. Composição: semelhança das proporções (1 − distância de Hellinger). O fator de aderência, de 0 a 10, é o menor dos dois critérios convertidos à mesma escala. A ordem segue cobertura, composição e peso na oferta da unidade.'],
      ['Sem combinação em comum:', 'a unidade que não executa nenhuma das combinações tem cobertura e aderência 0 e não tem composição a comparar.'],
      ['Classificação por distância:', 'a régua é a distância de cada sede ou unidade à mais parecida com ela. Até o P50, próxima; acima do P50 até o P90, pouco próxima; acima do P90, sem referência suficientemente próxima.'],
      ['Classificação da oferta:', 'próxima, de 7 a 10 (cobertura de 70% ou mais e composição de 60% ou mais); pouco próxima, de 3 a menos de 7; insuficiente, abaixo de 3 (cobertura menor que 30%).'],
      ['Percentil:', 'situa a distância nessa régua; quanto menor, mais parecida é a unidade. Não é probabilidade de sucesso.'],
      ['Sensibilidade:', 'nas 500 redes, a unidade mais parecida coincide com a apresentada em ' + VAL.simTer + '% dos casos na territorial, que só usa dados públicos, ' + VAL.simFis + '% na física, ' + VAL.simOp + '% na operação e ' + VAL.simOf + '% na oferta. Operação e oferta dependem quase só do sorteio: demonstram o método e não devem orientar decisões.']]);
    desenhaBlocos();

    /* 18. Encerramento */
    var fim = new Slide('encerramento', '', '');
    fim.texto(2.0, 8.3, 16.0, .9, [{ t: 'InovaPro é uma instituição fictícia. Dados públicos mantidos; demais valores simulados para esta demonstração.', sz: 14, c: c.txt2, al: 'ctr' }], { anchor: 't' });
    T(fim, 2.0, 8.8, 16.0, .4, 'Autoria: ' + AUTORA, 14, { b: true, c: c.txt2, al: 'ctr', anchor: 'm' });
    slides.push(fim);

    /* Sumário */
    var SECS = [['01', 'Resumo executivo', 'resumo'], ['02', 'Diagnóstico', 'diag'], ['03', 'Viabilidade', 'viab'], ['04', 'Oportunidades educacionais', 'opp'], ['05', 'Infraestrutura e produção', 'infra'], ['06', 'Similaridade com unidades existentes', 'sim'], ['07', 'Conclusões', 'conc'], ['08', 'Nota metodológica', 'met']];
    SECS.forEach(function (q, i) {
      var col2 = i < 4 ? 0 : 1, row = i % 4, sx = X0 + col2 * 8.7, sy = Y0 + .5 + row * 1.7, r = sec[q[2]], pg = r[0] === r[1] ? 'slide ' + r[0] : 'slides ' + r[0] + ' a ' + r[1];
      sum.rect(sx, sy, .9, .9, { fill: c.pri, r: .45 }); T(sum, sx, sy, .9, .9, q[0], 17, { b: true, c: c.sobre, al: 'ctr', anchor: 'm' });
      T(sum, sx + 1.2, sy - .05, 7.0, .6, q[1], ajusta(q[1], 7.0, 20, true, 13), { b: true, c: c.txt, anchor: 'm' });
      T(sum, sx + 1.2, sy + .55, 7.0, .35, pg, 12.5, { c: c.txt2, anchor: 'm' });
    });
    return { slides: slides, municipio: m.nome, uf: m.uf, dados: dados, sint: sint };
  }

  /* propriedades do arquivo (Arquivo > Informações no PowerPoint): título, autoria e data */
  function propriedades(municipio) {
    var ag = new Date().toISOString().slice(0, 19) + 'Z', x = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + x('Estudo de viabilidade para nova unidade · ' + municipio + ' / MG') + '</dc:title><dc:subject>PRISMA Viability &amp; Opportunity Studies</dc:subject><dc:creator>' + x(AUTORA) + '</dc:creator><cp:lastModifiedBy>' + x(AUTORA) + '</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + ag + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + ag + '</dcterms:modified></cp:coreProperties>';
  }

  /* ---------- prévia em HTML ---------- */
  var BG = { capa: 'assets/modelo/bg-capa.jpg', conteudo: 'assets/modelo/bg-conteudo.jpg', encerramento: 'assets/modelo/bg-encerramento.jpg' };
  function pc(v, tot) { return (v / tot * 100).toFixed(3) + '%'; }
  function cq(sz) { return (sz / (SW * 72) * 100).toFixed(3) + 'cqw'; }
  function nomeSz(nome) { return Math.round(Math.min(86.24, 86.24 * 12.5 / Math.max(12.5, nome.length * .66)) * 100); }
  function tituloSz(t) { return t.length > 30 ? 36 : (t.length > 24 ? 40 : 46); }
  function htmlTexto(it) {
    var anc = it.o.anchor === 'm' ? 'center' : (it.o.anchor === 'b' ? 'flex-end' : 'flex-start');
    return '<div class="sl-t" style="left:' + pc(it.x, SW) + ';top:' + pc(it.y, SH) + ';width:' + pc(it.w, SW) + ';height:' + pc(it.h, SH) + ';justify-content:' + anc + '">' + it.p.map(function (p) {
      var runs = p.runs || [{ t: p.t, sz: p.sz, b: p.b, c: p.c }];
      return '<p style="text-align:' + (p.al === 'ctr' ? 'center' : (p.al === 'r' ? 'right' : 'left')) + ';margin-top:' + cq(p.gap || 0) + '">' + runs.map(function (r) {
        return '<span style="font-size:' + cq(r.sz || p.sz || 12) + ';color:#' + (r.c || p.c || cores().txt) + ';font-weight:' + ((r.b != null ? r.b : p.b) ? 700 : 400) + '">' + U.esc(r.t) + '</span>'; }).join('') + '</p>';
    }).join('') + '</div>';
  }
  function htmlSlide(sl, ctx) {
    var c = cores(), bg = BG[sl.tipo === 'capa' ? 'capa' : (sl.tipo === 'encerramento' ? 'encerramento' : 'conteudo')], h = '';
    if (sl.tipo === 'capa') {
      h += htmlTexto({ x: 1.12, y: 4.83, w: 17.4, h: 1.6, p: [{ t: ctx.municipio, sz: nomeSz(ctx.municipio) / 100, b: true, c: c.pri }], o: { anchor: 'm' } });
      h += htmlTexto({ x: 1.12, y: 6.99, w: 15, h: .7, p: [{ t: sl.pergunta, sz: 37, b: true, c: c.txt2 }], o: { anchor: 'm' } });
    }
    if (sl.tipo === 'conteudo') {
      h += htmlTexto({ x: 3.19, y: .39, w: 15.2, h: .85, p: [{ t: sl.titulo, sz: tituloSz(sl.titulo), b: true, c: c.pri }], o: { anchor: 'm' } });
      if (sl.pergunta) h += htmlTexto({ x: 3.19, y: 1.3, w: 15.2, h: .45, p: [{ t: sl.pergunta, sz: 15, c: c.txt2 }], o: { anchor: 'm' } });
      h += htmlTexto({ x: 6.9, y: 10.5, w: 8, h: .4, p: [{ t: RODAPE, sz: 10.5, c: c.sobre, al: 'ctr' }], o: { anchor: 'm' } });
    }
    sl.itens.forEach(function (it) {
      if (it.k === 'r' && it.o.anel != null) h += '<div class="sl-r" style="left:' + pc(it.x, SW) + ';top:' + pc(it.y, SH) + ';width:' + pc(it.w, SW) + ';height:' + pc(it.h, SH) + ';border-radius:50%;background:' + (it.o.anel > 0 && it.o.anel < 1 ? 'conic-gradient(#' + it.o.fill + ' 0 ' + (it.o.anel * 100).toFixed(2) + '%,transparent 0)' : '#' + it.o.fill) + ';-webkit-mask:radial-gradient(farthest-side,transparent ' + ((1 - 2 * it.o.esp) * 100).toFixed(1) + '%,#000 ' + ((1 - 2 * it.o.esp) * 100).toFixed(1) + '%);mask:radial-gradient(farthest-side,transparent ' + ((1 - 2 * it.o.esp) * 100).toFixed(1) + '%,#000 ' + ((1 - 2 * it.o.esp) * 100).toFixed(1) + '%)"></div>';
      else if (it.k === 'r') h += '<div class="sl-r" style="left:' + pc(it.x, SW) + ';top:' + pc(it.y, SH) + ';width:' + pc(it.w, SW) + ';height:' + pc(it.h, SH) + ';background:' + (it.o.pie != null && it.o.pie > 0 && it.o.pie < 1 ? 'conic-gradient(#' + (it.o.fill || cores().sup) + ' 0 ' + (it.o.pie * 100).toFixed(2) + '%,transparent 0)' : '#' + (it.o.fill || cores().sup)) + (it.o.pie != null ? ';border-radius:50%' : '') +
        (it.o.line ? ';border:' + ((it.o.lw || 1) / (SW * 72) * 100).toFixed(3) + 'cqw solid #' + it.o.line : '') + (it.o.pie != null ? '' : ';border-radius:' + (it.o.r ? (it.o.r / SW * 100).toFixed(3) + 'cqw' : '0')) + '"></div>';
      else h += htmlTexto(it);
    });
    return '<div class="sl" role="img" aria-label="' + U.esc('Slide: ' + (sl.titulo || sl.pergunta || 'encerramento')) + '" style="background-image:url(' + bg + ')">' + h + '</div>';
  }

  /* ---------- .pptx sobre o modelo ---------- */
  function emu(v) { return Math.round(v * EMU); }
  function xml(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function runXml(r, p) {
    var neg = r.b != null ? r.b : p.b, f = neg ? F_NEG : F_LEVE, sz = Math.round((r.sz || p.sz || 12) * 100), col = r.c || p.c || cores().txt;
    return '<a:r><a:rPr lang="pt-BR" sz="' + sz + '" b="0" dirty="0"><a:solidFill><a:srgbClr val="' + col + '"/></a:solidFill><a:latin typeface="' + f + '"/><a:ea typeface="' + f + '"/><a:cs typeface="' + f + '"/><a:sym typeface="' + f + '"/></a:rPr><a:t>' + xml(r.t) + '</a:t></a:r>';
  }
  function spXml(it, id) {
    var xf = '<a:xfrm><a:off x="' + emu(it.x) + '" y="' + emu(it.y) + '"/><a:ext cx="' + emu(it.w) + '" cy="' + emu(it.h) + '"/></a:xfrm>';
    if (it.k === 'r') {
      var o = it.o, geo = o.anel != null ? (o.anel > 0 && o.anel < 1 ? '<a:prstGeom prst="blockArc"><a:avLst><a:gd name="adj1" fmla="val 16200000"/><a:gd name="adj2" fmla="val ' + (Math.round(16200000 + o.anel * 21600000) % 21600000) + '"/><a:gd name="adj3" fmla="val ' + Math.round(o.esp * 100000) + '"/></a:avLst></a:prstGeom>' : '<a:prstGeom prst="donut"><a:avLst><a:gd name="adj" fmla="val ' + Math.round(o.esp * 100000) + '"/></a:avLst></a:prstGeom>') : o.pie != null ? (o.pie > 0 && o.pie < 1 ? '<a:prstGeom prst="pie"><a:avLst><a:gd name="adj1" fmla="val 16200000"/><a:gd name="adj2" fmla="val ' + (Math.round(16200000 + o.pie * 21600000) % 21600000) + '"/></a:avLst></a:prstGeom>' : '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>') : o.r ? '<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ' + Math.min(50000, Math.round(o.r / Math.min(it.w, it.h) * 100000)) + '"/></a:avLst></a:prstGeom>' : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
      return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Forma ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>' + xf + geo + '<a:solidFill><a:srgbClr val="' + (o.fill || cores().sup) + '"/></a:solidFill>' +
        (o.line ? '<a:ln w="' + Math.round((o.lw || 1) * 12700) + '"><a:solidFill><a:srgbClr val="' + o.line + '"/></a:solidFill></a:ln>' : '<a:ln><a:noFill/></a:ln>') + '</p:spPr></p:sp>';
    }
    var anc = it.o.anchor === 'm' ? 'ctr' : (it.o.anchor === 'b' ? 'b' : 't');
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Texto ' + id + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>' + xf + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="' + anc + '" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>' +
      it.p.map(function (p) {
        var runs = (p.runs || [{ t: p.t, sz: p.sz, b: p.b, c: p.c }]).filter(function (r) { return r.t !== '' && r.t != null; }), al = p.al === 'ctr' ? 'ctr' : (p.al === 'r' ? 'r' : 'l');
        return '<a:p><a:pPr algn="' + al + '"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="' + Math.round((p.gap || 0) * 100) + '"/></a:spcBef></a:pPr>' +
          (runs.length ? runs.map(function (r) { return runXml(r, p); }).join('') : '<a:endParaRPr lang="pt-BR" sz="' + Math.round((p.sz || 12) * 100) + '"/>') + '</a:p>';
      }).join('') + '</p:txBody></p:sp>';
  }
  function itensXml(itens, base) { return itens.map(function (it, i) { return spXml(it, base + i); }).join(''); }
  function editaForma(src, nome, fn) {
    var i = src.indexOf('name="' + nome + '"'); if (i < 0) throw new Error('O modelo não tem a forma "' + nome + '".');
    var ini = src.lastIndexOf('<p:sp>', i), fim = src.indexOf('</p:sp>', i) + 7;
    return src.slice(0, ini) + fn(src.slice(ini, fim)) + src.slice(fim);
  }
  function larguraForma(sp, w) { return sp.replace(/(<a:ext cx=")\d+(")/, '$1' + emu(w) + '$2'); }
  function adiciona(src, itens) { return src.replace('</p:spTree>', itensXml(itens, 100) + '</p:spTree>'); }

  function montarPptx(rel, buf) {
    return window.JSZip.loadAsync(buf).then(function (zip) {
      var c = cores(), sl = rel.slides, ler = function (p) { return zip.file(p).async('string'); };
      return Promise.all(['ppt/slides/slide1.xml', 'ppt/slides/slide2.xml', 'ppt/slides/slide3.xml', 'ppt/slides/slide4.xml', 'ppt/slides/_rels/slide3.xml.rels', 'ppt/presentation.xml', 'ppt/_rels/presentation.xml.rels', '[Content_Types].xml'].map(ler)).then(function (r) {
        var s1 = r[0], s2 = r[1], s3 = r[2], s4 = r[3], rels3 = r[4], pres = r[5], presRels = r[6], ct = r[7];
        function conteudoXml(base, sd) {
          var t = base.replace(/<a:t>[^<]*<\/a:t>/, '<a:t>' + xml(sd.titulo) + '</a:t>');
          t = editaForma(t, 'TextBox 7', function (sp) { return larguraForma(sp, 15.2).replace(/sz="4600"/, 'sz="' + tituloSz(sd.titulo) * 100 + '"'); });
          var extra = [];
          if (sd.pergunta) extra.push({ k: 't', x: 3.19, y: 1.3, w: 15.2, h: .45, p: [{ t: sd.pergunta, sz: 15, c: c.txt2 }], o: { anchor: 'm' } });
          extra.push({ k: 't', x: 6.9, y: 10.5, w: 8, h: .4, p: [{ t: RODAPE, sz: 10.5, c: cores().sobre, al: 'ctr' }], o: { anchor: 'm' } });
          t = t.replace('</p:spTree>', itensXml(extra, 60) + '</p:spTree>');
          return adiciona(t, sd.itens);
        }
        s1 = editaForma(s1, 'TextBox 8', function (sp) {
          return larguraForma(sp, 17.4).replace(/(<a:rPr[^>]*sz=")\d+(")/, '$1' + nomeSz(rel.municipio) + '$2').replace(/<a:t>[^<]*<\/a:t>/, '<a:t>' + xml(rel.municipio) + '</a:t>');
        });
        s1 = adiciona(s1, sl[0].itens);
        s2 = conteudoXml(s2, sl[1]);
        var s3n = conteudoXml(s3, sl[2]);
        s4 = adiciona(s4, sl[sl.length - 1].itens);
        zip.file('ppt/slides/slide1.xml', s1); zip.file('ppt/slides/slide2.xml', s2); zip.file('ppt/slides/slide3.xml', s3n); zip.file('ppt/slides/slide4.xml', s4);
        var ids = ['<p:sldId id="256" r:id="rId6"/>', '<p:sldId id="257" r:id="rId7"/>', '<p:sldId id="258" r:id="rId8"/>'], mid = sl.slice(3, sl.length - 1);
        mid.forEach(function (sd, i) {
          var n = 5 + i, rid = 'rId' + (20 + i);
          zip.file('ppt/slides/slide' + n + '.xml', conteudoXml(s3, sd)); zip.file('ppt/slides/_rels/slide' + n + '.xml.rels', rels3);
          ct = ct.replace('</Types>', '<Override PartName="/ppt/slides/slide' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>');
          presRels = presRels.replace('</Relationships>', '<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + n + '.xml"/></Relationships>');
          ids.push('<p:sldId id="' + (300 + i) + '" r:id="' + rid + '"/>');
        });
        ids.push('<p:sldId id="259" r:id="rId9"/>');
        pres = pres.replace(/<p:sldIdLst>[\s\S]*?<\/p:sldIdLst>/, '<p:sldIdLst>' + ids.join('') + '</p:sldIdLst>');
        zip.file('ppt/presentation.xml', pres); zip.file('ppt/_rels/presentation.xml.rels', presRels); zip.file('[Content_Types].xml', ct);
        zip.file('docProps/core.xml', propriedades(rel.municipio));
        return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
      });
    });
  }

  /* ---------- tela ---------- */
  var el = {}, estado = { rel: null, i: 0, modelo: null, cod: null }, pronto = false;
  function nomeArquivo(ext) { return 'PRISMA_Nova-Unidade_' + estado.rel.municipio.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + ext; }
  function status(t, erro) { el.status.textContent = t || ''; el.status.className = 'rel-status' + (erro ? ' rel-status--erro' : ''); }
  function desenhar() {
    var rel = estado.rel, sl = rel.slides;
    el.stage.innerHTML = htmlSlide(sl[estado.i], rel);
    el.cont.textContent = 'Slide ' + (estado.i + 1) + ' de ' + sl.length;
    el.ant.disabled = estado.i === 0; el.prox.disabled = estado.i === sl.length - 1;
  }
  function atualizar() {
    var m = E.atual().m;
    if (estado.rel && estado.cod === m.codigo) return;
    estado.cod = m.codigo; estado.rel = montar(); estado.i = 0; desenhar(); status('');
  }
  function carregarModelo(arq) {
    if (estado.modelo && !arq) return Promise.resolve(estado.modelo);
    var p = arq ? arq.arrayBuffer() : fetch(MODELO).then(function (r) { if (!r.ok) throw new Error('modelo'); return r.arrayBuffer(); }).catch(function () { throw new Error('modelo'); });
    return p.then(function (b) { estado.modelo = b; return b; });
  }
  function gerar(arq) {
    status('Gerando a apresentação…'); el.btn.disabled = true;
    carregarModelo(arq).then(function (b) { return montarPptx(estado.rel, b); }).then(function (blob) {
      U.baixar(nomeArquivo('.pptx'), blob); status('Arquivo gerado: ' + nomeArquivo('.pptx')); el.arqBox.hidden = true;
    }).catch(function (err) {
      if (err && err.message === 'modelo') { el.arqBox.hidden = false; status('Não foi possível ler templates/template.pptx (abrindo o arquivo sem servidor?). Selecione o modelo abaixo.', true); }
      else status('Não foi possível gerar o arquivo: ' + (err && err.message ? err.message : err), true);
    }).then(function () { el.btn.disabled = false; });
  }
  function iniciar() {
    if (!pronto) {
      pronto = true;
      el = { stage: document.getElementById('rel-stage'), cont: document.getElementById('rel-cont'), ant: document.getElementById('rel-ant'), prox: document.getElementById('rel-prox'),
        btn: document.getElementById('btn-pptx'), dash: document.getElementById('btn-dash'), status: document.getElementById('rel-status'), arq: document.getElementById('arq-modelo'), arqBox: document.getElementById('rel-arq') };
      el.ant.addEventListener('click', function () { if (estado.i > 0) { estado.i--; desenhar(); } });
      el.prox.addEventListener('click', function () { if (estado.i < estado.rel.slides.length - 1) { estado.i++; desenhar(); } });
      el.btn.addEventListener('click', function () { gerar(null); });
      el.arq.addEventListener('change', function () { if (el.arq.files[0]) gerar(el.arq.files[0]); });
      el.dash.addEventListener('click', function () {
        status('Montando os dashboards…'); el.dash.disabled = true;
        E.exportarDashboards().then(function (html) { var nome = nomeArquivo('.html').replace('PRISMA_Nova-Unidade_', 'PRISMA_Dashboards_'); U.baixar(nome, new Blob([html], { type: 'text/html;charset=utf-8' })); status('Arquivo gerado: ' + nome); })
          .catch(function () { status('Não foi possível montar o arquivo dos dashboards (abrindo o aplicativo sem servidor?).', true); }).then(function () { el.dash.disabled = false; });
      });
    }
    atualizar();
  }

  window.PRISMA = window.PRISMA || {};
  window.PRISMA.relatorio = { iniciar: iniciar, montar: montar, montarPptx: montarPptx, carregarModelo: carregarModelo };
})();
