"""Kruskal statis: MST dari nol, dihitung ulang setiap event bobot berubah.

Perbaikan B1/B3/B4/B7:
* ``run()`` mengikuti signature induk (``start_node``/``goal_node`` opsional)
  dan mereset Union-Find setiap pemanggilan sehingga aman dipanggil ulang;
* iterasi berhenti setelah V-1 edge diterima;
* trace semantik: ``INITIALIZATION``, ``EDGE_ADDED``, ``EDGE_REJECTED``,
  ``MST_COMPLETE`` (plus ``DISCONNECTED`` bila graf masukan terputus);
* ``handle_dynamic_event()`` memperbarui bobot lalu menghitung ulang dari nol.
"""
import time

from algorithms.registry import AlgorithmRegistry
from algorithms.spanning_tree._common import (
    graph_edges,
    read_weight,
    resolve_edge,
    set_weight,
    sort_steps,
)
from core.base_algorithm import BaseGraphAlgorithm


class StaticKruskal(BaseGraphAlgorithm):
    """Algoritma Minimum Spanning Tree dengan Kruskal + Union-Find."""

    SUPPORTED_EVENT_TYPES = frozenset({"DYNAMIC_EDGE_WEIGHT"})

    def __init__(self, model):
        super().__init__(model)
        self.parent = {}
        self.rank = {}
        self.mst_edges = []
        self.total_cost = 0.0
        self.run_index = 0
        self.stats = {
            "operations": 0,
            "edges_examined": 0,
            "replacement_candidates": 0,
            "time_ms": 0.0,
        }
        self._operations = 0

    # ------------------------------------------------------------------ #
    # Union-Find
    # ------------------------------------------------------------------ #
    def _find(self, i):
        self._operations += 1
        if self.parent[i] != i:
            self.parent[i] = self._find(self.parent[i])
        return self.parent[i]

    def _union(self, i, j):
        self._operations += 1
        root_i = self._find(i)
        root_j = self._find(j)
        if root_i != root_j:
            if self.rank[root_i] < self.rank[root_j]:
                self.parent[root_i] = root_j
            elif self.rank[root_i] > self.rank[root_j]:
                self.parent[root_j] = root_i
            else:
                self.parent[root_j] = root_i
                self.rank[root_i] += 1
            return True
        return False

    # ------------------------------------------------------------------ #
    # Utama
    # ------------------------------------------------------------------ #
    def run(self, start_node=None, goal_node=None):
        started = time.perf_counter()
        self.run_index += 1

        nodes = sorted(self.graph.nodes)
        edges = graph_edges(self.graph)

        # Reset struktur Union-Find supaya run() aman dipanggil berulang.
        self.parent = {node: node for node in nodes}
        self.rank = {node: 0 for node in nodes}
        self._operations = 0
        self.mst_edges = []
        self.total_cost = 0.0

        self.log_step(
            event_type="INITIALIZATION",
            state_mutations={
                "algorithm": "static_kruskal",
                "n_nodes": len(nodes),
                "n_edges": len(edges),
                "run_index": self.run_index,
                "mode": "full_rebuild",
            },
        )

        rejected = 0
        examined = 0

        for order, (weight, u, v) in enumerate(edges, start=1):
            examined += 1
            if self._find(u) != self._find(v):
                self._union(u, v)
                self.mst_edges.append((u, v, weight))
                self.total_cost += weight

                self.log_step(
                    event_type="EDGE_ADDED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "total_cost": self.total_cost,
                        "edges_count": len(self.mst_edges),
                        "evaluation_order": order,
                    },
                )

                # Hentikan iterasi dini: MST cukup V-1 edge.
                if len(self.mst_edges) == len(nodes) - 1:
                    break
            else:
                rejected += 1
                self.log_step(
                    event_type="EDGE_REJECTED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "reason": "cycle",
                        "total_cost": self.total_cost,
                        "evaluation_order": order,
                    },
                )

        if len(self.mst_edges) < len(nodes) - 1:
            roots = {}
            for node in nodes:
                roots.setdefault(self._find(node), []).append(node)
            self.log_step(
                event_type="DISCONNECTED",
                state_mutations={
                    "components": [sorted(component) for component in roots.values()],
                    "edges_count": len(self.mst_edges),
                    "expected_edges": len(nodes) - 1,
                },
            )

        self.log_step(
            event_type="MST_COMPLETE",
            state_mutations={
                "edges_count": len(self.mst_edges),
                "total_cost": self.total_cost,
                "rejected_count": rejected,
                "edges_examined": examined,
            },
        )

        # Definisi operasi sama dengan algoritma lain: taksiran biaya pengurutan
        # + panggilan find/union + edge yang dipindai.
        self.stats = {
            "operations": sort_steps(len(edges)) + self._operations + examined,
            "edges_examined": examined,
            "replacement_candidates": 0,
            "time_ms": (time.perf_counter() - started) * 1000.0,
        }
        return self.mst_edges, self.total_cost

    # ------------------------------------------------------------------ #
    # Event dinamis
    # ------------------------------------------------------------------ #
    def handle_dynamic_event(self, event_data):
        started = time.perf_counter()
        u, v = resolve_edge(self.graph, tuple(event_data["edge"]))
        new_weight = float(event_data["new_weight"])
        old_weight = read_weight(self.graph, u, v)

        before = {(min(a, b), max(a, b)) for a, b, _ in self.mst_edges}
        set_weight(self.graph, u, v, new_weight)

        self.log_step(
            event_type="EVENT_RECEIVED",
            state_mutations={
                "event_id": event_data.get("event_id", event_data.get("step")),
                "edge": [u, v],
                "old_weight": old_weight,
                "new_weight": new_weight,
                "was_tree_edge": (min(u, v), max(u, v)) in before,
            },
        )

        mst_edges, total_cost = self.run()

        after = {(min(a, b), max(a, b)) for a, b, _ in mst_edges}
        self.log_step(
            event_type="MST_UPDATED",
            state_mutations={
                "total_cost": total_cost,
                "edges_changed": len(before.symmetric_difference(after)) // 2,
            },
        )

        # Waktu event mencakup pembaruan bobot + hitung ulang penuh.
        self.stats["time_ms"] = (time.perf_counter() - started) * 1000.0
        return mst_edges, total_cost

AlgorithmRegistry.register("static_kruskal", StaticKruskal)
AlgorithmRegistry.register_alias("spanning_tree", "static_kruskal")
