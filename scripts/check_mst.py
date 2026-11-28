"""Validasi hasil MST dari data/ors_matrix.json (tanpa panggil API).

Jalankan:  python -m scripts.check_mst
"""
import json

import networkx as nx
import yaml

from scripts import fetch_distances as fd


def total(g):
    return sum(d["weight"] for *_, d in g.edges(data=True))


cfg = yaml.safe_load(fd.NODES_FILE.read_text(encoding="utf-8"))
cache = json.loads(fd.CACHE_FILE.read_text())
dist, dur = cache["distances"], cache["durations"]
nodes = cfg["nodes"]
coords = [tuple(n["pos"]) for n in nodes]
label = {i: n["label"] for i, n in enumerate(nodes)}

cands = fd.build_candidates(cfg, dist, dur)
scenario = fd.build_case(cfg, dist, dur)
idx = {n["id"]: i for i, n in enumerate(nodes)}

# graf kNN (yang disimpan ke YAML)
knn = nx.Graph()
for e in scenario["edges"]:
    knn.add_edge(idx[e["from"]], idx[e["to"]], weight=e["weight"])
mst_knn = nx.minimum_spanning_tree(knn)

# ---- CEK 1: edge MST yang janggal ----
print("=== CEK 1: edge MST (urut bobot) ===")
for u, v, d in sorted(mst_knn.edges(data=True), key=lambda e: e[2]["weight"]):
    c = cands[tuple(sorted((u, v)))]
    lurus = fd.straight_km(coords[u], coords[v])
    rasio = c["distance_km"] / max(lurus, 1)
    flag = "  <-- CEK" if rasio > 2.5 else ""
    print(f'{label[u]} - {label[v]}: bobot {d["weight"]}, '
          f'jalan {c["distance_km"]} km, lurus {lurus:.0f} km, rasio {rasio:.1f}{flag}')

# ---- CEK 2: apakah kNN mengubah MST? ----
full = nx.Graph()
for (i, j), c in cands.items():
    full.add_edge(i, j, weight=c["weight"])
mst_full = nx.minimum_spanning_tree(full)

print("\n=== CEK 2: kNN vs semua kandidat ===")
print(f"Edge kandidat penuh : {full.number_of_edges()} | kNN: {knn.number_of_edges()}")
print(f"MST dari graf kNN   : {total(mst_knn):,.1f}")
print(f"MST dari graf penuh : {total(mst_full):,.1f}")
print("HASIL:", "SAMA, kNN aman" if abs(total(mst_knn) - total(mst_full)) < 1e-6
      else "BEDA, naikkan knn di nodes.yaml")

lab2i = {v: k for k, v in label.items()}
a, b = lab2i["BC Mamberamo"], lab2i["BC Elelim"]
print("\nBC Mamberamo - BC Elelim:", cands.get(tuple(sorted((a, b))), "TANPA RUTE"))
print("lurus:", round(fd.straight_km(coords[a], coords[b])), "km")