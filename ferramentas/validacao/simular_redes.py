"""Sensibilidade: sorteia outras redes com as mesmas regras e refaz todo o estudo dos 48 municípios em cada uma.

Uso:  python ferramentas/validacao/simular_redes.py [--n 500] [--processos 4] [--navegador caminho]
Requer numpy, scipy e um navegador (Edge, Chrome ou Chromium). Escreve docs/validacao/simulacoes.json.

Sementes: a publicada é S; as sorteadas são S+1, S+2, ..., S+n. Nenhuma é descartada nem escolhida pelo resultado.
Depois, as premissas da rede mudam uma a uma, com a semente publicada.
Mede o efeito do sorteio e das premissas. Não é validação preditiva do mercado real.
"""
import argparse
import collections
import copy
import json
import os
import time
from concurrent.futures import ProcessPoolExecutor

for v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(v, "1")
import numpy as np  # noqa: E402

import modelos as V  # noqa: E402
from navegador import Navegador  # noqa: E402

PREPARA = """window.FONTE=await (await fetch('js/metodologia.js')).text()+';'+await (await fetch('js/analises.js')).text();
window.AVALIA=function(rede){window.REDE=rede;(0,eval)(FONTE);const A=PRISMA.analises,t=x=>x.indisponivel?null:[x.top[0].nome,x.top[0].faixa];
return MG.municipios.map(m=>{const o=A.oportunidades(m,'segmento'),i=A.infraestrutura(m,o),s=A.similaridade(m,o,i),c=A.combinacoes(m).slice(0,3),v=PRISMA.metodologia.avaliar(m);
return {v:v.global,classe:v.classe&&v.classe.id,M:i.dim.M,fisico:i.dim.confiavel,seg:c.map(x=>x.segmento),tipo:c.map(x=>x.tipo),curso:c.map(x=>x.cursos.length?x.cursos[0].nome:null),ter:t(s.territorial),op:t(s.operacao),of:t(s.oferta),fi:t(s.fisica)}})};return 1"""
VARIACOES = [("População: elasticidade 0,60 (publicada: 0,75)", lambda p: p["matriculas"].update(elasticidade_pop14=.6)), ("População: elasticidade 0,90", lambda p: p["matriculas"].update(elasticidade_pop14=.9)),
             ("Erro das matrículas: desvio 0,25 (publicado: 0,35)", lambda p: p["matriculas"].update(desvio_erro=.25)), ("Erro das matrículas: desvio 0,50", lambda p: p["matriculas"].update(desvio_erro=.5)),
             ("Volume anual 19% menor", lambda p: p["catalogo"].update(fator_janela=.81)), ("Volume anual 60% maior", lambda p: p["catalogo"].update(fator_janela=1.6)),
             ("Residência mais concentrada na cidade da unidade", lambda p: p["residencia"].update(mesma_regiao_imediata=.05, mesma_regiao_intermediaria=.0025)),
             ("Residência menos concentrada", lambda p: p["residencia"].update(mesma_regiao_imediata=.2, mesma_regiao_intermediaria=.04)),
             ("Nenhum aluno com mais de um curso", lambda p: p["residencia"].update(chance_nova_matricula_do_mesmo_aluno=0)), ("Dobro da chance de mais de um curso", lambda p: p["residencia"].update(chance_nova_matricula_do_mesmo_aluno=.4))]


def parte(tarefas, programa):
    nav, saida = Navegador(V.RAIZ, programa), []
    nav.js(PREPARA)
    for tipo, k in tarefas:
        par = copy.deepcopy(V.PAR)
        if tipo == "premissa":
            VARIACOES[k][1](par)
        semente = V.PAR["semente"] + (k if tipo == "sorteio" else 0)
        rede, U, T, X, _ = V.G.montar(V.MG, par, V.CUR, semente)
        D = V.dados(U)
        r = {"tipo": tipo, "k": k, "app": nav.js("return AVALIA(" + json.dumps(V.G.arred(rede)) + ")"), "total": sum(u["M"] for u in U), "limite": sum(u["limitada"] for u in U),
             "medidas": {n: V.medidas(n, *D[n][:2])[1] for n in D}, "b": rede["modelos"]["matriculas"]["b"]}
        if tipo != "premissa":
            r["cob"] = [V.cobertura_matriculas(*D["matriculas"][:2]), V.cobertura_fisica(*D["ambientes"][:2], False), V.cobertura_fisica(*D["area"][:2], True)]
            r["horas"] = V.cobertura_horas(U, T, X)
        saida.append(r)
    nav.fechar()
    return saida


