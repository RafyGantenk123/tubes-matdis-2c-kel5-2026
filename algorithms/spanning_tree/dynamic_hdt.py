"""Pemeliharaan MST dinamis bergaya Holm-de Lichtenberg-Thorup (HDT).

Versi disederhanakan untuk n kecil (n = 21 pada data Papua):

* setiap edge memiliki **level** ``0 .. L`` dengan ``L = ceil(log2(n)) + 1``;
  semua edge mulai di level 0, edge pengganti dinaikkan satu level di atas
  edge yang dilepas (aturan penyederhanaan), dan level itu ikut tercatat di trace;
* edge pengganti dicari hanya pada edge non-pohon yang menyentuh **sisi kecil**
  potongan (setiap edge penyambung pasti menyentuhnya), memakai indeks bobot
  yang dibangun sekali di ``run()`` — tanpa menyalin/mengurutkan graf per event;
* **Euler tour tree tidak diimplementasikan**; penggantinya penelusuran pohon
  BFS biasa yang O(n) per operasi. Alasannya: n = 21 sehingga keuntungan
  amortisasi polilogaritmik tidak terasa, sedangkan correctness (hasil sama
  dengan NetworkX) tetap dapat dijamin. Rincian ada di
  ``docs/LAPORAN_ALGORITMA.md``.

Catatan jujur soal level: hierarki level HDT **tidak** dipakai untuk berhenti
pada level pertama yang berisi kandidat, karena level tidak mengurutkan bobot;
melakukannya bisa memilih pengganti yang bukan termurah. Karena itu seluruh
kandidat di sisi kecil tetap dibandingkan, dan level hanya menentukan level
promosi serta isi trace.
"""
import math
import time

from algorithms.registry import AlgorithmRegistry
from algorithms.spanning_tree._common import (
    build_adjacency,
    cut_components,
    graph_index,
    kruskal_scan,
    min_crossing_edge,
    mst_total,
    new_counter,
    normalize,
    path_between,
    read_weight,
    resolve_edge,
    set_weight,
    sort_steps,
    sorted_edges,
)
from core.base_algorithm import BaseGraphAlgorithm


