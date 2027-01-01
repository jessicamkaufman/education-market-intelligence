"""Gera a rede sintética da InovaPro (empresa fictícia) e ajusta os modelos usados pelo PRISMA.

Uso:  python ferramentas/gerar_rede_sintetica.py [--semente N] [--saida arquivo.js]

Só usa a biblioteca padrão do Python e arquivos deste repositório:
  js/dados-mg.js                          população de 14 anos ou mais, regiões do IBGE e estabelecimentos das sedes (dados públicos)
  ferramentas/associacoes_portfolio.json  cursos, segmentos e tipos
  ferramentas/parametros_rede.json        todas as regras e a semente
Sequência: município -> unidade -> estrutura física -> turmas -> matrículas -> horas -> resultados -> residência -> perfil -> modelos.
Fluxos (matrículas, turmas, horas) valem por ano; estoques (ambientes, áreas) são o que existe na unidade.
A mesma semente gera sempre o mesmo arquivo. A rede não é ajustada para produzir nenhum resultado no aplicativo."""
import argparse, bisect, json, math, os, random, statistics as st
from collections import defaultdict
from datetime import date, timedelta

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALA = "Sala convencional"
med = st.median


def ler():
    t = open(os.path.join(RAIZ, "js", "dados-mg.js"), encoding="utf-8").read()
    mg = json.loads(t[t.index("window.MG") + 12:].rstrip().rstrip(";"))
    par = json.load(open(os.path.join(RAIZ, "ferramentas", "parametros_rede.json"), encoding="utf-8"))
    cur = json.load(open(os.path.join(RAIZ, "ferramentas", "associacoes_portfolio.json"), encoding="utf-8"))["cursos"]
    return mg, par, cur


# ---------- estatística ----------
def quantil(v, p):
    """Percentil linear (tipo 7), igual ao usado no aplicativo."""
    s = sorted(v); k = (len(s) - 1) * p / 100; f = int(k); c = min(f + 1, len(s) - 1)
    return s[f] + (s[c] - s[f]) * (k - f)


def _beta_inc(a, b, x):
    """Beta incompleta regularizada (fração contínua de Lentz)."""
    if x <= 0 or x >= 1: return 0.0 if x <= 0 else 1.0
    if x > (a + 1) / (a + b + 2): return 1 - _beta_inc(b, a, 1 - x)
    f = c = 1.0; d = 0.0
    for i in range(0, 400):
        m = i // 2
        n = 1.0 if i == 0 else (m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)) if i % 2 == 0 else -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)))
        d = 1 + n * d; d = 1 / (d if abs(d) > 1e-30 else 1e-30)
        c = 1 + n / c; c = c if abs(c) > 1e-30 else 1e-30
        f *= c * d
        if abs(1 - c * d) < 1e-13: break
    return math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x)) / a * (f - 1)


def harrell_davis(v, p):
    """Quantil de Harrell-Davis: média ponderada de todas as observações, mais estável em amostras pequenas."""
    s = sorted(v); n = len(s); a, b = (n + 1) * p / 100, (n + 1) * (1 - p / 100)
    F = [_beta_inc(a, b, i / n) for i in range(n + 1)]
    return sum((F[i + 1] - F[i]) * s[i] for i in range(n))


def mqo(x, y):
    """Mínimos quadrados com uma variável: intercepto, inclinação e R²."""
    mx, my = st.fmean(x), st.fmean(y); sxx = sum((a - mx) ** 2 for a in x)
    b = sum((a - mx) * (c - my) for a, c in zip(x, y)) / sxx; a0 = my - b * mx
    sqt = sum((c - my) ** 2 for c in y)
    return a0, b, 1 - sum((c - a0 - b * a) ** 2 for a, c in zip(x, y)) / sqt


def sem_um(x, y):
    """Previsão de cada ponto com o modelo reajustado sem ele."""
    out = []
    for i in range(len(x)):
        a, b, _ = mqo(x[:i] + x[i + 1:], y[:i] + y[i + 1:]); out.append(a + b * x[i])
    return out


