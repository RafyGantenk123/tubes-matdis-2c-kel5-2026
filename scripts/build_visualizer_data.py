"""Builder data untuk aplikasi visualisasi web MST (``visualizer/data/data.js``).

Tugas D2:
Menggabungkan seluruh sumber data proyek menjadi satu berkas JavaScript
(``window.MST_DATA = {...};``) agar ``visualizer/index.html`` bisa dibuka
langsung lewat klik dua kali di browser (``file://``) tanpa perlu server backend.

Sumber yang digabungkan:
1. Skenario statis (``cases/scenarios/advanced/case_mst_papua.yaml``) + metadata
   medan titik dari ``data/nodes.yaml``.
2. Geometri jalur jalan asli (``data/route_geometry.json`` buatan A7). Jika belum
   tersedia, otomatis memakai fallback garis lurus antar koordinat titik.
3. Trace langkah algoritma (``static_kruskal``, ``subtree_repair``, ``dynamic_hdt``)
   dari ``AlgorithmRegistry``. Sebelum PR Peran B digabung, ``static_kruskal``
   otomatis dibuat memakai stand-in NetworkX.
4. Skenario dinamis (``cases/scenarios/advanced/case_mst_papua_dynamic.yaml``) &
   acuan ``data/laporan/dynamic_expected.json`` buatan A8 (jika sudah tersedia).
5. Validasi Google Maps ``data/validasi_edge.json`` buatan A9 (opsional).
6. Ringkasan perbandingan biaya (Semua Kandidat, SPT/Dijkstra, MST) yang
   **dihitung langsung oleh kode** (tidak di-hardcode).

Contoh penggunaan:
    python -m scripts.build_visualizer_data
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import networkx as nx
import yaml

import algorithms  # noqa: F401 - memicu registrasi algoritma di AlgorithmRegistry
from algorithms.registry import AlgorithmRegistry
from cases.scenario_loader import ScenarioLoader
from config.settings import BASE_DIR
from core.mst_visualizer import CATEGORY_COLORS, infer_node_categories
from scripts.run_mst import (
    DEFAULT_MST_SCENARIO,
    MST_ALGORITHM_KEYS,
    NetworkXStandInKruskal,
    compute_baseline_metrics,
)

DEFAULT_NODES_YAML = BASE_DIR / "data" / "nodes.yaml"
DEFAULT_ROUTE_GEOMETRY = BASE_DIR / "data" / "route_geometry.json"
DEFAULT_DYNAMIC_SCENARIO = (
    BASE_DIR / "cases" / "scenarios" / "advanced" / "case_mst_papua_dynamic.yaml"
)
DEFAULT_DYNAMIC_EXPECTED = BASE_DIR / "data" / "dynamic_expected.json"
FALLBACK_DYNAMIC_EXPECTED = BASE_DIR / "data" / "laporan" / "dynamic_expected.json"
DEFAULT_GMAPS_VALIDATION = BASE_DIR / "data" / "validasi_edge.json"
DEFAULT_OUTPUT_JS = BASE_DIR / "visualizer" / "data" / "data.js"


def edge_key(u: int, v: int) -> str:
    """Mengembalikan kunci edge terkanonisasi berformat 'i-j' dengan i < j."""
    a, b = (int(u), int(v)) if int(u) < int(v) else (int(v), int(u))
    return f"{a}-{b}"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Menghitung jarak garis lurus (km) antara dua koordinat GPS (Haversine)."""
    r_km = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(p1) * math.cos(p2) * math.sin(dlon / 2.0) ** 2
    )
    return 2.0 * r_km * math.asin(math.sqrt(a))


