"""Diagnósticos das três regressões na rede publicada. Escreve docs/validacao/diagnosticos.json.

Uso:  python ferramentas/validacao/validar_modelos.py        (requer numpy e scipy)
"""
import json
import math
import os

import numpy as np

import modelos as V
from scipy import stats

U, T, X = V.G.gerar(V.MG, V.PAR, V.CUR, V.PAR["semente"])
D, saida = V.dados(U), {"semente": V.PAR["semente"], "modelos": {}}
for nome, (x, y, rot) in D.items():
    f, m = V.medidas(nome, x, y)
    n, t = len(x), stats.t.ppf(.975, len(x) - 2)
    dif = float(np.abs(f["fora"] - V.fora_por_reajuste(x, y)).max())
    assert dif < 1e-6 * max(1, np.abs(y).max()), "as duas contas fora da amostra divergem"
    fica = f["cook"] <= 4 / n
    sem = V.ajuste(x[fica], y[fica])
    saida["modelos"][nome] = {
        "n": n, "a": f["b"][0], "b": f["b"][1], "erro_padrao_b": f["ep"][1], "erro_padrao_hc3_b": f["hc3"][1], "ic95_b": [f["b"][1] - t * f["ep"][1], f["b"][1] + t * f["ep"][1]], **m,
        "erro_residual": f["s"], "breusch_pagan_p": f["bp"], "shapiro_p": f["shapiro"], "influentes_cook_maior_4_n": [rot[i] for i in np.argsort(-f["cook"]) if not fica[i]],
        "b_sem_influentes": sem["b"][1], "r2_sem_influentes": sem["r2"],
        "casos": [{"nome": r, "x": a, "y": b, "ajustado": b - e, "previsto_sem_o_caso": p, "alavancagem": h, "cook": c} for r, a, b, e, p, h, c in zip(rot, x, y, f["e"], f["fora"], f["h"], f["cook"])]}
x, y, _ = D["matriculas"]
f, ex = V.ajuste(x, y), []
for nome in ("Sete Lagoas", "Ribeirão das Neves"):   # dentro da amplitude de população das sedes
    v = np.array([1, math.log(next(m["pop14"] for m in V.MG["municipios"] if m["nome"] == nome))])
    p, h = v @ f["b"], v @ f["inv"] @ v
    for conf in (.7, .95):
        t = stats.t.ppf((1 + conf) / 2, len(x) - 2)
        ex.append({"municipio": nome, "nivel": conf, "estimativa": round(math.exp(p)), "confianca": [round(math.exp(p + s * t * f["s"] * math.sqrt(h))) for s in (-1, 1)],
                   "predicao": [round(math.exp(p + s * t * f["s"] * math.sqrt(1 + h))) for s in (-1, 1)]})
saida["intervalos"] = ex
saida["cobertura_rede_publicada"] = {"matriculas": V.cobertura_matriculas(x, y), "ambientes": V.cobertura_fisica(*D["ambientes"][:2], False), "area": V.cobertura_fisica(*D["area"][:2], True)}
os.makedirs(os.path.join(V.RAIZ, "docs", "validacao"), exist_ok=True)
with open(os.path.join(V.RAIZ, "docs", "validacao", "diagnosticos.json"), "w", encoding="utf-8", newline="\n") as arq:
    arq.write(json.dumps(V.G.arred(json.loads(json.dumps(saida, default=float))), ensure_ascii=False, indent=1) + "\n")
for k, m in saida["modelos"].items():
    print(f"{k}: n={m['n']} R²={m['r2']:.3f} fora={m['r2_fora']:.3f} erro mediano={m['erro_mediano_pct']:.1f}% BP p={m['breusch_pagan_p']:.2f} Shapiro p={m['shapiro_p']:.3f}")
