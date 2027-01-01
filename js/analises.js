/* Análises complementares do estudo de Nova Unidade (dados públicos reais e InovaPro fictícia):
 *  - Oportunidades educacionais (análise integrada: 5 fatores, normalização por percentil, média simples no modo padrão);
 *  - Infraestrutura e produção (regressões ajustadas à rede sintética, com faixas empíricas obtidas retirando uma unidade ou sede por vez);
 *  - Similaridade com unidades existentes (4 análises independentes, faixas por P50/P90).
 * Os insumos públicos vêm de dados-mg.js. A rede InovaPro (unidades, turmas, matrículas, resultados, ambientes) é SINTÉTICA e vem de
 * rede-inovapro.js, gerado por ferramentas/gerar_rede_sintetica.py, que também ajusta os modelos. A demanda dos residentes também vem dela: são as
 * matrículas da rede cujo aluno mora em um município e estuda em unidade de outro. */
(function () {
  'use strict';
  var MG = window.MG, REDE = window.REDE, U = window.PRISMA.util;

  /* ---------- gerador pseudo-aleatório determinístico ---------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = hash(String(seed)); return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ruido(seed, amp) { return 1 - amp + 2 * amp * rng(seed)(); }

  /* ---------- catálogo educacional ----------
   * Catálogo da demonstração: eixos, segmentos, tipos e cursos. Cada curso tem um tipo (índice em TIPOS). As ligações
   * de cada curso com ocupações (CBO), atividades econômicas (CNAE) e cursos técnicos (INEP) ficam em ferramentas/associacoes_portfolio.json. */
  var TIPOS = ['Habilitação Técnica de Nível Médio', 'Qualificação Profissional', 'Aprendizagem', 'Aperfeiçoamento', 'Especialização Técnica'];
  var EIXOS = [
    { id: 'Gestão e Negócios',
      segmentos: [ { nome: 'Gestão', peso: .55, amb: 'Laboratório de informática', cursos: [['Técnico em Administração', 0], ['Técnico em Contabilidade', 0], ['Técnico em Recursos Humanos', 0], ['Técnico em Logística', 0],
                     ['Assistente Administrativo', 1], ['Assistente Financeiro', 1], ['Assistente de Recursos Humanos', 1], ['Assistente de Logística', 1],
                     ['Aprendizagem Profissional de Qualificação em Serviços Administrativos', 2], ['Aprendizagem Profissional Técnica em Logística', 2],
                     ['Diversidade e Inclusão no Trabalho', 1], ['Gestão de Resíduos e Reciclagem', 1], ['Empreendedorismo e Inovação', 1], ['Inteligência Artificial na Análise de Crédito', 1],
                     ['Rotinas de Departamento Pessoal', 3], ['Gestão Financeira', 3], ['Práticas Contábeis', 3], ['Custos e Formação de Preços', 3]] },
                   { nome: 'Comércio', peso: .45, amb: 'Sala convencional', cursos: [['Vendedor', 1], ['Operador de Caixa', 1], ['Inteligência Artificial no Varejo', 1], ['Inovação em Canais de Venda', 1], ['Libras para Iniciantes', 1], ['Estoquista', 1], ['Promotor de Vendas', 1],
                     ['Aprendizagem Profissional de Qualificação em Serviços de Vendas', 2], ['Aprendizagem Profissional de Qualificação em Operações de Varejo', 2],
                     ['Loja Virtual e Comércio Eletrônico', 3], ['Técnicas de Negociação em Vendas', 3], ['Marketing Digital na Prática', 3]] } ] },
    { id: 'Ambiente e Saúde',
      segmentos: [ { nome: 'Saúde', peso: .65, amb: 'Laboratório de saúde', cursos: [['Técnico em Enfermagem', 0], ['Técnico em Farmácia', 0], ['Técnico em Nutrição e Dietética', 0], ['Técnico em Estética', 0],
                     ['Cuidador de Idoso', 1], ['Atendente de Farmácia', 1], ['Agente Comunitário de Saúde', 1],
                     ['Primeiros Socorros', 3], ['Cuidados com Feridas e Curativos', 3], ['Administração Segura de Medicamentos', 3],
                     ['Especialização Técnica em Enfermagem do Trabalho', 4], ['Especialização Técnica de Enfermagem em Urgência e Emergência', 4]] },
                   { nome: 'Beleza', peso: .35, amb: 'Salão pedagógico', cursos: [['Cabeleireiro', 1], ['Barbeiro', 1], ['Manicure e Pedicure', 1], ['Maquiador', 1], ['Depilador', 1],
                     ['Visagismo e Imagem Pessoal', 3], ['Maquiagem Avançada', 3], ['Cuidados e Tratamentos Capilares', 3]] } ] },
    { id: 'Informação e Comunicação',
      segmentos: [ { nome: 'Tecnologia da Informação', peso: 1, amb: 'Laboratório de informática', cursos: [['Técnico em Desenvolvimento de Sistemas', 0], ['Técnico em Redes de Computadores', 0], ['Técnico em Informática', 0],
                     ['Programador Web', 1], ['Introdução ao Aprendizado de Máquina', 1], ['Administrador de Redes', 1], ['Operador de Computador', 1], ['Aprendizagem Profissional Técnica em Informática', 2],
                     ['Painéis e Análise de Dados', 3], ['Desenvolvimento de Aplicações Web', 3], ['Introdução à Segurança Digital', 3], ['Lógica de Programação', 3]] } ] },
    { id: 'Turismo, Hospitalidade e Lazer',
      segmentos: [ { nome: 'Gastronomia', peso: .5, amb: 'Cozinha pedagógica', cursos: [['Cozinheiro', 1], ['Garçom', 1], ['Barista', 1], ['Bartender', 1], ['Pizzaiolo', 1],
                     ['Higiene e Segurança dos Alimentos', 3], ['Cozinha Regional Mineira', 3], ['Introdução ao Serviço de Vinhos', 3], ['Planejamento e Custo de Cardápios', 3]] },
                   { nome: 'Turismo', peso: .3, amb: 'Sala convencional', cursos: [['Condutor de Atrativos Naturais', 1], ['Condutor de Turismo de Aventura', 1],
                     ['Criação de Roteiros de Viagem', 3], ['Turismo Receptivo', 3], ['Agenciamento de Viagens', 3], ['Ecoturismo e Turismo Cultural', 3]] },
                   { nome: 'Hospedagem', peso: .2, amb: 'Ambiente de hospedagem', cursos: [['Camareira(o) de Hotel', 1], ['Recepcionista de Hotel', 1],
                     ['Governança em Hotelaria', 3], ['Administração Hoteleira', 3]] } ] },
    { id: 'Produção Alimentícia',
      segmentos: [ { nome: 'Produção de Alimentos', peso: 1, amb: 'Laboratório de panificação e confeitaria', cursos: [['Confeiteiro', 1], ['Produção de Pães Artesanais', 3], ['Chocolataria Artesanal', 3],
                     ['Bolos e Tortas para Iniciantes', 3], ['Técnicas de Pizzaria', 3], ['Massas Frescas Artesanais', 3]] } ] },
    { id: 'Produção Cultural e Design',
      segmentos: [ { nome: 'Moda', peso: .6, amb: 'Ateliê de moda', cursos: [['Técnico em Produção de Moda', 0], ['Costureiro', 1], ['Modelista', 1], ['Moda, Inovação e Tendências', 1],
                     ['Costura de Malhas', 3], ['Modelagem Digital de Vestuário', 3], ['Consultoria de Imagem', 3]] },
                   { nome: 'Design', peso: .4, amb: 'Laboratório de informática', cursos: [['Web Designer', 1], ['Vitrinista', 1], ['Comunicação Digital para Marcas', 3]] } ] }
  ];
  EIXOS.forEach(function (e) { e.segmentos.forEach(function (sg) { sg.catalogo = sg.cursos.map(function (c) { return { nome: c[0], tipo: TIPOS[c[1]] }; }); sg.cursos = sg.catalogo.map(function (c) { return c.nome; }); }); });
  /* Fatores 'publico': valores de RAIS, CAGED, Receita Federal, INEP e CNAP somados por categoria, sem ajuste nem variação (m.oportunidade em dados-mg.js).
   * Só a ligação entre os cursos da InovaPro e os códigos públicos é sintética. Interesse do público e execução são simulados. */
  var FATORES = [
    { id: 'mercado', nome: 'Mercado de trabalho', origem: 'calculado', comps: [ { id: 'vinculos', nome: 'Vínculos formais', dir: 1 }, { id: 'remuneracao', nome: 'Remuneração mediana', dir: 1 }, { id: 'saldo', nome: 'Saldo de movimentação', dir: 1 } ] },
    { id: 'atividade', nome: 'Atividade econômica', origem: 'calculado', comps: [ { id: 'estab', nome: 'Estabelecimentos (exceto MEI)', dir: 1 }, { id: 'mei', nome: 'MEI', dir: 1 } ] },
    { id: 'interesse', nome: 'Interesse público', origem: 'simulado', comps: [ { id: 'demanda', nome: 'Residentes matriculados (demanda)', dir: 1 } ] },
    { id: 'execucao', nome: 'Execução InovaPro', origem: 'simulado', comps: [ { id: 'aprov', nome: 'Taxa de aprovação', dir: 1 }, { id: 'evasao', nome: 'Taxa de evasão', dir: -1 } ] },
    { id: 'competitivo', nome: 'Espaço competitivo', origem: 'calculado', comps: [ { id: 'tec', nome: 'Concorrência técnica', dir: -1 }, { id: 'apr', nome: 'Concorrência em aprendizagem', dir: -1 } ] }
  ];

  /* ---------- Oportunidades educacionais ---------- */
  // junta aos valores simulados os valores públicos da categoria; sem código ligado = null (sem dado, não zero)
  function comPublicos(sim, pub) { Object.keys(pub).forEach(function (k) { sim[k] = pub[k]; }); return sim; }
  // demanda: residentes distintos do município matriculados em unidades de outros municípios, por categoria (contagem das matrículas da rede sintética)
  function demandaDe(m, nivel, nome) { return REDE.demanda.municipios[m.codigo][nivel][nome] || 0; }
  function brutos(m) {
    var out = [];
    EIXOS.forEach(function (e) {
      e.segmentos.forEach(function (sg) {
        var ex = REDE.execucao.segmento[sg.nome] || [null, null];  // mediana das unidades da rede: igual para todos os municípios
        out.push({ eixo: e.id, segmento: sg.nome, cursos: sg.cursos, amb: sg.amb, peso: sg.peso, raw: comPublicos({
          demanda: demandaDe(m, 'segmento', sg.nome),
          aprov: ex[0], evasao: ex[1] }, m.oportunidade.segmento[sg.nome]) });
      });
    });
    return out;
  }
  // eixo: residentes distintos do eixo, aprovação e evasão pela mediana das unidades da rede no eixo; os valores públicos vêm dos códigos distintos do eixo (nunca da soma dos segmentos)
  function agregarEixos(segs, m) {
    return EIXOS.map(function (e) {
      var g = segs.filter(function (s) { return s.eixo === e.id; }), raw = {};
      var ex = REDE.execucao.eixo[e.id] || [null, null];
      raw.demanda = demandaDe(m, 'eixo', e.id); raw.aprov = ex[0]; raw.evasao = ex[1];
      return { eixo: e.id, segmento: null, cursos: [].concat.apply([], g.map(function (x) { return x.cursos; })), peso: 1, raw: comPublicos(raw, m.oportunidade.eixo[e.id]), segs: g };
    });
  }
  function percentis(vals, dir) { // (posto−1)/(N−1)·100, posto = mínimo em empate; dir −1 inverte
    var v = vals.filter(function (x) { return x != null; }), n = v.length, s = v.slice().sort(function (a, b) { return a - b; });
    if (n < 2 || s[0] === s[n - 1]) return vals.map(function () { return null; }); // constante: não informativo
    return vals.map(function (x) { if (x == null) return null; var p = (s.indexOf(x)) / (n - 1) * 100; return dir > 0 ? p : 100 - p; });
  }
  function oportunidades(m, nivel) {
    var segs = brutos(m), cats = nivel === 'eixo' ? agregarEixos(segs, m) : segs;
    FATORES.forEach(function (f) { f.comps.forEach(function (c) {
      var p = percentis(cats.map(function (x) { return x.raw[c.id]; }), c.dir);
      cats.forEach(function (x, i) { (x.comp = x.comp || {})[c.id] = p[i]; });
    }); });
    cats.forEach(function (x) {
      x.fatores = {}; var disp = 0, soma = 0;
      FATORES.forEach(function (f) {
        var v = f.comps.map(function (c) { return x.comp[c.id]; }).filter(function (y) { return y != null; });
        x.fatores[f.id] = v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
        if (x.fatores[f.id] != null) { disp++; soma += x.fatores[f.id]; }
      });
      x.disponiveis = disp; x.total = disp >= 4 ? soma / disp / 10 : null;      // cobertura mínima: 4 fatores válidos
      x.nome = x.segmento || x.eixo;
    });
    var ord = cats.filter(function (x) { return x.total != null; }).sort(function (a, b) { return b.total - a.total; });
    ord.forEach(function (x, i) { x.posicao = i + 1; var t = ord.length; x.prioridade = i < t / 3 ? 'Alta' : (i < 2 * t / 3 ? 'Média' : 'Baixa'); });
    return { nivel: nivel, categorias: cats, ranking: ord };
  }

  /* ---------- Infraestrutura e produção (modelos ajustados à rede sintética) ----------
   * Matrículas: ln(matrículas do município) ~ ln(população de 14 anos ou mais) nos 34 municípios-sede. Ambientes e área pedagógica ~ ln(matrículas) nas 36 unidades.
   * Faixas: erros empíricos da validação que retira uma sede (ou unidade) por vez. Não são intervalos de confiança nem de predição. */
  var MD = REDE.modelos;
  function arr(x) { return Math.floor(x + .5); }                        // meio sempre para cima
  function matriculasProjetadas(m) { return Math.max(1, arr(Math.exp(MD.matriculas.a + MD.matriculas.b * Math.log(m.pop14)))); }
  function extrapola(m) { return m.pop14 < MD.matriculas.dominio[0] ? 'abaixo' : (m.pop14 > MD.matriculas.dominio[1] ? 'acima' : null); }
  function restos(total, pesos) {                                       // reparte um inteiro pelos maiores restos
    var s = pesos.reduce(function (a, b) { return a + b; }, 0) || 1, c = pesos.map(function (p) { return total * p / s; }), r = c.map(Math.floor), falta = total - r.reduce(function (a, b) { return a + b; }, 0);
    c.map(function (v, i) { return [v - r[i], i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, falta).forEach(function (x) { r[x[1]]++; });
    return r;
  }
  // referência de turma e horas: combinação Segmento × Tipo; com menos de 10 turmas na rede, usa o segmento, depois o tipo e por fim a rede
  function referencia(k) {
    var g = REDE.referencias, p = k.split('|'), o = [g.celula[k], g.segmento[p[0]], g.tipo[p[1]]].filter(function (x) { return x && x.turmas >= g.minimo; });
    return o[0] || g.rede.rede;
  }
  /* Cadeia de produção: parte das matrículas vai para as combinações prioritárias (parcela mediana das unidades) e o restante para a oferta complementar.
   * Turmas = matrículas ÷ alunos por turma (mediana). Horas-turma = turmas × horas por turma. Carga horária institucional = matrículas × horas por matrícula. */
  function producao(M, celulas) {
    var g = REDE.referencias, P = celulas.length ? Math.min(M, arr(M * MD.producao.prioritaria)) : 0;
    var ms = celulas.length ? restos(P, celulas.map(function (k) { return (g.celula[k] || g.segmento[k.split('|')[0]] || { mat: 0 }).mat; })) : [];
    var blocos = celulas.map(function (k, i) { return [ms[i], referencia(k)]; }), fora = {};
    ['mat', 'turmas', 'horasTurma', 'horasAluno'].forEach(function (c) { fora[c] = g.rede.rede[c] - celulas.reduce(function (s, k) { return s + (g.celula[k] ? g.celula[k][c] : 0); }, 0); });
    fora.alunosTurma = fora.mat / fora.turmas; blocos.push([M - P, fora]);
    var cotas = blocos.map(function (b) { return b[0] / b[1].alunosTurma; }), turmas = Math.max(1, arr(cotas.reduce(function (a, b) { return a + b; }, 0))), ts = restos(turmas, cotas);
    return { turmas: turmas, prioritarias: ms, horasTurma: blocos.reduce(function (s, b, i) { return s + ts[i] * b[1].horasTurma / b[1].turmas; }, 0), horasAluno: blocos.reduce(function (s, b) { return s + b[0] * b[1].horasAluno / b[1].mat; }, 0) };
  }
  function dimensionar(m, celulas) {
    var M = matriculasProjetadas(m), p = producao(M, celulas), ln = Math.log(M), F = MD.fisico, fc = MD.matriculas.faixaComposicao, rc = F.razaoConstruida;
    var amb = F.amb[0] + F.amb[1] * ln, area = F.area[0] + F.area[1] * ln, faixa = function (v, f) { return [arr(v * f[0]), arr(v * f[1])]; };
    var total = function (f) { return [f[0] * fc[0], f[1] * fc[1]]; };   // horas: erro da cadeia de produção composto com o erro das matrículas
    return { M: M, faixaM: faixa(M, MD.matriculas.faixa), extrapolada: extrapola(m), ambBruto: amb, areaBruta: area,
      ambientes: Math.max(1, arr(amb)), ambFaixa: F.ambResiduo.map(function (r) { return Math.max(1, arr(amb + r)); }),
      area: area, areaFaixa: F.areaRazao.map(function (r) { return area * r; }), construida: [area * F.areaRazao[0] * rc[0], area * rc[1], area * F.areaRazao[1] * rc[2]],
      turmas: p.turmas, prioritarias: p.prioritarias, ch: arr(p.horasTurma), chFaixa: faixa(p.horasTurma, total(MD.producao.horasTurma)), chInst: arr(p.horasAluno), chInstFaixa: faixa(p.horasAluno, total(MD.producao.horasAluno)) };
  }
  function celulasPrioritarias(comb) { return comb.slice(0, 3).filter(function (x) { return x.tipo; }).map(function (x) { return x.segmento + '|' + x.tipo; }); }
  /* Ambientes pedagógicos por curso (matriz Curso × Tipo de Ambiente Pedagógico, fictícia): o curso é quem direciona o ambiente. */
  /* Ambiente pedagógico de cada curso (matriz Curso × Tipo de Ambiente, fictícia): a maioria dos cursos usa sala convencional; só os práticos pedem ambiente específico. */
  var ESPECIAIS = {};
  function esp(tipo, nomes) { nomes.forEach(function (n) { ESPECIAIS[n] = tipo; }); }
  esp('Laboratório de informática', ['Técnico em Contabilidade', 'Práticas Contábeis', 'Inteligência Artificial na Análise de Crédito', 'Inteligência Artificial no Varejo', 'Loja Virtual e Comércio Eletrônico', 'Marketing Digital na Prática',
    'Técnico em Desenvolvimento de Sistemas', 'Técnico em Redes de Computadores', 'Técnico em Informática', 'Programador Web', 'Introdução ao Aprendizado de Máquina', 'Administrador de Redes', 'Operador de Computador', 'Aprendizagem Profissional Técnica em Informática',
    'Painéis e Análise de Dados', 'Desenvolvimento de Aplicações Web', 'Introdução à Segurança Digital', 'Lógica de Programação', 'Modelagem Digital de Vestuário', 'Web Designer', 'Comunicação Digital para Marcas']);
  esp('Laboratório de saúde', ['Técnico em Enfermagem', 'Técnico em Farmácia', 'Técnico em Nutrição e Dietética', 'Cuidador de Idoso', 'Atendente de Farmácia', 'Primeiros Socorros', 'Cuidados com Feridas e Curativos', 'Administração Segura de Medicamentos',
    'Especialização Técnica em Enfermagem do Trabalho', 'Especialização Técnica de Enfermagem em Urgência e Emergência']);
  esp('Salão pedagógico', ['Técnico em Estética', 'Cabeleireiro', 'Barbeiro', 'Manicure e Pedicure', 'Maquiador', 'Depilador', 'Maquiagem Avançada', 'Cuidados e Tratamentos Capilares']);
  esp('Cozinha pedagógica', ['Cozinheiro', 'Garçom', 'Barista', 'Bartender', 'Pizzaiolo', 'Cozinha Regional Mineira']);
  esp('Ambiente de hospedagem', ['Camareira(o) de Hotel', 'Recepcionista de Hotel']);
  esp('Laboratório de panificação e confeitaria', ['Confeiteiro', 'Produção de Pães Artesanais', 'Chocolataria Artesanal', 'Bolos e Tortas para Iniciantes', 'Técnicas de Pizzaria', 'Massas Frescas Artesanais']);
  esp('Ateliê de moda', ['Técnico em Produção de Moda', 'Costureiro', 'Modelista', 'Costura de Malhas']);
  function ambientesDoCurso(segNome, curso) {
    var prim = ESPECIAIS[curso.nome] || 'Sala convencional';
    var lst = [{ tipo: prim, papel: prim === 'Sala convencional' ? 'Referência' : 'Especializado' }];
    if (prim !== 'Sala convencional') lst.push({ tipo: 'Sala convencional', papel: 'Complementar' });
    return lst;
  }
  /* A estimativa física só é confiável dentro da amplitude de matrículas observada nas unidades da rede e com valores brutos positivos.
   * Fora disso, ambientes e áreas ficam indisponíveis; matrículas, carga horária e horas-turma continuam válidas. */
  var MSG_FIS = {
    fora_do_dominio: 'O porte educacional projetado está fora da amplitude de matrículas observada nas unidades utilizadas para ajustar o modelo de dimensionamento físico. Os dados disponíveis não permitem estimar a infraestrutura com segurança nessa escala.',
    nao_positiva: 'Para este porte educacional projetado, o modelo de dimensionamento físico produz uma estimativa matematicamente incompatível com um dimensionamento físico válido. Os dados disponíveis não permitem estimar a infraestrutura com segurança neste caso.',
    similaridade: 'Sem estimativa confiável de dimensionamento físico para o município (fora da amplitude observada do modelo). Isso não significa inviabilidade.' };
  function situacaoFisica(d) {
    var dom = MD.fisico.dominio;
    if (d.ambBruto <= 0 || d.areaBruta <= 0) return 'nao_positiva';
    return d.M < dom[0] || d.M > dom[1] ? 'fora_do_dominio' : 'disponivel';
  }
  function infraestrutura(m, opp) {
    var comb = combinacoes(m), d = dimensionar(m, celulasPrioritarias(comb));
    d.situacao = situacaoFisica(d); d.confiavel = d.situacao === 'disponivel'; d.mensagem = d.confiavel ? '' : MSG_FIS[d.situacao];
    if (!d.confiavel) d.ambFaixa = d.area = d.areaFaixa = d.construida = null;
    /* cursos da unidade: cerca de 1 curso para cada 3 turmas por ano, tirados dos segmentos mais bem pontuados (peso 1, 1/2, 1/3...) */
    var nCursos = Math.max(4, Math.round(d.turmas / 3)), nSeg = Math.min(comb.length, Math.max(3, Math.ceil(nCursos / 5))), pesos = [], somaP = 0, cursosDir = [], usados = {};
    for (var q = 0; q < nSeg; q++) { pesos.push(1 / (q + 1)); somaP += 1 / (q + 1); }
    function levar(i, k) { var o = comb[i], c = o.aptos[k]; usados[i + '|' + k] = 1; cursosDir.push({ curso: c.nome, nota: c.nota, segmento: o.segmento, tipo: o.tipo, ambientes: ambientesDoCurso(o.segmento, { nome: c.nome, tipo: o.tipo }) }); }
    pesos.forEach(function (p, i) { var alvo = Math.max(1, Math.round(nCursos * p / somaP)); for (var k = 0; k < alvo && k < comb[i].aptos.length && cursosDir.length < nCursos; k++) levar(i, k); });
    [nSeg, comb.length].forEach(function (lim) { for (var rodada = 0; cursosDir.length < nCursos && rodada < 20; rodada++) comb.slice(0, lim).forEach(function (o, i) { if (cursosDir.length < nCursos && o.aptos[rodada] && !usados[i + '|' + rodada]) levar(i, rodada); }); });
    var segsDir = []; cursosDir.forEach(function (x) { if (segsDir.indexOf(x.segmento) < 0) segsDir.push(x.segmento); });
    /* cada ambiente recebe uma parte do total proporcional ao número de cursos que o têm como ambiente principal (ao menos 1 de cada tipo) */
    var porTipo = {};
    cursosDir.forEach(function (x) { var p = x.ambientes[0].tipo, o = porTipo[p] = porTipo[p] || { tipo: p, usos: [] }; o.usos.push(x.curso); });
    porTipo['Sala convencional'] = porTipo['Sala convencional'] || { tipo: 'Sala convencional', usos: [] };
    var linhas = [], tipos = Object.keys(porTipo).sort(function (a, b) { if (a === 'Sala convencional') return -1; if (b === 'Sala convencional') return 1; return porTipo[b].usos.length - porTipo[a].usos.length; }).slice(0, d.confiavel ? d.ambientes : undefined);
    var pesos = tipos.map(function (t) { return Math.max(1, porTipo[t].usos.length); }), pt = pesos.reduce(function (s, v) { return s + v; }, 0);
    var qs = pesos.map(function (p) { return Math.max(1, Math.floor(d.ambientes * p / pt)); });
    var resto = pesos.map(function (p, i) { return { i: i, r: d.ambientes * p / pt - Math.floor(d.ambientes * p / pt) }; }).sort(function (x, y) { return y.r - x.r; });
    var falta = d.ambientes - qs.reduce(function (s, v) { return s + v; }, 0);
    for (var k = 0; falta > 0 && resto.length; k++, falta--) qs[resto[k % resto.length].i]++;
    for (k = 0; falta < 0; k++, falta++) { var mx = qs.indexOf(Math.max.apply(null, qs)); if (qs[mx] > 1) qs[mx]--; else break; }
    tipos.forEach(function (t, i) {
      var u = porTipo[t].usos;
      linhas.push({ tipo: t, qtd: d.confiavel ? qs[i] : null, uso: u.length > 1 ? u[0] + ' e mais ' + (u.length - 1) : (u[0] || 'Aulas teóricas'), usos: u });
    });
    if (!d.confiavel) d.ambientes = null;
    return { dim: d, linhas: linhas, cursosDirecionadores: cursosDir, segmentosDir: segsDir, nCursos: cursosDir.length };
  }

  /* ---------- Similaridade com unidades existentes ---------- */
  // as 36 unidades da rede sintética (Belo Horizonte tem três); a comparação territorial usa os 34 municípios-sede
  var cacheSedes;
  function sedesSim() {
    return cacheSedes = cacheSedes || REDE.unidades.map(function (u) { return { nome: 'InovaPro ' + u.nome, M: u.matriculas, area: u.areaPedagogica, amb: u.ambientes, chMat: u.horasAluno / u.matriculas, matTurma: u.matriculas / u.turmas, oferta: u.oferta }; });
  }
  function zscore(mat) { // mat: linhas × colunas -> padroniza pelas colunas
    var nc = mat[0].length, mu = [], sd = [];
    for (var j = 0; j < nc; j++) { var c = mat.map(function (r) { return r[j]; }); var a = c.reduce(function (x, y) { return x + y; }, 0) / c.length; mu.push(a); sd.push(Math.sqrt(c.reduce(function (x, y) { return x + (y - a) * (y - a); }, 0) / c.length) || 1); }
    return { mu: mu, sd: sd, f: function (r) { return r.map(function (v, j) { return (v - mu[j]) / sd[j]; }); } };
  }
  function rms(a, b) { return Math.sqrt(a.reduce(function (s, v, i) { return s + (v - b[i]) * (v - b[i]); }, 0) / a.length); }      // euclidiana normalizada pelo número de indicadores
  function difLog(a, b) { return a.reduce(function (s, v, i) { return s + Math.abs(Math.log(v) - Math.log(b[i])); }, 0) / a.length; }  // média das diferenças logarítmicas absolutas
  function q(arr, p) { var s = arr.slice().sort(function (a, b) { return a - b; }), k = (s.length - 1) * p / 100, f = Math.floor(k), c = Math.min(f + 1, s.length - 1); return s[f] + (s[c] - s[f]) * (k - f); }
  function faixaDist(d, p50, p90) { return d <= p50 ? 'proxima' : (d <= p90 ? 'pouco_proxima' : 'sem_referencia_suficiente'); }
  // distância de cada unidade à mais próxima das demais (sem contar ela mesma), em ordem crescente: calibra as faixas P50/P90 e os percentis
  function vizinhos(vs, fd) { return vs.map(function (a, i) { return Math.min.apply(null, vs.filter(function (_, j) { return j !== i; }).map(function (b) { return fd(a, b); })); }).sort(function (a, b) { return a - b; }); }
  function classificar(ds, nomes, nn, universo) {
    var p50 = q(nn, 50), p90 = q(nn, 90), lst = ds.map(function (d, i) { return { nome: nomes[i], d: d }; }).sort(function (a, b) { return a.d - b.d; });
    lst.forEach(function (x) {
      x.pct = posicaoPercentil(x.d, nn); x.faixa = faixaDist(x.d, p50, p90);
      x.pctTexto = (x.pct == null ? (x.d < nn[0] ? 'Abaixo do mínimo observado' : 'Acima do máximo observado') : 'Percentil ' + arredondaPercentil(x.pct)) + ' entre ' + universo;
    });
    return { top: lst.slice(0, 3), todas: lst, p50: p50, p90: p90 };
  }
  // Operação educacional: logaritmo de cada indicador, padronização pelas unidades e distância euclidiana normalizada (pesos iguais)
  function rankingOperacao(vetSedes, vetCand, nomes) {
    var ln = function (v) { return v.map(function (x) { return Math.log(Math.max(x, 1e-9)); }); }, ls = vetSedes.map(ln), z = zscore(ls), zs = ls.map(z.f), zc = z.f(ln(vetCand));
    return classificar(zs.map(function (b) { return rms(zc, b); }), nomes, vizinhos(zs, rms), 'as unidades da rede');
  }
  // Dimensionamento físico: média das diferenças logarítmicas absolutas de ambientes e área pedagógica (pesos iguais, sem padronização); a área construída não entra
  function rankingFisico(vetSedes, vetCand, nomes) {
    return classificar(vetSedes.map(function (b) { return difLog(vetCand, b); }), nomes, vizinhos(vetSedes, difLog), 'as unidades da rede');
  }
  /* Similaridade territorial: distância de Gower sobre 10 componentes de mesmo peso (porte + 9 indicadores).
   * Porte = média dos z-scores robustos (mediana e intervalo interquartil das sedes) do log1p da população e dos estabelecimentos relacionados.
   * Cada diferença é dividida pela amplitude do componente entre as sedes. Faixas P50/P90 e percentis: distância de cada sede à sede mais próxima (sem contar ela mesma). */
  var TER_PORTE = ['pop', 'estRel'], TER_OUTROS = ['cagr', 'partRel', 'divEst', 'divEmp', 'densMT', 'dinMT', 'regic', 'concTec', 'concApr'], cacheTer;
  function gower(a, b, amp) { return a.reduce(function (s, v, i) { return s + Math.abs(v - b[i]) / amp[i]; }, 0) / a.length; }
  function refTerritorial() {
    if (cacheTer) return cacheTer;
    var fit = TER_PORTE.map(function (k) { var c = MG.sedes.map(function (s) { return Math.log(s.ind[k] + 1); }); return { med: q(c, 50), iqr: (q(c, 75) - q(c, 25)) || 1 }; });
    var vet = function (ind) { return [TER_PORTE.reduce(function (s, k, i) { return s + (Math.log(ind[k] + 1) - fit[i].med) / fit[i].iqr; }, 0) / TER_PORTE.length].concat(TER_OUTROS.map(function (k) { return ind[k]; })); };
    var vs = MG.sedes.map(function (s) { return vet(s.ind); });
    var amp = vs[0].map(function (_, j) { var c = vs.map(function (r) { return r[j]; }); return (Math.max.apply(null, c) - Math.min.apply(null, c)) || 1; });
    var nn = vizinhos(vs, function (a, b) { return gower(a, b, amp); });
    return (cacheTer = { vet: vet, vs: vs, amp: amp, nn: nn });
  }
  // posição da distância na distribuição de calibração (inversa do percentil linear); null fora do intervalo observado
  function posicaoPercentil(d, nn) {
    var n = nn.length, i = 0;
    if (d < nn[0] || d > nn[n - 1]) return null;
    while (i < n - 1 && nn[i + 1] <= d) i++;
    return (i === n - 1 ? i : i + (d - nn[i]) / (nn[i + 1] - nn[i])) / (n - 1) * 100;
  }
  // uma casa decimal, sem que o valor exibido coincida com um corte (50 ou 90) que a distância não atingiu ou já passou
  function arredondaPercentil(p) {
    var r = Math.round(p * 10) / 10;
    [50, 90].forEach(function (c) { if (r === c && Math.abs(p - c) > 1e-9) r = p < c ? c - .1 : c + .1; });
    return r.toFixed(1).replace('.', ',');
  }
  function rankingTerritorial(ind, nomes) {
    var T = refTerritorial(), v = T.vet(ind);
    return classificar(T.vs.map(function (b) { return gower(v, b, T.amp); }), nomes, T.nn, 'os municípios-sede');
  }
  /* Similaridade de oferta: combinações prioritárias (Segmento × Tipo de curso) da nova unidade × combinações executadas por cada unidade.
   * As matrículas de cada unidade por combinação vêm da rede sintética. */
  var cacheOferta;
  function ofertaRede() {
    if (cacheOferta) return cacheOferta;
    var g = REDE.referencias, mat = function (o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k].mat; }); return r; };
    return (cacheOferta = { perfis: sedesSim().map(function (u) { return { nome: u.nome, cel: u.oferta, total: u.M }; }), rede: mat(g.celula), seg: mat(g.segmento), geral: g.rede.rede.mat });
  }
  // matrículas projetadas nas (até três) combinações prioritárias, repartidas pela participação de cada combinação na rede
  function ofertaProposta(m, d) { return celulasPrioritarias(combinacoes(m)).map(function (k, i) { return { chave: k, matriculas: d.prioritarias[i] }; }); }
  // Fator de aderência (0 a 10): o menor entre a cobertura e a composição, em faixas: 7+ próxima; 3 a menos de 7 pouco próxima; menos de 3 insuficiente
  function aderencia(cob, comp) { return cob < 30 || comp == null ? cob / 10 : Math.min(cob / 10, comp < 60 ? 3 + 4 * comp / 60 : 7 + 3 * (comp - 60) / 40); }
  function rankingOferta(prop) {
    var tot = prop.reduce(function (s, x) { return s + x.matriculas; }, 0);
    var lst = ofertaRede().perfis.map(function (u) {
      var obs = prop.map(function (x) { return u.cel[x.chave] || 0; }), so = obs.reduce(function (a, v) { return a + v; }, 0);
      var cob = Math.round(1000 * prop.reduce(function (s, x, i) { return s + (obs[i] > 0 ? x.matriculas : 0); }, 0) / tot) / 10;
      // composição: complemento da distância de Hellinger entre as proporções projetadas e as executadas nas mesmas combinações
      var comp = so ? Math.round(1e4 * (1 - Math.sqrt(.5 * prop.reduce(function (s, x, i) { var d = Math.sqrt(x.matriculas / tot) - Math.sqrt(obs[i] / so); return s + d * d; }, 0)))) / 100 : null;
      var faixa = cob < 30 ? 'sem_referencia_suficiente' : (cob >= 70 && comp >= 60 ? 'proxima' : 'pouco_proxima'), n = Math.round(aderencia(cob, comp) * 10) / 10;
      // o arredondamento nunca muda a faixa exibida
      n = faixa === 'proxima' ? Math.max(7, n) : (faixa === 'pouco_proxima' ? Math.max(3, Math.min(6.9, n)) : Math.min(2.9, n));
      return { nome: u.nome, cobertura: cob, composicao: comp, representatividade: so / u.total * 100, nota: n, faixa: faixa };
    }).sort(function (a, b) { return b.cobertura - a.cobertura || (b.composicao == null ? -1 : b.composicao) - (a.composicao == null ? -1 : a.composicao) || b.representatividade - a.representatividade; });
    return { top: lst.slice(0, 3), todas: lst };
  }
  function similaridade(m, opp, infra) {
    var S = sedesSim(), nomes = S.map(function (x) { return x.nome; }), d = infra.dim;
    return { territorial: rankingTerritorial(m.ind, MG.sedes.map(function (s) { return 'InovaPro ' + s.nome; })),
      operacao: rankingOperacao(S.map(function (x) { return [x.M, x.chMat, x.matTurma]; }), [d.M, d.chInst / d.M, d.M / d.turmas], nomes),
      oferta: rankingOferta(ofertaProposta(m, d)),
      fisica: !d.confiavel ? { indisponivel: true, mensagem: MSG_FIS.similaridade, top: [], todas: [] } : rankingFisico(S.map(function (x) { return [x.amb, Math.max(x.area, 1)]; }), [d.ambientes, Math.max(d.area, 1)], nomes) };
  }

  /* ---------- Tipos de curso ---------- */
  function cursosDe(sg) { var nome = sg.segmento || sg.nome, achado = null; EIXOS.forEach(function (e) { e.segmentos.forEach(function (x) { if (x.nome === nome) achado = x; }); }); return achado ? achado.catalogo : []; }
  var FATORES_TIPO = ['mercado', 'interesse', 'execucao'];
  /* Tipo de curso sem relação ocupacional com o emprego formal: o fator mercado sai da média e a nota é multiplicada por 0,30.
   * Tipos técnicos: a nota é multiplicada por 0,70 quando a escolaridade compatível do município está abaixo do percentil 25 de Minas Gerais. */
  var TIPO_SEM_OCUPACAO = ['Aperfeiçoamento'], TIPO_TECNICO = ['Habilitação Técnica de Nível Médio', 'Especialização Técnica'];
  function reducaoTipo(tipo, m) {
    var e = m.escolaridadeTecnico;
    return (TIPO_SEM_OCUPACAO.indexOf(tipo) >= 0 ? 0.3 : 1) * (TIPO_TECNICO.indexOf(tipo) >= 0 && e && e.posto != null && e.posto < 25 ? 0.7 : 1);
  }
  function oportunidadesTipo(m) {
    var cats = TIPOS.map(function (t) {
      var cursos = [], ex = REDE.execucao.tipo[t] || [null, null];
      EIXOS.forEach(function (e) { e.segmentos.forEach(function (sg) { sg.catalogo.forEach(function (c) { if (c.tipo === t) cursos.push(c.nome); }); }); });
      return { nome: t, segmento: null, cursos: cursos, raw: comPublicos({ demanda: demandaDe(m, 'tipo', t), aprov: ex[0], evasao: ex[1] }, m.oportunidade.tipo[t]) };
    });
    FATORES.forEach(function (f) { if (FATORES_TIPO.indexOf(f.id) < 0) return; f.comps.forEach(function (c) {
      var p = percentis(cats.map(function (x) { return x.raw[c.id]; }), c.dir);
      cats.forEach(function (x, i) { (x.comp = x.comp || {})[c.id] = p[i]; });
    }); });
    cats.forEach(function (x) {
      x.fatores = {}; var disp = 0, soma = 0;
      FATORES.forEach(function (f) {
        if (FATORES_TIPO.indexOf(f.id) < 0) return;
        var v = f.comps.map(function (c) { return x.comp[c.id]; }).filter(function (y) { return y != null; });
        x.fatores[f.id] = v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
        if (x.fatores[f.id] != null) { disp++; soma += x.fatores[f.id]; }
      });
      x.disponiveis = disp; x.total = disp >= 2 ? soma / disp / 10 * reducaoTipo(x.nome, m) : null;
    });
    var ord = cats.filter(function (x) { return x.total != null; }).sort(function (a, b) { return b.total - a.total; });
    ord.forEach(function (x, i) { x.posicao = i + 1; });
    return { nivel: 'tipo', categorias: cats, ranking: ord, fatores: FATORES_TIPO };
  }
  /* Nota de cada curso (0 a 10): posição entre os cursos da mesma combinação Segmento × Tipo, em até quatro fatores (mercado, atividade econômica, interesse e
   * execução). A concorrência não se aplica a um curso isolado. Exige ao menos 2 fatores que diferenciem os cursos; fator sem dado ou com valores todos iguais não diferencia.
   * Sem isso, motivo 'evidencia': o curso não é recomendado nem direciona ambientes. Combinação de um só curso não tem com quem comparar: fica sem nota (motivo 'unico') e pode
   * ser recomendada se tiver dado em ao menos 2 fatores. Nenhum dos dois casos significa falta de demanda ou baixa oportunidade. */
  var FATORES_CURSO = ['mercado', 'atividade', 'interesse', 'execucao'];
  function notasCursos(m, cursos, tipo) {
    var raws = cursos.map(function (c) {
      var p = m.oportunidade.curso[MG.cursos.nomes.indexOf(c.nome)], ex = REDE.execucao.curso[c.nome] || [null, null], o = { demanda: demandaDe(m, 'curso', c.nome), aprov: ex[0], evasao: ex[1] };
      MG.cursos.campos.forEach(function (k, i) { o[k] = p[i]; });
      return o;
    }), fat = raws.map(function () { return []; });
    FATORES.forEach(function (f) {
      if (FATORES_CURSO.indexOf(f.id) < 0 || (f.id === 'mercado' && TIPO_SEM_OCUPACAO.indexOf(tipo) >= 0)) return;
      var ps = f.comps.map(function (c) { return percentis(raws.map(function (r) { return r[c.id]; }), c.dir); });
      raws.forEach(function (_, i) { var v = ps.map(function (p) { return p[i]; }).filter(function (y) { return y != null; }); if (v.length) fat[i].push(v.reduce(function (a, b) { return a + b; }, 0) / v.length); });
    });
    var comDado = raws.map(function (r) { return FATORES.filter(function (f) { return FATORES_CURSO.indexOf(f.id) >= 0 && !(f.id === 'mercado' && TIPO_SEM_OCUPACAO.indexOf(tipo) >= 0) && f.comps.some(function (c) { return r[c.id] != null; }); }).length; });
    return cursos.map(function (c, i) { return { nome: c.nome, nota: fat[i].length >= 2 ? fat[i].reduce(function (a, b) { return a + b; }, 0) / fat[i].length / 10 : null, motivo: cursos.length < 2 && comDado[i] >= 2 ? 'unico' : (fat[i].length < 2 ? 'evidencia' : null) }; })
      .sort(function (a, b) { return (b.nota == null ? -1 : b.nota) - (a.nota == null ? -1 : a.nota); });
  }
  /* Segmento × Tipo: para cada segmento, o Tipo de Curso mais bem posicionado entre os que ele oferta, e os cursos pontuados. */
  function combinacoes(m) {
    var seg = oportunidades(m, 'segmento').ranking, tipos = oportunidadesTipo(m).categorias;
    return seg.map(function (s) {
      var cs = cursosDe(s), melhor = null;
      tipos.forEach(function (t) { if (t.total != null && cs.some(function (c) { return c.tipo === t.nome; }) && (!melhor || t.total > melhor.total)) melhor = t; });
      var lst = melhor ? notasCursos(m, cs.filter(function (c) { return c.tipo === melhor.nome; }), melhor.nome) : [];
      var aptos = lst.filter(function (c) { return c.motivo !== 'evidencia'; });   // só estes podem ser recomendados e direcionar ambientes
      return { segmento: s.nome, eixo: s.eixo, posicao: s.posicao, total: s.total, fatores: s.fatores, raw: s.raw, amb: s.amb, tipo: melhor ? melhor.nome : null, tipoNota: melhor ? melhor.total : null, cursos: aptos.slice(0, 3), aptos: aptos, todos: lst };
    });
  }

  /* ---------- Residentes: demanda revelada, perfil e desempenho (InovaPro, simulado) ---------- */
  function residentes(m) {
    var D = REDE.demanda.municipios[m.codigo], T = REDE.resultado, n = D.residentes, mat = D.matriculas;
    // perfil: contagem das pessoas sintéticas (soma o total de residentes)
    var perfil = function (k) { return REDE.demanda.rotulosPerfil[k].map(function (rot, i) { var q = D.perfil[k][i]; return { rotulo: rot, n: q, pct: n ? q / n * 100 : 0 }; }); };
    var pct = D.resultados.map(function (x) { return mat ? x / mat * 100 : 0; }), ord = function (a, b) { return b[1] - a[1]; }, lista = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(ord); };
    return { total: n, matriculas: mat, taxaMil: D.taxa * 1000,
      sexo: perfil('sexo'), idade: perfil('idade'), escolaridade: perfil('escolaridade'), ocupacao: perfil('ocupacao'),
      unidades: lista(D.unidades).map(function (u) { return { nome: 'InovaPro ' + u[0], residentes: u[1] }; }),
      cursos: lista(D.matCurso).slice(0, 5).map(function (c) { return { nome: c[0], matriculas: c[1] }; }), desempenho: { aprovacao: pct[0], reprovacao: pct[1], evasao: pct[2] }, rede: { aprovacao: T[0], reprovacao: T[1], evasao: T[2] } };
  }

  /* ---------- Diretrizes InovaPro (criadas para a demonstração) ----------
   * Camada informativa aplicada depois que a oferta prioritária já está formada: não filtra, pondera, ordena nem seleciona.
   * D1 vem das evidências do segmento (interesse do público e mercado de trabalho com 60 ou mais de 100);
   * D2 e D5 vêm dos cursos da combinação de segmento e tipo recomendada (tema de cada curso). As demais diretrizes institucionais não se aplicam à recomendação de oferta. */
  var DIRETRIZES = [
    { id: 'D1', nome: 'Alinhamento entre demanda e mercado', texto: 'A recomendação reúne evidências de interesse do público convergentes com as do mercado de trabalho formal do território.' },
    { id: 'D2', nome: 'Diversidade, sustentabilidade e inclusão produtiva', texto: 'A recomendação inclui cursos voltados à diversidade, à acessibilidade ou à sustentabilidade.' },
    { id: 'D5', nome: 'Inovação e inteligência artificial', texto: 'A recomendação inclui cursos voltados à inovação, à inteligência artificial ou à transformação digital.' }
  ];
  var TEMA_D2 = { 'Diversidade e Inclusão no Trabalho': 'diversidade', 'Libras para Iniciantes': 'diversidade e acessibilidade', 'Gestão de Resíduos e Reciclagem': 'sustentabilidade', 'Condutor de Atrativos Naturais': 'sustentabilidade', 'Ecoturismo e Turismo Cultural': 'sustentabilidade' };
  var TEMA_D5 = { 'Inteligência Artificial no Varejo': 'inteligência artificial', 'Inteligência Artificial na Análise de Crédito': 'inteligência artificial', 'Introdução ao Aprendizado de Máquina': 'inteligência artificial',
    'Inovação em Canais de Venda': 'inovação', 'Empreendedorismo e Inovação': 'inovação', 'Moda, Inovação e Tendências': 'inovação', 'Painéis e Análise de Dados': 'dados e inovação', 'Desenvolvimento de Aplicações Web': 'transformação digital',
    'Introdução à Segurança Digital': 'transformação digital', 'Loja Virtual e Comércio Eletrônico': 'transformação digital', 'Marketing Digital na Prática': 'transformação digital' };
  function diretrizes(x) {
    var f = x.fatores || {}, out = [], nomes = (x.todos || x.cursos || []).map(function (k) { return k.nome; });   // todos os cursos da combinação, não só os recomendados
    function add(id, motivo) { var d = DIRETRIZES.filter(function (q) { return q.id === id; })[0]; out.push({ id: d.id, nome: d.nome, texto: d.texto, motivo: motivo }); }
    var forte = function (k) { return f[k] != null && f[k] >= 60; };
    if (forte('interesse') && forte('mercado')) add('D1', 'Interesse do público e mercado de trabalho formal com resultado favorável neste segmento.');
    var t2 = nomes.filter(function (n) { return TEMA_D2[n]; }).map(function (n) { return n + ' (' + TEMA_D2[n] + ')'; });
    if (t2.length) add('D2', 'Cursos da combinação: ' + t2.join('; ') + '.');
    var t5 = nomes.filter(function (n) { return TEMA_D5[n]; }).map(function (n) { return n + ' (' + TEMA_D5[n] + ')'; });
    if (t5.length) add('D5', 'Cursos da combinação: ' + t5.join('; ') + '.');
    return out;
  }

  window.PRISMA = window.PRISMA || {};
  window.PRISMA.analises = { EIXOS: EIXOS, FATORES: FATORES, oportunidades: oportunidades, infraestrutura: infraestrutura, similaridade: similaridade,
    matriculasProjetadas: matriculasProjetadas, sedesSim: sedesSim, ofertaRede: ofertaRede, ofertaProposta: ofertaProposta,
    TIPOS: TIPOS, oportunidadesTipo: oportunidadesTipo, combinacoes: combinacoes, residentes: residentes, DIRETRIZES: DIRETRIZES, diretrizes: diretrizes, ambientesDoCurso: ambientesDoCurso };
})();
