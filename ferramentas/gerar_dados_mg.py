#!/usr/bin/env python3
"""
Gera js/dados-mg.js: dados PÚBLICOS de municípios de Minas Gerais (IBGE, RAIS/CAGED-MTE, INEP, Receita Federal,
CNAP/MTE, SEDE-MG, Secult/MG e Ministério do Turismo), recortados pelo portfólio da InovaPro (instituição fictícia).

Uso (ler pasta de dados já tratados, SOMENTE LEITURA; nada é gravado nela):
    python ferramentas/gerar_dados_mg.py "<pasta com data/processados e data/fontes>" "<mapa_fontes.json>"

O mapa (modelo em ferramentas/mapa_fontes.modelo.json) diz onde estão alguns arquivos e quais nomes de colunas usar;
ele fica fora do projeto, junto da pasta de dados, e não deve ser publicado.

As ligações entre cursos, ocupações (CBO), atividades econômicas (CNAE) e cursos técnicos (INEP) vêm de
ferramentas/associacoes_portfolio.json: são próprias do portfólio fictício da InovaPro (sintéticas), com códigos públicos.
Os valores de RAIS, CAGED, Receita Federal, INEP e CNAP são somados sem nenhum ajuste ou variação.

Nada de bases internas é copiado: nenhuma matrícula, receita, unidade ou resultado institucional real. Os valores da
InovaPro (unidades, matrículas, demanda revelada, perfil dos residentes e resultados) são sintéticos e vêm de
gerar_rede_sintetica.py. Este arquivo não sorteia nada.

Remunerações: mediana das remunerações válidas (maiores que zero). Com menos de MIN_REMUNERACOES valores válidos, a mediana não é
gravada nem usada: seria o salário de uma pessoa ou de um grupo muito pequeno, além de instável.

Requer: pandas, pyarrow, openpyxl.
"""
import json, math, sys
from datetime import date
from pathlib import Path
import numpy as np
import pandas as pd

if len(sys.argv) < 3:
    sys.exit(__doc__)
MIN_REMUNERACOES = 5  # mínimo de remunerações válidas para publicar uma mediana
SRC = Path(sys.argv[1])
MAPA = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
ARQ = MAPA["arquivos"]
PORTFOLIO = json.loads((Path(__file__).resolve().parent / "associacoes_portfolio.json").read_text(encoding="utf-8"))["cursos"]


def codigos(campo, filtro=lambda c: True):
    return {x for c in PORTFOLIO if filtro(c) for x in c[campo]}


CBO_PORTFOLIO = codigos("cbo")
CNAE_PORTFOLIO = codigos("cnae")
INEP_PORTFOLIO = {int(x) for x in codigos("inep")}
CBO_APRENDIZAGEM = codigos("cbo", lambda c: c["tipo"] == "Aprendizagem")
FATOS = SRC / "data" / "processados" / "fatos"
DIM = SRC / "data" / "processados" / "dimensoes"
FONTES = SRC / "data" / "fontes"
RAIS_CSV = SRC / ARQ["rais_csv"]
OUT = Path(__file__).resolve().parent.parent / "js" / "dados-mg.js"

N_SEDES, N_CAND = 34, 48
REGIC_RANK = {"5": 1, "4B": 2, "4A": 3, "3B": 4, "3A": 5, "2C": 6, "2B": 7, "2A": 8, "1C": 9, "1B": 10, "1A": 11}
REGIC_LABEL = {"5": "Centro Local", "4B": "Centro de Zona B", "4A": "Centro de Zona A", "3B": "Centro Sub-Regional B",
               "3A": "Centro Sub-Regional A", "2C": "Capital Regional C", "2B": "Capital Regional B", "2A": "Capital Regional A",
               "1C": "Metrópole", "1B": "Metrópole Nacional", "1A": "Grande Metrópole Nacional"}
SECOES = {"A": "Agropecuária", "B": "Indústrias extrativas", "C": "Indústria de transformação", "D": "Eletricidade e gás",
          "E": "Água, esgoto e resíduos", "F": "Construção", "G": "Comércio e reparação de veículos", "H": "Transporte e armazenagem",
          "I": "Alojamento e alimentação", "J": "Informação e comunicação", "K": "Atividades financeiras", "L": "Atividades imobiliárias",
          "M": "Atividades profissionais e técnicas", "N": "Atividades administrativas", "O": "Administração pública",
          "P": "Educação", "Q": "Saúde e serviços sociais", "R": "Artes, cultura e lazer", "S": "Outros serviços", "T": "Serviços domésticos", "U": "Organismos internacionais"}


def secao_de(cnae):
    d = int(str(cnae).zfill(7)[:2])
    tab = [(1, 3, "A"), (5, 9, "B"), (10, 33, "C"), (35, 35, "D"), (36, 39, "E"), (41, 43, "F"), (45, 47, "G"), (49, 53, "H"),
           (55, 56, "I"), (58, 63, "J"), (64, 66, "K"), (68, 68, "L"), (69, 75, "M"), (77, 82, "N"), (84, 84, "O"), (85, 85, "P"),
           (86, 88, "Q"), (90, 93, "R"), (94, 96, "S"), (97, 97, "T"), (99, 99, "U")]
    for a, b, s in tab:
        if a <= d <= b:
            return s
    return None


