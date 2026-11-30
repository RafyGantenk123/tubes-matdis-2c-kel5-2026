"""C4 - Oracle dinamis: setelah TIAP event, hasil harus sama dengan hitung ulang networkx."""
import random

import networkx as nx
import pytest

from tests.mst_helpers import (ALGOS, available, make_solver, model_from_nx,
                               random_connected_graph, random_update, total)

SEEDS, UPDATES = 200, 50   # naikkan ke 200 x 50 untuk run penuh (lihat README C4)


def skip_unless(name):
    return pytest.mark.skipif(not available(name), reason=f"{name} belum terdaftar")


@pytest.mark.parametrize("name", [pytest.param(n, marks=skip_unless(n)) for n in ALGOS])
def test_acak_total_sama_dengan_networkx(name):
    for seed in range(SEEDS):
        rng = random.Random(seed)
        g = random_connected_graph(rng, rng.randint(5, 30))
        solver = make_solver(name, model_from_nx(g))
        edges, cost = solver.run()
        for step in range(UPDATES):
            (u, v), new_w = random_update(rng, g)
            g[u][v]["weight"] = new_w
            edges, cost = solver.handle_dynamic_event({"edge": (u, v), "new_weight": new_w})
            ref = nx.minimum_spanning_tree(g, weight="weight").size(weight="weight")
            t = nx.Graph(); t.add_nodes_from(g.nodes); t.add_weighted_edges_from(edges)
            assert nx.is_tree(t), f"seed={seed} step={step}: bukan pohon"
            assert cost == pytest.approx(ref, rel=1e-9), f"seed={seed} step={step}"
            assert total(edges) == pytest.approx(cost)