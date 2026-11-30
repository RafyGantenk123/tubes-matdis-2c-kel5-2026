"""C5 - Benchmark MST: data Papua + graf sintetis berskala. Jalankan: python -m scripts.bench_mst [--quick]"""
import argparse, csv, random, time
from pathlib import Path

import networkx as nx

from cases.scenario_loader import ScenarioLoader
from tests.mst_helpers import ALGOS, available, make_solver, model_from_nx, random_update

OUT = Path("data/laporan"); CASE = "cases/scenarios/advanced/case_mst_papua.yaml"


def geometric(n, seed=1):
    rng = random.Random(seed)
    g = nx.random_geometric_graph(n, radius=max(0.08, 2.2 / n ** 0.5), seed=seed)
    while not nx.is_connected(g):  # sambungkan komponen agar terhubung
        a, b = rng.sample(list(nx.connected_components(g)), 2)
        g.add_edge(rng.choice(list(a)), rng.choice(list(b)))
    for u, v in g.edges:
        g[u][v]["weight"] = round(rng.uniform(1, 100), 1)
    return g


def bench(name, g, updates, seed=3):
    rng = random.Random(seed); g = g.copy()
    s = make_solver(name, model_from_nx(g))
    t0 = time.perf_counter(); s.run(); t_init = (time.perf_counter() - t0) * 1000
    if hasattr(s, "delta_logs"):
        s.delta_logs.clear()
    t_up, ops = 0.0, 0
    for _ in range(updates):
        (u, v), w = random_update(rng, g); g[u][v]["weight"] = w
        t0 = time.perf_counter(); s.handle_dynamic_event({"edge": (u, v), "new_weight": w})
        t_up += time.perf_counter() - t0
        ops += getattr(s, "stats", {}).get("operations", 0)
        if hasattr(s, "delta_logs"):
            s.delta_logs.clear()  # cegah memori membengkak: log trace menumpuk tiap update
    return t_init, t_up / max(updates, 1) * 1000, round(ops / max(updates, 1), 1)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--quick", action="store_true")
    a = ap.parse_args()
    sizes = (100, 500) if a.quick else (100, 500, 2000, 5000)
    ups = 50 if a.quick else 1000
    rows = []
    papua = nx.Graph(ScenarioLoader(CASE).build_graph_model().nx_graph)
    for name in [n for n in ALGOS if available(n)]:
        for label, g, u in [("papua-21", papua, 50)] + [(f"sintetis-{n}", geometric(n), min(ups, max(20, 200000 // n))) for n in sizes]:
            ti, tu, ops = bench(name, g, u)
            rows.append([name, label, g.number_of_nodes(), g.number_of_edges(), u, round(ti, 3), round(tu, 4), ops])
            print(rows[-1])
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "benchmark.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["algoritma", "graf", "n", "m", "update", "ms_run_awal", "ms_per_update", "operations"]); w.writerows(rows)


if __name__ == "__main__":
    main()