def rd(path, **kw):
    return pd.read_parquet(path, **kw)


def hhi_div(counts):
    tot = sum(counts)
    if tot <= 0:
        return None
    return 1 - sum((c / tot) ** 2 for c in counts)


def num(x, nd=None):
    if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) or x is pd.NA:
        return None
    x = float(x)
    return round(x, nd) if nd is not None else x


# ------------------------------------------------------------------ território
print("territorio...")
dm = pd.read_csv(DIM / "dim_municipio.csv", dtype=str)
dm = dm[dm["uf"] == "MG"].copy()
cod7 = dm["codigo_municipio_ibge"].tolist()
to7 = {c[:6]: c for c in cod7}
info = dm.set_index("codigo_municipio_ibge").to_dict("index")

pe = rd(FATOS / "ibge_populacao_estimada_6579.parquet")
pe["codigo_municipio_ibge"] = pe["codigo_municipio_ibge"].astype(str)
pop_est = pe.pivot_table(index="codigo_municipio_ibge", columns="ano", values="populacao", aggfunc="first")
anos_pe = sorted(pop_est.columns.tolist())
ano_pop = anos_pe[-1]
ano_ini = anos_pe[0]

pa = rd(FATOS / "ibge_populacao_sexo_idade_2022.parquet")
pa["codigo_municipio_ibge"] = pa["codigo_municipio_ibge"].astype(str)
pa["populacao"] = pd.to_numeric(pa["populacao"], errors="coerce").fillna(0)
pop14 = pa[pa.idade_ordem >= 14].groupby("codigo_municipio_ibge")["populacao"].sum()
pop1424 = pa[(pa.idade_ordem >= 14) & (pa.idade_ordem <= 24)].groupby("codigo_municipio_ibge")["populacao"].sum()
pop_censo = pa.groupby("codigo_municipio_ibge")["populacao"].sum()
pa["faixa"] = pa["idade_ordem"].clip(upper=80) // 5
piram = pa.groupby(["codigo_municipio_ibge", "faixa", "sexo"])["populacao"].sum()

regic = rd(FATOS / "ibge_regic2018_municipios_mg.parquet")
regic["codigo_municipio_ibge"] = regic["codigo_municipio_ibge"].astype(str)
regic["base"] = regic["hierarquia_codigo"].astype(str).str.split(" - ").str[0].str.strip().str.upper()
regic = regic.set_index("codigo_municipio_ibge")
regic_ano = int(regic["reference_year"].iloc[0])

# ------------------------------------------------------------------ economia
print("receita/rais...")
rf = rd(FATOS / "fato_receita_estabelecimentos_municipio_cnae.parquet")
rf["codigo_ibge"] = rf["codigo_ibge"].astype(str)
rf["estabelecimentos_ativos"] = pd.to_numeric(rf["estabelecimentos_ativos"], errors="coerce").fillna(0)
rf["secao"] = rf["codigo_cnae"].map(secao_de)
est_total = rf.groupby("codigo_ibge")["estabelecimentos_ativos"].sum()
rf["relacionado"] = rf["codigo_cnae"].astype(str).str.strip().str.zfill(7).isin(CNAE_PORTFOLIO)
est_rel = rf[rf["relacionado"]].groupby("codigo_ibge")["estabelecimentos_ativos"].sum()
est_sec = rf.groupby(["codigo_ibge", "secao"])["estabelecimentos_ativos"].sum()

rs = rd(FATOS / "rais_2025_vinculos_ativos_municipio_secao.parquet")
rs["codigo_ibge"] = rs["codigo_ibge"].astype(str)
rais_sec = rs.groupby(["codigo_ibge", "secao_cnae"])["vinculos_ativos"].sum()
rais_total = rs.groupby("codigo_ibge")["vinculos_ativos"].sum()
ano_rais = int(rs["ano"].max())

print("rais cbo (leitura em blocos)...")
cols = ["Município - Código", "Ind Vínculo Ativo 31/12 - Código", "CBO 2002 Ocupação - Código", "Vl Rem Média Nom"]
acc_n, acc_cbo = {}, {}
rem_partes = []
for ch in pd.read_csv(RAIS_CSV, usecols=cols, dtype=str, chunksize=600_000, encoding="utf-8"):
    ch = ch[(ch["Ind Vínculo Ativo 31/12 - Código"].str.strip() == "1") & ch["CBO 2002 Ocupação - Código"].str.strip().isin(CBO_PORTFOLIO)]
    m = ch["Município - Código"].str.strip().str[:6].map(to7)
    ch = ch.assign(m=m).dropna(subset=["m"])
    rem = pd.to_numeric(ch["Vl Rem Média Nom"].str.strip().str.replace(",", ".", regex=False), errors="coerce")
    ok_rem = rem > 0
    rem_partes.append(pd.DataFrame({"m": ch.loc[ok_rem, "m"], "cbo": ch.loc[ok_rem, "CBO 2002 Ocupação - Código"].str.strip(), "rem": rem[ok_rem]}))
    for k, v in ch.groupby("m").size().items():
        acc_n[k] = acc_n.get(k, 0) + int(v)
    for (k, c), v in ch.groupby(["m", "CBO 2002 Ocupação - Código"]).size().items():
        acc_cbo[(k, str(c).strip())] = acc_cbo.get((k, str(c).strip()), 0) + int(v)
