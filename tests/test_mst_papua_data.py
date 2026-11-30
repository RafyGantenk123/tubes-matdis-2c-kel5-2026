"""C1 - Validasi data MST Papua (lulus tanpa menunggu algoritma B/A7/A8)."""
from pathlib import Path

import networkx as nx
import pytest
import yaml

from cases.scenario_loader import ScenarioLoader

CASE = Path("cases/scenarios/advanced/case_mst_papua.yaml")
LAT_RANGE, LON_RANGE = (-9.5, 0.5), (129.0, 141.5)


@pytest.fixture(scope="module")
def raw():
    return yaml.safe_load(CASE.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def graph():
    model = ScenarioLoader(CASE).build_graph_model()
    return nx.Graph(model.nx_graph)


def test_21_node_id_unik_0_sampai_20(raw):
    ids = [n["id"] for n in raw["nodes"]]
    assert sorted(ids) == list(range(21))


def test_pos_dalam_kotak_papua_format_lon_lat(raw):
    for n in raw["nodes"]:
        lon, lat = n["pos"]
        assert LON_RANGE[0] <= lon <= LON_RANGE[1], n["label"]
        assert LAT_RANGE[0] <= lat <= LAT_RANGE[1], n["label"]


def test_tanpa_self_loop_dan_edge_ganda(raw):
    pairs = [frozenset((e["from"], e["to"])) for e in raw["edges"]]
    assert all(len(p) == 2 for p in pairs), "ada self-loop"
    assert len(pairs) == len(set(pairs)), "ada edge ganda"
    assert len(pairs) == 68


def test_bobot_positif_dan_edge_lengkap(raw):
    for e in raw["edges"]:
        assert e["weight"] > 0
        assert e["distance_km"] > 0
        assert e["terrain"] in (1.0, 1.5, 2.0)


def test_graf_terhubung(graph):
    assert graph.number_of_nodes() == 21
    assert graph.number_of_edges() == 68
    assert nx.is_connected(graph)


def test_mst_networkx_20_edge_total_9122_5(graph):
    mst = nx.minimum_spanning_tree(graph, weight="weight")
    assert mst.number_of_edges() == 20
    assert nx.is_tree(mst)
    assert mst.size(weight="weight") == pytest.approx(9122.5, abs=0.05)


def test_angka_acuan_kandidat_dan_spt(graph):
    assert sum(d["weight"] for *_, d in graph.edges(data=True)) == pytest.approx(59299.8, abs=0.05)
    spt = nx.single_source_dijkstra_path_length(graph, 0, weight="weight")
    # total SPT = jumlah bobot edge pohon, bukan jumlah jarak; hitung dari pohonnya
    _, paths = nx.single_source_dijkstra(graph, 0, weight="weight")
    tree = set()
    for p in paths.values():
        tree.update(frozenset(x) for x in zip(p, p[1:]))
    total = sum(graph[u][v]["weight"] for u, v in (tuple(e) for e in tree))
    assert len(tree) == 20
    assert total == pytest.approx(23314.1, abs=0.05)