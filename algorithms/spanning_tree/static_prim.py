"""Prim statis: MST dari nol, dihitung ulang setiap event bobot berubah.

Pembanding "hitung ulang penuh" kedua (bersama ``static_kruskal``); tidak
memelihara pohon seperti ``subtree_repair`` / ``dynamic_hdt``.

* Antrean prioritas ``heapq`` dengan kunci ``(bobot, a, b)`` (a < b), aturan
  *tie* yang sama dengan Kruskal sehingga himpunan edge MST identik;
* graf terputus: Prim dijalankan dari tiap komponen -> hutan rentang minimum
  (+ trace ``DISCONNECTED``), perilaku sama dengan Kruskal;
* trace mengikuti ``docs/TRACE_CONTRACT.md``: ``INITIALIZATION``,
  ``EDGE_ADDED``, ``EDGE_REJECTED`` (edge usang yang kedua ujungnya sudah
  masuk pohon, alasan ``cycle``), ``MST_COMPLETE``.
"""
import heapq
import time

from algorithms.registry import AlgorithmRegistry
from algorithms.spanning_tree._common import (
    graph_index,
    normalize,
    read_weight,
    resolve_edge,
    set_weight,
)
from core.base_algorithm import BaseGraphAlgorithm


class StaticPrim(BaseGraphAlgorithm):
    """Algoritma Minimum Spanning Tree dengan Prim + heap biner."""

    SUPPORTED_EVENT_TYPES = frozenset({"DYNAMIC_EDGE_WEIGHT"})

    def __init__(self, model):
        super().__init__(model)
        self.mst_edges = []
        self.total_cost = 0.0
        self.run_index = 0
        self.stats = {
            "operations": 0,
            "edges_examined": 0,
            "replacement_candidates": 0,
            "time_ms": 0.0,
        }

    # ------------------------------------------------------------------ #
    # Utama
    # ------------------------------------------------------------------ #
    def run(self, start_node=None, goal_node=None):
        started = time.perf_counter()
        self.run_index += 1

        nodes, weights, adjacency = graph_index(self.graph)
        self.mst_edges = []
        self.total_cost = 0.0

        self.log_step(
            event_type="INITIALIZATION",
            state_mutations={
                "algorithm": "static_prim",
                "n_nodes": len(nodes),
                "n_edges": len(weights),
                "run_index": self.run_index,
                "mode": "full_rebuild",
            },
        )

        visited = set()
        components = []
        rejected = 0
        examined = 0  # edge yang dikeluarkan dari heap
        operations = 0  # push + pop heap

        def push_edges(node, heap):
            nonlocal operations
            for other, weight in adjacency[node].items():
                if other not in visited:
                    a, b = normalize(node, other)
                    heapq.heappush(heap, (weight, a, b, other))
                    operations += 1

        # Titik awal: ``start_node`` bila diberikan dan valid, lalu id terkecil.
        order = list(nodes)
        if start_node in adjacency:
            order.remove(start_node)
            order.insert(0, start_node)

        for root in order:
            if root in visited:
                continue
            visited.add(root)
            component = [root]
            heap = []
            push_edges(root, heap)

            while heap:
                weight, a, b, target = heapq.heappop(heap)
                operations += 1
                examined += 1
                if target in visited:
                    rejected += 1
                    self.log_step(
                        event_type="EDGE_REJECTED",
                        state_mutations={
                            "edge": [a, b],
                            "weight": weight,
                            "reason": "cycle",
                            "total_cost": self.total_cost,
                            "evaluation_order": examined,
                        },
                    )
                    continue

                visited.add(target)
                component.append(target)
                self.mst_edges.append((a, b, weight))
                self.total_cost += weight
                self.log_step(
                    event_type="EDGE_ADDED",
                    state_mutations={
                        "edge": [a, b],
                        "weight": weight,
                        "total_cost": self.total_cost,
                        "edges_count": len(self.mst_edges),
                        "evaluation_order": examined,
                    },
                )
                push_edges(target, heap)
            components.append(sorted(component))

        if len(components) > 1:
            self.log_step(
                event_type="DISCONNECTED",
                state_mutations={
                    "components": components,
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

        self.stats = {
            "operations": operations,
            "edges_examined": examined,
            "replacement_candidates": 0,
            "time_ms": (time.perf_counter() - started) * 1000.0,
        }
        return self.mst_edges, self.total_cost

    # ------------------------------------------------------------------ #
    # Event dinamis (pola sama dengan StaticKruskal)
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

        self.stats["time_ms"] = (time.perf_counter() - started) * 1000.0
        return mst_edges, total_cost


AlgorithmRegistry.register("static_prim", StaticPrim)