rais_cbo = pd.Series(acc_n, dtype=float)
rem_df = pd.concat(rem_partes, ignore_index=True)


def mediana_rem(v):
    """Mediana das remunerações válidas; None quando há menos de MIN_REMUNERACOES."""
    return num(v.median(), 2) if len(v) >= MIN_REMUNERACOES else None


rem_mediana = {k: mediana_rem(v) for k, v in rem_df.groupby("m")["rem"]}
rem_cbo = rem_df.groupby(["m", "cbo"])["rem"].agg(["median", "size"])
del rem_partes

try:
    dcbo = pd.read_excel(DIM / "dim_cbo.xlsx", dtype=str)
    cbo_nome = dict(zip(dcbo["cbo"].astype(str).str.strip().str.zfill(6), dcbo["titulo_cbo"]))
except Exception as exc:  # noqa: BLE001
    print("  aviso: títulos de CBO indisponíveis:", exc)
    cbo_nome = {}

print("caged...")
cg = rd(SRC / ARQ["caged_mensal"], columns=["competencia", "ano", "municipio", "cbo", "admissoes", "desligamentos"])
cg = cg[(cg["ano"] == cg["ano"].max())]
cg["m"] = cg["municipio"].astype(str).str[:6].map(to7)
comp_ok = cg.groupby("competencia")["m"].nunique()
comp_ok = comp_ok[comp_ok >= 0.9 * comp_ok.max()].index.tolist()
cg["cbo"] = cg["cbo"].astype(str).str.strip()
# três situações que não se confundem: ocupação fora da extração (sem dado), coberta sem vínculos (zero) e curso sem ligação.
# Uma ligação não é descartada por falta de registros: a situação de cada código fica em cobertura_associacoes.json.
com_registro = set(cg["cbo"]) | {k[1] for k in acc_cbo}
CBO_COBERTOS = com_registro | (set(pd.read_csv(SRC / ARQ["rais_cbo_cobertos"], dtype=str)["cbo"].str.strip()) if ARQ.get("rais_cbo_cobertos") else set())
cbo_vinculos = {}
for (_, k), v in acc_cbo.items():
    cbo_vinculos[k] = cbo_vinculos.get(k, 0) + v
cg = cg[cg["competencia"].isin(comp_ok) & cg["cbo"].isin(CBO_PORTFOLIO)]
cg_saldo = cg.groupby(["m", "cbo"])[["admissoes", "desligamentos"]].sum()
cg_adm = cg.groupby("m")["admissoes"].sum()
cg_des = cg.groupby("m")["desligamentos"].sum()
caged_ini, caged_fim = min(comp_ok), max(comp_ok)

print("inep/cnap...")
ct = rd(SRC / ARQ["censo_cursos_tecnicos"])
ano_censo = int(ct["NU_ANO_CENSO"].max())
ct = ct[(ct["NU_ANO_CENSO"] == ano_censo) & (ct["SG_UF"] == "MG") & (ct["QT_MAT_CURSO_TEC"] > 0)]
ct = ct[ct["CO_CURSO_EDUC_PROFISSIONAL"].isin(INEP_PORTFOLIO)]  # cursos técnicos compatíveis, de TODAS as instituições
ct["m"] = ct["CO_MUNICIPIO"].astype(str)
tec_mat = ct.groupby("m")["QT_MAT_CURSO_TEC"].sum()
tec_cursos = ct.groupby(["m", "NO_CURSO_EDUC_PROFISSIONAL"])["QT_MAT_CURSO_TEC"].sum()

ca = rd(SRC / ARQ["autorizacoes_aprendizagem"])
ref_ca = pd.to_datetime(ca["data_carga"]).max().normalize()
ca["validade"] = pd.to_datetime(ca["data_validade"], errors="coerce")
ca = ca[(ca["validade"] >= ref_ca) & (ca["cbo"].astype(str).str.strip().isin(CBO_APRENDIZAGEM))]
apr = ca.groupby(ca["codigo_municipio_ibge"].astype(str))["codigo_curso"].nunique()

pib = rd(FATOS / "ibge_pib_municipal_2010_2023.parquet")
ano_pib = int(pib["ano"].max())
# composição do VAB: último ano com detalhamento setorial de cada município (pode ser anterior ao ano do PIB)
vab_det = pib[pib["detalhamento_setorial_disponivel"] == True].sort_values("ano").groupby(pib["codigo_municipio_ibge"].astype(str)).tail(1)  # noqa: E712
vab_det = vab_det.assign(codigo_municipio_ibge=lambda d: d["codigo_municipio_ibge"].astype(str)).set_index("codigo_municipio_ibge")
pib = pib[pib["ano"] == ano_pib].assign(codigo_municipio_ibge=lambda d: d["codigo_municipio_ibge"].astype(str)).set_index("codigo_municipio_ibge")
esc = rd(FATOS / "ibge_escolaridade_2022.parquet")
esc = esc[(esc.sexo == "Total") & (esc.cor_raca == "Total")]
esc["codigo_municipio_ibge"] = esc["codigo_municipio_ibge"].astype(str)
esc_g = esc.groupby(["codigo_municipio_ibge", "nivel_instrucao", "nivel_instrucao_ordem"])["pessoas"].sum()
# cursos técnicos: parcela da população de 18+ com escolaridade compatível (fundamental completo ou mais) e
# posição percentílica (0 a 100) do município entre todos os de Minas Gerais
esc_p = esc.pivot_table(index="codigo_municipio_ibge", columns="nivel_instrucao_ordem", values="pessoas", aggfunc="sum")
esc_tec = esc_p[[2, 3, 4]].sum(axis=1) / esc_p.sum(axis=1)
esc_tec_posto = (esc_tec.rank(method="min") - 1) / (len(esc_tec) - 1) * 100
dd = rd(FATOS / "ibge_indicadores_demograficos_2022.parquet")
dd["codigo_municipio_ibge"] = dd["codigo_municipio_ibge"].astype(str)
dd = dd[dd.cor_raca.isin(["Total"])] if "Total" in set(dd.cor_raca) else dd
apl = rd(FATOS / "fato_apl_municipio_mg_sede2025.parquet")
apl["codigo_ibge"] = apl["codigo_ibge"].astype(str)
apl_por = apl.groupby("codigo_ibge")["nome_apl"].apply(lambda s: sorted(set(s))).to_dict()

