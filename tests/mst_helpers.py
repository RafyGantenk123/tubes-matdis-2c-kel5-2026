"""Helper bersama untuk test MST (C3/C4/C5)."""
import random

import networkx as nx

from core.graph_model import SpatialGraphModel

ALGOS = ("static_kruskal", "subtree_repair", "dynamic_hdt")
CLOSED_WEIGHT = 1e6  # "ditutup" = bobot sangat besar, edge tetap ada -> graf tetap terhubung


def available(name):
    import algorithms  # noqa: F401  (memicu registrasi)
    from algorithms.registry import AlgorithmRegistry
    return name in AlgorithmRegistry.available()


def make_solver(name, model):
    import algorithms  # noqa: F401
    from algorithms.registry import AlgorithmRegistry
    return AlgorithmRegistry.create(name, model)


def model_from_nx(g: nx.Graph) -> SpatialGraphModel:
    m = SpatialGraphModel()
    for n in g.nodes:
        m.add_spatial_node(n, label=f"N{n}", pos=(140.0, -2.0))
    for u, v, d in g.edges(data=True):
        m.add_weighted_edge(u, v, d["weight"])
    return m


def edge_set(edges):
    return {frozenset((u, v)) for u, v, *_ in edges}


def total(edges):
    return sum(w for *_, w in edges)


def random_connected_graph(rng: random.Random, n: int) -> nx.Graph:
    g = nx.Graph()
    g.add_nodes_from(range(n))
    order = list(range(n)); rng.shuffle(order)
    for i in range(1, n):  # pohon acak -> pasti terhubung
        g.add_edge(order[i], order[rng.randrange(i)], weight=round(rng.uniform(1, 100), 1))
    for _ in range(rng.randint(n, 3 * n)):
        u, v = rng.sample(range(n), 2)
        if not g.has_edge(u, v):
            g.add_edge(u, v, weight=round(rng.uniform(1, 100), 1))
    return g


def random_update(rng: random.Random, g: nx.Graph):
    u, v = rng.choice(list(g.edges))
    old = g[u][v]["weight"]
    kind = rng.choice(("naik", "turun", "tutup"))
    if kind == "naik":
        new = round(old * rng.uniform(1.1, 3.0), 1)
    elif kind == "turun":
        new = round(max(0.1, old * rng.uniform(0.1, 0.9)), 1)
    else:
        new = CLOSED_WEIGHT
    return (u, v), new
