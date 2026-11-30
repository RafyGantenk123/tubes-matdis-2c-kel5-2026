"""Utilitas internal algoritma spanning tree.

Modul ini bukan bagian kontrak publik; isinya dipakai bersama oleh
``static_kruskal``, ``subtree_repair``, dan ``dynamic_hdt`` agar ketiganya
memakai representasi edge, aturan tie-break, dan definisi operasi yang sama:

* satu edge unik per pasangan node, disimpan sebagai ``(a, b)`` dengan ``a < b``;
* urutan evaluasi selalu ``(bobot, a, b)`` sehingga hasil deterministik
  (lihat ``docs/TRACE_CONTRACT.md`` bagian aturan tie);
* indeks graf (``nodes``, ``weights``, ``adjacency``) dibangun sekali per
  ``run()`` sehingga pencarian pengganti tidak perlu menyalin dan mengurutkan
  seluruh edge pada setiap event;
* pencarian edge lintas-potongan hanya memindai edge yang menyentuh sisi
  potongan yang lebih kecil (setiap edge penyambung pasti menyentuh sisi itu).
"""
import math
from collections import deque
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

Edge = Tuple[int, int, float]


def normalize(u: int, v: int) -> Tuple[int, int]:
    """Kunci edge tak berarah dengan endpoint terurut naik."""
    return (u, v) if u <= v else (v, u)


def graph_index(graph):
    """Indeks graf: ``(nodes, weights, adjacency)``.

    ``weights`` memetakan kunci edge terurut ke bobot; bila kedua arah ada
    dengan bobot berbeda, bobot terkecil yang dipakai agar MST konsisten.
    ``adjacency`` adalah adjacency tak berarah seluruh graf (bukan hanya pohon).
    """
    nodes = sorted(graph.nodes)
    weights: Dict[Tuple[int, int], float] = {}
    for u, v, data in graph.to_undirected().edges(data=True):
        key = normalize(u, v)
        weight = float(data.get("weight", 1.0))
        if key not in weights or weight < weights[key]:
            weights[key] = weight

    adjacency = {node: {} for node in nodes}
    for (a, b), weight in weights.items():
        adjacency[a][b] = weight
        adjacency[b][a] = weight

    return nodes, weights, adjacency


def sorted_edges(weights: Dict[Tuple[int, int], float]) -> List[Edge]:
    """Daftar ``(bobot, a, b)`` terurut menurut aturan tie kontrak."""
    edges = [(weight, a, b) for (a, b), weight in weights.items()]
    edges.sort(key=lambda e: (e[0], e[1], e[2]))
    return edges


def graph_edges(graph) -> List[Edge]:
    """Ambil semua edge unik dari graf model, urut ``(bobot, a, b)``."""
    _, weights, _ = graph_index(graph)
    return sorted_edges(weights)


def sort_steps(n_edges: int) -> int:
    """Taksiran langkah dasar untuk satu kali pengurutan ``n_edges`` edge."""
    return int(round(n_edges * math.log2(max(n_edges, 2))))


def new_counter() -> Dict[str, int]:
    """Penghitung langkah dasar.

    ``visits`` = node dikunjungi saat penelusuran, ``scans`` = edge dipindai,
    ``candidates`` = edge lintas-potongan non-pohon yang diuji.
    """
    return {"visits": 0, "scans": 0, "candidates": 0}


class UnionFind:
    """Union-Find dengan path compression + union by rank, sekaligus pencatat operasi."""

    def __init__(self, nodes: Iterable[int]):
        self.parent = {n: n for n in nodes}
        self.rank = {n: 0 for n in nodes}
        self.operations = 0

    def find(self, x: int) -> int:
        self.operations += 1
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, u: int, v: int) -> bool:
        self.operations += 1
        root_u, root_v = self.find(u), self.find(v)
        if root_u == root_v:
            return False
        if self.rank[root_u] < self.rank[root_v]:
            self.parent[root_u] = root_v
        elif self.rank[root_u] > self.rank[root_v]:
            self.parent[root_v] = root_u
        else:
            self.parent[root_v] = root_u
            self.rank[root_u] += 1
        return True


def kruskal_scan(nodes: Sequence[int], edges: Sequence[Edge]):
    """Kruskal penuh untuk membangun MST awal.

    Mengembalikan ``(mst_edges, total_cost, rejected_count, trace, operations)``.
    ``trace`` berisi tuple ``(event_type, u, v, weight, cumulative_cost, count)``
    dengan ``event_type`` bernilai ``EDGE_ADDED`` atau ``EDGE_REJECTED``.
    """
    uf = UnionFind(nodes)
    total_nodes = len(nodes)
    mst_edges: List[Edge] = []
    total_cost = 0.0
    rejected = 0
    accepted = 0
    trace = []

    for weight, u, v in edges:
        if uf.union(u, v):
            mst_edges.append((u, v, weight))
            total_cost += weight
            accepted += 1
            trace.append(("EDGE_ADDED", u, v, weight, total_cost, accepted))
            if accepted == total_nodes - 1:
                break
        else:
            rejected += 1
            trace.append(("EDGE_REJECTED", u, v, weight, total_cost, accepted))

    return mst_edges, total_cost, rejected, trace, uf.operations


