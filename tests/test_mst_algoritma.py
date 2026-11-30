"""C3 - Test tiga algoritma MST. Otomatis aktif saat PR B digabung (skipif)."""
import random
from pathlib import Path

import networkx as nx
import pytest

from cases.scenario_loader import ScenarioLoader
from tests.mst_helpers import ALGOS, available, edge_set, make_solver, model_from_nx, total

CASE = Path("cases/scenarios/advanced/case_mst_papua.yaml")


def skip_unless(name):
    return pytest.mark.skipif(not available(name), reason=f"{name} belum terdaftar")


def papua_model():
    return ScenarioLoader(CASE).build_graph_model()


@pytest.mark.parametrize("name", [pytest.param(n, marks=skip_unless(n)) for n in ALGOS])
def test_hasil_statis_papua(name):
    model = papua_model()
    edges, cost = make_solver(name, model).run()
    ref = nx.minimum_spanning_tree(nx.Graph(model.nx_graph), weight="weight")
    t = nx.Graph(); t.add_weighted_edges_from(edges)
    assert len(edges) == 20 and nx.is_tree(t)
    assert cost == pytest.approx(9122.5, abs=0.05)
    assert cost == pytest.approx(ref.size(weight="weight"), abs=1e-6)


@skip_unless("static_kruskal")
def test_registry_dan_alias():
    from algorithms.registry import AlgorithmRegistry as R
    from algorithms.spanning_tree.static_kruskal import StaticKruskal
    import algorithms  # noqa: F401
    assert R.resolve("spanning_tree") == "static_kruskal"
    assert isinstance(R.create("spanning_tree", papua_model()), StaticKruskal)


@skip_unless("static_kruskal")
def test_trace_kruskal_20_added_dan_rejected_benar_siklus():
    model = papua_model()
    s = make_solver("static_kruskal", model)
    s.run()
    logs = s.delta_logs
    assert logs[0]["event_type"] == "INITIALIZATION"
    added = [l for l in logs if l["event_type"] == "EDGE_ADDED"]
    assert len(added) == 20
    # replay: setiap EDGE_REJECTED harus menghubungkan dua node yang SUDAH satu komponen
    forest = nx.Graph(); forest.add_nodes_from(model.nx_graph.nodes)
    for l in logs:
        m = l["mutations"]
        if l["event_type"] == "EDGE_ADDED":
            u, v = m["edge"]; forest.add_edge(u, v)
        elif l["event_type"] == "EDGE_REJECTED":
            u, v = m["edge"]; assert nx.has_path(forest, u, v)


@pytest.mark.parametrize("name", [pytest.param(n, marks=skip_unless(n)) for n in ALGOS])
def test_tidak_bergantung_urutan_edge_dan_tie(name):
    rng = random.Random(7)
    base = nx.Graph(papua_model().nx_graph)
    edges = list(base.edges(data=True))
    for _ in range(20):
        rng.shuffle(edges)
        g = nx.Graph(); g.add_nodes_from(base.nodes); g.add_edges_from(edges)
        assert make_solver(name, model_from_nx(g)).run()[1] == pytest.approx(9122.5, abs=0.05)
    # kasus bobot sama semua: total harus tetap (n-1)*w
    k = nx.complete_graph(6)
    nx.set_edge_attributes(k, 5.0, "weight")
    assert make_solver(name, model_from_nx(k)).run()[1] == pytest.approx(25.0)


@pytest.mark.parametrize("name", [pytest.param(n, marks=skip_unless(n)) for n in ALGOS])
def test_graf_kecil_buatan_tangan(name):
    # 5 node: MST = (0-1:1)+(1-2:2)+(2-3:3)+(1-4:4) = 10 ; edge 0-2:5, 3-4:6, 0-4:9 ditolak
    g = nx.Graph()
    g.add_weighted_edges_from([(0, 1, 1), (1, 2, 2), (2, 3, 3), (1, 4, 4),
                               (0, 2, 5), (3, 4, 6), (0, 4, 9)])
    edges, cost = make_solver(name, model_from_nx(g)).run()
    assert cost == pytest.approx(10)
    assert edge_set(edges) == {frozenset(p) for p in [(0, 1), (1, 2), (2, 3), (1, 4)]}