class DynamicHDT(BaseGraphAlgorithm):
    """MST dinamis bergaya HDT: level edge + pencarian pengganti di sisi kecil."""

    SUPPORTED_EVENT_TYPES = frozenset({"DYNAMIC_EDGE_WEIGHT"})

    def __init__(self, model):
        super().__init__(model)
        node_count = max(len(self.graph.nodes), 2)
        self.max_level = max(1, math.ceil(math.log2(node_count)) + 1)
        self.level = {}
        self.mst_edges = []
        self.total_cost = 0.0
        self.tree = {}
        self.tree_edges = set()
        self.nodes = []
        self.weights = {}
        self.adjacency = {}
        self.run_index = 0
        self.stats = {
            "operations": 0,
            "edges_examined": 0,
            "replacement_candidates": 0,
            "time_ms": 0.0,
        }

    # ------------------------------------------------------------------ #
    # Pohon awal
    # ------------------------------------------------------------------ #
    def run(self, start_node=None, goal_node=None):
        started = time.perf_counter()
        self.run_index += 1

        self.nodes, self.weights, self.adjacency = graph_index(self.graph)
        nodes = self.nodes
        edges = sorted_edges(self.weights)

        self.log_step(
            event_type="INITIALIZATION",
            state_mutations={
                "algorithm": "dynamic_hdt",
                "n_nodes": len(nodes),
                "n_edges": len(edges),
                "run_index": self.run_index,
                "max_level": self.max_level,
                "mode": "full_rebuild",
            },
        )

        mst_edges, total_cost, rejected, trace, operations = kruskal_scan(nodes, edges)

        for event_type, u, v, weight, cumulative, count in trace:
            if event_type == "EDGE_ADDED":
                self.log_step(
                    event_type="EDGE_ADDED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "total_cost": cumulative,
                        "edges_count": count,
                        "level": 0,
                    },
                )
            else:
                self.log_step(
                    event_type="EDGE_REJECTED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "reason": "cycle",
                        "total_cost": cumulative,
                        "level": 0,
                    },
                )

        # Semua edge mulai pada level 0.
        self.level = {normalize(u, v): 0 for _, u, v in edges}
        self._adopt(nodes, mst_edges)

        if len(mst_edges) < len(nodes) - 1:
            self.log_step(
                event_type="DISCONNECTED",
                state_mutations={
                    "components": self._components(nodes),
                    "edges_count": len(mst_edges),
                    "expected_edges": len(nodes) - 1,
                },
            )

        self.log_step(
            event_type="MST_COMPLETE",
            state_mutations={
                "edges_count": len(self.mst_edges),
                "total_cost": self.total_cost,
                "rejected_count": rejected,
                "edges_examined": len(trace),
                "max_level": self.max_level,
            },
        )

        # Definisi operasi sama dengan algoritma lain: taksiran biaya pengurutan
        # + panggilan find/union + edge yang dipindai.
        self.stats = {
            "operations": sort_steps(len(edges)) + operations + len(trace),
            "edges_examined": len(trace),
            "replacement_candidates": 0,
            "time_ms": (time.perf_counter() - started) * 1000.0,
        }
        return self.mst_edges, self.total_cost

    # ------------------------------------------------------------------ #
    # Event dinamis
    # ------------------------------------------------------------------ #
    def handle_dynamic_event(self, event_data):
        started = time.perf_counter()
        counter = new_counter()

        u, v = resolve_edge(self.graph, tuple(event_data["edge"]))
        new_weight = float(event_data["new_weight"])
        old_weight = read_weight(self.graph, u, v)
        key = normalize(u, v)
        was_tree = key in self.tree_edges

        before = {normalize(a, b) for a, b, _ in self.mst_edges}
        set_weight(self.graph, u, v, new_weight)
        self.weights[key] = new_weight

        self.log_step(
            event_type="EVENT_RECEIVED",
            state_mutations={
                "event_id": event_data.get("event_id", event_data.get("step")),
                "edge": [u, v],
                "old_weight": old_weight,
                "new_weight": new_weight,
                "was_tree_edge": was_tree,
                "level": self.level.get(key, 0),
            },
        )

        if was_tree:
            self._update_edge_weight(u, v, new_weight)
            if new_weight > old_weight:
                self._repair_tree_edge(u, v, new_weight, old_weight, counter)
            else:
                self.log_step(
                    event_type="NO_CHANGE",
                    state_mutations={
                        "reason": "edge pohon turun; struktur MST tidak berubah",
                        "edge": [u, v],
                        "level": self.level.get(key, 0),
                        "total_cost": self.total_cost,
                    },
                )
        else:
            if new_weight < old_weight:
                self._repair_non_tree_edge(u, v, new_weight, counter)
            else:
                self.log_step(
                    event_type="NO_CHANGE",
                    state_mutations={
                        "reason": "edge non-pohon naik; struktur MST tidak berubah",
                        "edge": [u, v],
                        "level": self.level.get(key, 0),
                        "total_cost": self.total_cost,
                    },
                )

        after = {normalize(a, b) for a, b, _ in self.mst_edges}
        changed = len(before.symmetric_difference(after)) // 2

        self.log_step(
            event_type="MST_UPDATED",
            state_mutations={"total_cost": self.total_cost, "edges_changed": changed},
        )

        self.stats = {
            "operations": counter["visits"] + counter["scans"],
            "edges_examined": counter["candidates"],
            "replacement_candidates": counter["candidates"],
            "time_ms": (time.perf_counter() - started) * 1000.0,
        }
        return self.mst_edges, self.total_cost

    # ------------------------------------------------------------------ #
    # Kasus 1: edge pohon naik / ditutup
    # ------------------------------------------------------------------ #
    def _repair_tree_edge(self, u, v, new_weight, old_weight, counter):
        removed_level = self.level.get(normalize(u, v), 0)
        best, candidates, side_a, side_b = self._find_replacement(u, v, counter)

        if best is None or best[0] >= new_weight:
            reason = (
                "tidak ada edge pengganti; graf tetap memakai edge ini"
                if best is None
                else "edge pohon tetap yang termurah melintasi potongan"
            )
            self.log_step(
                event_type="NO_CHANGE",
                state_mutations={
                    "reason": reason,
                    "edge": [u, v],
                    "level": removed_level,
                    "total_cost": self.total_cost,
                },
            )
            return

        weight, a, b = best

        self._remove_tree_edge(u, v)
        self.log_step(
            event_type="TREE_EDGE_REMOVED",
            state_mutations={
                "edge": [u, v],
                "weight": new_weight,
                "previous_weight": old_weight,
                "level": removed_level,
                "components": [side_a, side_b],
            },
        )

        # Aturan penyederhanaan: edge pengganti dinaikkan satu level di atas
        # edge yang dilepas.
        promoted_level = min(self.max_level, removed_level + 1)
        self._add_tree_edge(a, b, weight, promoted_level)
        self.mst_edges = [edge for edge in self.mst_edges if normalize(edge[0], edge[1]) != normalize(u, v)]
        self.mst_edges.append((a, b, weight))
        self.total_cost = mst_total(self.mst_edges)

        self.log_step(
            event_type="REPLACEMENT_FOUND",
            state_mutations={
                "removed": [u, v],
                "added": [a, b],
                "weight": weight,
                "removed_weight": new_weight,
                "level": promoted_level,
                "candidates_checked": candidates,
                "total_cost": self.total_cost,
            },
        )

    def _find_replacement(self, u, v, counter):
        """Edge non-pohon termurah yang melintasi potongan ``(u, v)``.

        Hanya edge yang menyentuh sisi potongan yang lebih kecil yang dipindai;
        seluruh kandidat dibandingkan (tanpa early-exit per level) agar hasilnya
        benar-benar edge termurah.
        """
        side_a, side_b = cut_components(self.tree, self.nodes, u, v, counter)
        small = side_a if len(side_a) <= len(side_b) else side_b

        best, _, candidates = min_crossing_edge(
            self.adjacency, self.weights, small, self.tree_edges, counter
        )
        return best, candidates, side_a, side_b

    # ------------------------------------------------------------------ #
    # Kasus 2: edge non-pohon turun
    # ------------------------------------------------------------------ #
    def _repair_non_tree_edge(self, u, v, new_weight, counter):
        path = path_between(self.tree, u, v, counter)
        if path is None:
            self.log_step(
                event_type="NO_CHANGE",
                state_mutations={
                    "reason": "edge tidak membentuk siklus; graf tidak terhubung",
                    "edge": [u, v],
                    "total_cost": self.total_cost,
                },
            )
            return

        heaviest = max(path, key=lambda e: (e[2], e[0], e[1]))
        examined = len(path)

        if heaviest[2] <= new_weight:
            self.log_step(
                event_type="NO_CHANGE",
                state_mutations={
                    "reason": "edge baru tidak lebih ringan dari edge terberat pada siklus",
                    "edge": [u, v],
                    "heaviest_on_cycle": [heaviest[0], heaviest[1]],
                    "heaviest_weight": heaviest[2],
                    "total_cost": self.total_cost,
                },
            )
            return

        removed_u, removed_v, removed_weight = heaviest
        removed_level = self.level.get(normalize(removed_u, removed_v), 0)
        added_level = self.level.get(normalize(u, v), 0)

        self._remove_tree_edge(removed_u, removed_v)
        self._add_tree_edge(u, v, new_weight, min(self.max_level, max(added_level, removed_level)))

        self.mst_edges = [
            edge
            for edge in self.mst_edges
            if normalize(edge[0], edge[1]) != normalize(removed_u, removed_v)
        ]
        self.mst_edges.append((u, v, new_weight))
        self.total_cost = mst_total(self.mst_edges)

        self.log_step(
            event_type="EDGE_SWAPPED",
            state_mutations={
                "added": [u, v],
                "removed": [removed_u, removed_v],
                "weight": new_weight,
                "removed_weight": removed_weight,
                "level": self.level.get(normalize(u, v), 0),
                "candidates_checked": examined,
                "total_cost": self.total_cost,
            },
        )

    # ------------------------------------------------------------------ #
    # Struktur pohon & level edge
    # ------------------------------------------------------------------ #
    def _adopt(self, nodes, mst_edges):
        self.mst_edges = list(mst_edges)
        self.total_cost = mst_total(self.mst_edges)
        self.tree = build_adjacency(nodes, self.mst_edges)
        self.tree_edges = {normalize(u, v) for u, v, _ in self.mst_edges}
        for u, v, _ in self.mst_edges:
            self.level.setdefault(normalize(u, v), 0)

    def _add_tree_edge(self, u, v, weight, level):
        self.tree[u][v] = weight
        self.tree[v][u] = weight
        self.tree_edges.add(normalize(u, v))
        self.level[normalize(u, v)] = min(self.max_level, level)

    def _remove_tree_edge(self, u, v):
        self.tree[u].pop(v, None)
        self.tree[v].pop(u, None)
        self.tree_edges.discard(normalize(u, v))

    def _update_edge_weight(self, u, v, weight):
        if v in self.tree[u]:
            self.tree[u][v] = weight
            self.tree[v][u] = weight
        key = normalize(u, v)
        self.mst_edges = [
            (a, b, weight if normalize(a, b) == key else w) for a, b, w in self.mst_edges
        ]
        self.total_cost = mst_total(self.mst_edges)

    def _components(self, nodes):
        seen = set()
        components = []
        for start in nodes:
            if start in seen:
                continue
            stack = [start]
            seen.add(start)
            component = []
            while stack:
                node = stack.pop()
                component.append(node)
                for neighbour in self.tree[node]:
                    if neighbour not in seen:
                        seen.add(neighbour)
                        stack.append(neighbour)
            components.append(sorted(component))
        return components


AlgorithmRegistry.register("dynamic_hdt", DynamicHDT)