def decode_polyline(encoded: str, precision: int = 5) -> List[List[float]]:
    """Mendekode Google/ORS encoded polyline menjadi daftar ``[[lat, lon], ...]``."""
    if not encoded:
        return []
    coords: List[List[float]] = []
    index = 0
    lat = 0
    lng = 0
    factor = 10 ** precision
    length = len(encoded)

    while index < length:
        for is_lng in (False, True):
            shift = 0
            result = 0
            while index < length:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            delta = ~(result >> 1) if (result & 1) else (result >> 1)
            if is_lng:
                lng += delta
            else:
                lat += delta
        coords.append([round(lat / factor, 6), round(lng / factor, 6)])

    return coords


def load_node_terrain_map(nodes_yaml_path: Path) -> Dict[int, float]:
    """Membaca faktor medan (terrain) tiap titik dari ``data/nodes.yaml``."""
    if not nodes_yaml_path.exists():
        return {}
    raw = yaml.safe_load(nodes_yaml_path.read_text(encoding="utf-8")) or {}
    return {
        int(n["id"]): float(n["terrain"])
        for n in raw.get("nodes", [])
        if "id" in n and "terrain" in n
    }


def load_optional_json(path: Path) -> Optional[Any]:
    """Membaca file JSON jika ada; mengembalikan ``None`` jika belum tersedia."""
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def build_scenario_payload(
    loader: ScenarioLoader,
    nodes_yaml_path: Path,
    mst_pair_set: set,
) -> Dict[str, Any]:
    """Menyusun blok ``scenario`` (meta, 21 nodes, 68 edges) untuk aplikasi web."""
    metadata = loader.get_metadata()
    plan = loader.get_execution_plan()
    model = loader.build_graph_model()
    topology = loader.data.get("topology", loader.data)

    categories = infer_node_categories(model.nx_graph)
    terrain_map = load_node_terrain_map(nodes_yaml_path)

    nodes_list: List[Dict[str, Any]] = []
    node_lookup: Dict[int, Dict[str, Any]] = {}
    for n in topology.get("nodes", []):
        nid = int(n["id"])
        # Format pos di case_mst_papua.yaml adalah [lon, lat]
        lon, lat = float(n["pos"][0]), float(n["pos"][1])
        category = categories.get(nid, "Lainnya")
        item = {
            "id": nid,
            "label": n.get("label", f"Node {nid}"),
            "lat": lat,
            "lon": lon,
            "category": category,
            "color": CATEGORY_COLORS.get(category, CATEGORY_COLORS["Lainnya"]),
            "terrain": terrain_map.get(nid),
        }
        nodes_list.append(item)
        node_lookup[nid] = item

    edges_list: List[Dict[str, Any]] = []
    for e in topology.get("edges", []):
        u, v = int(e["from"]), int(e["to"])
        nu, nv = node_lookup[u], node_lookup[v]
        straight = round(haversine_km(nu["lat"], nu["lon"], nv["lat"], nv["lon"]), 2)
        dist_km = float(e["distance_km"]) if e.get("distance_km") is not None else straight
        ratio = round(dist_km / straight, 2) if straight > 0 else 1.0
        key = edge_key(u, v)
        edges_list.append(
            {
                "key": key,
                "from": u,
                "to": v,
                "from_label": nu["label"],
                "to_label": nv["label"],
                "weight": float(e["weight"]),
                "distance_km": dist_km,
                "duration_min": float(e["duration_min"]) if e.get("duration_min") is not None else None,
                "terrain": float(e["terrain"]) if e.get("terrain") is not None else None,
                "straight_km": straight,
                "ratio_road_straight": ratio,
                "in_mst": tuple(sorted((u, v))) in mst_pair_set,
                "source": "ORS/OSM",
            }
        )

    edges_list.sort(key=lambda item: (item["weight"], item["from"], item["to"]))

    return {
        "meta": {
            "case_id": metadata.get("case_id", "case_mst_papua"),
            "title": metadata.get("title", "Optimasi Jaringan Logistik MST"),
            "description": metadata.get("description", ""),
            "start_node": int(plan.get("start_node", 0)),
            "goal_node": int(plan.get("goal_node", 11)),
        },
        "categories": CATEGORY_COLORS,
        "nodes": nodes_list,
        "edges": edges_list,
    }