# ------------------------------------------------------------------ detalhes públicos: MEI, CNAEs, turismo, concorrentes
print("mei/cnae/turismo/concorrentes...")
dcnae = pd.read_csv(DIM / "dim_cnae.csv", dtype=str, encoding="utf-8-sig")
cnae_nome = dict(zip(dcnae["codigo_cnae"].str.zfill(7), dcnae["descricao_cnae"]))
rel = rf[rf["relacionado"]]
cnaes_relacionados = set(rel["codigo_cnae"].astype(str).str.zfill(7))
top_cnae = rel.groupby(["codigo_ibge", "codigo_cnae"])["estabelecimentos_ativos"].sum()

# de-para público Receita (TOM) -> IBGE; só as duas colunas de código são lidas
dp = rd(SRC / ARQ["municipios_receita"],
        columns=["codigo_ibge", "codigo_municipio_receita"]).drop_duplicates()
tom = {str(r).strip().zfill(4): str(i) for i, r in zip(dp["codigo_ibge"], dp["codigo_municipio_receita"])}
# MEI: somente contagens por município (nenhum CNPJ ou nome é copiado). Vem da MESMA extração da Receita Federal que gera o
# total de estabelecimentos (campo de opção pelo MEI), por isso é sempre parte dele: nada é limitado, só conferido.
est_rf = rd(SRC / ARQ["receita_estabelecimentos"], columns=["CNAE_FISCAL", "CODIGO_MUNICIPIO", "OPCAO_PELO_MEI"])
est_rf = est_rf.assign(c=est_rf["CODIGO_MUNICIPIO"].astype(str).str.strip().str.zfill(4).map(tom), k=est_rf["CNAE_FISCAL"].astype(str).str.strip().str.zfill(7))
est_rf = est_rf[est_rf["k"].isin(cnaes_relacionados)]
mei_cnae = est_rf[est_rf["OPCAO_PELO_MEI"].astype(bool)].groupby(["c", "k"]).size()
conf = pd.DataFrame({"base": est_rf.groupby(["c", "k"]).size(), "fato": rel.assign(k=rel["codigo_cnae"].astype(str).str.strip().str.zfill(7)).groupby(["codigo_ibge", "k"])["estabelecimentos_ativos"].sum(), "mei": mei_cnae}).fillna(0)
if (conf["base"] != conf["fato"]).any() or (conf["mei"] > conf["base"]).any():
    sys.exit("MEI e total de estabelecimentos não vêm da mesma extração da Receita Federal: confira o mapa de fontes.")
mei_rel = mei_cnae.groupby(level=0).sum().to_dict()
del est_rf, conf

tur = rd(FATOS / "fato_perfil_turistico_municipio.parquet")
tur["codigo_municipio_ibge"] = tur["codigo_municipio_ibge"].astype(str)
tur = tur.set_index("codigo_municipio_ibge")
igr = pd.read_excel(FONTES / "Downloads" / "IGR_Municipios_2025.xlsx", sheet_name="IGR x Municípios", dtype=str)
col_cod = [k for k in igr.columns if "7 d" in k][0]
col_igr = [k for k in igr.columns if k.startswith("IGR")][0]
igr_por = {str(a).strip(): str(b).strip() for a, b in zip(igr[col_cod], igr[col_igr]) if pd.notna(a) and pd.notna(b)}


def txt(v):
    return None if v is None or (not isinstance(v, str) and pd.isna(v)) or str(v).strip() == "" else str(v).strip()


def turismo(c):
    r = {"igr": igr_por.get(c), "porte": None, "cadastur": None, "hospedagens": None, "leitos": None, "atividades": [], "prestadores": []}
    if c in tur.index:
        t = tur.loc[c]
        r.update({"porte": num(t["porte_turistico_proporcional"], 2), "cadastur": num(t["cadastros_cadastur"]),
                  "hospedagens": num(t["hospedagens"]), "leitos": num(t["leitos"]),
                  "atividades": [x.strip() for x in (txt(t["atividades_turisticas_principais"]) or "").split("|") if x.strip()]})
        r["prestadores"] = [{"nome": txt(t[f"prestador_top{i}"]), "quantidade": num(t[f"prestador_top{i}_qtd"])} for i in range(1, 6) if txt(t[f"prestador_top{i}"])]
    return r


