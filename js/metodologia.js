/* Metodologia de viabilidade de Nova Unidade (PRISMA · InovaPro, instituição fictícia).
 *
 * Aplica à InovaPro, empresa fictícia, a metodologia de viabilidade do aplicativo real desenvolvido por Jessica Marcela Kaufman:
 *  - benchmark = municípios-sede da rede (aqui, rede SIMULADA de 34 sedes);
 *  - cada indicador recebe 0, 5 ou 10 pontos conforme a posição do município frente às sedes;
 *  - dimensão = média simples dos indicadores disponíveis; nota final = média simples das dimensões disponíveis
 *    (todas as dimensões pesam igual); dado ausente nunca vira zero: o item sai do cálculo e a avaliação fica "parcial";
 *  - 5 faixas de classificação (0–10).
 * O usuário NÃO escolhe valores nem pesos: o estudo é que diz se a implantação é favorável. */
(function () {
  'use strict';
  var MG = window.MG, REF = window.PRISMA.fontes.REF;

  /* ---------- estatística ---------- */
  function validos(a) { return a.filter(function (v) { return v != null && !isNaN(v); }); }
  function ordenar(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function mediana(a) {
    var s = ordenar(a), n = s.length; if (!n) return null;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  function percentil(a, p) { // interpolação linear (equivale ao padrão do NumPy)
    var s = ordenar(a), n = s.length; if (!n) return null;
    var k = (n - 1) * p / 100, f = Math.floor(k), c = Math.min(f + 1, n - 1);
    return s[f] + (s[c] - s[f]) * (k - f);
  }

  /* ---------- regras de pontuação ---------- */
  function scoreMaior(v, min, med) { return v < min ? 0 : (v < med ? 5 : 10); }
  function scoreCompeticao(v, max) { return v <= max ? 5 : 0; } // "neutro ou penalizado": nunca 10
  function scorePercentis(v, p25, p50) { return v < p25 ? 0 : (v < p50 ? 5 : 10); }

  /* ---------- classificação ---------- */
  var FAIXAS = [
    { ate: 2, id: 'muito_baixa', nivel: 1, rotulo: 'Condições de viabilidade muito desfavoráveis', cls: 'desf' },
    { ate: 4, id: 'baixa', nivel: 2, rotulo: 'Condições de viabilidade desfavoráveis', cls: 'desf' },
    { ate: 6, id: 'intermediaria', nivel: 3, rotulo: 'Condições de viabilidade intermediárias', cls: 'mod' },
    { ate: 8, id: 'alta', nivel: 4, rotulo: 'Condições de viabilidade favoráveis', cls: 'fav' },
    { ate: Infinity, id: 'muito_alta', nivel: 5, rotulo: 'Condições de viabilidade muito favoráveis', cls: 'fav' }
  ];
  function classificar(nota) {
    if (nota == null) return null;
    for (var i = 0; i < FAIXAS.length; i++) if (nota < FAIXAS[i].ate) return FAIXAS[i];
    return FAIXAS[FAIXAS.length - 1];
  }

  /* ---------- definição das dimensões e indicadores ---------- */
  var REGIC_ROTULO = { 1: 'Centro Local', 2: 'Centro de Zona B', 3: 'Centro de Zona A', 4: 'Centro Sub-Regional B', 5: 'Centro Sub-Regional A',
    6: 'Capital Regional C', 7: 'Capital Regional B', 8: 'Capital Regional A', 9: 'Metrópole', 10: 'Metrópole Nacional', 11: 'Grande Metrópole Nacional' };
  var TXT_BENCH = 'Comparado aos municípios-sede da rede InovaPro: abaixo do mínimo das sedes = 0 ponto; entre o mínimo e a mediana = 5 pontos; igual ou acima da mediana = 10 pontos.';
  var TXT_COMP = 'A concorrência é fator de penalização: valor até o máximo observado entre as sedes recebe 5 pontos; acima desse limite, 0. Não existe 10 neste indicador (concorrência baixa apenas deixa de penalizar).';

  var DIMENSOES = [
    { id: 'demografica', nome: 'Escala demográfica',
      pergunta: 'Há público potencial em escala compatível com os municípios que hoje sediam unidades InovaPro?',
      explicacao: 'Avalia o porte atual e a trajetória recente da população: população total estimada pelo IBGE e crescimento anualizado recente, comparados às sedes.',
      indicadores: [
        { id: 'pop', nome: 'População total residente estimada', unidade: 'habitantes', fmt: 'int', regra: 'maior', origem: 'publico', fonte: [REF.popEst],
          get: function (x) { return x.ind.pop; }, explicacao: TXT_BENCH },
        { id: 'cagr', nome: 'Crescimento populacional recente (CAGR)', unidade: '% ao ano', fmt: 'pct2', regra: 'maior', origem: 'publico', fonte: [REF.popEst],
          get: function (x) { return x.ind.cagr; }, explicacao: 'Taxa anualizada de crescimento entre ' + MG.fontes.populacaoEstimada.anos[0] + ' e ' + MG.fontes.populacaoEstimada.ano + '. ' + TXT_BENCH }
      ] },
    { id: 'produtiva', nome: 'Base produtiva e empresarial',
      pergunta: 'O território possui base produtiva e empresarial compatível com a dos municípios-sede?',
      explicacao: 'Escala e peso das atividades econômicas ligadas ao portfólio da InovaPro, participação desses estabelecimentos no total do município e diversificação da economia.',
      indicadores: [
        { id: 'estRel', nome: 'Estabelecimentos relacionados ao portfólio InovaPro (incluindo MEI)', unidade: 'estabelecimentos', fmt: 'int', regra: 'maior', origem: 'calculado',
          fonte: [REF.rf], get: function (x) { return x.ind.estRel; }, explicacao: TXT_BENCH },
        { id: 'partRel', nome: 'Participação dos estabelecimentos relacionados ao portfólio', unidade: 'proporção do total de estabelecimentos', fmt: 'pctProp', regra: 'maior', origem: 'calculado',
          fonte: [REF.rf], get: function (x) { return x.ind.partRel; }, explicacao: TXT_BENCH },
        { id: 'diversificacao', nome: 'Diversificação econômica', unidade: 'índice 1 − HHI por seção CNAE 2.0', fmt: 'ind3', regra: 'componentes', origem: 'publico',
          fonte: [REF.rf, REF.rais], get: function (x) { return null; },
          componentes: [
            { id: 'divEst', nome: 'Diversificação dos estabelecimentos', fonte: [REF.rf], get: function (x) { return x.ind.divEst; } },
            { id: 'divEmp', nome: 'Diversificação do emprego formal', fonte: [REF.rais], get: function (x) { return x.ind.divEmp; } }
          ],
          explicacao: 'Combina, com pesos iguais, 1 − HHI (Herfindahl-Hirschman invertido) das seções CNAE de estabelecimentos e de vínculos formais. Cada componente é pontuado 0/5/10 contra as sedes; o indicador é a média dos componentes (0; 2,5; 5; 7,5 ou 10). Mede diversificação, não PIB nem produção.' }
      ] },
    { id: 'trabalho', nome: 'Mercado de trabalho formal relacionado ao portfólio',
      pergunta: 'O mercado de trabalho formal, nas ocupações relacionadas ao portfólio InovaPro, é compatível com o das sedes?',
      explicacao: 'Densidade do emprego formal nas ocupações do portfólio frente ao público potencial, e dinamismo de admissões e desligamentos.',
      indicadores: [
        { id: 'densMT', nome: 'Densidade do mercado formal relacionado ao portfólio', unidade: 'vínculos por habitante 14+', fmt: 'taxa', regra: 'maior', origem: 'calculado',
          fonte: [REF.rais, REF.censo], get: function (x) { return x.ind.densMT; }, explicacao: TXT_BENCH },
        { id: 'dinMT', nome: 'Dinamismo do mercado formal relacionado ao portfólio', unidade: 'movimentações por vínculo ativo', fmt: 'taxa', regra: 'maior', origem: 'calculado',
          fonte: [REF.caged, REF.rais], get: function (x) { return x.ind.dinMT; },
          explicacao: 'Admissões + desligamentos (jan–set/2026) ÷ vínculos ativos. Mede movimentação, não demanda por cursos nem saldo de empregos: movimentação elevada pode refletir rotatividade. ' + TXT_BENCH }
      ] },
    { id: 'centralidade', nome: 'Centralidade territorial',
      pergunta: 'A posição do município na rede urbana (REGIC/IBGE) é compatível com a das sedes?',
      explicacao: 'Municípios mais centrais na rede urbana atraem público de municípios vizinhos, ampliando o público potencial.',
      indicadores: [
        { id: 'regic', nome: 'Hierarquia REGIC', unidade: 'posição ordinal (rótulo REGIC é a informação principal)', fmt: 'regic', regra: 'maior', origem: 'publico',
          fonte: [REF.regic], get: function (x) { return x.ind.regic; }, explicacao: TXT_BENCH }
      ] },
    { id: 'competitivo', nome: 'Espaço competitivo',
      pergunta: 'A pressão concorrencial em educação profissional é compatível ou inferior à das sedes?',
      explicacao: 'Matrículas técnicas concorrentes e autorizações vigentes de aprendizagem, ambas relativas ao público potencial.',
      indicadores: [
        { id: 'concTec', nome: 'Concorrência técnica relativa', unidade: 'matrículas técnicas por habitante 14+', fmt: 'taxa', regra: 'competicao', origem: 'calculado',
          fonte: [REF.inep], get: function (x) { return x.ind.concTec; }, explicacao: TXT_COMP },
        { id: 'concApr', nome: 'Oferta/autorização concorrente em aprendizagem', unidade: 'cursos autorizados por habitante de 14 a 24 anos', fmt: 'taxa', regra: 'competicao', origem: 'calculado',
          fonte: [REF.cnap], get: function (x) { return x.ind.concApr; }, explicacao: TXT_COMP + ' Conta códigos de curso autorizados, não aprendizes nem turmas.' }
      ] },
    { id: 'demanda', nome: 'Demanda InovaPro revelada',
      pergunta: 'O município já apresenta demanda educacional observada entre residentes matriculados em unidades InovaPro de outros municípios?',
      explicacao: 'Residentes do município que já estudam em unidades da rede sediadas em outros municípios, por habitante de 14 anos ou mais.',
      indicadores: [
        { id: 'demandaRev', nome: 'Demanda educacional revelada', unidade: 'residentes matriculados por habitante 14+', fmt: 'taxa', regra: 'percentis', origem: 'simulado',
          fonte: [REF.prod], get: function (x) { return window.REDE.demanda.municipios[x.codigo].taxa; },
          explicacao: 'Benchmark diferente dos demais: municípios SEM sede com demanda positiva observada. Abaixo do P25 = 0; entre P25 e P50 = 5; a partir do P50 = 10. Nenhum residente observado = sempre 0 (zero nunca gera pontuação positiva).' }
      ] }
  ];

  /* ---------- benchmarks (calculados a partir das sedes) ---------- */
  function stats(vals) {
    var v = validos(vals);
    return v.length ? { n: v.length, min: Math.min.apply(null, v), mediana: mediana(v), max: Math.max.apply(null, v) } : { n: 0, min: null, mediana: null, max: null };
  }
  var BENCH = {};
  DIMENSOES.forEach(function (d) {
    d.indicadores.forEach(function (i) {
      if (i.regra === 'componentes') {
        BENCH[i.id] = {};
        i.componentes.forEach(function (c) { BENCH[c.id] = stats(MG.sedes.map(c.get)); });
      } else if (i.regra === 'percentis') {
        var t = window.REDE.demanda.taxasNaoSede;
        BENCH[i.id] = { n: t.length, p25: percentil(t, 25), p50: percentil(t, 50) };
      } else {
        BENCH[i.id] = stats(MG.sedes.map(i.get));
      }
    });
  });

  /* ---------- avaliação de um município ---------- */
  function media(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; }

  function avaliarIndicador(ind, m) {
    var r = { id: ind.id, nome: ind.nome, unidade: ind.unidade, fmt: ind.fmt, origem: ind.origem, fonte: ind.fonte, explicacao: ind.explicacao, regra: ind.regra };
    if (ind.regra === 'componentes') {
      r.componentes = ind.componentes.map(function (c) {
        var b = BENCH[c.id], v = c.get(m), pts = (v == null || !b.n) ? null : scoreMaior(v, b.min, b.mediana);
        return { id: c.id, nome: c.nome, fonte: c.fonte, valor: v, bench: b, pontos: pts };
      });
      var pts = validos(r.componentes.map(function (c) { return c.pontos; }));
      r.pontos = pts.length ? media(pts) : null;
      r.valor = media(validos(r.componentes.map(function (c) { return c.valor; })));
      r.parcial = pts.length > 0 && pts.length < r.componentes.length;
      return r;
    }
    var v = ind.get(m), b = BENCH[ind.id];
    r.valor = v; r.bench = b;
    if (v == null || isNaN(v) || !b || (ind.regra !== 'percentis' && !b.n)) { r.pontos = null; r.motivo = 'Sem dados'; return r; }
    if (ind.regra === 'maior') r.pontos = scoreMaior(v, b.min, b.mediana);
    else if (ind.regra === 'competicao') r.pontos = scoreCompeticao(v, b.max);
    else if (ind.regra === 'percentis') {
      r.contagem = window.REDE.demanda.municipios[m.codigo].residentes;
      r.pontos = r.contagem === 0 ? 0 : scorePercentis(v, b.p25, b.p50);
    }
    return r;
  }

  function avaliar(m) {
    var dims = DIMENSOES.map(function (d) {
      var inds = d.indicadores.map(function (i) { return avaliarIndicador(i, m); });
      var pts = validos(inds.map(function (i) { return i.pontos; }));
      return { id: d.id, nome: d.nome, pergunta: d.pergunta, explicacao: d.explicacao, indicadores: inds,
               nota: pts.length ? media(pts) : null, disponiveis: pts.length, total: inds.length };
    });
    var notas = validos(dims.map(function (d) { return d.nota; }));
    var global = notas.length ? media(notas) : null;
    var faltantes = dims.filter(function (d) { return d.nota == null; }).map(function (d) { return d.nome; });
    var indFalta = [];
    dims.forEach(function (d) { d.indicadores.forEach(function (i) { if (i.pontos == null || i.parcial) indFalta.push(i.nome); }); });
    return { municipio: m, dimensoes: dims, global: global, classe: classificar(global),
             parcial: faltantes.length > 0 || indFalta.length > 0, dimensoesIndisponiveis: faltantes, indicadoresIncompletos: indFalta };
  }

  /* ---------- texto metodológico ---------- */
  var INFO_TEXTO = 'A avaliação compara o município analisado com os municípios que atualmente sediam unidades da rede InovaPro (rede fictícia, 34 sedes de referência). ' +
    'Cada indicador recebe 0, 5 ou 10 pontos conforme sua posição em relação às sedes: 0 abaixo do mínimo, 5 do mínimo até abaixo da mediana e 10 a partir da mediana. Nos dois indicadores de concorrência, vale 5 até o máximo das sedes e 0 acima dele, nunca 10. A diversificação econômica é a média de dois componentes pontuados em separado e pode valer 2,5 ou 7,5. ' +
    'Indicadores de uma mesma dimensão têm peso igual entre si, e todas as dimensões têm o mesmo peso na avaliação final, independentemente de quantos indicadores cada uma possua. ' +
    'A demanda InovaPro revelada usa, excepcionalmente, os municípios sem unidade própria e com demanda positiva como universo de comparação: 0 abaixo do P25, 5 até abaixo do P50 e 10 a partir do P50; sem residentes atendidos, vale sempre 0. ' +
    'Dados ausentes nunca são tratados como zero: ficam marcados como indisponíveis e são excluídos do cálculo; quando isso afeta o resultado, a avaliação final é sinalizada como parcial. ' +
    'A nota não depende dos resultados de Oportunidades educacionais. A demanda revelada é sintética: em 500 redes sorteadas com as mesmas regras, a classe coincidiu com a apresentada em 94% dos casos, em média. Isso mede o efeito do sorteio, não a validade preditiva no mercado real.';

  window.PRISMA = window.PRISMA || {};
  window.PRISMA.metodologia = {
    DIMENSOES: DIMENSOES, BENCH: BENCH, FAIXAS: FAIXAS, INFO_TEXTO: INFO_TEXTO, REGIC_ROTULO: REGIC_ROTULO,
    avaliar: avaliar, classificar: classificar,
    _teste: { scoreMaior: scoreMaior, scoreCompeticao: scoreCompeticao, scorePercentis: scorePercentis, mediana: mediana, percentil: percentil, media: media }
  };
})();