def build_routes_payload(
    route_geometry_path: Path,
    scenario: Dict[str, Any],
) -> Dict[str, Any]:
    """Menyusun blok ``routes`` (jalur jalan asli ORS atau fallback garis lurus)."""
    node_lookup = {n["id"]: n for n in scenario["nodes"]}
    raw_geom = load_optional_json(route_geometry_path)

    if raw_geom and isinstance(raw_geom.get("routes"), dict):
        meta = raw_geom.get("meta", {})
        precision = int(meta.get("polyline_precision", 5))
        raw_routes = raw_geom["routes"]
        routes_out: Dict[str, Any] = {}
        road_count = 0

        for e in scenario["edges"]:
            key = e["key"]
            nu, nv = node_lookup[e["from"]], node_lookup[e["to"]]
            straight_coords = [[nu["lat"], nu["lon"]], [nv["lat"], nv["lon"]]]
            entry = raw_routes.get(key)

            if entry and not entry.get("fallback", False) and entry.get("polyline"):
                decoded = decode_polyline(entry["polyline"], precision=precision)
                is_fallback = len(decoded) < 2
                encoded_poly = entry["polyline"] if not is_fallback else None
            else:
                encoded_poly = None
                is_fallback = True

            if not is_fallback:
                road_count += 1

            routes_out[key] = {
                "from": e["from_label"],
                "to": e["to_label"],
                "distance_km": entry.get("distance_km", e["distance_km"]) if entry else e["distance_km"],
                "duration_min": entry.get("duration_min", e["duration_min"]) if entry else e["duration_min"],
                "polyline": encoded_poly,
                "straight_coords": straight_coords,
                "fallback": is_fallback,
            }

        return {
            "meta": {
                **meta,
                "has_road_geometry": road_count > 0,
                "road_edges_count": road_count,
                "total_edges_count": len(scenario["edges"]),
            },
            "edges": routes_out,
        }

    # Fallback: data/route_geometry.json (A7) belum tersedia -> garis lurus semua
    routes_out = {}
    for e in scenario["edges"]:
        nu, nv = node_lookup[e["from"]], node_lookup[e["to"]]
        straight_coords = [[nu["lat"], nu["lon"]], [nv["lat"], nv["lon"]]]
        routes_out[e["key"]] = {
            "from": e["from_label"],
            "to": e["to_label"],
            "distance_km": e["distance_km"],
            "duration_min": e["duration_min"],
            "coords": straight_coords,
            "straight_coords": straight_coords,
            "fallback": True,
        }

    return {
        "meta": {
            "source": "straight-line fallback (menunggu data/route_geometry.json dari A7)",
            "has_road_geometry": False,
            "road_edges_count": 0,
            "total_edges_count": len(scenario["edges"]),
        },
        "edges": routes_out,
    }


def _serialize_mst_edges(mst_edges: List[Tuple[int, int, float]]) -> List[Dict[str, Any]]:
    result = []
    for u, v, w in sorted(mst_edges, key=lambda x: (float(x[2]), min(x[0], x[1]), max(x[0], x[1]))):
        result.append({"edge": [int(u), int(v)], "key": edge_key(u, v), "weight": round(float(w), 2)})
    return result


