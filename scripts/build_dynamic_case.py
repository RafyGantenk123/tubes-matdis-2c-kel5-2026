"""

Yang dilakukan:
  1. Baca file skenario statis (nodes + edges + bobot final).
  2. Tambahkan execution_plan berisi 7 event DYNAMIC_EDGE_WEIGHT.
  3. Hitung ulang MST dengan networkx (Kruskal) setelah tiap event, bukan dari
     kode B, sehingga hasilnya bisa dipakai sebagai oracle.
  4. Gagal bila ada tie (MST tidak unik), karena aturan tie tiap algoritma
     bisa berbeda dan oracle jadi ambigu.
"""
import argparse
import glob
import json
import sys
from pathlib import Path

import networkx as nx
import yaml

# (u, v, bobot_baru | "restore", deskripsi). Bobot bersifat mutlak (Rp ribu/ton).
EVENTS = [
    (9, 10, 4000.0,
     "Skenario: segmen konstruksi Stockpile Tengah - BC Elelim bermasalah sehingga "
     "biaya angkut naik tajam; edge pohon naik, MST harus mencari penghubung pengganti."),
    (0, 1, 700.0,
     "Skenario: antrean kendaraan di Pelabuhan Jayapura - Depapre menaikkan biaya; "
     "edge non-pohon naik, struktur MST tidak boleh berubah."),
    (0, 1, 100.0,
     "Skenario: perbaikan jalan Pelabuhan Jayapura - Depapre menurunkan biaya tajam; "
     "edge non-pohon turun, harus menukar edge terberat pada siklus."),
    (5, 17, 400.0,
     "Skenario: perbaikan ruas Kasonaweja - Bonggo menurunkan biaya; "
     "edge pohon turun, struktur tetap dan total biaya turun."),
    (5, 16, 2000.0,
     "Skenario: ruas Kasonaweja - Sarmi terputus sebagian dan biayanya naik; "
     "edge pohon naik, penggantian lokal di pesisir utara."),
    ("9-10", None, "restore",
     "Skenario: ruas Stockpile Tengah - BC Elelim pulih ke biaya semula; "
     "edge non-pohon turun, edge itu kembali masuk MST."),
    (11, 20, 500.0,
     "Skenario: akses Wamena - Bandara Wamena terganggu; "
     "edge pohon di ujung jaringan naik, penggantian di sekitar Wamena."),
]


def find_static(arg):
    if arg:
        return Path(arg)
    for pat in ("cases/**/case_mst_papua.yaml", "data/**/case_mst_papua.yaml", "**/case_mst_papua.yaml"):
        hits = [h for h in glob.glob(pat, recursive=True) if "dynamic" not in h]
        if hits:
            return Path(hits[0])
    sys.exit("File skenario statis tidak ketemu. Pakai --static <path>.")


def build_graph(case):
    G = nx.Graph()
    orient = {}
    for n in case["nodes"]:
        G.add_node(n["id"], label=n.get("label", str(n["id"])))
    for e in case["edges"]:
        u, v, w = e["from"], e["to"], float(e["weight"])
        G.add_edge(u, v, weight=w)
        orient[frozenset((u, v))] = (u, v)
    return G, orient


def edge_list(G, T):
    return sorted([[min(u, v), max(u, v), round(G[u][v]["weight"], 6)] for u, v in T.edges()])


