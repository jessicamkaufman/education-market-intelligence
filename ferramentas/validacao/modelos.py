"""Estatística da validação do PRISMA: ajuste, diagnósticos, erro fora da amostra e cobertura das faixas.

Definições usadas em todo o projeto
-----------------------------------
Previsão fora da amostra: cada sede ou unidade é prevista por um modelo ajustado sem ela (retira um caso por vez).
Erro percentual mediano:  mediana de |observado ÷ previsto − 1| × 100, com o valor PREVISTO no denominador, porque o app aplica a faixa
                          de erro sobre a previsão. Em matrículas, a previsão volta antes à escala original: exp(a + b·ln(pop14)).
R²:                       calculado na escala em que o modelo é ajustado: ln(matrículas) no modelo de matrículas; número de ambientes e
                          m² nos modelos físicos. Fora da amostra: 1 − Σ(y − previsto sem o caso)² ÷ Σ(y − média de y)².
"""
import math
import os
import sys

import numpy as np
from scipy import stats

sys.dont_write_bytecode = True
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, os.path.join(RAIZ, "ferramentas"))
import gerar_rede_sintetica as G  # noqa: E402

MG, PAR, CUR = G.ler()
PM = PAR["modelos"]
LIM = PM["limite_pop14_calibracao"]
SEDES = [s["nome"] for s in MG["sedes"]]
COD = [s["codigo"] for s in MG["sedes"]]
POP14 = np.array([s["pop14"] for s in MG["sedes"]], float)


def ajuste(x, y):
    """Mínimos quadrados com uma variável e seus diagnósticos."""
    X = np.c_[np.ones(len(x)), x]
    inv = np.linalg.inv(X.T @ X)
    b = inv @ X.T @ y
    e = y - X @ b
    n = len(x)
    s2 = e @ e / (n - 2)
    h = np.einsum("ij,jk,ik->i", X, inv, X)
    hc3 = inv @ (X.T * (e / (1 - h)) ** 2) @ X @ inv
    g = X @ np.linalg.lstsq(X, e ** 2, rcond=None)[0]
    bp = n * (1 - ((e ** 2 - g) ** 2).sum() / ((e ** 2 - (e ** 2).mean()) ** 2).sum())
    return {"b": b, "inv": inv, "e": e, "s": math.sqrt(s2), "h": h, "ep": np.sqrt(np.diag(inv) * s2), "hc3": np.sqrt(np.diag(hc3)),
            "r2": 1 - e @ e / ((y - y.mean()) ** 2).sum(), "bp": stats.chi2.sf(bp, 1), "shapiro": stats.shapiro(e).pvalue,
            "cook": e ** 2 * h / (2 * s2 * (1 - h) ** 2), "fora": y - e / (1 - h)}  # previsão sem o caso, pela alavancagem


def fora_por_reajuste(x, y):
    """A mesma previsão sem o caso, refazendo o ajuste (confere a fórmula da alavancagem)."""
    return np.array(G.sem_um(list(x), list(y)))


def dados(U):
    """Variáveis das três regressões de uma rede: (x, y, nomes)."""
    M = {}
    for u in U:
        M[u["codigo"]] = M.get(u["codigo"], 0) + u["M"]
    lm = np.log([u["M"] for u in U])
    nomes = [u["nome"] for u in U]
    return {"matriculas": (np.log(POP14), np.log([M[c] for c in COD]), SEDES),
            "ambientes": (lm, np.array([u["amb"] for u in U], float), nomes), "area": (lm, np.array([u["area"] for u in U]), nomes)}


def medidas(nome, x, y):
    f = ajuste(x, y)
    o, p = (np.exp(y), np.exp(f["fora"])) if nome == "matriculas" else (y, f["fora"])
    return f, {"r2": f["r2"], "r2_fora": 1 - ((y - f["fora"]) ** 2).sum() / ((y - y.mean()) ** 2).sum(),
               "erro_mediano_pct": 100 * np.median(np.abs(o / p - 1)), "erro_mediano_pct_sobre_observado": 100 * np.median(np.abs(p / o - 1))}


# ---------- cobertura das faixas: o caso testado não entra no modelo nem nos erros que definem a faixa ----------
def cobertura_matriculas(x, y):
    c = []
    for i in np.where(POP14 <= LIM)[0]:
        k = np.arange(len(x)) != i
        f = ajuste(x[k], y[k])
        r = list(np.exp(y[k] - f["fora"])[POP14[k] <= LIM])
        a, b = (G.harrell_davis(r, q) for q in PM["faixa_matriculas"])
        c.append(a <= math.exp(y[i] - f["b"] @ [1, x[i]]) <= b)
    return float(np.mean(c))


