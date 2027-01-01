/* Fontes de dados do estudo.
 * Formato "Instituição — Dado · Período", com a data de atualização de cada base. As fontes InovaPro são fictícias, com valores simulados.
 * REF é a lista única de referências: as mesmas frases aparecem sob cada visual dos dashboards e na aba Fontes.
 * RAIS e Receita Federal aparecem duas vezes na aba: a base original e o recorte pelo portfólio. O CAGED só é usado no recorte. */
(function () {
  'use strict';
  var TRAT_OCUP = 'Dados tratados segundo as ocupações relacionadas ao Portfólio InovaPro 2025–2027';
  var TRAT_CNAE = 'Dados tratados segundo as atividades econômicas relacionadas ao Portfólio InovaPro 2025–2027';
  var TRAT_INEP = 'Dados tratados segundo os cursos técnicos relacionados ao Portfólio InovaPro 2025–2027';
  var TRAT_CNAP = 'Dados tratados segundo os cursos de aprendizagem relacionados ao Portfólio InovaPro 2025–2027';

  var REF = {
    censo: 'IBGE — Censo Demográfico · 2022',
    pib: 'IBGE — PIB dos Municípios · 2023 (composição por setor: 2021)',
    popEst: 'IBGE — População residente estimada · 2024–2026',
    regic: 'IBGE — REGIC · 2018',
    rf: 'Receita Federal — Estabelecimentos ativos · 2026',
    rais: 'Ministério do Trabalho e Emprego — RAIS: vínculos ativos · 2025',
    caged: 'Ministério do Trabalho e Emprego — Novo CAGED · jan.–set./2026',
    inep: 'INEP — Censo Escolar · 2025',
    cadastur: 'Ministério do Turismo — Cadastur: prestadores turísticos cadastrados · 4º trimestre/2025',
    sismapa: 'Ministério do Turismo — SISMAPA: meios de hospedagem e leitos · consulta em out./2026',
    igr: 'Secult/MG — IGRs e Municípios · 2025',
    cnap: 'CNAP/Ministério do Trabalho e Emprego — Autorizações vigentes de aprendizagem · 2026',
    apl: 'SEDE-MG — APLs reconhecidos · 2025',
    prod: 'InovaPro — Produção educacional · out./2025–set./2026',
    fis: 'InovaPro — Cadastro físico das unidades · 2026',
    dir: 'InovaPro — Diretrizes · 2024'
  };

  var GRUPOS = [
    { label: REF.censo, atualizado: '24/09/2026' },
    { label: REF.pib, atualizado: '24/09/2026' },
    { label: REF.popEst, atualizado: '26/09/2026' },
    { label: REF.regic, atualizado: '24/09/2026' },
    { label: REF.rf, atualizado: '27/11/2026' },
    { label: REF.rf, atualizado: '27/11/2026', nota: TRAT_CNAE },
    { label: REF.rais, atualizado: '27/09/2026' },
    { label: REF.rais, atualizado: '27/09/2026', nota: TRAT_OCUP },
    { label: REF.caged, atualizado: '27/11/2026', nota: TRAT_OCUP },
    { label: REF.inep, atualizado: '11/09/2026', nota: TRAT_INEP },
    { label: REF.cadastur, atualizado: '11/09/2026' },
    { label: REF.sismapa, atualizado: '06/10/2026' },
    { label: REF.igr, atualizado: '15/09/2026' },
    { label: REF.cnap, atualizado: '27/11/2026', nota: TRAT_CNAP },
    { label: REF.apl, atualizado: '20/12/2026' },
    { label: REF.prod, atualizado: '23/09/2026' },
    { label: REF.fis, atualizado: '17/09/2026' },
    { label: REF.dir, atualizado: '16/09/2026' }
  ];

  window.PRISMA = window.PRISMA || {};
  window.PRISMA.fontes = { GRUPOS: GRUPOS, REF: REF, TRATADO: TRAT_OCUP };
})();
