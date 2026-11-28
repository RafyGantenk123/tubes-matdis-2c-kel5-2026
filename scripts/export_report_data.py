"""Bahan laporan peran A (tanpa panggilan API).

Jalankan:  python -m scripts.export_report_data
Hasil di data/laporan/:
    edge_68.csv        semua edge + penanda MST            (A5)
    titik.md           tabel titik                         (A5)
    validasi_edge.md   5 edge MST terpanjang + link GMaps  (A2)
    titik_periksa.md   Kobakma + 3 titik fiktif            (A3, A4)
"""
import csv
import json
import sys

import networkx as nx
import yaml

from config.settings import BASE_DIR
from scripts import fetch_distances as fd

OUT = BASE_DIR / "data" / "laporan"
PERIKSA = ("Kobakma", "BC Mamberamo", "Quarry Mamberamo", "Stockpile Tengah")
N_VALIDASI = 5

JENIS = {
    0: "Pelabuhan", 1: "Pelabuhan",
    2: "Hub", 3: "Hub", 4: "Hub", 5: "Hub", 6: "Hub",
    7: "Base camp", 8: "Quarry", 9: "Stockpile", 10: "Base camp",
    11: "Kota tujuan",
    12: "Bandara", 20: "Bandara",
    13: "Hub", 14: "Hub", 15: "Hub", 16: "Hub", 17: "Hub", 18: "Hub", 19: "Hub",
}


def gmaps_rute(a, b):
    return ("https://www.google.com/maps/dir/?api=1"
            f"&origin={a[0]},{a[1]}&destination={b[0]},{b[1]}&travelmode=driving")


def gmaps_pin(p):
    return f"https://www.google.com/maps?q={p[0]},{p[1]}"


def md_table(header, rows):
    out = ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    out += ["| " + " | ".join("" if c is None else str(c) for c in r) + " |" for r in rows]
    return "\n".join(out) + "\n"


def main():
    cfg = yaml.safe_load(fd.NODES_FILE.read_text(encoding="utf-8"))
    cache = json.loads(fd.CACHE_FILE.read_text())
    nodes = cfg["nodes"]
    coords = [tuple(n["pos"]) for n in nodes]  # (lat, lon)
    if cache["coords"] != [list(c) for c in coords]:
        sys.exit("Cache tidak cocok dengan nodes.yaml. Jalankan fetch_distances --refresh dulu.")
    dist, dur = cache["distances"], cache["durations"]

    label = [n["label"] for n in nodes]
    lab = {l: i for i, l in enumerate(label)}
    idx = {n["id"]: i for i, n in enumerate(nodes)}

    cands = fd.build_candidates(cfg, dist, dur)
    scenario = fd.build_case(cfg, dist, dur)

    g = nx.Graph()
    for e in scenario["edges"]:
        g.add_edge(idx[e["from"]], idx[e["to"]], weight=e["weight"])
    mst = {tuple(sorted(p)) for p in nx.minimum_spanning_tree(g).edges}

    OUT.mkdir(parents=True, exist_ok=True)

    # ---- A5: CSV semua edge ----
    edges = []
    for e in scenario["edges"]:
        i, j = idx[e["from"]], idx[e["to"]]
        lurus = fd.straight_km(coords[i], coords[j])
        edges.append({
            "dari": label[i], "ke": label[j],
            "jarak_km": e["distance_km"], "durasi_min": e["duration_min"],
            "medan": e["terrain"], "bobot": e["weight"],
            "jarak_lurus_km": round(lurus, 2),
            "rasio_jalan_lurus": round(e["distance_km"] / max(lurus, 1), 2),
            "di_mst": "ya" if tuple(sorted((i, j))) in mst else "tidak",
        })
    edges.sort(key=lambda r: r["bobot"])
    with open(OUT / "edge_68.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(edges[0]))
        w.writeheader()
        w.writerows(edges)

    # ---- A5: tabel titik ----
    rows = [(n["id"], n["label"], n["pos"][0], n["pos"][1],
             JENIS.get(n["id"], "-"), n["terrain"]) for n in nodes]
    (OUT / "titik.md").write_text(
        md_table(["ID", "Nama", "Lat", "Lon", "Jenis", "Faktor medan"], rows),
        encoding="utf-8")

    # ---- A2: 5 edge MST terpanjang + link Google Maps ----
    top = sorted((r for r in edges if r["di_mst"] == "ya"),
                 key=lambda r: r["jarak_km"], reverse=True)[:N_VALIDASI]
    rows = []
    for r in top:
        a, b = coords[lab[r["dari"]]], coords[lab[r["ke"]]]
        rows.append((f'{r["dari"]} – {r["ke"]}', r["jarak_km"], r["jarak_lurus_km"],
                     f"[buka rute]({gmaps_rute(a, b)})", "", ""))
    (OUT / "validasi_edge.md").write_text(
        md_table(["Edge", "ORS (km)", "Garis lurus (km)", "Google Maps",
                  "Google Maps (km)", "Selisih (%)"], rows),
        encoding="utf-8")

    # ---- A3 + A4: titik yang diperiksa dan tetangga terdekatnya ----
    parts = []
    for name in PERIKSA:
        if name not in lab:
            continue
        i = lab[name]
        near = []
        for j in range(len(nodes)):
            if j == i:
                continue
            c = cands.get(tuple(sorted((i, j))))
            near.append((fd.straight_km(coords[i], coords[j]), label[j],
                         c["distance_km"] if c else "tanpa rute"))
        near.sort(key=lambda t: t[0])
        parts.append(
            f"## {name}\n\n"
            f"- Koordinat: {coords[i][0]}, {coords[i][1]}\n"
            f"- Jenis: {JENIS.get(nodes[i]['id'], '-')} | Faktor medan: {nodes[i]['terrain']}\n"
            f"- Cek di peta: {gmaps_pin(coords[i])}\n\n"
            + md_table(["Tetangga terdekat", "Lurus (km)", "Jalan ORS (km)"],
                       [(n, round(l, 1), r) for l, n, r in near[:4]]))
    (OUT / "titik_periksa.md").write_text("\n".join(parts), encoding="utf-8")

    print(f"Selesai. {len(edges)} edge, {len(mst)} di MST. File di {OUT}")


if __name__ == "__main__":
    main()