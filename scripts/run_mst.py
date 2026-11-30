"""CLI runner untuk Minimum Spanning Tree (MST) Jaringan Logistik Trans Papua.

Tugas D1:
- Memuat skenario YAML via ``ScenarioLoader``.
- Menjalankan algoritma MST yang terdaftar di ``AlgorithmRegistry``
  (``static_kruskal``, ``subtree_repair``, ``dynamic_hdt``).
- Sebelum implementasi Peran B digabung ke ``main``, otomatis memakai stand-in
  ``networkx`` (``nx.minimum_spanning_tree``) agar runner, ekspor trace JSON,
  dan pembuatan PNG sudah berfungsi penuh.
- Mencetak tabel edge terpilih + ringkasan perbandingan (Kandidat, SPT, MST).
- Mengekspor trace JSON dan menyimpan visualisasi PNG Matplotlib ke ``output/``
  (headless secara default, tampilkan jendela hanya jika diberi flag ``--show``).

Contoh penggunaan:
    python -m scripts.run_mst
    python -m scripts.run_mst --show
    python -m scripts.run_mst cases/scenarios/advanced/case_mst_papua.yaml -a static_kruskal
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import networkx as nx

import algorithms  # noqa: F401 - memicu registrasi algoritma di AlgorithmRegistry
from algorithms.registry import AlgorithmRegistry
from cases.scenario_loader import ScenarioLoader
from config.settings import BASE_DIR, OUTPUT_DIR
from core.base_algorithm import BaseGraphAlgorithm
from core.graph_model import SpatialGraphModel
from core.mst_visualizer import MSTGraphVisualizer

DEFAULT_MST_SCENARIO = (
    BASE_DIR / "cases" / "scenarios" / "advanced" / "case_mst_papua.yaml"
)
MST_ALGORITHM_KEYS = ("static_kruskal", "static_prim", "subtree_repair", "dynamic_hdt")


class NetworkXStandInKruskal(BaseGraphAlgorithm):
    """Solver stand-in sementara berbasis NetworkX sebelum PR Peran B digabung.

    Mematuhi kontrak antarmuka Bagian 4.1 & 4.2 di PEMBAGIAN_TUGAS_V2.md
    sehingga output trace JSON, statistik, dan daftar edge kompatibel dengan
    CLI runner maupun visualizer web.
    """

    SUPPORTED_EVENT_TYPES = frozenset({"DYNAMIC_EDGE_WEIGHT"})

    def __init__(self, graph_model: SpatialGraphModel):
        super().__init__(graph_model)
        self.stats: Dict[str, Any] = {
            "operations": 0,
            "edges_examined": 0,
            "replacement_candidates": 0,
            "time_ms": 0.0,
        }

    def run(
        self, start_node: Optional[int] = None, goal_node: Optional[int] = None
    ) -> Tuple[List[Tuple[int, int, float]], float]:
        t0 = time.perf_counter()
        undirected = nx.Graph(self.graph)

        # Validasi acuan langsung dengan nx.minimum_spanning_tree
        nx_mst = nx.minimum_spanning_tree(undirected, weight="weight")

        nodes = list(undirected.nodes())
        n_nodes = len(nodes)
        all_edges = sorted(
            (
                (float(data.get("weight", 1.0)), min(u, v), max(u, v))
                for u, v, data in undirected.edges(data=True)
            ),
            key=lambda item: (item[0], item[1], item[2]),
        )

        self.log_step(
            event_type="INITIALIZATION",
            state_mutations={
                "algorithm": "networkx_standin",
                "n_nodes": n_nodes,
                "n_edges": len(all_edges),
            },
        )

        # Union-Find sederhana untuk menghasilkan trace Kruskal deterministik
        parent = {n: n for n in nodes}
        rank = {n: 0 for n in nodes}

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        def union(a: int, b: int) -> bool:
            ra, rb = find(a), find(b)
            if ra == rb:
                return False
            if rank[ra] < rank[rb]:
                parent[ra] = rb
            elif rank[ra] > rank[rb]:
                parent[rb] = ra
            else:
                parent[rb] = ra
                rank[ra] += 1
            return True

        mst_edges: List[Tuple[int, int, float]] = []
        total_cost = 0.0
        rejected_count = 0
        edges_examined = 0
        operations = 0

        for weight, u, v in all_edges:
            edges_examined += 1
            operations += 1
            if union(u, v):
                mst_edges.append((u, v, weight))
                total_cost = round(total_cost + weight, 6)
                self.log_step(
                    event_type="EDGE_ADDED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "total_cost": round(total_cost, 2),
                    },
                )
                if len(mst_edges) == max(n_nodes - 1, 0):
                    break
            else:
                rejected_count += 1
                self.log_step(
                    event_type="EDGE_REJECTED",
                    state_mutations={
                        "edge": [u, v],
                        "weight": weight,
                        "reason": "cycle",
                    },
                )

        # Pastikan total cocok dengan oracle nx.minimum_spanning_tree
        nx_total = sum(float(d["weight"]) for *_, d in nx_mst.edges(data=True))
        if abs(total_cost - nx_total) > 1e-6:
            raise RuntimeError(
                f"Stand-in Kruskal ({total_cost}) berbeda dengan NetworkX ({nx_total})."
            )

        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        self.stats = {
            "operations": operations,
            "edges_examined": edges_examined,
            "replacement_candidates": 0,
            "time_ms": round(elapsed_ms, 4),
        }

        self.log_step(
            event_type="MST_COMPLETE",
            state_mutations={
                "edges_count": len(mst_edges),
                "total_cost": round(total_cost, 2),
                "rejected_count": rejected_count,
            },
        )
        return mst_edges, round(total_cost, 2)

    def handle_dynamic_event(
        self, event_data: Dict[str, Any]
    ) -> Tuple[List[Tuple[int, int, float]], float]:
        u, v = event_data["edge"]
        new_weight = float(event_data["new_weight"])
        old_weight = None
        if self.graph.has_edge(u, v):
            old_weight = float(self.graph[u][v].get("weight", 1.0))
            self.graph[u][v]["weight"] = new_weight
        elif self.graph.has_edge(v, u):
            old_weight = float(self.graph[v][u].get("weight", 1.0))
            self.graph[v][u]["weight"] = new_weight
        else:
            raise KeyError(f"Edge ({u}, {v}) tidak ditemukan pada graf.")

        self.log_step(
            event_type="EVENT_RECEIVED",
            state_mutations={
                "event_id": event_data.get("event_id", "event"),
                "edge": [u, v],
                "old_weight": old_weight,
                "new_weight": new_weight,
            },
        )
        return self.run()


def compute_baseline_metrics(
    graph: nx.Graph, start_node: int = 0
) -> Dict[str, float]:
    """Menghitung total biaya semua edge kandidat dan SPT (Dijkstra) secara dinamis."""
    undirected = nx.Graph(graph)
    candidate_total = sum(
        float(data.get("weight", 1.0)) for *_, data in undirected.edges(data=True)
    )

    spt_total = 0.0
    if start_node in undirected:
        _, paths = nx.single_source_dijkstra(undirected, start_node, weight="weight")
        spt_edges = set()
        for target, path in paths.items():
            if target == start_node or len(path) < 2:
                continue
            for a, b in zip(path[:-1], path[1:]):
                spt_edges.add(tuple(sorted((a, b))))
        spt_total = sum(
            float(undirected[u][v].get("weight", 1.0)) for u, v in spt_edges
        )

    return {
        "candidate_total": round(candidate_total, 2),
        "spt_total": round(spt_total, 2),
        "n_nodes": undirected.number_of_nodes(),
        "n_edges": undirected.number_of_edges(),
    }


def extract_edge_metadata(loader: ScenarioLoader) -> Dict[Tuple[int, int], Dict[str, Any]]:
    """Mengambil atribut tambahan edge (distance_km, duration_min, terrain) dari YAML."""
    topology = loader.data.get("topology", loader.data)
    meta: Dict[Tuple[int, int], Dict[str, Any]] = {}
    for edge in topology.get("edges", []):
        key = tuple(sorted((int(edge["from"]), int(edge["to"]))))
        meta[key] = {
            "distance_km": edge.get("distance_km"),
            "duration_min": edge.get("duration_min"),
            "terrain": edge.get("terrain"),
        }
    return meta


def resolve_target_algorithms(requested: Optional[str]) -> List[str]:
    """Menentukan daftar algoritma MST yang akan dijalankan."""
    available = set(AlgorithmRegistry.available())

    if requested and requested.lower() != "all":
        if requested == "networkx_standin":
            return ["networkx_standin"]
        try:
            AlgorithmRegistry.resolve(requested)
            return [requested]
        except KeyError:
            print(
                f"[INFO] Algoritma '{requested}' belum terdaftar di AlgorithmRegistry "
                f"(tersedia: {sorted(available)}). Menggunakan stand-in NetworkX."
            )
            return ["networkx_standin"]

    registered_mst = [name for name in MST_ALGORITHM_KEYS if name in available]
    if registered_mst:
        return registered_mst

    print(
        "[INFO] Algoritma MST Peran B (static_kruskal/subtree_repair/dynamic_hdt) "
        "belum terdaftar di AlgorithmRegistry. Menggunakan stand-in NetworkX."
    )
    return ["networkx_standin"]


def create_solver(algo_name: str, model: SpatialGraphModel) -> BaseGraphAlgorithm:
    """Membuat instance solver dari registry atau stand-in NetworkX."""
    if algo_name == "networkx_standin":
        return NetworkXStandInKruskal(model)
    return AlgorithmRegistry.create(algo_name, model)


def print_mst_table(
    mst_edges: Sequence[Tuple[int, int, float]],
    model: SpatialGraphModel,
    edge_meta: Dict[Tuple[int, int], Dict[str, Any]],
    total_cost: float,
    baseline: Dict[str, float],
    algo_name: str,
    title: str,
) -> None:
    """Mencetak tabel edge MST terpilih dan ringkasan perbandingan ke konsol."""
    graph = model.nx_graph
    sorted_edges = sorted(mst_edges, key=lambda e: (float(e[2]), min(e[0], e[1]), max(e[0], e[1])))

    print("=" * 94)
    print(f"SKENARIO  : {title}")
    print(f"ALGORITMA : {algo_name}")
    print("=" * 94)
    header = (
        f"{'#':>2} | {'Dari':<20} | {'Ke':<20} | {'Jarak (km)':>10} | "
        f"{'Medan':>5} | {'Bobot':>8} | {'Kumulatif':>10}"
    )
    print(header)
    print("-" * len(header))

    cumulative = 0.0
    for idx, (u, v, weight) in enumerate(sorted_edges, start=1):
        w = float(weight)
        cumulative += w
        label_u = graph.nodes[u].get("label", str(u))
        label_v = graph.nodes[v].get("label", str(v))
        meta = edge_meta.get(tuple(sorted((u, v))), {})
        km_str = f"{meta['distance_km']:.2f}" if meta.get("distance_km") is not None else "-"
        terrain_str = f"{meta['terrain']:.1f}" if meta.get("terrain") is not None else "-"
        print(
            f"{idx:>2} | {label_u:<20} | {label_v:<20} | {km_str:>10} | "
            f"{terrain_str:>5} | {w:>8.1f} | {cumulative:>10.1f}"
        )

    print("-" * len(header))
    cand = baseline["candidate_total"]
    spt = baseline["spt_total"]
    hemat_cand = (1.0 - total_cost / cand) * 100.0 if cand > 0 else 0.0
    hemat_spt = (1.0 - total_cost / spt) * 100.0 if spt > 0 else 0.0

    print(f"Jumlah edge MST      : {len(sorted_edges)} (dari {baseline['n_edges']} kandidat, {baseline['n_nodes']} titik)")
    print(f"Total biaya MST      : {total_cost:,.1f}")
    print(f"Total semua kandidat : {cand:,.1f}  -> MST lebih hemat {hemat_cand:.1f}%")
    print(f"Total SPT (Dijkstra) : {spt:,.1f}  -> MST lebih hemat {hemat_spt:.1f}%")
    print("=" * 94)


def run_mst_scenario(
    yaml_path: Path,
    algorithm_arg: Optional[str] = None,
    output_dir: Path = OUTPUT_DIR,
    save_plot: bool = True,
    show_plot: bool = False,
) -> Dict[str, Dict[str, Any]]:
    """Menjalankan skenario MST lengkap (solve, cetak tabel, ekspor trace, simpan PNG)."""
    loader = ScenarioLoader(yaml_path)
    metadata = loader.get_metadata()
    plan = loader.get_execution_plan()
    edge_meta = extract_edge_metadata(loader)

    case_id = metadata.get("case_id", yaml_path.stem)
    title = metadata.get("title", case_id)
    start_node = int(plan.get("start_node", 0))
    events = plan.get("events", []) or []

    algo_names = resolve_target_algorithms(algorithm_arg)
    results: Dict[str, Dict[str, Any]] = {}

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    for algo_name in algo_names:
        # Bangun ulang graph_model agar tiap algoritma mendapat graf awal yang bersih
        model = loader.build_graph_model()
        baseline = compute_baseline_metrics(model.nx_graph, start_node=start_node)
        solver = create_solver(algo_name, model)

        mst_edges, total_cost = solver.run()

        print_mst_table(
            mst_edges=mst_edges,
            model=model,
            edge_meta=edge_meta,
            total_cost=total_cost,
            baseline=baseline,
            algo_name=algo_name,
            title=title,
        )

        # Proses event dinamis jika tersedia di YAML (untuk skenario A8 nantinya)
        dynamic_steps = []
        for idx, event in enumerate(events, start=1):
            target_edge = tuple(event["target_edge"])
            event_data = {
                "event_id": event.get("event_id", f"event_{idx}"),
                "edge": target_edge,
                "new_weight": float(event["new_weight"]),
            }
            mst_edges, total_cost = solver.handle_dynamic_event(event_data)
            dynamic_steps.append(
                {
                    "event_id": event_data["event_id"],
                    "edge": list(target_edge),
                    "new_weight": event_data["new_weight"],
                    "total_cost": round(float(total_cost), 2),
                    "edges_count": len(mst_edges),
                }
            )
            print(
                f"  [EVENT {idx}: {event_data['event_id']}] edge={target_edge} "
                f"-> bobot={event_data['new_weight']} | Total MST baru={total_cost:,.1f}"
            )

        # Ekspor trace JSON ke folder output/
        trace_filename = f"output_{case_id}_{algo_name}.json"
        trace_meta = {
            **metadata,
            "algorithm": algo_name,
            "solver_class": solver.__class__.__name__,
            "mst_total_cost": round(float(total_cost), 2),
            "mst_edges_count": len(mst_edges),
            "baseline_candidate_total": baseline["candidate_total"],
            "baseline_spt_total": baseline["spt_total"],
            "stats": getattr(solver, "stats", {}),
        }
        trace_path = solver.export_trace_json(trace_filename, metadata=trace_meta)
        print(f"[TRACE] Tersimpan di: {trace_path}")

        # Simpan gambar PNG Matplotlib (tanpa plt.show kecuali --show)
        png_path: Optional[Path] = None
        if save_plot:
            viz = MSTGraphVisualizer(model.nx_graph)
            png_path = output_dir / f"mst_{case_id}_{algo_name}.png"
            viz.save_mst_plot(
                mst_edges=mst_edges,
                output_path=png_path,
                title=title,
                algorithm_name=algo_name,
                total_cost=total_cost,
                candidate_cost=baseline["candidate_total"],
                spt_cost=baseline["spt_total"],
                show=show_plot,
            )
            print(f"[PNG]   Tersimpan di: {png_path}")

        results[algo_name] = {
            "mst_edges": mst_edges,
            "total_cost": total_cost,
            "baseline": baseline,
            "dynamic_steps": dynamic_steps,
            "trace_path": trace_path,
            "png_path": png_path,
        }

    return results


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="scripts.run_mst",
        description="Runner CLI untuk optimasi jaringan logistik Trans Papua (MST).",
    )
    parser.add_argument(
        "scenario",
        nargs="?",
        default=str(DEFAULT_MST_SCENARIO),
        help=f"Path skenario YAML MST (default: {DEFAULT_MST_SCENARIO.name}).",
    )
    parser.add_argument(
        "-a",
        "--algorithm",
        default=None,
        help=(
            "Nama algoritma di registry (static_kruskal, static_prim, subtree_repair, "
            "dynamic_hdt, atau 'all'). Default: jalankan semua algoritma MST yang tersedia "
            "(atau stand-in NetworkX jika belum ada)."
        ),
    )
    parser.add_argument(
        "--show",
        action="store_true",
        help="Tampilkan jendela Matplotlib secara interaktif setelah menyimpan PNG.",
    )
    parser.add_argument(
        "--no-plot",
        action="store_true",
        help="Lewati pembuatan file gambar PNG Matplotlib.",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> None:
    args = build_parser().parse_args(argv)
    yaml_path = Path(args.scenario)
    if not yaml_path.exists():
        sys.exit(f"File skenario tidak ditemukan: {yaml_path}")

    run_mst_scenario(
        yaml_path=yaml_path,
        algorithm_arg=args.algorithm,
        save_plot=not args.no_plot,
        show_plot=args.show,
    )


if __name__ == "__main__":
    main(sys.argv[1:])