um = lambda k: lambda x: x[k] and x[k][0]  # noqa: E731
faixa = lambda k: lambda x: x[k] and x[k][1]  # noqa: E731
MEDE = {"classe de viabilidade": lambda x: x["classe"], "primeiro segmento": lambda x: (x["seg"] or [None])[0], "os mesmos três segmentos": lambda x: sorted(x["seg"]),
        "tipo de curso do primeiro segmento": lambda x: (x["tipo"] or [None])[0], "primeiro curso do primeiro segmento": lambda x: (x["curso"] or [None])[0],
        "territorial: município mais parecido": um("ter"), "operação: unidade mais parecida": um("op"), "operação: faixa": faixa("op"),
        "oferta: unidade mais parecida": um("of"), "oferta: faixa": faixa("of"), "físico: unidade mais parecida": um("fi"), "físico: faixa": faixa("fi"), "ter ou não estimativa física": lambda x: x["fisico"]}


def iguais(redes, base, f):
    """Parte das redes em que o município recebe o mesmo resultado da rede publicada, em média nos municípios."""
    return float(np.mean([f(r["app"][i]) == f(base["app"][i]) for r in redes for i in range(len(base["app"]))]))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=500)
    ap.add_argument("--processos", type=int, default=4)
    ap.add_argument("--navegador")
    a = ap.parse_args()
    ini, tarefas = time.time(), [("publicada", 0)] + [("premissa", i) for i in range(len(VARIACOES))] + [("sorteio", i) for i in range(1, a.n + 1)]
    with ProcessPoolExecutor(a.processos) as ex:
        R = [r for p in ex.map(parte, [tarefas[i::a.processos] for i in range(a.processos)], [a.navegador] * a.processos) for r in p]
    base = next(r for r in R if r["tipo"] == "publicada")
    S, P = sorted((r for r in R if r["tipo"] == "sorteio"), key=lambda r: r["k"]), sorted((r for r in R if r["tipo"] == "premissa"), key=lambda r: r["k"])
    assert len(S) == a.n
    dist = lambda f: {"publicada": f(base), "p5_p50_p95": np.percentile([f(r) for r in S], [5, 50, 95]).tolist()}  # noqa: E731
    H = np.array([h for r in S for h in r["horas"]])
    dentro = (H[:, :, 0] >= H[:, :, 1]) & (H[:, :, 0] <= H[:, :, 2])
    sem = [(r["k"], i) for r in S for i, x in enumerate(r["app"]) if not x["seg"]]
    out = {"redes": a.n, "sementes": [V.PAR["semente"] + 1, V.PAR["semente"] + a.n],
           "coincidencia_com_a_publicada": {k: iguais(S, base, f) for k, f in MEDE.items()},
           "cobertura_media": {**dict(zip(("matriculas", "ambientes", "area"), np.mean([r["cob"] for r in S], 0).tolist())), "horas_turma": float(dentro[:, 0].mean()), "carga_horaria": float(dentro[:, 1].mean()), "testes_de_horas": len(H)},
           "distribuicoes": {"elasticidade da população": dist(lambda r: r["b"]), **{f"{m}, {n}": dist(lambda r, n=n, m=m: r["medidas"][n][m]) for n in ("matriculas", "ambientes", "area") for m in ("r2", "r2_fora", "erro_mediano_pct")},
                             "matrículas da rede": dist(lambda r: r["total"]), "unidades no limite de horas": dist(lambda r: r["limite"]), "municípios com estimativa física": dist(lambda r: sum(x["fisico"] for x in r["app"])),
                             "viabilidade média dos municípios": dist(lambda r: np.mean([x["v"] for x in r["app"]]))},
           "primeiro_segmento": {"publicada": dict(collections.Counter(x["seg"][0] for x in base["app"] if x["seg"]).most_common()),
                                 "sorteadas_pct": {k: 100 * v / a.n / len(base["app"]) for k, v in collections.Counter((x["seg"] or ["(sem recomendação)"])[0] for r in S for x in r["app"]).most_common()}},
           "sem_recomendacao": {"casos": len(sem), "redes": len({k for k, _ in sem}), "municipios": sorted({V.MG["municipios"][i]["nome"] for _, i in sem})},
           "premissas": [{"premissa": VARIACOES[r["k"]][0], "matriculas_sobre_publicada": float(np.median([x["M"] / y["M"] for x, y in zip(r["app"], base["app"])])), "com_estimativa_fisica": sum(x["fisico"] for x in r["app"]),
                          **{k: iguais([r], base, MEDE[k]) for k in ("classe de viabilidade", "primeiro segmento", "os mesmos três segmentos")}} for r in P]}
    destino = os.path.join(V.RAIZ, "docs", "validacao", "simulacoes.json")
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, "w", encoding="utf-8", newline="\n") as arq:
        arq.write(json.dumps(V.G.arred(json.loads(json.dumps(out, default=float))), ensure_ascii=False, indent=1) + "\n")
    print(f"{a.n} redes em {time.time() - ini:.0f} s;", {k: round(100 * v) for k, v in out["coincidencia_com_a_publicada"].items()}, out["cobertura_media"])