def nome_inst(x):
    return " ".join(str(x).split())


def concorrentes_tecnicos(c):
    g = ct[ct["m"] == c]
    # a escola é identificada pelo código do INEP; o nome é o que consta no Censo Escolar
    nome = g.groupby("CO_ENTIDADE")["NO_ENTIDADE"].first().map(nome_inst)
    top = g.groupby("CO_ENTIDADE")["QT_MAT_CURSO_TEC"].sum().reset_index().sort_values(["QT_MAT_CURSO_TEC", "CO_ENTIDADE"], ascending=[False, True]).head(5)
    cursos = g[g["CO_ENTIDADE"].isin(top["CO_ENTIDADE"])].groupby(["CO_ENTIDADE", "NO_CURSO_EDUC_PROFISSIONAL"])["QT_MAT_CURSO_TEC"].sum()
    cursos = cursos.reset_index().sort_values(["QT_MAT_CURSO_TEC", "CO_ENTIDADE"], ascending=[False, True]).head(12)
    vezes = nome[top["CO_ENTIDADE"]].value_counts()
    rot = lambda k: nome[k] + (f" (INEP {k})" if vezes[nome[k]] > 1 else "")  # homônimas no mesmo município: o código diferencia
    return {"instituicoes": [{"codigo": str(k), "nome": rot(k), "matriculas": int(v)} for k, v in top.itertuples(index=False)],
            "cursos": [{"codigo": str(a), "instituicao": rot(a), "curso": nome_inst(b), "matriculas": int(v)} for a, b, v in cursos.itertuples(index=False)]}


def concorrentes_aprendizagem(c):
    g = ca[ca["codigo_municipio_ibge"].astype(str) == c]
    g = g.drop_duplicates(["razao_social", "codigo_curso"])
    top = g.groupby("razao_social").size().sort_values(ascending=False).head(5)
    cursos = g[g["razao_social"].isin(top.index)][["razao_social", "nome_programa"]].drop_duplicates().head(12)
    return {"instituicoes": [{"nome": nome_inst(k), "cursos": int(v)} for k, v in top.items()],
            "cursos": [{"instituicao": nome_inst(a), "curso": nome_inst(b)} for a, b in cursos.itertuples(index=False)]}


# ------------------------------------------------------------------ oportunidades: valores públicos por categoria educacional
# Cada categoria (segmento, eixo ou tipo de curso) reúne os códigos distintos dos seus cursos: um código ligado a vários
# cursos conta uma vez na categoria. Categoria sem código ligado, ou só com ocupações fora da extração, fica sem dado (None), nunca zero.
def grupos(campo):
    g = {}
    for c in PORTFOLIO:
        g.setdefault(c[campo], []).append(c)
    return {k: {"cbo": {x for c in v for x in c["cbo"]} & CBO_COBERTOS, "cnae": {x for c in v for x in c["cnae"]}, "inep": {int(x) for c in v for x in c["inep"]},
                "apr": {x for c in v if c["tipo"] == "Aprendizagem" for x in c["cbo"]}} for k, v in g.items()}


GRUPOS = {k: grupos(k) for k in ("segmento", "eixo", "tipo", "curso")}
CAMPOS_CURSO = ["vinculos", "remuneracao", "saldo", "estab", "mei"]  # concorrência não se aplica à comparação entre cursos
rec_cnae = rf[rf["relacionado"]].assign(k=lambda d: d["codigo_cnae"].astype(str).str.strip().str.zfill(7)).groupby(["codigo_ibge", "k"])["estabelecimentos_ativos"].sum()


def oportunidade(c):
    remun = rem_df[rem_df["m"] == c]
    sal = cg_saldo.loc[c] if c in cg_saldo.index.get_level_values(0) else None
    est = rec_cnae.loc[c] if c in rec_cnae.index.get_level_values(0) else pd.Series(dtype=float)
    mm = mei_cnae.loc[c].reindex(est.index, fill_value=0) if c in mei_cnae.index.get_level_values(0) else est * 0
    tec, autz = ct[ct["m"] == c], ca[ca["codigo_municipio_ibge"].astype(str) == c]
    out = {}
    for nivel, cats in GRUPOS.items():
        out[nivel] = {}
        for nome, g in cats.items():
            s = sal[sal.index.isin(g["cbo"])].sum() if sal is not None else None
            v = {"vinculos": sum(acc_cbo.get((c, x), 0) for x in g["cbo"]) if g["cbo"] else None,
                 "remuneracao": mediana_rem(remun.loc[remun["cbo"].isin(g["cbo"]), "rem"]) if g["cbo"] else None,
                 "saldo": int(s["admissoes"] - s["desligamentos"]) if g["cbo"] and s is not None else None}
            if nivel != "tipo":  # tipo de curso usa só mercado de trabalho, interesse do público e execução
                e = est.index.isin(g["cnae"])
                v.update({"estab": int((est[e] - mm[e]).sum()) if g["cnae"] else None, "mei": int(mm[e].sum()) if g["cnae"] else None,
                          "tec": int(tec.loc[tec["CO_CURSO_EDUC_PROFISSIONAL"].isin(g["inep"]), "QT_MAT_CURSO_TEC"].sum()) if g["inep"] else None,
                          "apr": int(autz.loc[autz["cbo"].astype(str).str.strip().isin(g["apr"]), "codigo_curso"].nunique()) if g["apr"] else None})
            out[nivel][nome] = v
    # por curso, em lista compacta: a ordem está em MG.cursos (nomes e campos)
    out["curso"] = [[out["curso"][c["curso"]][k] for k in CAMPOS_CURSO] for c in PORTFOLIO]
    return out


