# PRISMA: relatório técnico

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
- **Supressão de grupos pequenos.** A mediana só é publicada quando há ao menos **5 remunerações válidas** no grupo, no app e no arquivo `js/dados-mg.js`. Com menos, ela diria pouco sobre o grupo e poderia revelar o salário de uma pessoa. Nos 48 municípios, ficaram sem mediana 78 grupos por segmento, 31 por eixo, 12 por tipo e 465 por curso que têm vínculos. O componente sai do cálculo e não vira zero. O limite de cinco é uma escolha deste projeto, não uma regra do Ministério do Trabalho. As contagens de vínculos continuam publicadas.

## 3. Rede sintética

As regras e os valores estão em [`parametros_rede.json`](../ferramentas/parametros_rede.json). A semente é 20261231. Nenhum valor foi escolhido em função dos resultados. As regras de residência e de perfil entraram depois das demais, na revisão do projeto, para que a demanda e o perfil saíssem das próprias matrículas.

### Volume anual

O [catálogo de dados da InovaPro](https://github.com/jessicamkaufman/sql-server-data-catalog), projeto irmão, informa um total de 412 mil matrículas, mas **não declara o período**. O volume anual é uma estimativa baseada em premissas:

| Passo | Matrículas |
|---|---|
| Total do catálogo: 139 cursos, vários anos | 412.000 |
| Por ano, com ritmo constante de cada curso desde o lançamento | 86.600 |
| Só os 97 cursos profissionais | 60.400 |
| Geradas, com o limite de horas das salas | 51.840 |

As datas de lançamento limitam o total a no máximo 5,9 anos. A seção 7 mostra o efeito de um volume 19% menor e 60% maior.

### Matrículas, demanda e perfil

- **Porte:** as matrículas esperadas crescem com a população de 14 anos ou mais (elasticidade de 0,75) e com os estabelecimentos ligados ao portfólio, mais um erro aleatório. **Como a relação foi definida na geração, um bom ajuste na regressão mostra que o método a recupera, e não que ela exista no mercado.**
- **Resultados:** aprovação, reprovação e evasão são categorias exclusivas que somam as matrículas.
- **Demanda:** cada matrícula tem um município de residência, sorteado pela população e pela divisão regional do IBGE, com peso dez vezes menor a cada nível. Os pesos são premissa. A demanda de um município é o número de moradores distintos matriculados em outro município e, por isso, nunca supera a produção.
- **Perfil:** cada morador atendido recebe sexo, faixa etária, escolaridade e ocupação. O app mostra contagens de pessoas, que sempre somam o total de moradores. O perfil é ilustrativo e não entra em nenhum cálculo.

## 4. Regressões

| Modelo | n | Intercepto | Inclinação | Erro-padrão (HC3) | IC de 95% da inclinação |
|---|---|---|---|---|---|
| ln(matrículas) por ln(população 14+) | 34 | −1,93 | 0,758 | 0,079 (0,074) | 0,60 a 0,92 |
| ambientes por ln(matrículas) | 36 | −36,39 | 7,7 | 1,9 (2,2) | 3,79 a 11,60 |
| área pedagógica (m²) por ln(matrículas) | 36 | −1.903,26 | 424,1 | 114,0 (135,7) | 192,40 a 655,70 |

| Modelo | R² | R² fora da amostra | Erro mediano fora da amostra | Erro mediano sobre o observado | Breusch-Pagan (p) | Shapiro-Wilk (p) |
|---|---|---|---|---|---|---|
| ln(matrículas) por ln(população 14+) | 0,74 | 0,71 | 24% | 26% | 0,86 | 0,045 |
| ambientes por ln(matrículas) | 0,32 | 0,23 | 32% | 38% | 0,23 | 0,144 |
| área pedagógica (m²) por ln(matrículas) | 0,29 | 0,19 | 30% | 36% | 0,27 | 0,330 |

### Definições

- **Previsão fora da amostra:** cada sede ou unidade é prevista por um modelo ajustado sem ela. O valor foi obtido por reajuste completo e pela fórmula da alavancagem, com o mesmo resultado.
- **Erro percentual mediano:** mediana de |observado ÷ previsto − 1| × 100. **O denominador é o valor previsto**, porque o app aplica a faixa de erro sobre a previsão. Com o valor observado no denominador, o resultado é o da coluna seguinte.
- **Escala do erro:** em matrículas, a previsão volta antes à escala original, exp(a + b × ln(população 14+)). Essa transformação estima a mediana, não a média.
- **R²:** calculado na escala em que o modelo é ajustado: ln(matrículas), número de ambientes e m². O valor de matrículas não é comparável ao que se obteria com matrículas sem logaritmo.
- **R² fora da amostra:** 1 − Σ(y − previsto sem o caso)² ÷ Σ(y − média de y)².

### Diagnóstico

- **Variância dos resíduos:** o teste não encontrou evidência de heterocedasticidade. Com 34 a 36 pontos ele tem pouco poder, e isso não prova que ela não exista. Por isso os erros-padrão HC3 também são informados.
- **Normalidade:** os resíduos de matrículas se afastam um pouco da normal (p = 0,045). As faixas do app não supõem normalidade.
- **Casos influentes** (distância de Cook acima de 4/n), todos mantidos:

| Modelo | Casos | Inclinação sem eles | R² sem eles |
|---|---|---|---|
| ln(matrículas) por ln(população 14+) | Juiz de Fora | 0,809 | 0,79 |
| ambientes por ln(matrículas) | Barbacena, Belo Horizonte Leste, Belo Horizonte Central | 9,3 | 0,41 |
| área pedagógica (m²) por ln(matrículas) | Barbacena, Belo Horizonte Central, Belo Horizonte Leste | 529,0 | 0,39 |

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

| Município | Nível | Matrículas | Intervalo de confiança | Intervalo de predição |
|---|---|---|---|---|
| Sete Lagoas | 70% | 1.463 | 1.364 a 1.570 | 996 a 2.151 |
| Sete Lagoas | 95% | 1.463 | 1.277 a 1.677 | 695 a 3.081 |
| Ribeirão das Neves | 70% | 1.884 | 1.731 a 2.052 | 1.278 a 2.778 |
| Ribeirão das Neves | 95% | 1.884 | 1.598 a 2.222 | 890 a 3.991 |

**Cobertura.** O caso testado fica fora do modelo e também dos erros que definem a faixa. Os valores são as médias observadas nas 500 redes sintéticas da seção 6, e não resultados só da rede do app:

| Faixa | Nominal | Observada |
|---|---|---|
| Matrículas | 70% | 72% |
| Ambientes | 80% | 78% |
| Área pedagógica | 80% | 78% |
| Horas-turma | sem valor nominal | 92% |
| Carga horária | sem valor nominal | 92% |

A faixa de horas multiplica os extremos (percentis 10 e 90) dos erros de matrículas e de produção. Por isso é conservadora. O teste usa a oferta da própria unidade e **não incorpora a incerteza de escolher a oferta prioritária**. A faixa de área construída também combina extremos e não foi testada em conjunto. Nenhuma cobertura vale para municípios extrapolados.

### Extrapolação

| Situação | Municípios | O que o app mostra |
|---|---|---|
| População e matrículas dentro das amplitudes observadas | 14 | Estimativas completas |
| População fora da amplitude das sedes | 14 | Matrículas com ressalva e estimativa física |
| População e matrículas fora das amplitudes | 20 | Matrículas com ressalva, sem estimativa física |

A falta de estimativa física não significa inviabilidade.

## 6. Sensibilidade ao sorteio: 500 redes

A rede foi sorteada outras 500 vezes com as mesmas regras e sementes consecutivas (20261232 a 20261731). Nenhuma foi descartada nem escolhida. Em cada uma, o estudo dos 48 municípios foi refeito com o código do próprio app.

| Resultado | Coincidência média com o app |
|---|---|
| Classe de viabilidade | 94% |
| Primeiro segmento | 38% |
| Os mesmos três segmentos | 13% |
| Tipo de curso do primeiro segmento | 96% |
| Primeiro curso do primeiro segmento | 13% |
| Territorial: município mais parecido | 100% |
| Operação: unidade mais parecida | 6% |
| Operação: faixa | 61% |
| Oferta: unidade mais parecida | 4% |
| Oferta: faixa | 99% |
| Físico: unidade mais parecida | 45% |
| Físico: faixa | 60% |
| Ter ou não estimativa física | 89% |

- **Como ler:** se a escolha fosse ao acaso com chances iguais, a unidade mais parecida coincidiria em cerca de 3% dos casos (1 em 36) e o primeiro segmento, em cerca de 9% (1 em 11).
- **Estável:** a similaridade territorial, que só usa dados públicos, e a classe de viabilidade.
- **Instável:** os segmentos e os cursos prioritários. Com poucos moradores por município, o sorteio pesa muito no fator de interesse.
- **Quase só sorteio:** a unidade mais parecida em operação e em oferta. Demonstra o método e não deve orientar decisões.
- **Sem recomendação:** em 21 das 500 redes, algum município (Carmópolis de Minas) ficou com menos de quatro fatores e sem segmento prioritário. É a regra funcionando e não ocorre na rede do app.

A rede do app dentro da distribuição das sorteadas:

| Medida | Rede do app | Percentil 5 | Mediana | Percentil 95 |
|---|---|---|---|---|
| Elasticidade da população | 0,76 | 0,69 | 0,80 | 0,91 |
| R²: matrículas | 0,74 | 0,67 | 0,78 | 0,86 |
| R² fora da amostra: matrículas | 0,71 | 0,62 | 0,75 | 0,84 |
| Erro mediano (%): matrículas | 24,3 | 15,2 | 22,2 | 30,0 |
| R²: ambientes | 0,32 | 0,12 | 0,26 | 0,42 |
| R² fora da amostra: ambientes | 0,23 | 0,01 | 0,18 | 0,35 |
| Erro mediano (%): ambientes | 31,7 | 26,7 | 32,9 | 40,4 |
| R²: área | 0,29 | 0,13 | 0,27 | 0,41 |
| R² fora da amostra: área | 0,19 | 0,02 | 0,19 | 0,35 |
| Erro mediano (%): área | 29,5 | 26,0 | 32,7 | 39,3 |
| Matrículas da rede | 51.840 | 47.705 | 53.705 | 57.602 |
| Unidades no limite de horas | 7 | 4 | 7 | 10 |
| Municípios com estimativa física | 28 | 19 | 28 | 44 |
| Viabilidade média dos municípios | 4,79 | 4,70 | 4,75 | 4,82 |

## 7. Sensibilidade às premissas

Uma premissa muda por vez, com a semente publicada:

| Premissa | Matrículas projetadas (1 = app) | Com estimativa física | Mesma classe de viabilidade | Mesmo primeiro segmento | Mesmos três segmentos |
|---|---|---|---|---|---|
| População: elasticidade 0,60 (publicada: 0,75) | 1,31 | 28 | 100% | 96% | 75% |
| População: elasticidade 0,90 | 0,73 | 25 | 100% | 81% | 58% |
| Erro das matrículas: desvio 0,25 (publicado: 0,35) | 1,03 | 26 | 100% | 98% | 73% |
| Erro das matrículas: desvio 0,50 | 0,96 | 32 | 100% | 92% | 75% |
| Volume anual 19% menor | 0,79 | 25 | 100% | 85% | 54% |
| Volume anual 60% maior | 1,59 | 34 | 100% | 83% | 50% |
| Residência mais concentrada na cidade da unidade | 1,00 | 28 | 92% | 52% | 23% |
| Residência menos concentrada | 1,00 | 28 | 88% | 62% | 25% |
| Nenhum aluno com mais de um curso | 1,00 | 28 | 98% | 73% | 35% |
| Dobro da chance de mais de um curso | 1,00 | 28 | 96% | 67% | 33% |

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

Requer Python 3.10 ou superior e Edge, Chrome ou Chromium para as 500 redes, porque os cálculos usam o código do app.

```
pip install -r ferramentas/validacao/requirements.txt
python ferramentas/gerar_rede_sintetica.py
python ferramentas/validacao/validar_modelos.py
python ferramentas/validacao/simular_redes.py --n 500 --processos 4
python ferramentas/validacao/gerar_relatorio.py
```

`js/dados-mg.js` já está pronto. Gerá-lo de novo exige os extratos tratados das bases públicas, que não estão no repositório.