def maiores_restos(total, pesos):
    s = sum(pesos) or 1; cotas = [total * p / s for p in pesos]; q = [int(c) for c in cotas]
    for i in sorted(range(len(q)), key=lambda i: (-(cotas[i] - q[i]), i))[:total - sum(q)]: q[i] += 1
    return q


# ---------- geração ----------
def dirichlet(r, alfas):
    g = [r.gammavariate(a, 1) if a > 0 else 0 for a in alfas]; s = sum(g)
    return [x / s for x in g] if s else alfas


def sorteia(r, pesos_acum):
    u = r.random() * pesos_acum[-1]; lo, hi = 0, len(pesos_acum) - 1
    while lo < hi:
        m = (lo + hi) // 2
        if pesos_acum[m] > u: hi = m
        else: lo = m + 1
    return lo


def expit(z): return 1 / (1 + math.exp(-z))
def logit(p): return math.log(p / (1 - p))


def volume_anual(par):
    """Turmas por curso e por ano implícitas no Catálogo: total de turmas ÷ soma dos anos desde o lançamento de cada curso."""
    c = par["catalogo"]; ini = date.fromisoformat(c["primeiro_lancamento"]); ref = date.fromisoformat(c["data_referencia"])
    anos = sum((ref - ini - timedelta(days=i * c["passo_lancamento_dias"] % c["modulo_lancamento_dias"])).days / 365.25 for i in range(c["cursos"]))
    return c["turmas"] / anos * c.get("fator_janela", 1), c["matriculas"] / c["turmas"]