# ------------------------------------------------------------------ indicadores públicos por município
print("indicadores...")


def indicadores_publicos(c):
    p_ini, p_fim = pop_est.at[c, ano_ini] if c in pop_est.index else None, pop_est.at[c, ano_pop] if c in pop_est.index else None
    cagr = ((p_fim / p_ini) ** (1 / (ano_pop - ano_ini)) - 1) * 100 if p_ini and p_fim and p_ini > 0 else None
    tot = est_total.get(c)
    rel = est_rel.get(c, 0.0) if tot is not None else None
    secs = [est_sec.get((c, s), 0) for s in SECOES]
    sec_r = [rais_sec.get((c, s), 0) for s in SECOES]
    p14, p1424 = pop14.get(c), pop1424.get(c)
    stock = rais_cbo.get(c, 0.0)
    mov = (cg_adm.get(c, 0) + cg_des.get(c, 0)) if (c in cg_adm.index or c in cg_des.index) else None
    rk = REGIC_RANK.get(regic.at[c, "base"]) if c in regic.index else None
    return {
        "pop": num(p_fim), "cagr": num(cagr, 3),
        "estRel": num(rel), "partRel": num(rel / tot, 5) if tot else None,
        "divEst": num(hhi_div(secs), 4), "divEmp": num(hhi_div(sec_r), 4),
        "densMT": num(stock / p14, 5) if p14 else None,
        "dinMT": num(mov / stock, 4) if (mov is not None and stock > 0) else None,
        "regic": rk,
        "concTec": num(tec_mat.get(c, 0) / p14, 5) if p14 else None,
        "concApr": num(apr.get(c, 0) / p1424, 5) if p1424 else None,
    }


pub = {c: indicadores_publicos(c) for c in cod7}

# ------------------------------------------------------------------ sedes (rede InovaPro simulada) e candidatos
tab = pd.DataFrame({"c": cod7})
tab["pop"] = tab.c.map(lambda c: pub[c]["pop"] or 0)
tab["rk"] = tab.c.map(lambda c: pub[c]["regic"] or 0)
tab["reg"] = tab.c.map(lambda c: info[c]["regiao_intermediaria"])
# Rede fictícia da InovaPro: até 3 maiores municípios (por população) de cada Região Geográfica Intermediária com
# hierarquia REGIC >= Centro Sub-Regional B; os 34 mais populosos desse conjunto são as "sedes" de referência.
elegiveis = tab[tab.rk >= 4].sort_values("pop", ascending=False).groupby("reg").head(3)
sedes = elegiveis.sort_values("pop", ascending=False).head(N_SEDES)["c"].tolist()
# Candidatos: dos municípios sem sede com 15 mil habitantes ou mais, ordenados por hierarquia REGIC e população, toma-se um a cada
# intervalo regular (amostra sistemática de N_CAND), para cobrir portes e centralidades diferentes.
tab = tab.sort_values(["rk", "pop"], ascending=False)
nao_sede = tab[~tab.c.isin(sedes) & (tab["pop"] >= 15000)]
idx = sorted(set(int(round(i)) for i in np.linspace(0, len(nao_sede) - 1, N_CAND)))
cands = nao_sede.iloc[idx]["c"].tolist()
while len(cands) < N_CAND:
    extra = [c for c in nao_sede["c"] if c not in cands][0]
    cands.append(extra)

# Substituição manual (decisão da autora, feita depois de ver os primeiros resultados): dez municípios saem e dez maiores entram,
# para que mais unidades projetadas tenham porte comparável ao da rede. Nove saíram pelo porte pequeno; Coromandel saiu, e Congonhas
# entrou no lugar de outra cidade de porte parecido, por critério editorial. A lista não é uma amostra probabilística: os resultados
# dos 48 municípios não podem ser estendidos ao conjunto de Minas Gerais.
SAEM = [
    "3133006",  # Itamonte
    "3133105",  # Itanhandu
    "3132107",  # Itacarambi
    "3155702",  # Rio Piracicaba
    "3154309",  # Resplendor
    "3100906",  # Águas Formosas
    "3124203",  # Espera Feliz
    "3147204",  # Paraguaçu
    "3141801",  # Minas Novas
    "3119302",  # Coromandel
]
ENTRAM = [
    "3157807",  # Santa Luzia
    "3144805",  # Nova Lima
    "3129806",  # Ibirité
    "3171204",  # Vespasiano
    "3168705",  # Timóteo
    "3137601",  # Lagoa Santa
    "3147105",  # Pará de Minas
    "3170404",  # Unaí
    "3125101",  # Extrema
    "3118007",  # Congonhas
]
cands = [c for c in cands if c not in SAEM] + ENTRAM

