"""Escreve docs/relatorio-tecnico.md a partir dos resultados da validação (docs/validacao/*.json) e dos dados do app.

Uso:  python ferramentas/validacao/gerar_relatorio.py        (só a biblioteca padrão)
Rode antes validar_modelos.py e simular_redes.py.
"""
import json
import math
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def js(caminho, variavel):
    t = open(os.path.join(RAIZ, caminho), encoding="utf-8").read()
    i = t.index("window." + variavel)
    return json.JSONDecoder().raw_decode(t[t.index("{", i):])[0]


def n(v, c=0):
    s = f"{v:,.{c}f}".replace(",", "#").replace(".", ",").replace("#", ".")
    return s.replace("-", "−")


def tabela(cab, linhas):
    return "\n".join(["| " + " | ".join(cab) + " |", "|" + "---|" * len(cab)] + ["| " + " | ".join(map(str, x)) + " |" for x in linhas])


def le(nome):
    return json.load(open(os.path.join(RAIZ, "docs", "validacao", nome), encoding="utf-8"))


MG, REDE, DG, SM = js("js/dados-mg.js", "MG"), js("js/rede-inovapro.js", "REDE"), le("diagnosticos.json"), le("simulacoes.json")
PAR = json.load(open(os.path.join(RAIZ, "ferramentas", "parametros_rede.json"), encoding="utf-8"))
MD, MO, CO, CB = REDE["modelos"], DG["modelos"], SM["coincidencia_com_a_publicada"], SM["cobertura_media"]
NOME = {"matriculas": "ln(matrículas) por ln(população 14+)", "ambientes": "ambientes por ln(matrículas)", "area": "área pedagógica (m²) por ln(matrículas)"}

# situação dos 48 municípios quanto às duas extrapolações
pops = [s["pop14"] for s in MG["sedes"]]
sit = {"dentro": 0, "pop": 0, "fis": 0, "fis_dentro": 0}
for m in MG["municipios"]:
    M = int(math.exp(MD["matriculas"]["a"] + MD["matriculas"]["b"] * math.log(m["pop14"])) + .5)
    dentro, fisico = min(pops) <= m["pop14"] <= max(pops), MD["fisico"]["dominio"][0] <= M <= MD["fisico"]["dominio"][1]
    sit["dentro" if dentro and fisico else "pop" if fisico else "fis_dentro" if dentro else "fis"] += 1
# medianas de remuneração não publicadas
pares = lambda g: [(x["vinculos"], x["remuneracao"]) for x in g.values()] if isinstance(g, dict) else [x[:2] for x in g]  # noqa: E731
sup = {k: sum(1 for m in MG["municipios"] for v, r in pares(m["oportunidade"][k]) if v and r is None) for k in MG["municipios"][0]["oportunidade"]}
pm = PAR["matriculas"]

