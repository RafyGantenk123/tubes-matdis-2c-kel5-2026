"""Bandingkan tiga algoritma MST dengan oracle networkx (data/dynamic_expected.json)."""
import json
import sys
from pathlib import Path

from cases.scenario_loader import ScenarioLoader
from algorithms.spanning_tree.static_kruskal import StaticKruskal
from algorithms.spanning_tree.static_prim import StaticPrim
from algorithms.spanning_tree.subtree_repair import SubtreeRepair
from algorithms.spanning_tree.dynamic_hdt import DynamicHDT

YAML = "cases/scenarios/advanced/case_mst_papua_dynamic.yaml"
EXPECTED = Path("data/dynamic_expected.json")
ALGOS = [StaticKruskal, StaticPrim, SubtreeRepair, DynamicHDT]
ATTRS = ("mst_edges", "tree_edges", "mst", "edges", "result_edges")
TOL = 0.05


def norm_edges(edges):
    out = set()
    for e in edges:
        u, v = int(e[0]), int(e[1])
        out.add((min(u, v), max(u, v)))
    return out


def looks_like_edges(x):
    return (isinstance(x, (list, tuple, set)) and len(x) > 0 and
            all(isinstance(e, (list, tuple)) and len(e) >= 2 for e in x))


def extract(solver, ret):
    """Kembalikan (set_edge, total) dari nilai kembalian atau atribut solver."""
    edges, total = None, None
    items = ret if isinstance(ret, tuple) else (ret,)
    for it in items:
        if looks_like_edges(it) and edges is None:
            edges = it
        elif isinstance(it, (int, float)) and not isinstance(it, bool):
            total = float(it)
        elif isinstance(it, dict):
            for k in ATTRS:
                if k in it and looks_like_edges(it[k]):
                    edges = it[k]
            for k in ("total_cost", "total_weight", "cost"):
                if k in it:
                    total = float(it[k])
    if edges is None:
        for a in ATTRS:
            v = getattr(solver, a, None)
            if looks_like_edges(v):
                edges = v
                break
    if edges is None:
        return None, total
    if total is None:
        g = solver.graph
        total = sum(g[min(e[0], e[1])][max(e[0], e[1])]["weight"]
                    if g.has_edge(e[0], e[1]) else float("nan") for e in edges)
    return norm_edges(edges), total


def expected_states(data):
    states = [("initial", data["initial"])]
    evs = data.get("events") or data.get("steps") or data.get("after_events")
    if evs is None:
        print("PERINGATAN: kunci event tidak ditemukan. Kunci JSON:", list(data.keys()))
        return states
    for i, ev in enumerate(evs, 1):
        states.append((f"event {i}", ev))
    return states


def main():
    data = json.loads(EXPECTED.read_text(encoding="utf-8"))
    plan = ScenarioLoader(YAML).get_execution_plan()
    start, goal = plan["start_node"], plan["goal_node"]
    states = expected_states(data)
    events = plan.get("events", [])
    bad = 0

    for cls in ALGOS:
        solver = cls(ScenarioLoader(YAML).build_graph_model())
        print(f"\n=== {cls.__name__} ===")
        for idx, (label, exp) in enumerate(states):
            try:
                if idx == 0:
                    ret = solver.run(start, goal)
                else:
                    ev = events[idx - 1]
                    ret = solver.handle_dynamic_event({
                        "type": ev.get("type", "DYNAMIC_EDGE_WEIGHT"),
                        "edge": tuple(ev["target_edge"]),
                        "new_weight": ev["new_weight"],
                        "start": start, "goal": goal,
                    })
            except Exception as e:
                print(f"  {label}: CRASH {type(e).__name__}: {e}")
                bad += 1
                continue
            got_e, got_t = extract(solver, ret)
            if got_e is None:
                print(f"  {label}: tidak bisa membaca MST. Tipe kembalian: {type(ret)}")
                print(f"    kembalian: {str(ret)[:200]}")
                print(f"    atribut solver: {[a for a in dir(solver) if not a.startswith('__')][:40]}")
                bad += 1
                continue
            exp_e = norm_edges(exp["edges"])
            exp_t = float(exp["total_cost"])
            ok = got_e == exp_e and abs(got_t - exp_t) <= TOL
            print(f"  {label}: {'OK' if ok else 'BEDA'}  total={got_t:.1f} (harus {exp_t:.1f}), "
                  f"edge={len(got_e)}")
            if not ok:
                bad += 1
                print(f"    kurang: {sorted(exp_e - got_e)}  lebih: {sorted(got_e - exp_e)}")

    print("\nHASIL:", "SEMUA COCOK, A8 selesai" if bad == 0 else f"{bad} masalah, lihat di atas")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()