# PRISMA — Viability & Opportunity Studies

Education market intelligence, territorial analysis and strategic planning · Inteligência de mercado, análise territorial e planejamento estratégico educacional

**[English](#english)** · **[Português](#português)**

**Live demo · Demonstração ao vivo:** <https://jessicamkaufman.github.io/education-market-intelligence/>

![Viability dashboard of a municipality in Minas Gerais](docs/capturas/04-viabilidade.png)

> **Portfolio demo.** InovaPro is a fictional private company. Its units, enrollments, students, results, rooms and guidelines are synthetic. Data on municipalities, jobs, businesses, tourism and competing schools is public. The recommendations show how the method works and are not valid for real decisions. This public version includes only the new unit analysis.
>
> **Demonstração de portfólio.** A InovaPro é uma empresa privada fictícia. Suas unidades, matrículas, alunos, resultados, ambientes e diretrizes são sintéticos. Os dados de municípios, empregos, empresas, turismo e escolas concorrentes são públicos. As recomendações mostram como o método funciona e não valem para decisões reais. Esta versão pública inclui somente a análise de novas unidades.

---

## English

### Purpose

PRISMA is a platform for market intelligence, territorial analysis and strategic planning in education. It combines public data with an institution's own data to support decisions about where to operate, what to offer and with what structure.

**Author: Jessica Marcela Kaufman.** I developed both the original application, built for a real institution, and this public demo. The original covers several purposes of analysis. The demo makes one of them available, the analysis of new units, and replaces all institutional data with a synthetic network that I modeled and generated with Python.

**Demo size:** 48 candidate municipalities, 34 municipalities with units, 36 fictional units, 97 courses in 11 segments, 9 dashboards and an 18-slide report.

### Scope

| Purpose of analysis | Question it supports | Original application | This demo |
|---|---|---|---|
| New units | Is the municipality viable for a new unit, and with which courses and structure? | In scope | **Available** |
| Existing units | How is the unit performing, and which educational opportunities does it have? | In scope | Not available |
| Mobile unit configuration | How should a mobile unit be set up? | In scope | Not available |
| Territories for mobile units | Which municipalities and territories should mobile units serve? | In scope | Not available |
| Educational portfolio | Where are the opportunities to expand the course portfolio? | In scope | Not available |
| External assessment | Does the institution meet the requirements of external educational assessment instruments? | In scope | Not available |

The home screen of the demo lists other purposes of analysis for context only. They cannot be opened in the public version.

### Features available in this demo

- **Territorial context:** demography, urban hierarchy, local economy and tourism.
- **Labor market and economic activity:** jobs, median pay, hiring balance and establishments linked to the course portfolio.
- **Demand, performance and competition:** residents already served by the network, results and competing schools.
- **Viability:** a score from 0 to 10 built from six dimensions, with the rule and the source of each indicator.
- **Educational opportunities:** a matrix that ranks axes, segments, course types and courses.
- **Infrastructure and production:** projected enrollments, hours, rooms and area, each with an empirical range.
- **Similarity:** the existing units closest to the municipality in territory, operation, offer and physical size.
- **Executive summary** and **data sources** with update dates.
- **Exports:** a PowerPoint report and a standalone HTML file with the dashboards, both created in the browser.

Labels separate **public**, **simulated** and **calculated** values. The interface is in Brazilian Portuguese.

### Screenshots

| Study setup | Territorial context |
|---|---|
| ![Study setup](docs/capturas/01-configuracao.png) | ![Territorial context](docs/capturas/02-contexto.png) |

| Labor market and economic activity | Educational opportunities |
|---|---|
| ![Labor market and economic activity](docs/capturas/03-mercado.png) | ![Educational opportunities](docs/capturas/05-oportunidades.png) |

| Infrastructure and production | Similarity |
|---|---|
| ![Infrastructure and production](docs/capturas/06-infraestrutura.png) | ![Similarity](docs/capturas/07-similaridade.png) |

| Executive summary | PowerPoint report preview |
|---|---|
| ![Executive summary](docs/capturas/08-sintese.png) | ![PowerPoint report preview](docs/capturas/09-relatorio.png) |

| Mobile |
|---|
| <img src="docs/capturas/10-celular.png" alt="PRISMA on a mobile screen" width="260"> |

### Original application and demo

**The code in this repository is the demo only.**

| | Original application | This demo |
|---|---|---|
| Modes of study | Individual, comparison and ranking | Individual |
| Settings | Custom weights and choice of periods | Fixed weights and periods |
| Company data | Institutional databases | Synthetic network generated with Python |
| Indicators | Public and internal | Public and synthetic; internal indicators without a synthetic equivalent were left out |
| Calculations | Python server | JavaScript in the browser, with regressions fitted beforehand in Python |
| Report | PowerPoint generated on the server | PowerPoint generated in the browser |
| Added in the demo | | Synthetic network generator and sensitivity analysis with 500 networks |

### Technologies

| | Technologies |
|---|---|
| **This demo: public data** | Python, pandas, NumPy, Parquet (PyArrow), openpyxl, JSON |
| **This demo: synthetic network and regressions** | Python (standard library only) |
| **This demo: validation** | Python, NumPy, SciPy, headless browser (DevTools protocol) |
| **This demo: application** | HTML, CSS, JavaScript (no frameworks), SVG |
| **This demo: report** | JavaScript, JSZip, Office Open XML |
| **Original application** | Python, FastAPI, pandas, SciPy, SQLAlchemy, pyodbc, SQL Server, Parquet, openpyxl, python-pptx, PowerPoint automation, Playwright, JavaScript |

The app itself does not use FastAPI, SciPy, SQL Server or python-pptx. SciPy is used only in the validation scripts.

### Architecture and data flow

```mermaid
flowchart LR
  P[Treated extracts of public databases] --> G[gerar_dados_mg.py]
  A[Course links to CBO, CNAE and INEP codes] --> G
  G --> D[js/dados-mg.js]
  D --> R[gerar_rede_sintetica.py]
  A --> R
  K[Declared rules and seed] --> R
  R --> N[js/rede-inovapro.js: network, regressions and ranges]
  D --> W[Analyses in the browser]
  N --> W
  W --> B[Dashboards]
  W --> X[PowerPoint report]
  W --> H[Standalone HTML]
```

### Public data

Sixteen public datasets were integrated by municipality, occupation, economic activity and course:

| Institution | Data | Period |
|---|---|---|
| IBGE | Population estimates | 2024–2026 |
| IBGE | 2022 Census: sex, age, schooling and demographic indicators | 2022 |
| IBGE | REGIC, urban hierarchy | 2018 |
| IBGE | Municipal GDP | 2023 (composition by sector: 2021) |
| Ministry of Labor and Employment | RAIS: active formal jobs and pay | 2025 |
| Ministry of Labor and Employment | Novo CAGED: hires and dismissals | Jan.–Sep. 2026 |
| Receita Federal | Active establishments and individual microentrepreneurs (MEI) | 2026 |
| INEP | School Census: technical courses | 2025 |
| CNAP / Ministry of Labor and Employment | Current apprenticeship authorizations | 2026 |
| SEDE-MG | Recognized local productive arrangements | 2025 |
| Ministry of Tourism | Cadastur and SISMAPA | Q4 2025 and Oct. 2026 |
| Secult/MG | Regional tourism governance | 2025 |

- **No random variation** is applied to public values. The data was checked with a separate calculation: 29,712 values, no differences.
- **Course links are synthetic.** The links between courses and public codes belong to InovaPro's fictional portfolio, so indicators that depend on them are labeled as calculated.
- **Median pay in small groups is not published.** A median needs at least five valid pay records, in the app and in the data file. Otherwise the component is left out.
- **Traceability.** [`versoes_bases.json`](ferramentas/versoes_bases.json) records the institution, period, load date when known, number of rows and SHA-256 of each file.
- **Competitor names** are those published by INEP and CNAP, under the same rule for all institutions. They do not imply any link with this project.

### Synthetic network

[`gerar_rede_sintetica.py`](ferramentas/gerar_rede_sintetica.py) builds one year of operation from rules declared in [`parametros_rede.json`](ferramentas/parametros_rede.json), in this order: municipality, unit, physical structure, classes, enrollments, hours, results and students' place of residence.

- **Result:** 36 units, 2,793 classes, 51,840 enrollments and 645 teaching rooms.
- **Coherence:** passes, failures and dropouts are mutually exclusive and add up to the enrollments. Demand from other municipalities comes from the enrollments themselves, so it never exceeds production. Student profiles are counts of synthetic people, not loose percentages.
- **No target results:** the rules were not adjusted to produce favorable results, and no value comes from the real institution.
- **Annual volume is an estimate.** The [InovaPro data catalog](https://github.com/jessicamkaufman/sql-server-data-catalog) gives a total of 412,000 enrollments without stating the period. The annual volume assumes a steady pace since each course was launched.

### Methodology

| Analysis | Method |
|---|---|
| **Viability** | Six dimensions with equal weight. Each indicator scores 0, 5 or 10 against the minimum and median of the municipalities with units; competition scores 5 or 0, against the maximum; demand uses the 25th and 50th percentiles of municipalities without units that have residents enrolled in the network. Missing data is left out and never becomes zero |
| **Opportunities** | Five factors with equal weight, based on relative position among categories. At least four factors are required. A single course with no other to compare is recommended without a score; when the evidence does not distinguish the courses, none is recommended. Neither case means low demand |
| **Production** | Log-log regression of enrollments on the population aged 14 or over; classes and hours from network medians and ratios |
| **Physical size** | Linear regressions of rooms and teaching area on the logarithm of enrollments. No estimate is given outside the range observed in the network |
| **Similarity** | Gower distance (territory), normalized Euclidean distance on logarithms (operation), coverage and Hellinger distance (offer) and mean absolute log differences (physical size) |

### Statistical validation

| Model | n | R² | Out-of-sample R² | Median out-of-sample error | Coverage of the range (mean of 500 networks) |
|---|---|---|---|---|---|
| Enrollments | 34 | 0.74 | 0.71 | 24% | 72% (nominal 70%) |
| Rooms | 36 | 0.32 | 0.23 | 32% | 78% (nominal 80%) |
| Teaching area | 36 | 0.29 | 0.19 | 30% | 78% (nominal 80%) |

- **Median error:** median of \|observed ÷ predicted − 1\|. The denominator is the predicted value, because the app applies the range to the prediction. Enrollments are first converted back to their original scale.
- **R²** is calculated on the scale of each fit: ln(enrollments), number of rooms and m².
- **Out of sample:** each municipality or unit is predicted by a model fitted without it. Coverage was measured with the tested case also left out of the definition of the range. The 72% and 78% are averages observed across the 500 synthetic networks, not results of the single network shown in the app.
- **Empirical range, not an interval from theory.** The app shows the spread of errors observed in validation. It is neither a confidence interval, which measures uncertainty about the conditional mean, nor a prediction interval, which relies on the regression assumptions.
- **Confidence interval of the enrollment model:** it refers to the conditional mean of ln(enrollments). Converted back with the exponential, it describes the geometric mean (the median, if the errors are symmetric on the log scale), not the arithmetic mean of enrollments.
- **Hours:** the range combines the extremes of two sources of error and is conservative. It covered about 92% of the cases in the 500 synthetic networks, under the test conditions, without including the uncertainty of choosing the priority offer.

**Sensitivity.** The network was drawn another 500 times with the same rules. Average agreement with the result shown in the app:

| Result | Agreement |
|---|---|
| Most similar municipality (territory, public data only) | 100% |
| Viability class | 94% |
| Most similar unit, physical size | 45% |
| First priority segment | 38% |
| Same three priority segments | 13% |
| Most similar unit, operation and offer | 6% and 4% |

This measures the effect of the random draw. It is not predictive validation in the real market. Diagnostics, intervals, distributions and changes in assumptions are in the [technical report](docs/relatorio-tecnico.md) (Portuguese).

### Limitations

- The 48 municipalities are not a probability sample. They were picked at regular intervals from a list ordered by urban hierarchy and population, and ten were replaced by hand after the first results, nine of them for being small. The [technical report](docs/relatorio-tecnico.md) lists them.
- The models describe a synthetic network, so a good fit shows that the method works, not that it predicts the real market.
- Priority segments and the similarity of operation and offer are unstable across draws and should be read as a demonstration.
- The physical models explain little of the variation and are only a preliminary reference.
- Of the 48 municipalities, 34 fall outside the population range of the municipalities with units. Of these, 14 show extrapolated enrollments with a warning and 20 also have no physical estimate.
- No evidence of heteroscedasticity was found, but with 34 to 36 points the test has little power to detect it.
- Opportunities use absolute volume. A large segment may score high without the municipality being specialized in it.

### Reproducibility

The synthetic network, the regressions and the ranges can be reproduced with this repository alone. Requires Python 3.9 or later, with nothing to install:

```
python ferramentas/gerar_rede_sintetica.py
```

The seed is fixed (20261231), so the result is always the same file. To draw another network without replacing the one in the app:

```
python ferramentas/gerar_rede_sintetica.py --semente 1 --saida another-network.js
```

The public data file (`js/dados-mg.js`) is ready to use. Generating it again with `gerar_dados_mg.py` requires Python 3.10 or later, pandas, PyArrow, openpyxl and the treated extracts, which are not included.

The diagnostics and the 500 networks can be reproduced with Python 3.10 or later and Edge, Chrome or Chromium, because they run the app's own code:

```
pip install -r ferramentas/validacao/requirements.txt
python ferramentas/validacao/validar_modelos.py
python ferramentas/validacao/simular_redes.py --n 500 --processos 4
python ferramentas/validacao/gerar_relatorio.py
```

### Technical skills

| Area | Where it appears |
|---|---|
| **Data engineering** | Treatment of large public datasets, standardized codes, file versions and SHA-256 traceability |
| **Integration of public databases** | 16 datasets joined by municipality, occupation (CBO), activity (CNAE) and course (INEP) |
| **Statistical modeling** | Composite scores, percentiles, missing data rules and four similarity measures |
| **Regression** | Log-log and linear-log models, leave-one-out validation, residual diagnostics and empirical error ranges |
| **Sensitivity analysis** | 500 simulated networks to measure the stability of each result |
| **Synthetic data** | Coherent network with declared rules and a fixed seed |
| **Automation** | Python scripts for the data and PowerPoint and HTML reports generated in one click |
| **Market intelligence** | Labor market, economic activity, demand and competition combined into viability, priority offer and sizing, to support strategic planning |
| **Data visualization and front-end** | Nine dashboards in HTML, CSS, JavaScript and SVG, without frameworks |

### Running locally

With Python, in the project folder:

```
python -m http.server 5173 --bind 127.0.0.1
```

Or with Node.js 18 or later: `node serve.mjs`. Then open <http://localhost:5173>.

Opening `index.html` directly also works for the dashboards, but the browser blocks the HTML export and asks for the PowerPoint template file.

### Publishing

The app is static and has no build step.

- **GitHub Pages (main address):** in Settings › Pages, choose *Deploy from a branch*, `main` and `/ (root)`.
- **Cloudflare Workers (backup):** `npx wrangler deploy`, or connect the repository in the Cloudflare dashboard. Settings are in `wrangler.jsonc`.

### Project structure

```
index.html                            page
css/                                  InovaPro colors and layout
js/app.js, js/util.js                 navigation and shared functions
js/estudo.js                          dashboards
js/metodologia.js                     viability
js/analises.js                        opportunities, production, physical size and similarity
js/fontes.js                          source references
js/relatorio.js                       PowerPoint and HTML exports
js/dados-mg.js                        public data (generated)
js/rede-inovapro.js                   synthetic network and models (generated)
ferramentas/gerar_dados_mg.py         public data processing
ferramentas/gerar_rede_sintetica.py   synthetic network and regressions
ferramentas/registrar_versoes.py      version record of the public datasets
ferramentas/*.json                    course links, network rules and dataset versions
ferramentas/validacao/                diagnostics, 500 networks and technical report
docs/relatorio-tecnico.md             technical report (Portuguese)
docs/validacao/                       validation results (JSON)
templates/template.pptx               PowerPoint template
assets/, docs/capturas/               images and screenshots
vendor/                               PptxGenJS and JSZip, with licenses
LEIAME.md                             detailed technical notes (Portuguese)
```

### Credits and licenses

- **Libraries:** PptxGenJS, JSZip and their dependencies, under the MIT license ([notices](vendor/THIRD-PARTY-LICENSES.txt)).
- **Font:** Prompt, embedded in the PowerPoint template, under the [SIL Open Font License 1.1](templates/Prompt-OFL.txt).
- **PowerPoint template:** created by Jessica Marcela Kaufman. Canva was used only as an editing tool, without adding its original elements.
- **Public data:** credited to the institutions listed above. [Decree 8,777/2016](https://planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm) (art. 4) establishes that open data of the Brazilian federal government is free to use, with credit to the source, and the [Minas Gerais open data portal](https://dados.mg.gov.br/about) states no specific restrictions. No separate license was found for every file. The tourism portal publishes its accommodation data under the Open Database License (ODbL), so the tourism values derived from it remain under that license.

Related InovaPro projects: [Festival Conecta](https://github.com/jessicamkaufman/festival-conecta-dashboard) and [SQL Server Data Catalog](https://github.com/jessicamkaufman/sql-server-data-catalog).

---

## Português

### Objetivo

O PRISMA é uma plataforma de inteligência de mercado, análise territorial e planejamento estratégico educacional. Ele combina dados públicos com os dados da própria instituição para apoiar decisões sobre onde atuar, o que ofertar e com qual estrutura.

**Autoria: Jessica Marcela Kaufman.** Desenvolvi tanto o aplicativo original, feito para uma instituição real, quanto esta demonstração pública. O original contempla diversas finalidades de análise. A demonstração disponibiliza uma delas, a de novas unidades, e substitui todos os dados institucionais por uma rede sintética que modelei e gerei com Python.

**Tamanho da demonstração:** 48 municípios candidatos, 34 municípios-sede, 36 unidades fictícias, 97 cursos em 11 segmentos, 9 dashboards e um relatório de 18 slides.

### Escopo

| Finalidade de análise | Pergunta que apoia | Aplicativo original | Esta demonstração |
|---|---|---|---|
| Novas unidades | O município é viável para uma nova unidade, e com quais cursos e estrutura? | Contemplada | **Disponível** |
| Unidades existentes | Como está o desempenho da unidade e quais oportunidades educacionais ela tem? | Contemplada | Não disponível |
| Configuração de unidades móveis | Como configurar uma unidade móvel? | Contemplada | Não disponível |
| Territórios para unidades móveis | Em quais municípios e territórios as unidades móveis devem atuar? | Contemplada | Não disponível |
| Portfólio educacional | Onde há oportunidades para expandir o portfólio de cursos? | Contemplada | Não disponível |
| Avaliação externa | A instituição atende aos requisitos dos instrumentos externos de avaliação educacional? | Contemplada | Não disponível |

A capa da demonstração mostra outras finalidades de análise só como contexto. Elas não podem ser abertas na versão pública.

### Funcionalidades disponíveis nesta demonstração

- **Contexto territorial:** demografia, hierarquia urbana, economia local e turismo.
- **Mercado de trabalho e atividade econômica:** vínculos, remuneração mediana, saldo de empregos e estabelecimentos ligados ao portfólio de cursos.
- **Demanda, desempenho e concorrência:** moradores já atendidos pela rede, resultados e escolas concorrentes.
- **Viabilidade:** nota de 0 a 10 formada por seis dimensões, com a regra e a fonte de cada indicador.
- **Oportunidades educacionais:** matriz que ordena eixos, segmentos, tipos de curso e cursos.
- **Infraestrutura e produção:** matrículas, horas, ambientes e áreas projetados, cada um com uma faixa empírica.
- **Similaridade:** as unidades existentes mais parecidas com o município em território, operação, oferta e dimensionamento físico.
- **Síntese executiva** e **fontes de dados** com as datas de atualização.
- **Exportações:** relatório em PowerPoint e arquivo HTML autônomo com os dashboards, ambos criados no navegador.

Selos separam os valores **públicos**, **simulados** e **calculados**.

### Capturas de tela

As imagens estão na [seção em inglês](#screenshots) e na pasta [`docs/capturas`](docs/capturas).

### Aplicativo original e demonstração

**O código deste repositório é só o da demonstração.**

| | Aplicativo original | Esta demonstração |
|---|---|---|
| Modos de estudo | Individual, comparativo e ranking | Individual |
| Configurações | Pesos personalizados e escolha de períodos | Pesos e períodos fixos |
| Dados da empresa | Bases institucionais | Rede sintética gerada com Python |
| Indicadores | Públicos e internos | Públicos e sintéticos; os internos sem equivalente sintético ficaram de fora |
| Cálculos | Servidor em Python | JavaScript no navegador, com regressões ajustadas antes em Python |
| Relatório | PowerPoint gerado no servidor | PowerPoint gerado no navegador |
| Acréscimos da demonstração | | Gerador da rede sintética e análise de sensibilidade com 500 redes |

### Tecnologias

| | Tecnologias |
|---|---|
| **Esta demonstração: dados públicos** | Python, pandas, NumPy, Parquet (PyArrow), openpyxl, JSON |
| **Esta demonstração: rede sintética e regressões** | Python (só a biblioteca padrão) |
| **Esta demonstração: validação** | Python, NumPy, SciPy, navegador sem interface (protocolo DevTools) |
| **Esta demonstração: aplicação** | HTML, CSS, JavaScript (sem frameworks), SVG |
| **Esta demonstração: relatório** | JavaScript, JSZip, Office Open XML |
| **Aplicativo original** | Python, FastAPI, pandas, SciPy, SQLAlchemy, pyodbc, SQL Server, Parquet, openpyxl, python-pptx, automação do PowerPoint, Playwright, JavaScript |

O app em si não usa FastAPI, SciPy, SQL Server nem python-pptx. O SciPy entra só nos scripts de validação.

### Arquitetura e fluxo de dados

```mermaid
flowchart LR
  P[Extratos tratados de bases públicas] --> G[gerar_dados_mg.py]
  A[Ligações dos cursos com códigos CBO, CNAE e INEP] --> G
  G --> D[js/dados-mg.js]
  D --> R[gerar_rede_sintetica.py]
  A --> R
  K[Regras declaradas e semente] --> R
  R --> N[js/rede-inovapro.js: rede, regressões e faixas]
  D --> W[Análises no navegador]
  N --> W
  W --> B[Dashboards]
  W --> X[Relatório em PowerPoint]
  W --> H[HTML autônomo]
```

### Dados públicos

Dezesseis bases públicas foram integradas por município, ocupação, atividade econômica e curso:

| Instituição | Dado | Período |
|---|---|---|
| IBGE | População residente estimada | 2024–2026 |
| IBGE | Censo Demográfico: sexo, idade, escolaridade e indicadores demográficos | 2022 |
| IBGE | REGIC, hierarquia urbana | 2018 |
| IBGE | PIB dos Municípios | 2023 (composição por setor: 2021) |
| Ministério do Trabalho e Emprego | RAIS: vínculos ativos e remuneração | 2025 |
| Ministério do Trabalho e Emprego | Novo CAGED: admissões e desligamentos | jan.–set./2026 |
| Receita Federal | Estabelecimentos ativos e MEI | 2026 |
| INEP | Censo Escolar: cursos técnicos | 2025 |
| CNAP/Ministério do Trabalho e Emprego | Autorizações vigentes de aprendizagem | 2026 |
| SEDE-MG | Arranjos Produtivos Locais reconhecidos | 2025 |
| Ministério do Turismo | Cadastur e SISMAPA | 4º trimestre/2025 e out./2026 |
| Secult/MG | Instâncias de Governança Regional do turismo | 2025 |

- **Sem variação aleatória:** os valores públicos não são alterados. Os dados foram conferidos com um cálculo separado: 29.712 valores, sem divergência.
- **As ligações dos cursos são sintéticas.** A ligação entre cursos e códigos públicos pertence ao portfólio fictício da InovaPro. Por isso, os indicadores que dependem dela têm o selo "Calculado".
- **Remuneração mediana de grupos pequenos não é publicada.** A mediana exige ao menos cinco remunerações válidas, no app e no arquivo de dados. Abaixo disso, o componente sai do cálculo.
- **Rastreabilidade:** [`versoes_bases.json`](ferramentas/versoes_bases.json) registra instituição, período, data de carga quando conhecida, número de linhas e SHA-256 de cada arquivo.
- **Nomes dos concorrentes:** são os publicados pelo INEP e pelo CNAP, com o mesmo critério para todas as instituições. Não indicam nenhum vínculo com este projeto.

### Rede sintética

O script [`gerar_rede_sintetica.py`](ferramentas/gerar_rede_sintetica.py) cria um ano de operação a partir das regras declaradas em [`parametros_rede.json`](ferramentas/parametros_rede.json), nesta ordem: município, unidade, estrutura física, turmas, matrículas, horas, resultados e residência dos alunos.

- **Resultado:** 36 unidades, 2.793 turmas, 51.840 matrículas e 645 ambientes pedagógicos.
- **Coerência:** aprovação, reprovação e evasão são categorias exclusivas e somam as matrículas. A demanda de outros municípios sai das próprias matrículas e, por isso, nunca supera a produção. Os perfis dos alunos são contagens de pessoas sintéticas, e não percentuais soltos.
- **Sem resultado predeterminado:** as regras não foram ajustadas para gerar resultados favoráveis, e nenhum valor vem da instituição real.
- **O volume anual é uma estimativa.** O [catálogo de dados da InovaPro](https://github.com/jessicamkaufman/sql-server-data-catalog) informa um total de 412 mil matrículas, sem declarar o período. O volume anual supõe um ritmo constante desde o lançamento de cada curso.

### Metodologia

| Análise | Método |
|---|---|
| **Viabilidade** | Seis dimensões com o mesmo peso. Cada indicador vale 0, 5 ou 10 em comparação com o mínimo e a mediana dos municípios-sede; a concorrência vale 5 ou 0, em comparação com o máximo; a demanda usa os percentis 25 e 50 dos municípios sem unidade que têm moradores matriculados na rede. Dado ausente sai do cálculo e nunca vira zero |
| **Oportunidades** | Cinco fatores com o mesmo peso, pela posição relativa entre as categorias. São exigidos ao menos quatro. Curso único, sem outro para comparar, é recomendado sem nota; quando a evidência não distingue os cursos, nenhum é recomendado. Nenhum dos casos indica baixa demanda |
| **Produção** | Regressão log-log das matrículas pela população de 14 anos ou mais; turmas e horas por medianas e razões da rede |
| **Dimensionamento físico** | Regressões lineares de ambientes e área pedagógica pelo logaritmo das matrículas. Não há estimativa fora da amplitude observada na rede |
| **Similaridade** | Distância de Gower (território), euclidiana normalizada sobre logaritmos (operação), cobertura e distância de Hellinger (oferta) e média das diferenças logarítmicas absolutas (físico) |

### Validação estatística

| Modelo | n | R² | R² fora da amostra | Erro mediano fora da amostra | Cobertura da faixa (média de 500 redes) |
|---|---|---|---|---|---|
| Matrículas | 34 | 0,74 | 0,71 | 24% | 72% (nominal 70%) |
| Ambientes | 36 | 0,32 | 0,23 | 32% | 78% (nominal 80%) |
| Área pedagógica | 36 | 0,29 | 0,19 | 30% | 78% (nominal 80%) |

- **Erro mediano:** mediana de \|observado ÷ previsto − 1\|. O denominador é o valor previsto, porque o app aplica a faixa sobre a previsão. As matrículas voltam antes à escala original.
- **R²:** calculado na escala de cada ajuste: ln(matrículas), número de ambientes e m².
- **Fora da amostra:** cada município ou unidade é previsto por um modelo ajustado sem ele. A cobertura foi medida com o caso testado também fora da definição da faixa. Os valores de 72% e 78% são médias observadas nas 500 redes sintéticas, e não resultados só da rede mostrada no app.
- **Faixa empírica, não intervalo teórico.** O app mostra a dispersão dos erros observados na validação. Ela não é um intervalo de confiança, que mede a incerteza da média condicional, nem um intervalo de predição, que depende das hipóteses da regressão.
- **Intervalo de confiança do modelo de matrículas:** refere-se à média condicional de ln(matrículas). Convertido pela exponencial, descreve a média geométrica (a mediana, se os erros forem simétricos na escala logarítmica), e não a média aritmética das matrículas.
- **Horas:** a faixa combina os extremos de duas fontes de erro e é conservadora. Conteve cerca de 92% dos casos nas 500 redes sintéticas, nas condições do teste, sem incorporar a incerteza da seleção da oferta prioritária.

**Sensibilidade.** A rede foi sorteada outras 500 vezes com as mesmas regras. Coincidência média com o resultado mostrado no app:

| Resultado | Coincidência |
|---|---|
| Município mais parecido (território, só dados públicos) | 100% |
| Classe de viabilidade | 94% |
| Unidade mais parecida, físico | 45% |
| Primeiro segmento prioritário | 38% |
| Os mesmos três segmentos prioritários | 13% |
| Unidade mais parecida, operação e oferta | 6% e 4% |

Isso mede o efeito do sorteio. Não é validação preditiva no mercado real. Diagnósticos, intervalos, distribuições e mudanças de premissas estão no [relatório técnico](docs/relatorio-tecnico.md).

### Limitações

- Os 48 municípios não são uma amostra probabilística. Foram escolhidos a intervalos regulares em uma lista ordenada por hierarquia urbana e população, e dez foram trocados manualmente depois dos primeiros resultados, nove deles por serem pequenos. O [relatório técnico](docs/relatorio-tecnico.md) traz a lista.
- Os modelos descrevem uma rede sintética. Um bom ajuste mostra que o método funciona, não que ele prevê o mercado real.
- Os segmentos prioritários e as similaridades de operação e de oferta variam muito entre os sorteios e devem ser lidos como demonstração.
- Os modelos físicos explicam pouco da variação e servem só como referência preliminar.
- Dos 48 municípios, 34 têm população fora da amplitude das sedes. Desses, 14 mostram matrículas extrapoladas, com ressalva, e 20 também ficam sem estimativa física.
- Não foi encontrada evidência de heterocedasticidade, mas com 34 a 36 pontos o teste tem pouco poder para detectá-la.
- As oportunidades usam volume absoluto. Um segmento grande pode pontuar alto sem que o município seja especializado nele.

### Reprodutibilidade

A rede sintética, as regressões e as faixas podem ser reproduzidas só com este repositório. Requer Python 3.9 ou superior, sem instalar nada:

```
python ferramentas/gerar_rede_sintetica.py
```

A semente é fixa (20261231), e o resultado é sempre o mesmo arquivo. Para sortear outra rede sem substituir a do app:

```
python ferramentas/gerar_rede_sintetica.py --semente 1 --saida outra-rede.js
```

O arquivo de dados públicos (`js/dados-mg.js`) já está pronto. Gerá-lo de novo com `gerar_dados_mg.py` requer Python 3.10 ou superior, pandas, PyArrow, openpyxl e os extratos tratados, que não estão incluídos.

Os diagnósticos e as 500 redes podem ser reproduzidos com Python 3.10 ou superior e Edge, Chrome ou Chromium, porque usam o código do próprio app:

```
pip install -r ferramentas/validacao/requirements.txt
python ferramentas/validacao/validar_modelos.py
python ferramentas/validacao/simular_redes.py --n 500 --processos 4
python ferramentas/validacao/gerar_relatorio.py
```

### Competências técnicas aplicadas

| Área | Onde aparece |
|---|---|
| **Engenharia de dados** | Tratamento de bases públicas volumosas, padronização de códigos, versões dos arquivos e rastreabilidade por SHA-256 |
| **Integração de bases públicas** | 16 bases cruzadas por município, ocupação (CBO), atividade (CNAE) e curso (INEP) |
| **Modelagem estatística** | Notas compostas, percentis, regras para dados ausentes e quatro medidas de similaridade |
| **Regressões** | Modelos log-log e linear-log, validação retirando um caso por vez, diagnóstico de resíduos e faixas empíricas de erro |
| **Análise de sensibilidade** | 500 redes simuladas para medir a estabilidade de cada resultado |
| **Dados sintéticos** | Rede coerente, com regras declaradas e semente fixa |
| **Automação** | Scripts Python para os dados e relatórios em PowerPoint e HTML gerados em um clique |
| **Inteligência de mercado** | Mercado de trabalho, atividade econômica, demanda e concorrência combinados em viabilidade, oferta prioritária e dimensionamento, para apoiar o planejamento estratégico |
| **Visualização de dados e front-end** | Nove dashboards em HTML, CSS, JavaScript e SVG, sem frameworks |

### Como executar localmente

Com Python, na pasta do projeto:

```
python -m http.server 5173 --bind 127.0.0.1
```

Ou com Node.js 18 ou superior: `node serve.mjs`. Depois abra <http://localhost:5173>.

Abrir o `index.html` direto também funciona para os dashboards, mas o navegador bloqueia a exportação em HTML e pede o arquivo do modelo do PowerPoint.

### Publicação

O app é estático e não tem etapa de build.

- **GitHub Pages (endereço principal):** em Settings › Pages, escolha *Deploy from a branch*, `main` e `/ (root)`.
- **Cloudflare Workers (alternativa):** `npx wrangler deploy`, ou conecte o repositório no painel do Cloudflare. A configuração está em `wrangler.jsonc`.

### Estrutura do projeto

```
index.html                            página
css/                                  cores da InovaPro e layout
js/app.js, js/util.js                 navegação e funções comuns
js/estudo.js                          dashboards
js/metodologia.js                     viabilidade
js/analises.js                        oportunidades, produção, dimensionamento físico e similaridade
js/fontes.js                          referências das fontes
js/relatorio.js                       exportações em PowerPoint e HTML
js/dados-mg.js                        dados públicos (gerado)
js/rede-inovapro.js                   rede sintética e modelos (gerado)
ferramentas/gerar_dados_mg.py         tratamento dos dados públicos
ferramentas/gerar_rede_sintetica.py   rede sintética e regressões
ferramentas/registrar_versoes.py      registro das versões das bases públicas
ferramentas/*.json                    ligações dos cursos, regras da rede e versões das bases
ferramentas/validacao/                diagnósticos, 500 redes e relatório técnico
docs/relatorio-tecnico.md             relatório técnico
docs/validacao/                       resultados da validação (JSON)
templates/template.pptx               modelo do PowerPoint
assets/, docs/capturas/               imagens e capturas de tela
vendor/                               PptxGenJS e JSZip, com as licenças
LEIAME.md                             notas técnicas detalhadas
```

### Créditos e licenças

- **Bibliotecas:** PptxGenJS, JSZip e suas dependências, sob a licença MIT ([avisos](vendor/THIRD-PARTY-LICENSES.txt)).
- **Fonte:** Prompt, embutida no modelo do PowerPoint, sob a [SIL Open Font License 1.1](templates/Prompt-OFL.txt).
- **Modelo do PowerPoint:** criado por Jessica Marcela Kaufman. O Canva foi usado só como ferramenta de edição, sem incorporar elementos originais dele.
- **Dados públicos:** com crédito às instituições listadas acima. O [Decreto nº 8.777/2016](https://planalto.gov.br/ccivil_03/_ato2015-2018/2016/decreto/d8777.htm) (art. 4º) estabelece que os dados abertos do governo federal são de livre utilização, com crédito à fonte, e o [portal de dados abertos de Minas Gerais](https://dados.mg.gov.br/about) informa que não há restrições específicas de uso. Não foi encontrada licença própria para todos os arquivos. O portal de turismo publica os dados de meios de hospedagem sob a Open Database License (ODbL); por isso, os valores de turismo derivados deles continuam sob essa licença.

Outros projetos da InovaPro: [Festival Conecta](https://github.com/jessicamkaufman/festival-conecta-dashboard) e [SQL Server Data Catalog](https://github.com/jessicamkaufman/sql-server-data-catalog).