T = f"""# PRISMA: relatório técnico

**Autora: Jessica Marcela Kaufman**

Este relatório descreve como a rede sintética da InovaPro foi construída, como os modelos foram avaliados e até onde os resultados podem ser lidos. As tabelas são escritas por [`gerar_relatorio.py`](../ferramentas/validacao/gerar_relatorio.py) a partir de [`diagnosticos.json`](validacao/diagnosticos.json) e [`simulacoes.json`](validacao/simulacoes.json).

> A InovaPro é fictícia. Os dados da rede são sintéticos e os dados territoriais são públicos. Os resultados mostram como o método se comporta. **Não são validação preditiva do mercado real.**

## 1. Os 48 municípios

A lista **não é uma amostra probabilística**, e seus resultados não podem ser estendidos ao conjunto de Minas Gerais.

1. **Sedes:** até três municípios mais populosos de cada Região Geográfica Intermediária, com hierarquia REGIC de Centro Sub-Regional B ou superior. Ficam os 34 mais populosos.
2. **Candidatos:** municípios sem sede com 15 mil habitantes ou mais, ordenados por hierarquia REGIC e população. Uma seleção a intervalos regulares escolheu 48, para cobrir portes e centralidades diferentes.
3. **Substituição manual:** dez municípios foram trocados por outros dez, em geral maiores, **depois de vistos os primeiros resultados**, para que mais unidades projetadas tivessem porte comparável ao da rede.
   - Saíram: Águas Formosas, Coromandel, Espera Feliz, Itacarambi, Itamonte, Itanhandu, Minas Novas, Paraguaçu, Resplendor e Rio Piracicaba.
   - Entraram: Congonhas, Extrema, Ibirité, Lagoa Santa, Nova Lima, Pará de Minas, Santa Luzia, Timóteo, Unaí e Vespasiano.
   - Nove saíram pelo porte pequeno. Coromandel saiu, e Congonhas entrou no lugar de outra cidade de porte parecido, por critério editorial.

**Consequência:** a troca favorece cidades maiores e aumenta a parcela de municípios com estimativa física. Ela não altera os modelos, que usam só as 34 sedes e as 36 unidades.

## 2. Dados públicos

- **Sem variação aleatória.** Os valores públicos são somados ou resumidos, nunca alterados. As versões dos arquivos estão em [`versoes_bases.json`](../ferramentas/versoes_bases.json).
- **Ligações sintéticas.** Os indicadores por segmento, tipo e curso dependem da ligação entre os cursos fictícios e os códigos CBO, CNAE e INEP ([`associacoes_portfolio.json`](../ferramentas/associacoes_portfolio.json)). Por isso têm o selo "Calculado".
- **Remuneração mediana.** É calculada sobre os vínculos individuais de cada grupo, nunca como média ou mediana de medianas.
- **Supressão de grupos pequenos.** A mediana só é publicada quando há ao menos **{MG['fontes']['rais']['minimoRemuneracoes']} remunerações válidas** no grupo, no app e no arquivo `js/dados-mg.js`. Com menos, ela diria pouco sobre o grupo e poderia revelar o salário de uma pessoa. Nos 48 municípios, ficaram sem mediana {n(sup['segmento'])} grupos por segmento, {n(sup['eixo'])} por eixo, {n(sup['tipo'])} por tipo e {n(sup['curso'])} por curso que têm vínculos. O componente sai do cálculo e não vira zero. O limite de cinco é uma escolha deste projeto, não uma regra do Ministério do Trabalho. As contagens de vínculos continuam publicadas.

## 3. Rede sintética

As regras e os valores estão em [`parametros_rede.json`](../ferramentas/parametros_rede.json). A semente é {DG['semente']}. Nenhum valor foi escolhido em função dos resultados. As regras de residência e de perfil entraram depois das demais, na revisão do projeto, para que a demanda e o perfil saíssem das próprias matrículas.

### Volume anual

O [catálogo de dados da InovaPro](https://github.com/jessicamkaufman/sql-server-data-catalog), projeto irmão, informa um total de 412 mil matrículas, mas **não declara o período**. O volume anual é uma estimativa baseada em premissas:

| Passo | Matrículas |
|---|---|
| Total do catálogo: 139 cursos, vários anos | 412.000 |
| Por ano, com ritmo constante de cada curso desde o lançamento | 86.600 |
| Só os 97 cursos profissionais | 60.400 |
| Geradas, com o limite de horas das salas | {n(sum(u['matriculas'] for u in REDE['unidades']))} |

As datas de lançamento limitam o total a no máximo 5,9 anos. A seção 7 mostra o efeito de um volume 19% menor e 60% maior.

### Matrículas, demanda e perfil

- **Porte:** as matrículas esperadas crescem com a população de 14 anos ou mais (elasticidade de {n(pm['elasticidade_pop14'], 2)}) e com os estabelecimentos ligados ao portfólio, mais um erro aleatório. **Como a relação foi definida na geração, um bom ajuste na regressão mostra que o método a recupera, e não que ela exista no mercado.**
- **Resultados:** aprovação, reprovação e evasão são categorias exclusivas que somam as matrículas.
- **Demanda:** cada matrícula tem um município de residência, sorteado pela população e pela divisão regional do IBGE, com peso dez vezes menor a cada nível. Os pesos são premissa. A demanda de um município é o número de moradores distintos matriculados em outro município e, por isso, nunca supera a produção.
- **Perfil:** cada morador atendido recebe sexo, faixa etária, escolaridade e ocupação. O app mostra contagens de pessoas, que sempre somam o total de moradores. O perfil é ilustrativo e não entra em nenhum cálculo.

## 4. Regressões

{tabela(['Modelo', 'n', 'Intercepto', 'Inclinação', 'Erro-padrão (HC3)', 'IC de 95% da inclinação'], [[NOME[k], m['n'], n(m['a'], 2), n(m['b'], 3 if k == 'matriculas' else 1), f"{n(m['erro_padrao_b'], 3 if k == 'matriculas' else 1)} ({n(m['erro_padrao_hc3_b'], 3 if k == 'matriculas' else 1)})", f"{n(m['ic95_b'][0], 2)} a {n(m['ic95_b'][1], 2)}"] for k, m in MO.items()])}

{tabela(['Modelo', 'R²', 'R² fora da amostra', 'Erro mediano fora da amostra', 'Erro mediano sobre o observado', 'Breusch-Pagan (p)', 'Shapiro-Wilk (p)'], [[NOME[k], n(m['r2'], 2), n(m['r2_fora'], 2), n(m['erro_mediano_pct']) + '%', n(m['erro_mediano_pct_sobre_observado']) + '%', n(m['breusch_pagan_p'], 2), n(m['shapiro_p'], 3)] for k, m in MO.items()])}

### Definições

- **Previsão fora da amostra:** cada sede ou unidade é prevista por um modelo ajustado sem ela. O valor foi obtido por reajuste completo e pela fórmula da alavancagem, com o mesmo resultado.
- **Erro percentual mediano:** mediana de |observado ÷ previsto − 1| × 100. **O denominador é o valor previsto**, porque o app aplica a faixa de erro sobre a previsão. Com o valor observado no denominador, o resultado é o da coluna seguinte.
- **Escala do erro:** em matrículas, a previsão volta antes à escala original, exp(a + b × ln(população 14+)). Essa transformação estima a mediana, não a média.
- **R²:** calculado na escala em que o modelo é ajustado: ln(matrículas), número de ambientes e m². O valor de matrículas não é comparável ao que se obteria com matrículas sem logaritmo.
- **R² fora da amostra:** 1 − Σ(y − previsto sem o caso)² ÷ Σ(y − média de y)².

### Diagnóstico

- **Variância dos resíduos:** o teste não encontrou evidência de heterocedasticidade. Com 34 a 36 pontos ele tem pouco poder, e isso não prova que ela não exista. Por isso os erros-padrão HC3 também são informados.
- **Normalidade:** os resíduos de matrículas se afastam um pouco da normal (p = {n(MO['matriculas']['shapiro_p'], 3)}). As faixas do app não supõem normalidade.
- **Casos influentes** (distância de Cook acima de 4/n), todos mantidos:

{tabela(['Modelo', 'Casos', 'Inclinação sem eles', 'R² sem eles'], [[NOME[k], ', '.join(m['influentes_cook_maior_4_n']), n(m['b_sem_influentes'], 3 if k == 'matriculas' else 1), n(m['r2_sem_influentes'], 2)] for k, m in MO.items()])}

- **Independência:** Belo Horizonte tem três das 36 unidades. Os modelos físicos as tratam como casos separados.
- **Modelos físicos fracos:** explicam cerca de 30% da variação. Servem como referência preliminar, não como projeto.

## 5. Faixas de erro

O app mostra uma **faixa empírica**, feita com os erros fora da amostra: do percentil 15 ao 85 em matrículas (sedes com até 200 mil habitantes de 14 anos ou mais) e do 10 ao 90 nas demais.

| Conceito | O que mede | Onde está |
|---|---|---|
| Intervalo de confiança | Incerteza da média condicional na escala do ajuste | Só neste relatório |
| Intervalo de predição | Incerteza de uma nova sede, sob as hipóteses da regressão | Só neste relatório |
| Faixa empírica | Erros observados na validação, sem supor distribuição | No app |

**Intervalo de confiança em matrículas.** O modelo é log-log, e o intervalo se refere à média condicional de ln(matrículas), não à média aritmética das matrículas. Os limites abaixo foram convertidos pela exponencial e descrevem a média geométrica (a mediana, se os erros forem simétricos na escala logarítmica), que é menor que a média aritmética.

Exemplos com municípios dentro da amplitude das sedes:

{tabela(['Município', 'Nível', 'Matrículas', 'Intervalo de confiança', 'Intervalo de predição'], [[i['municipio'], n(i['nivel'] * 100) + '%', n(i['estimativa']), ' a '.join(map(n, i['confianca'])), ' a '.join(map(n, i['predicao']))] for i in DG['intervalos']])}

**Cobertura.** O caso testado fica fora do modelo e também dos erros que definem a faixa. Os valores são as médias observadas nas {SM['redes']} redes sintéticas da seção 6, e não resultados só da rede do app:

{tabela(['Faixa', 'Nominal', 'Observada'], [['Matrículas', '70%', n(CB['matriculas'] * 100) + '%'], ['Ambientes', '80%', n(CB['ambientes'] * 100) + '%'], ['Área pedagógica', '80%', n(CB['area'] * 100) + '%'], ['Horas-turma', 'sem valor nominal', n(CB['horas_turma'] * 100) + '%'], ['Carga horária', 'sem valor nominal', n(CB['carga_horaria'] * 100) + '%']])}

A faixa de horas multiplica os extremos (percentis 10 e 90) dos erros de matrículas e de produção. Por isso é conservadora. O teste usa a oferta da própria unidade e **não incorpora a incerteza de escolher a oferta prioritária**. A faixa de área construída também combina extremos e não foi testada em conjunto. Nenhuma cobertura vale para municípios extrapolados.

### Extrapolação

{tabela(['Situação', 'Municípios', 'O que o app mostra'], [['População e matrículas dentro das amplitudes observadas', sit['dentro'], 'Estimativas completas'], ['População fora da amplitude das sedes', sit['pop'], 'Matrículas com ressalva e estimativa física'], ['População e matrículas fora das amplitudes', sit['fis'], 'Matrículas com ressalva, sem estimativa física']] + ([['Só as matrículas fora da amplitude das unidades', sit['fis_dentro'], 'Matrículas, sem estimativa física']] if sit['fis_dentro'] else []))}

A falta de estimativa física não significa inviabilidade.

## 6. Sensibilidade ao sorteio: {SM['redes']} redes

A rede foi sorteada outras {SM['redes']} vezes com as mesmas regras e sementes consecutivas ({SM['sementes'][0]} a {SM['sementes'][1]}). Nenhuma foi descartada nem escolhida. Em cada uma, o estudo dos 48 municípios foi refeito com o código do próprio app.

{tabela(['Resultado', 'Coincidência média com o app'], [[k[0].upper() + k[1:], n(v * 100) + '%'] for k, v in CO.items()])}

- **Como ler:** se a escolha fosse ao acaso com chances iguais, a unidade mais parecida coincidiria em cerca de 3% dos casos (1 em 36) e o primeiro segmento, em cerca de 9% (1 em 11).
- **Estável:** a similaridade territorial, que só usa dados públicos, e a classe de viabilidade.
- **Instável:** os segmentos e os cursos prioritários. Com poucos moradores por município, o sorteio pesa muito no fator de interesse.
- **Quase só sorteio:** a unidade mais parecida em operação e em oferta. Demonstra o método e não deve orientar decisões.
- **Sem recomendação:** {(f"em {SM['sem_recomendacao']['redes']} das {SM['redes']} redes, algum município ({', '.join(SM['sem_recomendacao']['municipios'])}) ficou com menos de quatro fatores e sem segmento prioritário. É a regra funcionando e não ocorre na rede do app.") if SM['sem_recomendacao']['casos'] else 'não houve município sem segmento prioritário.'}

A rede do app dentro da distribuição das sorteadas:

{tabela(['Medida', 'Rede do app', 'Percentil 5', 'Mediana', 'Percentil 95'], [[{'r2': 'R²', 'r2_fora': 'R² fora da amostra', 'erro_mediano_pct': 'Erro mediano (%)'}.get(k.split(', ')[0], k[0].upper() + k[1:]) + (': ' + {'matriculas': 'matrículas', 'ambientes': 'ambientes', 'area': 'área'}[k.split(', ')[1]] if ', ' in k else '')] + [n(v, 0 if max(d['p5_p50_p95']) > 1000 or k.startswith(('unid', 'muni')) else 1 if 'pct' in k else 2) for v in [d['publicada'], *d['p5_p50_p95']]] for k, d in SM['distribuicoes'].items()])}

## 7. Sensibilidade às premissas

Uma premissa muda por vez, com a semente publicada:

{tabela(['Premissa', 'Matrículas projetadas (1 = app)', 'Com estimativa física', 'Mesma classe de viabilidade', 'Mesmo primeiro segmento', 'Mesmos três segmentos'], [[p['premissa'], n(p['matriculas_sobre_publicada'], 2), p['com_estimativa_fisica'], *(n(p[k] * 100) + '%' for k in ('classe de viabilidade', 'primeiro segmento', 'os mesmos três segmentos'))] for p in SM['premissas']])}

Cada linha é uma única rede. Ao mudar uma premissa, parte do sorteio também muda, e a tabela não separa os dois efeitos.

## 8. Cursos sem comparador e sem evidência

A nota de um curso é a posição dele entre os cursos da mesma combinação de segmento e tipo. São duas situações diferentes sem nota:

| Situação | O que significa | O que o app faz |
|---|---|---|
| **Curso único** | Há dados, mas nenhum outro curso para comparar | Recomenda o curso e mostra "—" |
| **Evidência insuficiente** | Menos de dois fatores distinguem os cursos, por falta de dado ou por valores iguais | Não recomenda curso |

Exemplo: em Poço Fundo, os dois cursos de qualificação em Turismo têm os mesmos dados em todos os fatores. O segmento continua na lista, e o app informa que não há evidência para recomendar um curso. Nenhum dos casos indica falta de demanda.

## 9. Limitações

- A rede é sintética. Um bom ajuste mostra que o método funciona, não que ele prevê o mercado real.
- A ligação dos cursos com os códigos públicos e os pesos de residência são premissas.
- As oportunidades usam volumes absolutos. Um segmento grande pode pontuar alto sem que o município seja especializado nele.
- **Empates:** segmentos com resultado exatamente igual seguem a ordem do portfólio, sem significado analítico. Na rede do app, isso define o primeiro lugar em quatro municípios (Carandaí, Carmópolis de Minas, Poço Fundo e São Domingos do Prata) e o terceiro em três (Carandaí, Ibirité e Várzea da Palma).
- Os pesos são iguais e fixos. Este relatório não mede o efeito de outros pesos.
- Os cortes de classe são fixos. Municípios perto de um corte mudam de classe com pequenas variações.
- RAIS e Novo CAGED cobrem só o emprego formal.

## 10. Como reproduzir

Requer Python 3.10 ou superior e Edge, Chrome ou Chromium para as {SM['redes']} redes, porque os cálculos usam o código do app.

```
pip install -r ferramentas/validacao/requirements.txt
python ferramentas/gerar_rede_sintetica.py
python ferramentas/validacao/validar_modelos.py
python ferramentas/validacao/simular_redes.py --n 500 --processos 4
python ferramentas/validacao/gerar_relatorio.py
```

`js/dados-mg.js` já está pronto. Gerá-lo de novo exige os extratos tratados das bases públicas, que não estão no repositório.
"""
with open(os.path.join(RAIZ, "docs", "relatorio-tecnico.md"), "w", encoding="utf-8", newline="\n") as arq:
    arq.write(T)
print("docs/relatorio-tecnico.md", len(T.split()), "palavras;", "situações:", sit, "; sem mediana:", sup)