def build_traces_payload(loader: ScenarioLoader) -> Tuple[Dict[str, Any], List[Tuple[int, int, float]], float]:
    """Menjalankan tiap algoritma MST dan membentuk blok ``traces`` untuk replayer."""
    available = set(AlgorithmRegistry.available())
    traces: Dict[str, Any] = {}
    reference_mst_edges: Optional[List[Tuple[int, int, float]]] = None
    reference_total_cost: Optional[float] = None

    for algo_name in MST_ALGORITHM_KEYS:
        model = loader.build_graph_model()
        if algo_name in available:
            solver = AlgorithmRegistry.create(algo_name, model)
            mst_edges, total_cost = solver.run()
            traces[algo_name] = {
                "available": True,
                "is_standin": False,
                "solver_class": solver.__class__.__name__,
                "total_cost": round(float(total_cost), 2),
                "mst_edges": _serialize_mst_edges(mst_edges),
                "stats": getattr(solver, "stats", {}),
                "steps": solver.delta_logs,
            }
            if reference_mst_edges is None:
                reference_mst_edges = mst_edges
                reference_total_cost = float(total_cost)
        elif algo_name == "static_kruskal":
            # Stand-in NetworkX sementara sebelum PR-1 Peran B digabung
            solver = NetworkXStandInKruskal(model)
            mst_edges, total_cost = solver.run()
            traces[algo_name] = {
                "available": True,
                "is_standin": True,
                "solver_class": solver.__class__.__name__,
                "note": "Menggunakan stand-in NetworkX sementara (menunggu PR static_kruskal dari Peran B).",
                "total_cost": round(float(total_cost), 2),
                "mst_edges": _serialize_mst_edges(mst_edges),
                "stats": solver.stats,
                "steps": solver.delta_logs,
            }
            if reference_mst_edges is None:
                reference_mst_edges = mst_edges
                reference_total_cost = float(total_cost)
        else:
            traces[algo_name] = {
                "available": False,
                "is_standin": False,
                "note": f"Menunggu implementasi '{algo_name}' dari Peran B.",
                "total_cost": None,
                "mst_edges": [],
                "stats": {},
                "steps": [],
            }

    # Pengaman jika reference belum terisi
    if reference_mst_edges is None or reference_total_cost is None:
        model = loader.build_graph_model()
        standin = NetworkXStandInKruskal(model)
        reference_mst_edges, reference_total_cost = standin.run()

    return traces, reference_mst_edges, reference_total_cost