def build_adjacency(nodes: Iterable[int], edges: Sequence[Edge]) -> Dict[int, Dict[int, float]]:
    """Adjacency pohon: ``adj[u][v] = bobot``."""
    adj = {n: {} for n in nodes}
    for u, v, weight in edges:
        adj[u][v] = weight
        adj[v][u] = weight
    return adj


def path_between(
    adj: Dict[int, Dict[int, float]],
    start: int,
    goal: int,
    counter: Optional[Dict[str, int]] = None,
) -> Optional[List[Edge]]:
    """Daftar edge pohon pada jalur ``start -> goal`` (BFS), ``None`` bila terputus."""
    if start == goal:
        return []

    previous = {start: None}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        if counter is not None:
            counter["visits"] += 1
        for neighbour in adj[node]:
            if counter is not None:
                counter["scans"] += 1
            if neighbour in previous:
                continue
            previous[neighbour] = node
            if neighbour == goal:
                path: List[Edge] = []
                current = goal
                while previous[current] is not None:
                    parent = previous[current]
                    path.append((min(parent, current), max(parent, current), adj[parent][current]))
                    current = parent
                path.reverse()
                return path
            queue.append(neighbour)
    return None


def cut_components(
    adj: Dict[int, Dict[int, float]],
    nodes: Sequence[int],
    a: int,
    b: int,
    counter: Optional[Dict[str, int]] = None,
):
    """Dua sisi pohon setelah edge ``(a, b)`` dilepas.

    Sisi pertama adalah komponen yang memuat ``a``; sisi kedua adalah seluruh
    node sisanya (biasanya komponen yang memuat ``b``).
    """
    blocked = normalize(a, b)
    seen = {a}
    queue = deque([a])
    while queue:
        node = queue.popleft()
        if counter is not None:
            counter["visits"] += 1
        for neighbour in adj[node]:
            if counter is not None:
                counter["scans"] += 1
            if normalize(node, neighbour) == blocked or neighbour in seen:
                continue
            seen.add(neighbour)
            queue.append(neighbour)

    side_a = sorted(seen)
    side_b = sorted(n for n in nodes if n not in seen)
    return side_a, side_b


def min_crossing_edge(
    adjacency: Dict[int, Dict[int, float]],
    weights: Dict[Tuple[int, int], float],
    small_side: Iterable[int],
    tree_edges,
    counter: Optional[Dict[str, int]] = None,
):
    """Edge non-pohon termurah yang melintasi potongan, hanya dari sisi kecil.

    Setiap edge penyambung punya satu endpoint di tiap sisi, jadi memindai
    seluruh edge yang menyentuh sisi kecil sudah cukup. Hasil:
    ``(best, scanned, candidates)`` dengan ``best = (bobot, a, b)`` atau
    ``None``, memakai aturan tie kontrak.
    """
    inside = set(small_side)
    best = None
    scanned = 0
    candidates = 0
    for a in sorted(inside):
        for b in adjacency[a]:
            scanned += 1
            if b in inside:
                continue
            key = normalize(a, b)
            if key in tree_edges:
                continue
            candidates += 1
            candidate = (weights[key], key[0], key[1])
            if best is None or candidate < best:
                best = candidate

    if counter is not None:
        counter["scans"] += scanned
        counter["candidates"] += candidates
    return best, scanned, candidates


def resolve_edge(graph, raw_edge) -> Tuple[int, int]:
    """Orientasi edge sesuai arah penyimpanan di graf skenario."""
    u, v = raw_edge
    if graph.has_edge(u, v):
        return u, v
    if graph.has_edge(v, u):
        return v, u
    raise KeyError(f"Edge ({u}, {v}) tidak ada di graf skenario.")


def read_weight(graph, u: int, v: int) -> float:
    """Bobot edge, mengikuti arah penyimpanan di graf skenario."""
    if graph.has_edge(u, v):
        return float(graph[u][v].get("weight", 1.0))
    return float(graph[v][u].get("weight", 1.0))


def set_weight(graph, u: int, v: int, weight: float) -> None:
    """Tulis bobot ke semua arah edge yang ada di graf skenario."""
    for a, b in ((u, v), (v, u)):
        if graph.has_edge(a, b):
            graph[a][b]["weight"] = weight


def mst_total(edges: Iterable[Edge]) -> float:
    """Total bobot MST, dihitung ulang dari daftar edge.

    Perhitungan ulang (bukan ``total - lama + baru``) membuat bobot ``inf``
    tetap benar: ``inf - inf`` menghasilkan ``nan``.
    """
    return sum(weight for _, _, weight in edges)
