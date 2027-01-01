/* Utilidades compartilhadas: formatação pt-BR, escape de HTML e pequenos gráficos (HTML/SVG, sem bibliotecas).
 * Não há cores fixas aqui: tudo usa as variáveis de css/tema.css. */
(function () {
  'use strict';
  var NF = {};
  function nf(casas) { return NF[casas] || (NF[casas] = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })); }

  var SEM = 'Sem dados', SEM_CURSO = 'Evidência insuficiente para recomendar cursos';
  function ok(v) { return v != null && !(typeof v === 'number' && isNaN(v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, casas) { return ok(v) ? nf(casas == null ? 0 : casas).format(v) : SEM; }
  function brl(v) {
    if (!ok(v)) return SEM;
    var a = Math.abs(v);
    if (a >= 1e9) return 'R$ ' + nf(2).format(v / 1e9) + ' bi';
    if (a >= 1e6) return 'R$ ' + nf(2).format(v / 1e6) + ' mi';
    if (a >= 1e3) return 'R$ ' + nf(1).format(v / 1e3) + ' mil';
    return 'R$ ' + nf(0).format(v);
  }
  function brlMil(v) { return ok(v) ? brl(v * 1000) : SEM; } // valores do IBGE em R$ mil
  function pct(v, casas) { return ok(v) ? nf(casas == null ? 1 : casas).format(v) + '%' : SEM; }       // v já em %
  function prop(v, casas) { return ok(v) ? nf(casas == null ? 1 : casas).format(v * 100) + '%' : SEM; } // v em proporção
  function nota(v) { return ok(v) ? nf(1).format(v) : SEM; }
  function notaCurso(k) { return ok(k.nota) ? nf(1).format(k.nota) : '—'; }   // só cursos recomendáveis chegam aqui: '—' = curso único na combinação, sem comparação

  /* formata o valor de um indicador conforme o campo "fmt" da metodologia */
  function valorIndicador(fmt, v) {
    if (!ok(v)) return SEM;
    switch (fmt) {
      case 'int': return num(v, 0);
      case 'pct2': return pct(v, 2) + ' a.a.';
      case 'pctProp': return prop(v, 1);
      case 'brl': return brl(v);
      case 'ind3': return nf(3).format(v);
      case 'taxa': return nf(4).format(v);
      case 'regic': return (window.PRISMA.metodologia.REGIC_ROTULO[v] || ('nível ' + v));
      default: return String(v);
    }
  }

  /* classe visual segundo a nota 0–10 (mesmas faixas da classificação) */
  function clsNota(n) {
    if (!ok(n)) return 'sem';
    var c = window.PRISMA.metodologia.classificar(n);
    return c.cls;
  }
  function clsPontos(p) { return !ok(p) ? 'sem' : (p >= 10 ? 'fav' : (p >= 5 ? 'mod' : 'desf')); }
  function selo(origem) {
    if (origem === 'calculado') return '<span class="selo selo--calc" title="Combina dados públicos com o portfólio ou com dados simulados da InovaPro">Calculado</span>';
    return origem === 'simulado' ? '<span class="selo selo--sim" title="Valor criado para a demonstração (InovaPro é fictícia)">Simulado</span>'
                                 : '<span class="selo selo--real" title="Dado público com fonte e ano indicados">Público</span>';
  }

  /* barras horizontais: itens = [{rotulo, valor, texto?, sub?}] */
  function barras(itens, opt) {
    opt = opt || {};
    var max = opt.max != null ? opt.max : Math.max.apply(null, itens.map(function (i) { return ok(i.valor) ? i.valor : 0; }).concat([0]));
    if (!itens.length) return '<p class="muted">' + SEM + '</p>';
    return '<ul class="barras">' + itens.map(function (i) {
      var w = ok(i.valor) && max > 0 ? Math.max(0, Math.min(100, i.valor / max * 100)) : 0;
      return '<li><span class="barras__r">' + esc(i.rotulo) + (i.sub ? '<small>' + esc(i.sub) + '</small>' : '') + '</span>' +
        '<span class="bar" aria-hidden="true"><span style="width:' + w.toFixed(1) + '%;background:' + (opt.cor || 'var(--serie-demanda)') + '"></span></span>' +
        '<span class="barras__v">' + esc(i.texto != null ? i.texto : num(i.valor, 0)) + '</span></li>';
    }).join('') + '</ul>';
  }

  /* colunas verticais em SVG: itens = [{rotulo, valor, texto}] */
  function colunas(itens, opt) {
    opt = opt || {};
    var W = 420, H = 190, pb = 34, pt = 22, n = itens.length, gap = 24;
    var bw = (W - gap * (n + 1)) / n;
    var vals = itens.map(function (i) { return ok(i.valor) ? i.valor : 0; });
    var min0 = opt.base != null ? opt.base : 0, max = Math.max.apply(null, vals);
    var esc_ = max - min0 || 1;
    var g = itens.map(function (i, k) {
      var h = ok(i.valor) ? Math.max(3, (i.valor - min0) / esc_ * (H - pb - pt)) : 0;
      var x = gap + k * (bw + gap), y = H - pb - h;
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + (i.cor || 'var(--serie-demanda)') + '"/>' +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" class="svg-v">' + esc(i.texto != null ? i.texto : num(i.valor, 0)) + '</text>' +
        '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" class="svg-r">' + esc(i.rotulo) + '</text>';
    }).join('');
    return '<svg class="svg-graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.titulo || 'Gráfico de colunas') + '">' + g +
      '<line x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '" class="svg-eixo"/></svg>';
  }

  /* pirâmide etária (butterfly) em SVG: faixas = [{faixa, homens, mulheres}] */
  function piramide(faixas) {
    var W = 460, H = 330, cx = W / 2, hrow = 15, top = 28, lab = 40;
    var max = Math.max.apply(null, faixas.map(function (f) { return Math.max(f.homens || 0, f.mulheres || 0); }).concat([1]));
    var larg = cx - lab - 6;
    var rows = faixas.map(function (f, k) {
      var y = top + (faixas.length - 1 - k) * (hrow + 3);
      var wh = (f.homens || 0) / max * larg, wm = (f.mulheres || 0) / max * larg;
      return '<rect x="' + (cx - lab / 2 - wh).toFixed(1) + '" y="' + y + '" width="' + wh.toFixed(1) + '" height="' + hrow + '" rx="2" fill="var(--serie-homens)"><title>Homens ' + esc(f.faixa) + ': ' + num(f.homens) + '</title></rect>' +
        '<rect x="' + (cx + lab / 2).toFixed(1) + '" y="' + y + '" width="' + wm.toFixed(1) + '" height="' + hrow + '" rx="2" fill="var(--serie-mulheres)"><title>Mulheres ' + esc(f.faixa) + ': ' + num(f.mulheres) + '</title></rect>' +
        '<text x="' + cx + '" y="' + (y + 11.5) + '" text-anchor="middle" class="svg-r">' + esc(f.faixa) + '</text>';
    }).join('');
    return '<svg class="svg-graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Pirâmide etária por sexo, Censo 2022">' +
      '<text x="' + (cx - lab) + '" y="14" text-anchor="end" class="svg-v">Homens</text><text x="' + (cx + lab) + '" y="14" class="svg-v">Mulheres</text>' + rows + '</svg>';
  }

  /* régua de benchmark: posição do valor entre mínimo, mediana e máximo das sedes */
  function regua(b, valor, regra) {
    if (!b || !ok(valor)) return '';
    var lo, mid, hi, rot;
    if (regra === 'percentis') { lo = 0; mid = b.p25; hi = b.p50 * 1.6; rot = ['0', 'P25', 'P50']; }
    else { lo = b.min; mid = b.mediana; hi = b.max; rot = ['mín', 'mediana', 'máx']; }
    var span = Math.max(hi, valor) - Math.min(lo, valor) || 1, base = Math.min(lo, valor);
    function p(x) { return ((x - base) / span * 100).toFixed(1) + '%'; }
    var marcas = regra === 'percentis'
      ? [[b.p25, 'P25'], [b.p50, 'P50']]
      : [[b.min, 'mín'], [b.mediana, 'mediana'], [b.max, 'máx']];
    return '<span class="regua" aria-hidden="true"><i class="regua__trilho"></i>' +
      marcas.map(function (m, k) { return '<i class="regua__m' + (k === 0 ? ' regua__m--1' : '') + '" style="left:' + p(m[0]) + '"><em>' + m[1] + '</em></i>'; }).join('') +
      '<i class="regua__v" style="left:' + p(valor) + '"></i></span>';
  }

  /* baixa um arquivo gerado no navegador (nada é enviado para fora) */
  function baixar(nome, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  var SECOES_CNAE = {
    A: 'Agropecuária e pesca', B: 'Indústrias extrativas', C: 'Indústrias de transformação', D: 'Eletricidade e gás', E: 'Água, esgoto e resíduos',
    F: 'Construção', G: 'Comércio e reparação de veículos', H: 'Transporte e armazenagem', I: 'Alojamento e alimentação', J: 'Informação e comunicação',
    K: 'Atividades financeiras e seguros', L: 'Atividades imobiliárias', M: 'Atividades profissionais e técnicas', N: 'Atividades administrativas',
    O: 'Administração pública', P: 'Educação', Q: 'Saúde e serviços sociais', R: 'Artes, cultura e esporte', S: 'Outros serviços', T: 'Serviços domésticos', U: 'Organismos internacionais'
  };
  function topSecoes(obj, n) {
    return Object.keys(obj || {}).map(function (k) { return { rotulo: SECOES_CNAE[k] || k, valor: obj[k], sec: k }; })
      .filter(function (x) { return x.valor > 0; }).sort(function (a, b) { return b.valor - a.valor; }).slice(0, n);
  }

  window.PRISMA = window.PRISMA || {};
  window.PRISMA.util = { SEM: SEM, SEM_CURSO: SEM_CURSO, ok: ok, esc: esc, num: num, brl: brl, brlMil: brlMil, pct: pct, prop: prop, nota: nota, notaCurso: notaCurso, valorIndicador: valorIndicador,
    clsNota: clsNota, clsPontos: clsPontos, selo: selo, barras: barras, colunas: colunas, piramide: piramide, regua: regua, baixar: baixar,
    SECOES_CNAE: SECOES_CNAE, topSecoes: topSecoes };
})();
