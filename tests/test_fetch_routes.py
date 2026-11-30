"""Test offline untuk scripts/fetch_routes.py (tanpa internet / API key)."""
import io
import json
import urllib.error

import pytest
import yaml

from scripts import fetch_distances as fd
from scripts import fetch_routes as fr

# contoh baku dari dokumentasi Google Encoded Polyline
GOOGLE_PTS = [(38.5, -120.2), (40.7, -120.95), (43.252, -126.453)]
GOOGLE_STR = "_p~iF~ps|U_ulLnnqC_mqNvxq`@"

# tiga titik sejajar di Papua, ~11 km antar titik (lat, lon)
POS = {0: [-2.50, 140.00], 1: [-2.50, 140.10], 2: [-2.50, 140.20]}
LABEL = {0: "A", 1: "B", 2: "C"}


def make_poly(a, b):
    """Polyline sederhana tiga titik dari a ke b lewat titik tengah."""
    mid = ((a[0] + b[0]) / 2 + 0.01, (a[1] + b[1]) / 2)
    return fr.encode_polyline([tuple(a), mid, tuple(b)])


class FakeResp:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *a):
        pass

    def read(self, *a):
        return json.dumps(self.payload).encode()


@pytest.fixture
def repo(tmp_path, monkeypatch):
    """Berkas nodes.yaml, skenario, dan cache diarahkan ke folder sementara."""
    nodes = {"nodes": [{"id": i, "label": LABEL[i], "terrain": 1.0, "pos": POS[i]} for i in POS]}
    (tmp_path / "nodes.yaml").write_text(yaml.safe_dump(nodes), encoding="utf-8")
    edges = [{"from": i, "to": j, "distance_km": 11.5, "duration_min": 15.0, "weight": 100.0, "terrain": 1.0}
             for i, j in ((0, 1), (1, 2), (0, 2))]
    (tmp_path / "case.yaml").write_text(yaml.safe_dump({"edges": edges}), encoding="utf-8")
    monkeypatch.setattr(fd, "NODES_FILE", tmp_path / "nodes.yaml")
    monkeypatch.setattr(fd, "OUT_FILE", tmp_path / "case.yaml")
    monkeypatch.setattr(fr, "ROUTES_FILE", tmp_path / "routes.json")
    monkeypatch.setattr(fr.time, "sleep", lambda s: None)
    monkeypatch.setenv("ORS_API_KEY", "KEY123")
    return tmp_path


def install_api(monkeypatch, handler):
    """Pasang urlopen palsu. handler(body) -> payload dict atau melempar HTTPError."""
    calls = []

    def fake_urlopen(req, timeout=0):
        body = json.loads(req.data)
        calls.append({"body": body, "auth": req.get_header("Authorization"), "url": req.full_url})
        return FakeResp(handler(body))

    monkeypatch.setattr(fr.urllib.request, "urlopen", fake_urlopen)
    return calls


def ok_handler(body):
    (lon1, lat1), (lon2, lat2) = body["coordinates"]
    return {"routes": [{"geometry": make_poly((lat1, lon1), (lat2, lon2)),
                        "summary": {"distance": 11500.0, "duration": 900.0}}]}


def http_error(code, headers=None):
    return urllib.error.HTTPError("http://x", code, "err", headers or {}, io.BytesIO(b'{"error":"x"}'))


# ---------- polyline ----------

def test_decode_google_example():
    pts = fr.decode_polyline(GOOGLE_STR)
    assert pts == [pytest.approx(p) for p in GOOGLE_PTS]


def test_encode_google_example():
    assert fr.encode_polyline(GOOGLE_PTS) == GOOGLE_STR


def test_encode_decode_roundtrip_negative_coords():
    pts = [(-2.54402, 140.70710), (-2.56824, 140.51238), (-4.09737, 138.94508)]
    assert fr.decode_polyline(fr.encode_polyline(pts)) == [pytest.approx(p, abs=1e-5) for p in pts]


def test_polyline_km_matches_straight_km_for_two_points():
    a, b = (-2.5, 140.0), (-2.5, 140.1)
    assert fr.polyline_km([a, b]) == pytest.approx(fd.straight_km(a, b))


def test_simplify_drops_collinear_points_and_keeps_endpoints():
    pts = [(-2.5, 140.0 + 0.01 * k) for k in range(11)]     # satu garis lurus
    out = fr.simplify(pts, 5)
    assert out == [pts[0], pts[-1]]


def test_simplify_keeps_sharp_corner():
    pts = [(-2.5, 140.0), (-2.5, 140.05), (-2.45, 140.05)]  # belokan 90 derajat
    assert fr.simplify(pts, 5) == pts


def test_simplify_zero_tolerance_is_noop():
    pts = [(-2.5, 140.0 + 0.01 * k) for k in range(5)]
    assert fr.simplify(pts, 0) == pts


# ---------- permintaan ORS ----------

