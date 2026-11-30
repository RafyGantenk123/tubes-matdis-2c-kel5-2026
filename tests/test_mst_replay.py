"""C4 - Replay 7 event skenario dinamis Papua terhadap data/dynamic_expected.json (oracle networkx milik Rafy)."""
import json
from pathlib import Path

import networkx as nx
import pytest

from cases.scenario_loader import ScenarioLoader
from tests.mst_helpers import ALGOS, available, make_solver

YAML = "cases/scenarios/advanced/case_mst_papua_dynamic.yaml"
EXPECTED = json.loads(Path("data/dynamic_expected.json").read_text(encoding="utf-8"))


def pairs(edges):
    return {frozenset((int(e[0]), int(e[1]))) for e in edges}


@pytest.mark.parametrize("name", [n for n in ALGOS if available(n)])
def test_replay_tujuh_event_sama_dengan_oracle(name):
    solver = make_solver(name, ScenarioLoader(YAML).build_graph_model())
    edges, cost = solver.run()
    assert cost == pytest.approx(EXPECTED["initial"]["total_cost"], abs=0.05)
    assert pairs(edges) == pairs(EXPECTED["initial"]["edges"])
    for ev in EXPECTED["events"]:
        edges, cost = solver.handle_dynamic_event({"edge": tuple(ev["edge"]), "new_weight": ev["new_weight"]})
        assert cost == pytest.approx(ev["total_cost"], abs=0.05), f"event {ev['step']}: total beda"
        assert pairs(edges) == pairs(ev["edges"]), f"event {ev['step']}: himpunan edge beda"
        t = nx.Graph(); t.add_edges_from((u, v) for u, v, *_ in edges)
        assert nx.is_tree(t) and t.number_of_nodes() == 21