def top_remuneracao(c):
    if c not in rem_cbo.index.get_level_values(0):
        return []
    t = rem_cbo.loc[c]
    t = t[t["size"] >= MIN_REMUNERACOES].sort_values("median", ascending=False).head(5)
    return [{"titulo": cbo_nome.get(str(cbo).zfill(6), "Ocupação CBO " + str(cbo)), "remuneracao": num(r["median"], 2), "vinculos": int(r["size"])}
            for cbo, r in t.iterrows()]


def mun_registro(c, completo):
    i = info[c]
    reg = regic.loc[c] if c in regic.index else None
    base = reg["base"] if reg is not None else None
    r = {
        "codigo": c, "nome": i["municipio"], "uf": "MG",
        "regiaoImediata": i["regiao_imediata"], "regiaoIntermediaria": i["regiao_intermediaria"],
        "microrregiao": i["microrregiao"], "mesorregiao": i["mesorregiao"],
        "regic": {"codigo": base, "rotulo": REGIC_LABEL.get(base), "rank": REGIC_RANK.get(base),
                  "categoria": None if reg is None else str(reg["categoria_regic"]),
                  "arranjo": None if reg is None or pd.isna(reg["arranjo_populacional"]) else str(reg["arranjo_populacional"])},
        "ind": pub[c],
    }
    if not completo:
        r["pop14"] = num(pop14.get(c, 0))
        r["estTotal"] = num(est_total.get(c))
        return r
    p14 = float(pop14.get(c, 0) or 0)
    r.update({
        "popCenso": num(pop_censo.get(c)), "pop14": num(p14), "pop1424": num(pop1424.get(c)),
        "popSerie": {int(a): num(pop_est.at[c, a]) for a in anos_pe} if c in pop_est.index else {},
        "piramide": [{"faixa": (f"{int(f) * 5}-{int(f) * 5 + 4}" if f < 16 else "80+"),
                      "homens": num(piram.get((c, f, "Homens"), 0)), "mulheres": num(piram.get((c, f, "Mulheres"), 0))} for f in range(17)],
        "escolaridade": [{"nivel": str(n), "ordem": int(o), "pessoas": num(v)} for (cc, n, o), v in esc_g.items() if cc == c] if False else [],
        "indDemografico": {},
        "pib": None,
        "estabelecimentos": {"total": num(est_total.get(c)), "relacionados": num(est_rel.get(c, 0)),
                             "secoes": {s: num(est_sec.get((c, s), 0)) for s in SECOES}},
        "rais": {"ano": ano_rais, "total": num(rais_total.get(c)), "secoes": {s: num(rais_sec.get((c, s), 0)) for s in SECOES}},
        "ocupacoesPortfolio": {
            "vinculos": num(rais_cbo.get(c, 0)),
            "remuneracaoMediana": rem_mediana.get(c),
            "topRemuneracao": top_remuneracao(c),
            "top": [{"cbo": cbo, "titulo": cbo_nome.get(cbo.zfill(6), "Ocupação CBO " + cbo), "vinculos": n}
                    for (cbo, n) in sorted(((k[1], v) for k, v in acc_cbo.items() if k[0] == c), key=lambda x: -x[1])[:6]],
        },
        "caged": {"admissoes": num(cg_adm.get(c, 0)), "desligamentos": num(cg_des.get(c, 0)),
                  "saldo": num(cg_adm.get(c, 0) - cg_des.get(c, 0)), "de": int(caged_ini), "ate": int(caged_fim)},
        "concorrencia": {
            "matriculasTecnicas": num(tec_mat.get(c, 0)), "anoCenso": ano_censo,
            "cursosTop": [{"curso": str(k[1]), "matriculas": num(v)} for k, v in
                          sorted(((k, v) for k, v in tec_cursos.items() if k[0] == c), key=lambda x: -x[1])[:5]],
            "autorizacoesAprendizagem": int(apr.get(c, 0)),
        },
        "apls": apl_por.get(c, []),
        "atividadeRel": {"estabelecimentos": num(est_rel.get(c, 0)), "mei": int(mei_rel.get(c, 0)),
                         "cnaes": [{"cnae": str(k), "nome": cnae_nome.get(str(k).zfill(7), "CNAE " + str(k)), "estabelecimentos": int(v)}
                                   for k, v in (top_cnae.loc[c].sort_values(ascending=False).head(5).items() if c in top_cnae.index.get_level_values(0) else [])]},
        "turismo": turismo(c),
        "concorrentes": {"tecnicos": concorrentes_tecnicos(c), "aprendizagem": concorrentes_aprendizagem(c)},
        "oportunidade": oportunidade(c),
    })
    # escolaridade 18+
    sub = esc_g[esc_g.index.get_level_values(0) == c]
    r["escolaridade"] = [{"nivel": str(n), "ordem": int(o), "pessoas": num(v)} for (_, n, o), v in sub.items()]
    r["escolaridade"].sort(key=lambda x: x["ordem"])
    for e in r["escolaridade"]:  # rótulos fixos (a coluna de origem pode vir sem acentos)
        e["nivel"] = NIVEIS_ESCOLARIDADE.get(e["ordem"], e["nivel"])
    r["escolaridadeTecnico"] = {"proporcao": num(esc_tec.get(c), 4), "posto": num(esc_tec_posto.get(c), 2)}
    g = pa[pa.codigo_municipio_ibge == c]
    n014, n60 = g[g.idade_ordem <= 14]["populacao"].sum(), g[g.idade_ordem >= 60]["populacao"].sum()
    h, m_ = g[g.sexo == "Homens"]["populacao"].sum(), g[g.sexo == "Mulheres"]["populacao"].sum()
    ac = g.groupby("idade_ordem")["populacao"].sum().sort_index().cumsum()
    mediana = float(ac[ac >= ac.iloc[-1] / 2].index[0]) if len(ac) else None
    r["indDemografico"] = {"indice_envelhecimento": num(n60 / n014 * 100, 1) if n014 else None,
                           "razao_sexo": num(h / m_ * 100, 1) if m_ else None, "idade_mediana": mediana}
    if c in pib.index:
        p = pib.loc[c]
        r["pib"] = {"ano": ano_pib, "pibMil": num(p["pib_mil_reais"]), "perCapita": num(p["pib_per_capita_reais"]), "vab": None, "vabAno": None, "atividades": []}
        if c in vab_det.index:
            v = vab_det.loc[c]
            r["pib"].update({"vabAno": int(v["ano"]), "vab": {
                "agropecuaria": num(v["vab_agropecuaria_mil_reais"]), "industria": num(v["vab_industria_mil_reais"]),
                "servicos": num(v["vab_servicos_mil_reais"]), "administracaoPublica": num(v["vab_administracao_publica_mil_reais"])},
                "atividades": [str(x) for x in [v["atividade_maior_vab"], v["atividade_segundo_maior_vab"], v["atividade_terceiro_maior_vab"]] if pd.notna(x)]})
    return r