def test_request_uses_lon_lat_order_and_matrix_profile(monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    poly, dist, dur = fr.fetch_route((-2.5, 140.7), (-3.0, 141.0), "KEY123")
    body = calls[0]["body"]
    assert body["coordinates"] == [[140.7, -2.5], [141.0, -3.0]]
    assert body["instructions"] is False
    assert calls[0]["auth"] == "KEY123"
    assert calls[0]["url"].endswith("/v2/directions/driving-car")
    assert (dist, dur) == (11500.0, 900.0) and isinstance(poly, str)


# ---------- alur utama ----------

def test_first_run_fetches_all_edges_and_writes_schema(repo, monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    fr.main([])
    data = json.loads(fr.ROUTES_FILE.read_text(encoding="utf-8"))
    assert len(calls) == 3
    assert set(data["routes"]) == {"0-1", "1-2", "0-2"}
    r = data["routes"]["0-1"]
    assert r["from"] == "A" and r["to"] == "B" and r["fallback"] is False
    assert r["distance_km"] == 11.5 and r["duration_min"] == 15.0
    assert len(fr.decode_polyline(r["polyline"])) == 3
    assert data["meta"]["polyline_precision"] == 5 and "driving-car" in data["meta"]["source"]


def test_second_run_uses_cache_without_api_calls(repo, monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    fr.main([])
    fr.main([])
    assert len(calls) == 3


def test_refresh_fetches_again(repo, monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    fr.main([])
    fr.main(["--refresh"])
    assert len(calls) == 6


def test_changed_coordinates_are_refetched(repo, monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    fr.main([])
    nodes = yaml.safe_load(fd.NODES_FILE.read_text(encoding="utf-8"))
    nodes["nodes"][2]["pos"] = [-2.51, 140.21]               # titik C bergeser
    fd.NODES_FILE.write_text(yaml.safe_dump(nodes), encoding="utf-8")
    fr.main([])
    assert len(calls) == 3 + 2                                # edge 1-2 dan 0-2 saja


def test_limit_fetches_only_n_edges_then_resumes(repo, monkeypatch):
    calls = install_api(monkeypatch, ok_handler)
    fr.main(["--limit", "2"])
    assert len(json.loads(fr.ROUTES_FILE.read_text())["routes"]) == 2
    fr.main([])                                               # lanjutkan: hanya sisa satu
    assert len(calls) == 3
    assert len(json.loads(fr.ROUTES_FILE.read_text())["routes"]) == 3


def test_no_route_becomes_fallback_and_is_retried_next_run(repo, monkeypatch):
    def handler(body):
        if body["coordinates"][0][0] == 140.0 and body["coordinates"][1][0] == 140.2:
            raise http_error(404)                             # hanya pasangan A-C
        return ok_handler(body)

    calls = install_api(monkeypatch, handler)
    fr.main([])
    r = json.loads(fr.ROUTES_FILE.read_text())["routes"]["0-2"]
    assert r["fallback"] is True and r["polyline"] is None and r["distance_km"] == 11.5
    n = len(calls)
    fr.main([])                                               # fallback dicoba lagi, yang sukses tidak
    assert len(calls) == n + 1


def test_rate_limit_429_waits_and_retries(repo, monkeypatch):
    waits = []
    monkeypatch.setattr(fr.time, "sleep", lambda s: waits.append(s))
    state = {"n": 0}

    def handler(body):
        state["n"] += 1
        if state["n"] == 1:
            raise http_error(429, {"Retry-After": "7"})
        return ok_handler(body)

    install_api(monkeypatch, handler)
    fr.main([])
    assert 7 in waits
    assert len(json.loads(fr.ROUTES_FILE.read_text())["routes"]) == 3


def test_forbidden_stops_but_keeps_progress(repo, monkeypatch):
    state = {"n": 0}

    def handler(body):
        state["n"] += 1
        if state["n"] == 2:
            raise http_error(403)                             # kuota habis di edge kedua
        return ok_handler(body)

    install_api(monkeypatch, handler)
    with pytest.raises(SystemExit) as exc:
        fr.main([])
    assert "BERHENTI" in str(exc.value)
    assert set(json.loads(fr.ROUTES_FILE.read_text())["routes"]) == {"0-1"}   # edge pertama tersimpan


def test_simplify_option_shrinks_polyline(repo, monkeypatch):
    def handler(body):
        (lon1, lat1), (lon2, lat2) = body["coordinates"]
        pts = [(lat1, lon1 + (lon2 - lon1) * k / 50) for k in range(51)]   # 51 titik sejajar
        return {"routes": [{"geometry": fr.encode_polyline(pts),
                            "summary": {"distance": 11500.0, "duration": 900.0}}]}

    install_api(monkeypatch, handler)
    fr.main(["--simplify", "20"])
    r = json.loads(fr.ROUTES_FILE.read_text())["routes"]["0-1"]
    assert len(fr.decode_polyline(r["polyline"])) == 2


def test_missing_scenario_file_gives_clear_message(repo, monkeypatch):
    fd.OUT_FILE.unlink()
    with pytest.raises(SystemExit) as exc:
        fr.main([])
    assert "fetch_distances" in str(exc.value)


def test_other_http_error_shows_response_body_and_status_hint(repo, monkeypatch):
    def handler(body):
        raise urllib.error.HTTPError("http://x", 410, "Gone", {}, io.BytesIO(b'{"error":"endpoint dihapus"}'))

    install_api(monkeypatch, handler)
    with pytest.raises(SystemExit) as exc:
        fr.main([])
    msg = str(exc.value)
    assert "410" in msg and "endpoint dihapus" in msg and "status.openrouteservice.org" in msg
    assert "API key" not in msg                               # 410 bukan masalah key/kuota
    assert "api.heigit.org" in msg


def test_urls_use_new_heigit_host_not_the_shut_down_one():
    # api.openrouteservice.org dimatikan (HTTP 410); jika gagal, ubah ORS_URL di scripts/fetch_distances.py
    assert fd.ORS_URL == "https://api.heigit.org/openrouteservice/v2/matrix/driving-car"
    assert fr.DIRECTIONS_URL == "https://api.heigit.org/openrouteservice/v2/directions/driving-car"