from pathlib import Path
import networkx as nx
from algorithms.registry import AlgorithmRegistry
from cases.scenario_loader import ScenarioLoader

YAML = Path("cases/scenarios/advanced/case_mst_papua.yaml")
loader = ScenarioLoader(YAML)
plan = loader.get_execution_plan()

ref = nx.minimum_spanning_tree(nx.Graph(loader.build_graph_model().nx_graph))
ref_total = sum(d["weight"] for *_, d in ref.edges(data=True))
print(f"NetworkX referensi  : {ref.number_of_edges()} edge, total {ref_total:.1f}")

for key in ("static_kruskal", "subtree_repair", "dynamic_hdt"):
    solver = AlgorithmRegistry.create(key, loader.build_graph_model())
    edges, total = solver.run(plan["start_node"], plan["goal_node"])
    print(f"{solver.__class__.__name__:<16} {len(edges):>2} edge, total {total:>8.1f}  "
          f"{'OK' if abs(total - ref_total) < 1e-6 else 'BEDA!'}")