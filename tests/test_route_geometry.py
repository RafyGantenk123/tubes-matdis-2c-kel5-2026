"""C2 - Validasi data/route_geometry.json (jalan asli per edge, dibuat Rafy lewat fetch_routes.py).
Otomatis ter-skip selama berkas belum ada, jadi aman digabung ke main sekarang."""
import json
import math
from pathlib import Path

import pytest
import yaml

GEOM = Path("data/route_geometry.json")
CASE = Path("cases/scenarios/advanced/case_mst_papua.yaml")
MAX_ENDPOINT_M, MAX_LEN_DIFF = 500.0, 0.05

pytestmark = pytest.mark.skipif(not GEOM.exists(), reason="route_geometry.json belum ada (tugas Rafy)")


def decode_polyline(s: str, precision: int = 5):
    """Dekoder polyline (algoritma Google). Mengembalikan list pasangan (a, b) sesuai urutan di berkas."""
    factor, idx, a, b, out = 10 ** precision, 0, 0, 0, []
    while idx < len(s):
        vals = []
        for _ in range(2):
            shift = result = 0
            while True:
                byte = ord(s[idx]) - 63; idx += 1
                result |= (byte & 0x1F) << shift; shift += 5
                if byte < 0x20:
                    break
            vals.append(~(result >> 1) if result & 1 else result >> 1)
        a += vals[0]; b += vals[1]
        out.append((a / factor, b / factor))
    return out


def to_lonlat(points):
    """ORS/Google bisa lat,lon atau lon,lat: deteksi dari kotak Papua (lat -9.5..0.5, lon 129..141.5)."""
    a, b = points[0]
    return [(y, x) for x, y in points] if (-9.5 <= a <= 0.5 and 129 <= b <= 141.5) else points


def haversine_m(p, q):
    (lon1, lat1), (lon2, lat2) = p, q
    r = 6371000.0
    f1, f2 = math.radians(lat1), math.radians(lat2)
    h = math.sin((f2 - f1) / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


@pytest.fixture(scope="module")
def geom():
    return json.loads(GEOM.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def case():
    return yaml.safe_load(CASE.read_text(encoding="utf-8"))


def pos_of(case):
    return {n["id"]: tuple(n["pos"]) for n in case["nodes"]}


def test_68_edge_semua_punya_entri_dengan_kunci_i_kurang_dari_j(geom, case):
    expected = {f"{min(e['from'], e['to'])}-{max(e['from'], e['to'])}" for e in case["edges"]}
    assert len(expected) == 68
    assert set(geom["routes"]) == expected


def test_polyline_bisa_didekode_dan_tiap_rute_lengkap(geom):
    prec = geom["meta"].get("polyline_precision", 5)
    for key, r in geom["routes"].items():
        for f in ("from", "to", "distance_km", "polyline", "fallback"):
            assert f in r, f"{key}: field {f} hilang"
        if not r["fallback"]:
            assert len(decode_polyline(r["polyline"], prec)) >= 2, key


def test_titik_awal_akhir_dekat_node(geom, case):
    pos, prec = pos_of(case), geom["meta"].get("polyline_precision", 5)
    for key, r in geom["routes"].items():
        if r["fallback"]:
            continue
        i, j = map(int, key.split("-"))
        pts = to_lonlat(decode_polyline(r["polyline"], prec))
        assert haversine_m(pts[0], pos[i]) <= MAX_ENDPOINT_M, f"{key}: awal terlalu jauh dari node {i}"
        assert haversine_m(pts[-1], pos[j]) <= MAX_ENDPOINT_M, f"{key}: akhir terlalu jauh dari node {j}"


def test_panjang_polyline_cocok_dengan_distance_km(geom):
    prec = geom["meta"].get("polyline_precision", 5)
    for key, r in geom["routes"].items():
        if r["fallback"]:
            continue
        pts = to_lonlat(decode_polyline(r["polyline"], prec))
        km = sum(haversine_m(p, q) for p, q in zip(pts, pts[1:])) / 1000
        assert abs(km - r["distance_km"]) / r["distance_km"] <= MAX_LEN_DIFF, \
            f"{key}: polyline {km:.2f} km vs distance_km {r['distance_km']} km"