NIVEIS_ESCOLARIDADE = {1: "Sem instrução e fundamental incompleto", 2: "Fundamental completo e médio incompleto",
                       3: "Médio completo e superior incompleto", 4: "Superior completo"}

dados = {
    "geradoEm": date.today().isoformat(),
    "fontes": {
        "populacaoEstimada": {"anos": [int(a) for a in anos_pe], "ano": int(ano_pop)},
        "censo": {"ano": 2022}, "regic": {"ano": regic_ano}, "pib": {"ano": ano_pib}, "rais": {"ano": ano_rais, "minimoRemuneracoes": MIN_REMUNERACOES},
        "caged": {"de": int(caged_ini), "ate": int(caged_fim)}, "censoEscolar": {"ano": ano_censo},
        "aprendizagem": {"referencia": str(ref_ca.date())},
    },
    "cursos": {"nomes": [c["curso"] for c in PORTFOLIO], "campos": CAMPOS_CURSO},
    "sedes": [{**mun_registro(c, False), "nome": info[c]["municipio"]} for c in sedes],
    # todos os municípios de Minas: código, população de 14 anos ou mais e regiões do IBGE (residência dos alunos da rede sintética)
    "territorio": [[c, int(pop14.get(c, 0) or 0), info[c]["regiao_imediata"], info[c]["regiao_intermediaria"]] for c in sorted(cod7)],
    "municipios": [mun_registro(c, True) for c in sorted(cands, key=lambda x: info[x]["municipio"])],
}
OUT.write_text("/* GERADO por ferramentas/gerar_dados_mg.py — não editar à mão.\n"
               " * Dados públicos (IBGE, MTE, INEP, Receita Federal, SEDE-MG) de municípios de Minas Gerais. A ligação\n"
               " * entre cursos e códigos públicos é própria do portfólio da InovaPro (instituição fictícia). */\nwindow.MG = " +
               json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
# situação de cada código ligado, em Minas Gerais
est_mg = rec_cnae.groupby(level=1).sum().to_dict()
tec_mg = ct.groupby("CO_CURSO_EDUC_PROFISSIONAL")["QT_MAT_CURSO_TEC"].sum().to_dict()
sit = lambda n, coberto=True: "fora da extração" if not coberto else "com registros" if n else "sem registros"
(Path(__file__).resolve().parent / "cobertura_associacoes.json").write_text(json.dumps({
    "descricao": "Situação de cada código ligado aos cursos, em Minas Gerais. 'com registros': há dados. 'sem registros': a base cobre o código e o total é zero. 'fora da extração': a base usada não traz o código, portanto não há dado (não é zero). Cursos em semLigacao não têm código por decisão metodológica.",
    "cbo": {k: {"vinculosRAIS": cbo_vinculos.get(k, 0) if k in CBO_COBERTOS else None, "situacao": sit(cbo_vinculos.get(k, 0), k in CBO_COBERTOS)} for k in sorted(CBO_PORTFOLIO)},
    "cnae": {k: {"estabelecimentos": int(est_mg.get(k, 0)), "situacao": sit(est_mg.get(k, 0))} for k in sorted(CNAE_PORTFOLIO)},
    "inep": {str(k): {"matriculas": int(tec_mg.get(k, 0)), "situacao": sit(tec_mg.get(k, 0))} for k in sorted(INEP_PORTFOLIO)},
    "semLigacao": {q: [c["curso"] for c in PORTFOLIO if not c[q]] for q in ("cbo", "cnae", "inep")}}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("OK", OUT, OUT.stat().st_size // 1024, "KB;", len(sedes), "sedes;", len(cands), "candidatos")
print("candidatos:", ", ".join(info[c]["municipio"] for c in cands))
print("sedes:", ", ".join(info[c]["municipio"] for c in sedes))
