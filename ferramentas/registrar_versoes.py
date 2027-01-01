#!/usr/bin/env python3
"""
Registra a versão de cada base usada por gerar_dados_mg.py em ferramentas/versoes_bases.json (rastreabilidade).

Uso: python ferramentas/registrar_versoes.py "<pasta de dados>" "<mapa_fontes.json>"

Para cada base: instituição, dado, período de referência, data da carga, evidência dessa data, linhas e SHA-256 do arquivo lido.
A data da carga só é preenchida quando o próprio processo de carga a registrou; a data do arquivo no disco nunca é usada.
"""
import hashlib, json, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

RAIZ, MAPA = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
AQUI = Path(__file__).resolve().parent
BRT = timezone(timedelta(hours=-3))


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 22), b""):
            h.update(b)
    return h.hexdigest()


def linhas(p):
    if p.suffix == ".parquet":
        import pyarrow.parquet as pq
        return pq.ParquetFile(p).metadata.num_rows
    if p.suffix == ".csv":
        with open(p, "rb") as f:
            return sum(b.count(b"\n") for b in iter(lambda: f.read(1 << 22), b"")) - 1
    return None


def carga(reg):
    if not reg:
        return None, "não registrada pelo processo de carga"
    x = json.loads((RAIZ / reg["arquivo"]).read_text(encoding="utf-8"))
    for k in reg["campo"]:
        x = x[k]
    return datetime.fromisoformat(x.replace("Z", "+00:00")).astimezone(BRT).date().isoformat(), "data e hora gravadas pelo processo de carga"


saida = []
for v in MAPA["versoes"]:
    p = RAIZ / v["arquivo"]
    data, ev = carga(v.get("registro"))
    saida.append({"base": v["base"], "instituicao": v["instituicao"], "dado": v["dado"], "periodo": v["periodo"], "origemOficial": v["url"],
                  "usadaEm": v["usadaEm"], "dataDaCarga": data, "evidenciaDaData": ev, "linhas": linhas(p), "sha256": sha(p)})
    if v.get("conteudoAte"):
        saida[-1]["ultimoRegistroNosDados"] = v["conteudoAte"]
js = (AQUI.parent / "js" / "dados-mg.js")
doc = {"descricao": "Bases públicas lidas para gerar js/dados-mg.js. São extratos já tratados das bases oficiais; o SHA-256 identifica o arquivo exato que foi lido.",
       "bases": saida,
       "geracao": {"script": "ferramentas/gerar_dados_mg.py", "associacoes": {"arquivo": "ferramentas/associacoes_portfolio.json", "sha256": sha(AQUI / "associacoes_portfolio.json")},
                   "resultado": {"arquivo": "js/dados-mg.js", "sha256": sha(js)}}}
(AQUI / "versoes_bases.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print("OK", len(saida), "bases")