def cobertura_fisica(x, y, razao):
    """razao=True: faixa multiplicativa (área). razao=False: faixa somada (ambientes)."""
    c = []
    for i in range(len(x)):
        k = np.arange(len(x)) != i
        f = ajuste(x[k], y[k])
        p = f["b"] @ [1, x[i]]
        r, o = (y[k] / f["fora"], y[i] / p) if razao else (y[k] - f["fora"], y[i] - p)
        a, b = np.percentile(r, PM["faixa_composicao"])
        c.append(a <= o <= b)
    return float(np.mean(c))


def cobertura_horas(U, T, X):
    """Faixa composta de horas-turma e de carga horária (erro das matrículas × erro da cadeia de produção).

    A sede testada fica fora da regressão, das referências de turma e horas, da parcela prioritária e das duas faixas. Só entram sedes com
    uma unidade e até 200 mil habitantes de 14 anos ou mais. A oferta é a da própria unidade: o erro de escolher a oferta prioritária não
    é medido. Devolve, por sede: [observado ÷ previsto, limite inferior, limite superior] de horas-turma e de carga horária."""
    n, cel = len(U), X["celula"]
    cs = sorted(set(cel))
    K = {k: i for i, k in enumerate(cs + sorted({c.split("|")[0] for c in cs}) + sorted({c.split("|")[1] for c in cs}) + ["rede"])}
    A = np.zeros((n, len(K), 4))
    H = np.zeros((n, len(K), 40), int)  # quantas turmas de cada tamanho
    for t in T:
        c = cel[t[1]]
        for k in (c, *c.split("|"), "rede"):
            A[t[0], K[k]] += (t[3], 1, t[4], t[5])
            H[t[0], K[k], t[3]] += 1
    TA, TH = A.sum(0), H.sum(0)
    parc = np.array(G.parcela_prioritaria(T, X, n))
    oferta = []
    for u in range(n):
        seg = {}
        for i, c in enumerate(cs):
            if A[u, i, 1]:
                seg.setdefault(c.split("|")[0], []).append((A[u, i, 0], c))
        top = sorted(seg, key=lambda s: (-sum(a for a, _ in seg[s]), s))[:PM["segmentos_backtest"]]
        oferta.append([max(seg[s])[1] for s in top][:3])

    def previsao(fora, M, celulas):
        a, h = TA - A[fora].sum(0), TH - H[fora].sum(0)

        def o(k):
            i = K[k]
            q = int(a[i, 1])
            if not q:
                return None
            c = np.cumsum(h[i])
            return {"mat": a[i, 0], "turmas": q, "horasTurma": a[i, 2], "horasAluno": a[i, 3], "alunosTurma": (np.searchsorted(c, (q + 1) // 2) + np.searchsorted(c, q // 2 + 1)) / 2}
        g = {"celula": {}, "segmento": {}, "tipo": {}, "rede": {"rede": o("rede")}, "minimo": PM["minimo_turmas_referencia"]}
        for c in celulas:
            s, p = c.split("|")
            for nivel, k in (("celula", c), ("segmento", s), ("tipo", p)):
                if o(k):
                    g[nivel][k] = o(k)
        return np.array(G.producao(g, float(np.median(np.delete(parc, fora))), M, celulas)[1:], float)

    ob = A[:, K["rede"], 2:4]
    Mu = np.array([u["M"] for u in U])
    us = [[i for i, u in enumerate(U) if u["codigo"] == c] for c in COD]
    x, Y = np.log(POP14), np.array([Mu[k].sum() for k in us], float)
    y, saida = np.log(Y), []
    for i in range(len(COD)):
        if POP14[i] > LIM or len(us[i]) > 1:
            continue
        k, u = np.arange(len(COD)) != i, us[i][0]
        f = ajuste(x[k], y[k])
        r = list(np.exp(y[k] - f["fora"])[POP14[k] <= LIM])
        fm = [G.harrell_davis(r, q) for q in PM["faixa_composicao"]]
        Mh = max(1, int(np.exp(f["b"] @ [1, x[i]]) + .5))
        fp = np.percentile([ob[v] / previsao([u, v], int(Mu[v]), oferta[v]) for v in range(n) if v != u], PM["faixa_composicao"], axis=0)
        a = ob[u] / previsao([u], Mh, oferta[u])
        saida.append([[a[q], fp[0][q] * fm[0], fp[1][q] * fm[1]] for q in (0, 1)])
    return saida