def _clean_stats(raw_stats: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    s = raw_stats or {}
    return {
        "operations": int(s.get("operations", 0)),
        "edges_examined": int(s.get("edges_examined", 0)),
        "replacement_candidates": int(s.get("replacement_candidates", 0)),
        "time_ms": round(float(s.get("time_ms", 0.0)), 4),
    }


def _edge_key_set(edges: List[Tuple[int, int, float]]) -> set:
    return {edge_key(int(u), int(v)) for u, v, *_ in edges}


def build_dynamic_payload(
    dynamic_yaml_path: Path,
    expected_json_path: Path,
) -> Dict[str, Any]:
    """Menyusun blok ``dynamic`` (skenario event A8 + expected + trace dinamis 3 algoritma)."""
    resolved_expected = (
        expected_json_path
        if expected_json_path.exists()
        else FALLBACK_DYNAMIC_EXPECTED
    )
    expected = load_optional_json(resolved_expected)

    if not dynamic_yaml_path.exists():
        return {
            "available": False,
            "note": "Menunggu skenario dinamis case_mst_papua_dynamic.yaml (A8).",
            "events": [],
            "expected": expected,
            "traces": {},
        }

    dyn_loader = ScenarioLoader(dynamic_yaml_path)
    plan = dyn_loader.get_execution_plan()
    raw_events = plan.get("events", []) or []

    # Normalisasi daftar event + metadata deskripsi untuk timeline D5
    normalized_events = []
    for idx, ev in enumerate(raw_events, start=1):
        u, v = int(ev["target_edge"][0]), int(ev["target_edge"][1])
        normalized_events.append(
            {
                "step": int(ev.get("step", idx)),
                "event_id": ev.get("event_id", f"event_{idx}"),
                "type": ev.get("type", "DYNAMIC_EDGE_WEIGHT"),
                "target_edge": [u, v],
                "key": edge_key(u, v),
                "new_weight": float(ev["new_weight"]),
                "description": ev.get("description", ""),
            }
        )

    expected_events = (expected or {}).get("events", []) if isinstance(expected, dict) else []
    available = set(AlgorithmRegistry.available())
    dyn_traces: Dict[str, Any] = {}

    for algo_name in MST_ALGORITHM_KEYS:
        if algo_name not in available:
            continue
        model = dyn_loader.build_graph_model()
        solver = AlgorithmRegistry.create(algo_name, model)
        init_edges, init_cost = solver.run()
        init_stats = _clean_stats(getattr(solver, "stats", {}))

        prev_edges = list(init_edges)
        prev_cost = round(float(init_cost), 2)
        event_results = []
        total_ops = 0
        total_examined = 0
        total_candidates = 0
        total_time_ms = 0.0

        for idx, ev in enumerate(normalized_events):
            log_start = len(solver.delta_logs)
            ev_data = {
                "step": ev["step"],
                "event_id": ev["event_id"],
                "type": ev["type"],
                "edge": tuple(ev["target_edge"]),
                "new_weight": ev["new_weight"],
            }
            new_edges, new_cost = solver.handle_dynamic_event(ev_data)
            ev_logs = list(solver.delta_logs[log_start:])
            ev_stats = _clean_stats(getattr(solver, "stats", {}))

            total_ops += ev_stats["operations"]
            total_examined += ev_stats["edges_examined"]
            total_candidates += ev_stats["replacement_candidates"]
            total_time_ms += ev_stats["time_ms"]

            after_cost = round(float(new_cost), 2)
            prev_keys = _edge_key_set(prev_edges)
            after_keys = _edge_key_set(new_edges)
            removed_keys = sorted(prev_keys - after_keys)
            added_keys = sorted(after_keys - prev_keys)

            # Ekstrak informasi kunci dari trace kontrak B2
            old_weight = None
            components = None
            outcome_type = "NO_CHANGE"
            reason = None
            for entry in ev_logs:
                et = entry.get("event_type")
                mut = entry.get("mutations", {})
                if et == "EVENT_RECEIVED":
                    old_weight = mut.get("old_weight")
                elif et == "TREE_EDGE_REMOVED":
                    components = mut.get("components")
                elif et in ("REPLACEMENT_FOUND", "EDGE_SWAPPED", "DISCONNECTED"):
                    outcome_type = et
                elif et == "NO_CHANGE" and outcome_type == "NO_CHANGE":
                    reason = mut.get("reason")

            # Cek kecocokan terhadap oracle data/dynamic_expected.json
            # Sesuai panduan penambahan Prim: bandingkan total biaya (toleransi 0,05)
            # dan jumlah edge agar kasus bobot sama (tie) tidak memicu alarm palsu.
            matches_expected = None
            if idx < len(expected_events):
                exp_ev = expected_events[idx]
                exp_cost = float(exp_ev["total_cost"])
                exp_count = len(exp_ev["edges"])
                matches_expected = (abs(after_cost - exp_cost) <= 0.05) and (len(after_keys) == exp_count)

            event_results.append(
                {
                    "step": ev["step"],
                    "event_id": ev["event_id"],
                    "edge": ev["target_edge"],
                    "key": ev["key"],
                    "description": ev["description"],
                    "old_weight": round(float(old_weight), 2) if old_weight is not None else None,
                    "new_weight": ev["new_weight"],
                    "before_cost": prev_cost,
                    "after_cost": after_cost,
                    "cost_delta": round(after_cost - prev_cost, 2),
                    "before_edges": _serialize_mst_edges(prev_edges),
                    "after_edges": _serialize_mst_edges(new_edges),
                    "removed_keys": removed_keys,
                    "added_keys": added_keys,
                    "edges_changed": len(added_keys),
                    "outcome_type": outcome_type,
                    "reason": reason,
                    "components": components,
                    "matches_expected": matches_expected,
                    "stats": ev_stats,
                    "event_logs": ev_logs,
                }
            )

            prev_edges = list(new_edges)
            prev_cost = after_cost

        dyn_traces[algo_name] = {
            "solver_class": solver.__class__.__name__,
            "initial_cost": round(float(init_cost), 2),
            "initial_edges": _serialize_mst_edges(init_edges),
            "initial_stats": init_stats,
            "event_results": event_results,
            "cumulative_event_stats": {
                "operations": total_ops,
                "edges_examined": total_examined,
                "replacement_candidates": total_candidates,
                "time_ms": round(total_time_ms, 4),
            },
        }

    return {
        "available": len(normalized_events) > 0 and len(dyn_traces) > 0,
        "algorithms": list(dyn_traces.keys()),
        "events": normalized_events,
        "expected": expected,
        "traces": dyn_traces,
    }


def build_summary_payload(
    loader: ScenarioLoader,
    scenario: Dict[str, Any],
    mst_edges: List[Tuple[int, int, float]],
    mst_total: float,
) -> Dict[str, Any]:
    """Menghitung ringkasan biaya (Kandidat, SPT, MST) dan tabel 20 edge MST di kode."""
    model = loader.build_graph_model()
    start_node = scenario["meta"]["start_node"]
    baseline = compute_baseline_metrics(model.nx_graph, start_node=start_node)

    candidate_total = baseline["candidate_total"]
    spt_total = baseline["spt_total"]
    mst_total_rounded = round(float(mst_total), 2)

    savings_vs_cand = (
        round((1.0 - mst_total_rounded / candidate_total) * 100.0, 1)
        if candidate_total > 0
        else 0.0
    )
    savings_vs_spt = (
        round((1.0 - mst_total_rounded / spt_total) * 100.0, 1)
        if spt_total > 0
        else 0.0
    )

    edge_by_key = {e["key"]: e for e in scenario["edges"]}
    sorted_mst = sorted(
        mst_edges, key=lambda x: (float(x[2]), min(x[0], x[1]), max(x[0], x[1]))
    )

    mst_table = []
    cumulative = 0.0
    for rank, (u, v, w) in enumerate(sorted_mst, start=1):
        key = edge_key(u, v)
        info = edge_by_key.get(key, {})
        weight = round(float(w), 2)
        cumulative = round(cumulative + weight, 2)
        mst_table.append(
            {
                "rank": rank,
                "key": key,
                "from": int(u),
                "to": int(v),
                "from_label": info.get("from_label", str(u)),
                "to_label": info.get("to_label", str(v)),
                "distance_km": info.get("distance_km"),
                "straight_km": info.get("straight_km"),
                "duration_min": info.get("duration_min"),
                "terrain": info.get("terrain"),
                "weight": weight,
                "cumulative_weight": cumulative,
            }
        )

    # Hitung porsi 2 edge yang menyentuh Stockpile Tengah (id=9) secara dinamis
    stockpile_weight = sum(
        row["weight"] for row in mst_table if 9 in (row["from"], row["to"])
    )
    stockpile_share_pct = (
        round((stockpile_weight / mst_total_rounded) * 100.0, 1)
        if mst_total_rounded > 0
        else 0.0
    )

    return {
        "n_nodes": baseline["n_nodes"],
        "n_edges_candidate": baseline["n_edges"],
        "n_edges_mst": len(mst_table),
        "candidate_total": candidate_total,
        "spt_total": spt_total,
        "mst_total": mst_total_rounded,
        "savings_vs_candidate_pct": savings_vs_cand,
        "savings_vs_spt_pct": savings_vs_spt,
        "stockpile_edges_weight": round(stockpile_weight, 2),
        "stockpile_edges_share_pct": stockpile_share_pct,
        "mst_edges_table": mst_table,
        "limitations": [
            (
                f"Dua edge MST yang menyentuh Stockpile Tengah menyumbang "
                f"{stockpile_weight:,.1f} ({stockpile_share_pct:.1f}% dari total MST) "
                f"dan tidak memiliki rute di Google Maps (keterbatasan data jalan OSM/ORS)."
            ),
            (
                "Jarak jalan pada data dasar diambil dari OpenRouteService (berbasis OpenStreetMap); "
                "jalur Stockpile Tengah–BC Elelim sepanjang 218,78 km jalan dibandingkan ~113 km garis lurus."
            ),
            (
                "Tiga titik (BC Mamberamo, Quarry Mamberamo, Stockpile Tengah) merupakan "
                "titik yang dinamai tim pada koordinat jalan nyata."
            ),
        ],
    }


def build_visualizer_data(
    scenario_path: Path = DEFAULT_MST_SCENARIO,
    nodes_yaml_path: Path = DEFAULT_NODES_YAML,
    route_geometry_path: Path = DEFAULT_ROUTE_GEOMETRY,
    dynamic_scenario_path: Path = DEFAULT_DYNAMIC_SCENARIO,
    dynamic_expected_path: Path = DEFAULT_DYNAMIC_EXPECTED,
    gmaps_validation_path: Path = DEFAULT_GMAPS_VALIDATION,
    output_js_path: Path = DEFAULT_OUTPUT_JS,
) -> Path:
    """Membangun seluruh payload ``window.MST_DATA`` dan menuliskannya ke ``data.js``."""
    loader = ScenarioLoader(scenario_path)
    traces, mst_edges, mst_total = build_traces_payload(loader)
    mst_pair_set = {tuple(sorted((int(u), int(v)))) for u, v, _ in mst_edges}

    scenario = build_scenario_payload(loader, nodes_yaml_path, mst_pair_set)
    routes = build_routes_payload(route_geometry_path, scenario)
    dynamic = build_dynamic_payload(dynamic_scenario_path, dynamic_expected_path)
    summary = build_summary_payload(loader, scenario, mst_edges, mst_total)
    gmaps_validation = load_optional_json(gmaps_validation_path) or {}

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "scenario": scenario,
        "routes": routes,
        "traces": traces,
        "dynamic": dynamic,
        "validation": gmaps_validation,
        "summary": summary,
    }

    output_js_path = Path(output_js_path)
    output_js_path.parent.mkdir(parents=True, exist_ok=True)
    # Pakai format JSON ringkas (separators) agar data.js tetap ramping & cepat dimuat
    # meskipun memuat 68 geometri jalan asli ORS.
    serialized = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
    js_content = (
        "// File ini dihasilkan otomatis oleh scripts/build_visualizer_data.py\n"
        "// Dimuat via <script> agar visualizer/index.html bisa dibuka langsung (file://).\n"
        f"window.MST_DATA = {serialized};\n"
    )
    output_js_path.write_text(js_content, encoding="utf-8")
    return output_js_path


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="scripts.build_visualizer_data",
        description="Membangun visualizer/data/data.js untuk aplikasi peta MST.",
    )
    parser.add_argument(
        "--scenario",
        default=str(DEFAULT_MST_SCENARIO),
        help="Path skenario statis YAML.",
    )
    parser.add_argument(
        "--routes",
        default=str(DEFAULT_ROUTE_GEOMETRY),
        help="Path file geometri jalan JSON (tugas A7).",
    )
    parser.add_argument(
        "--dynamic",
        default=str(DEFAULT_DYNAMIC_SCENARIO),
        help="Path skenario dinamis YAML (tugas A8).",
    )
    parser.add_argument(
        "--output",
        default=str(DEFAULT_OUTPUT_JS),
        help="Path output berkas JavaScript (default: visualizer/data/data.js).",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> None:
    args = build_parser().parse_args(argv)
    out_path = build_visualizer_data(
        scenario_path=Path(args.scenario),
        route_geometry_path=Path(args.routes),
        dynamic_scenario_path=Path(args.dynamic),
        output_js_path=Path(args.output),
    )

    # Baca kembali ringkasan untuk ditampilkan singkat di konsol
    size_kb = out_path.stat().st_size / 1024.0
    print(f"[OK] Berhasil membangun {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main(sys.argv[1:])