def gerar(mg, par, cur, semente):
    G = lambda *k: random.Random("|".join([str(semente)] + [str(x) for x in k]))
    cat, pm, po, pt, pr, pf = par["catalogo"], par["matriculas"], par["oferta"], par["turmas"], par["resultados"], par["fisico"]
    nomes = [c["curso"] for c in cur]; cel = [c["segmento"] + "|" + c["tipo"] for c in cur]; celulas = sorted(set(cel)); espaco = [par["cursos"][n][1] for n in nomes]; carga = [par["cursos"][n][0] for n in nomes]
    turmas_curso, alunos_medio = volume_anual(par); alvo = turmas_curso * len(cur) * alunos_medio
    # 1. matrículas-alvo por município-sede
    sedes = mg["sedes"]; dens = [math.log(s["estTotal"] / s["pop14"]) for s in sedes]; md, sd = st.fmean(dens), st.pstdev(dens)
    gl = pm["graus_liberdade_erro"]; esc = pm["desvio_erro"] / math.sqrt(gl / (gl - 2)); lin = []
    for s, d in zip(sedes, dens):
        r = G("municipio", s["codigo"]); t5 = r.gauss(0, 1) / math.sqrt(r.gammavariate(gl / 2, 2) / gl)
        lin.append(math.exp(pm["elasticidade_pop14"] * math.log(s["pop14"]) + pm["efeito_estabelecimentos"] * (d - md) / sd + esc * t5))
    k = alvo / sum(lin); unidades = []
    for s, v in zip(sedes, lin):
        a = cat["area_construida"][s["nome"]]
        if isinstance(a, dict):
            p = dirichlet(G("divisao", s["codigo"]), [pm["concentracao_divisao_unidades"] * x / sum(a.values()) for x in a.values()])
            unidades += [{"nome": f"{s['nome']} {q}", "codigo": s["codigo"], "alvo": k * v * y, "construida": m2} for (q, m2), y in zip(a.items(), p)]
        else: unidades.append({"nome": s["nome"], "codigo": s["codigo"], "alvo": k * v, "construida": a})
    # médias físicas da rede no Catálogo
    m2amb = st.fmean(cat["capacidade_ambiente"]) * st.fmean(cat["m2_por_lugar"]); ped = cat["ambientes"] * cat["tipos_pedagogicos"] / cat["tipos_de_ambiente"]
    razao = sum(u["construida"] for u in unidades) / (ped * m2amb)
    ef_curso = [G("curso", n).gauss(0, pr["desvio_curso"]) for n in nomes]
    evad = 1 / (cat["aprovadas_por_evadida"] + 1); ocup = alunos_medio / st.fmean(cat["vagas_por_turma"])
    T = []
    for iu, u in enumerate(unidades):
        # 2. estrutura física (estoque), a partir da área construída do Catálogo
        r = G("fisico", u["nome"]); u["area"] = u["construida"] / (razao * math.exp(r.gauss(0, pf["desvio_razao_construida"])))
        u["amb"] = max(2, round(u["area"] / (m2amb * math.exp(r.gauss(0, pf["desvio_area_media"])))))
        # 3. oferta: só cursos cujo ambiente existe na unidade; ao menos metade dos ambientes são salas convencionais
        r = G("oferta", u["nome"]); esp = sorted(set(espaco) - {SALA}); peso = {e: espaco.count(e) for e in esp}; tem = []
        for _ in range(min(len(esp), max(1, u["amb"] // 2))):
            liv = [e for e in esp if e not in tem]; ac, s = [], 0
            for e in liv: s += peso[e]; ac.append(s)
            tem.append(liv[sorteia(r, ac)])
        pc = dict(zip(celulas, dirichlet(r, [po["concentracao_celulas"] * cel.count(c) / len(cel) for c in celulas]))); w = [0.0] * len(cur)
        for c in celulas:
            ix = [i for i in range(len(cur)) if cel[i] == c]
            for i, q in zip(ix, dirichlet(r, [po["concentracao_cursos"]] * len(ix))): w[i] = pc[c] * q if espaco[i] == SALA or espaco[i] in tem else 0.0
        ac, s = [], 0.0
        for x in w: s += x; ac.append(s)
        # 4. ambientes por tipo: um de cada especializado e o restante conforme as horas esperadas
        horas = {e: sum(w[i] * carga[i] * pf["horas_no_ambiente_especializado"] for i in range(len(cur)) if espaco[i] == e) for e in tem}
        horas[SALA] = sum(w[i] * carga[i] for i in range(len(cur))) - sum(horas.values()); tipos = [SALA] + tem
        q = maiores_restos(u["amb"] - len(tipos), [horas[e] for e in tipos]) if u["amb"] >= len(tipos) else [0] * len(tipos)
        u["tipos"] = {e: 1 + n for e, n in zip(tipos, q)}; uso = defaultdict(float); u["recusadas"] = 0
        # 5. turmas até alcançar as matrículas-alvo ou o limite de horas dos ambientes
        r = G("turmas", u["nome"]); zu = r.gauss(0, pt["desvio_ocupacao_unidade"]); ru = G("resultado", u["nome"]); eu = ru.gauss(0, pr["desvio_unidade"]); tot, falhas = 0, 0
        while tot < u["alvo"] and falhas < 200:
            i = sorteia(r, ac); e, h = espaco[i], carga[i]; he = 0 if e == SALA else h * pf["horas_no_ambiente_especializado"]
            if uso[SALA] + h - he > pf["horas_uso_ano"] * u["tipos"][SALA] or (he and uso[e] + he > pf["horas_uso_ano"] * u["tipos"][e]): falhas += 1; u["recusadas"] += 1; continue
            falhas = 0; vagas = r.choice(cat["vagas_por_turma"]); po_ = expit(logit(ocup) + zu + r.gauss(0, pt["desvio_ocupacao_turma"])); n = sum(r.random() < po_ for _ in range(vagas))
            if not n: continue
            uso[SALA] += h - he
            if he: uso[e] += he
            # 6. resultados: cada matrícula termina em um só (aprovada, reprovada ou evadida)
            pe = (1 - pr["reprovacao"]) * expit(logit(evad) + eu + ef_curso[i] + ru.gauss(0, pr["desvio_turma"]) + pr["efeito_duracao"] * math.log(h / pr["carga_horaria_referencia"]))
            ev = rp = 0; ha = 0.0
            for _ in range(n):
                x = ru.random()
                if x < pe: ev += 1; ha += h * ru.uniform(*cat["frequencia_evadido"])
                else:
                    ha += h
                    if x < pe + pr["reprovacao"]: rp += 1
            T.append((iu, i, vagas, n, h, ha, n - ev - rp, rp, ev)); tot += n
        u["M"] = tot; u["uso"] = sum(uso.values()) / (pf["horas_uso_ano"] * u["amb"]); u["limitada"] = tot < u["alvo"]
    return unidades, T, {"nomes": nomes, "celula": cel, "eixo": [c["eixo"] for c in cur], "razao": razao, "alvo": alvo}


def residencia(mg, par, unidades, T, X, semente):
    """Município de residência de cada matrícula e, a partir dele, a demanda revelada de cada município.
    A chance de um município é proporcional à sua população de 14 anos ou mais, com peso menor quanto mais distante na divisão regional do IBGE.
    Cada matrícula é contada uma só vez, na unidade em que ocorre: a demanda é parte da produção da rede e nunca pode superá-la."""
    p = par["residencia"]; terr = {c: (n, im, it) for c, n, im, it in mg["territorio"]}; curso, cel, eixo = X["nomes"], X["celula"], X["eixo"]; D = {}; local = 0
    cands = {}
    for iu, u in enumerate(unidades):
        _, im, it = terr[u["codigo"]]; cs, ac, s = [], [], 0.0
        for c, (n, i2, t2) in terr.items():
            w = p["mesmo_municipio"] if c == u["codigo"] else p["mesma_regiao_imediata"] if i2 == im else p["mesma_regiao_intermediaria"] if t2 == it else p["outras_regioes"]
            if n and w: s += n * w; cs.append(c); ac.append(s)
        cands[iu] = (cs, ac, random.Random(f"{semente}|residencia|{u['nome']}"), {})
    for iu, i, _, n, h, ha, ap, rp, ev in T:
        cs, ac, r, pessoas = cands[iu]; u = unidades[iu]
        for k in range(n):
            c = cs[bisect.bisect_right(ac, r.random() * ac[-1])]
            if c == u["codigo"]: local += 1; continue
            v = pessoas.setdefault(c, [0])               # a mesma pessoa pode fazer mais de um curso no ano, na mesma unidade
            if v[0] and r.random() < p["chance_nova_matricula_do_mesmo_aluno"]: pid = r.randrange(v[0])
            else: pid = v[0]; v[0] += 1
            o = D.setdefault(c, {"mat": 0, "res": [0, 0, 0], "pessoas": set(), "unidades": defaultdict(set), "eixo": defaultdict(set), "segmento": defaultdict(set), "tipo": defaultdict(set), "curso": defaultdict(set), "matCurso": defaultdict(int)})
            q = (iu, pid); sg, tp = cel[i].split("|"); o["mat"] += 1; o["res"][0 if k < ap else 1 if k < ap + rp else 2] += 1; o["pessoas"].add(q); o["matCurso"][curso[i]] += 1
            for nivel, chave in (("unidades", u["nome"]), ("eixo", eixo[i]), ("segmento", sg), ("tipo", tp), ("curso", curso[i])): o[nivel][chave].add(q)
    sedes = {u["codigo"] for u in unidades}; dem = {}
    for c in [m["codigo"] for m in mg["municipios"]]:
        o = D.get(c)
        dem[c] = {"residentes": len(o["pessoas"]) if o else 0, "matriculas": o["mat"] if o else 0, "taxa": round((len(o["pessoas"]) if o else 0) / terr[c][0], 6), "resultados": o["res"] if o else [0, 0, 0], "matCurso": dict(sorted(o["matCurso"].items())) if o else {},
                  **{k: {a: len(b) for a, b in sorted(o[k].items())} if o else {} for k in ("unidades", "eixo", "segmento", "tipo", "curso")}}
    fora = {c: len(o["pessoas"]) for c, o in D.items()}
    return {"municipios": dem, "taxasNaoSede": sorted(round(v / terr[c][0], 6) for c, v in fora.items() if c not in sedes),
            "resumo": {"matriculas": sum(t[3] for t in T), "noMunicipioDaUnidade": local, "emOutroMunicipio": sum(o["mat"] for o in D.values()), "residentesEmOutroMunicipio": sum(fora.values()), "municipiosComDemanda": len(fora)}}


def perfis(par, demanda, semente):
    """Perfil dos residentes atendidos: sorteia as características de cada pessoa e guarda contagens, que somam o número de residentes.
    Usa sorteios próprios por município; por isso não altera matrículas, resultados nem demanda."""
    p = par["perfil"]; idades = list(p["idade"])
    for c, o in demanda["municipios"].items():
        r = random.Random(f"{semente}|perfil|{c}"); q = {"sexo": [0] * len(p["sexo"]), "idade": [0] * len(idades), "escolaridade": [0] * 4, "ocupacao": [0] * 4}
        esc = lambda pesos: sorteia(r, [sum(pesos[:i + 1]) for i in range(len(pesos))])
        for _ in range(o["residentes"]):
            q["sexo"][esc(list(p["sexo"].values()))] += 1; i = esc(list(p["idade"].values())); q["idade"][i] += 1
            for k in ("escolaridade", "ocupacao"): q[k][esc(p[k][idades[i]])] += 1
        o["perfil"] = q
    demanda["rotulosPerfil"] = {"sexo": list(p["sexo"]), "idade": idades, "escolaridade": p["escolaridade"]["niveis"], "ocupacao": p["ocupacao"]["niveis"]}
    return demanda


# ---------- referências da rede ----------
def soma_por(T, chave):
    d = defaultdict(lambda: [0, 0, 0, 0.0, 0, 0, 0, []])   # matrículas, turmas, horas-turma, horas-aluno, aprovadas, reprovadas, evadidas, alunos por turma
    for t in T:
        o = d[chave(t)]; o[0] += t[3]; o[1] += 1; o[2] += t[4]; o[3] += t[5]; o[4] += t[6]; o[5] += t[7]; o[6] += t[8]; o[7].append(t[3])
    return d


def referencias(T, X, minimo):
    """Alunos por turma (mediana), horas por turma e horas por matrícula (razão de somas) por combinação, segmento, tipo e rede."""
    cel = X["celula"]; g = {}
    for nome, ch in (("celula", lambda t: cel[t[1]]), ("segmento", lambda t: cel[t[1]].split("|")[0]), ("tipo", lambda t: cel[t[1]].split("|")[1]), ("rede", lambda t: "rede")):
        g[nome] = {k: {"mat": o[0], "turmas": o[1], "horasTurma": o[2], "horasAluno": o[3], "alunosTurma": med(o[7])} for k, o in soma_por(T, ch).items()}
    g["minimo"] = minimo
    return g


def referencia(g, k):
    s, t = k.split("|")
    for nivel, c in (("celula", k), ("segmento", s), ("tipo", t)):
        o = g[nivel].get(c)
        if o and o["turmas"] >= g["minimo"]: return o
    return g["rede"]["rede"]


def producao(g, prioritaria, M, celulas):
    """Cadeia de produção: matrículas -> combinações prioritárias e bloco complementar -> turmas -> horas."""
    P = min(M, math.floor(M * prioritaria + .5)) if celulas else 0
    ms = maiores_restos(P, [g["celula"].get(c, {}).get("mat", 0) or g["segmento"].get(c.split("|")[0], {}).get("mat", 0) for c in celulas]) if celulas else []
    blocos = [(m, referencia(g, c)) for c, m in zip(celulas, ms)]
    r = g["rede"]["rede"]; fora = {k: r[k] - sum(g["celula"].get(c, {}).get(k, 0) for c in celulas) for k in ("mat", "turmas", "horasTurma", "horasAluno")}
    fora["alunosTurma"] = fora["mat"] / fora["turmas"]; blocos.append((M - P, fora))
    cotas = [m / o["alunosTurma"] for m, o in blocos]; tt = max(1, math.floor(sum(cotas) + .5)); ts = maiores_restos(tt, cotas)
    return tt, sum(n * o["horasTurma"] / o["turmas"] for n, (_, o) in zip(ts, blocos)), sum(m * o["horasAluno"] / o["mat"] for m, o in blocos)


def parcela_prioritaria(T, X, n):
    v = []
    for u in range(n):
        d = sorted((o[0] for o in soma_por([t for t in T if t[0] == u], lambda t: X["celula"][t[1]]).values()), reverse=True)
        v.append(sum(d[:3]) / sum(d))
    return v


def execucao(T, X, minimo):
    """Mediana, entre as unidades, da taxa de cada categoria; exige ao menos `minimo` unidades."""
    niv = {"eixo": lambda t: X["eixo"][t[1]], "segmento": lambda t: X["celula"][t[1]].split("|")[0], "tipo": lambda t: X["celula"][t[1]].split("|")[1], "curso": lambda t: X["nomes"][t[1]]}; out = {}
    for n, ch in niv.items():
        d = defaultdict(list)
        for (u, k), o in soma_por(T, lambda t: (t[0], ch(t))).items(): d[k].append((o[4] / o[0] * 100, o[6] / o[0] * 100))
        out[n] = {k: [med(a for a, _ in v), med(e for _, e in v)] for k, v in d.items() if len(v) >= minimo}
    return out


def ajustar(mg, par, U, T, X):
    p = par["modelos"]; n = len(U); pop = {s["codigo"]: s["pop14"] for s in mg["sedes"]}; Mm = defaultdict(int)
    for u in U: Mm[u["codigo"]] += u["M"]
    cods = [s["codigo"] for s in mg["sedes"]]; x = [math.log(pop[c]) for c in cods]; y = [math.log(Mm[c]) for c in cods]; a, b, r2 = mqo(x, y); lo = sem_um(x, y)
    raz = [math.exp(yy - q) for yy, q in zip(y, lo)]; usa = [i for i, c in enumerate(cods) if pop[c] <= p["limite_pop14_calibracao"]]; raz_c = [raz[i] for i in usa]
    mat = {"a": a, "b": b, "r2": r2, "n": len(x), "faixa": [harrell_davis(raz_c, q) for q in p["faixa_matriculas"]], "faixaComposicao": [harrell_davis(raz_c, q) for q in p["faixa_composicao"]],
           "calibracao": len(usa), "limiteCalibracao": p["limite_pop14_calibracao"], "dominio": [min(pop.values()), max(pop.values())]}
    lm = [math.log(u["M"]) for u in U]; amb = [u["amb"] for u in U]; area = [u["area"] for u in U]
    a1, b1, r1 = mqo(lm, amb); a2, b2, r2b = mqo(lm, area); q = p["faixa_composicao"]
    ra = [o - e for o, e in zip(amb, sem_um(lm, amb))]; rb = [o / e for o, e in zip(area, sem_um(lm, area)) if e > 0]; rc = [quantil([u["construida"] / u["area"] for u in U], k) for k in p["razao_construida_percentis"]]
    fis = {"amb": [a1, b1], "ambR2": r1, "ambResiduo": [quantil(ra, k) for k in q], "area": [a2, b2], "areaR2": r2b, "areaRazao": [quantil(rb, k) for k in q], "razaoConstruida": rc, "dominio": [min(u["M"] for u in U), max(u["M"] for u in U)]}
    # retrospecto: cada unidade é estimada só com as demais, a partir da sua própria oferta histórica
    par_ = parcela_prioritaria(T, X, n); rh, ri = [], []
    for u in range(n):
        g = referencias([t for t in T if t[0] != u], X, p["minimo_turmas_referencia"]); meus = [t for t in T if t[0] == u]
        seg = soma_por(meus, lambda t: X["celula"][t[1]].split("|")[0]); cs = soma_por(meus, lambda t: X["celula"][t[1]])
        cel = [max((c for c in cs if c.split("|")[0] == s), key=lambda c: (cs[c][0], c)) for s in sorted(seg, key=lambda s: (-seg[s][0], s))[:p["segmentos_backtest"]]][:3]
        _, h, ci = producao(g, med(par_[:u] + par_[u + 1:]), U[u]["M"], cel); rh.append(sum(t[4] for t in meus) / h); ri.append(sum(t[5] for t in meus) / ci)
    prod = {"prioritaria": med(par_), "horasTurma": [quantil(rh, k) for k in q], "horasAluno": [quantil(ri, k) for k in q]}
    return mat, fis, prod, {"razao_matriculas": raz, "calibracao": usa, "parcelas": par_, "razao_horas": rh, "razao_ch": ri, "residuo_amb": ra, "razao_area": rb}


def montar(mg, par, cur, semente):
    U, T, X = gerar(mg, par, cur, semente); p = par["modelos"]; mat, fis, prod, D = ajustar(mg, par, U, T, X); g = referencias(T, X, p["minimo_turmas_referencia"]); R = soma_por(T, lambda t: 0)[0]
    uni = []
    for i, u in enumerate(U):
        o = soma_por([t for t in T if t[0] == i], lambda t: 0)[0]; c = soma_por([t for t in T if t[0] == i], lambda t: X["celula"][t[1]])
        uni.append({"nome": u["nome"], "codigo": u["codigo"], "matriculas": o[0], "turmas": o[1], "horasTurma": o[2], "horasAluno": round(o[3], 1), "aprovadas": o[4], "reprovadas": o[5], "evadidas": o[6],
                    "ambientes": u["amb"], "areaPedagogica": round(u["area"], 1), "areaConstruida": u["construida"], "oferta": {k: v[0] for k, v in sorted(c.items())}})
    cc = soma_por(T, lambda t: X["nomes"][t[1]])
    rede = {"semente": semente, "unidades": uni, "cursos": {n: cc[n][0] if n in cc else 0 for n in X["nomes"]}, "execucao": execucao(T, X, p["minimo_unidades_execucao"]), "referencias": g,
            "demanda": perfis(par, residencia(mg, par, U, T, X, semente), semente), "resultado": [R[4] / R[0] * 100, R[5] / R[0] * 100, R[6] / R[0] * 100], "modelos": {"matriculas": mat, "fisico": fis, "producao": prod}}
    return rede, U, T, X, D


def arred(o):
    if isinstance(o, float): return float(f"{o:.10g}")
    if isinstance(o, dict): return {k: arred(v) for k, v in o.items()}
    return [arred(v) for v in o] if isinstance(o, (list, tuple)) else o


def texto(rede):
    return ("/* Rede InovaPro sintética (empresa fictícia). Arquivo gerado por ferramentas/gerar_rede_sintetica.py; não editar à mão. */\nwindow.REDE = "
            + json.dumps(arred(rede), ensure_ascii=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--semente", type=int); ap.add_argument("--saida", default=os.path.join(RAIZ, "js", "rede-inovapro.js")); a = ap.parse_args()
    mg, par, cur = ler(); rede, U, T, X, D = montar(mg, par, cur, a.semente or par["semente"])
    open(a.saida, "w", encoding="utf-8", newline="\n").write(texto(rede))
    print(f"{len(U)} unidades, {len(T)} turmas, {sum(u['M'] for u in U)} matrículas/ano, {sum(u['amb'] for u in U)} ambientes pedagógicos, {sum(u['limitada'] for u in U)} unidades no limite de horas")