def tie_report(G, T):
    ties = []
    for u, v, w in G.edges(data="weight"):
        if T.has_edge(u, v):
            continue
        p = nx.shortest_path(T, u, v)
        mx = max(T[a][b]["weight"] for a, b in zip(p, p[1:]))
        if abs(mx - w) < 1e-9:
            ties.append((u, v, w))
    return ties


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--static", default=None)
    ap.add_argument("--out", default=None, help="YAML dinamis (default: sebelah file statis)")
    ap.add_argument("--expected", default="data/dynamic_expected.json")
    ap.add_argument("--start", type=int, default=None)
    ap.add_argument("--goal", type=int, default=None)
    args = ap.parse_args()

    static = find_static(args.static)
    case = yaml.safe_load(open(static, encoding="utf-8"))
    G, orient = build_graph(case)
    labels = nx.get_node_attributes(G, "label")

    plan = case.get("execution_plan") or {}
    start = args.start if args.start is not None else plan.get("start_node", 0)
    goal = args.goal if args.goal is not None else plan.get("goal_node", 11)

    original = {frozenset((u, v)): G[u][v]["weight"] for u, v in G.edges()}
    T = nx.minimum_spanning_tree(G, algorithm="kruskal")
    problems = []
    if T.number_of_edges() != G.number_of_nodes() - 1:
        sys.exit("Graf awal tidak terhubung.")
    if tie_report(G, T):
        problems.append(("awal", tie_report(G, T)))

    expected = {
        "case_id": f"{case.get('case_id', 'case_mst_papua')}_dynamic",
        "source": str(static).replace("\\", "/"),
        "start_node": start, "goal_node": goal,
        "initial": {"total_cost": round(T.size(weight="weight"), 6), "edges": edge_list(G, T)},
        "events": [],
    }
    yaml_events = []

    for step, (u, v, w, desc) in enumerate(EVENTS, 1):
        if u == "9-10":
            u, v = 9, 10
        if not G.has_edge(u, v):
            sys.exit(f"Event {step}: edge ({u}, {v}) tidak ada di {static}.")
        if w == "restore":
            w = original[frozenset((u, v))]
        a, b = orient[frozenset((u, v))]
        old = G[u][v]["weight"]
        was_tree = T.has_edge(u, v)
        before = {tuple(sorted(e)) for e in T.edges()}

        G[u][v]["weight"] = float(w)
        T = nx.minimum_spanning_tree(G, algorithm="kruskal")
        after = {tuple(sorted(e)) for e in T.edges()}
        ties = tie_report(G, T)
        if ties:
            problems.append((f"event {step}", ties))

        path = nx.shortest_path(T, start, goal)
        expected["events"].append({
            "step": step,
            "edge": [a, b],
            "old_weight": round(old, 6),
            "new_weight": round(float(w), 6),
            "was_tree_edge": was_tree,
            "structure_changed": before != after,
            "added": [[x, y, round(G[x][y]["weight"], 6)] for x, y in sorted(after - before)],
            "removed": [[x, y] for x, y in sorted(before - after)],
            "total_cost": round(T.size(weight="weight"), 6),
            "edges": edge_list(G, T),
            "mst_path_start_goal": path,
            "mst_path_cost": round(sum(T[p][q]["weight"] for p, q in zip(path, path[1:])), 6),
        })
        yaml_events.append({
            "step": step,
            "type": "DYNAMIC_EDGE_WEIGHT",
            "target_edge": [a, b],
            "new_weight": round(float(w), 6),
            "description": desc,
        })

    if problems:
        for where, ties in problems:
            print(f"TIE di {where}: {ties}")
        sys.exit("MST tidak unik. Ubah new_weight pada EVENTS agar tidak sama dengan bobot lain.")

    out_case = dict(case)
    out_case["case_id"] = expected["case_id"]
    out_case["title"] = f"{case.get('title', '')} (Skenario Dinamis)".strip()
    out_case["execution_plan"] = {"start_node": start, "goal_node": goal, "events": yaml_events}

    out_path = Path(args.out) if args.out else static.with_name("case_mst_papua_dynamic.yaml")
    with open(out_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(out_case, f, allow_unicode=True, sort_keys=False, width=120)
    Path(args.expected).parent.mkdir(parents=True, exist_ok=True)
    with open(args.expected, "w", encoding="utf-8") as f:
        json.dump(expected, f, indent=2, ensure_ascii=False)

    print(f"Statis : {static}")
    print(f"Awal   : MST {expected['initial']['total_cost']}")
    for ev in expected["events"]:
        a, b = ev["edge"]
        jenis = "pohon" if ev["was_tree_edge"] else "non-pohon"
        arah = "naik" if ev["new_weight"] > ev["old_weight"] else "turun"
        ubah = "STRUKTUR BERUBAH" if ev["structure_changed"] else "struktur tetap"
        print(f"  #{ev['step']} {labels[a]} - {labels[b]} ({jenis} {arah}) "
              f"{ev['old_weight']} -> {ev['new_weight']} | {ubah} | total {ev['total_cost']}")
        for x, y, ww in ev["added"]:
            print(f"        + {labels[x]} - {labels[y]} ({ww})")
        for x, y in ev["removed"]:
            print(f"        - {labels[x]} - {labels[y]}")
    print(f"YAML   : {out_path}")
    print(f"Oracle : {args.expected}")


if __name__ == "__main__":
    main()