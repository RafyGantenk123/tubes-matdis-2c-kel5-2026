"""Ambil bentuk jalan asli (polyline) tiap edge dari OpenRouteService Directions.

Dipakai aplikasi visualisasi untuk menggambar jalur jalan seperti di Google Maps.

Langkah:
    1. Pastikan `python -m scripts.fetch_distances` sudah dijalankan
       (menghasilkan cases/scenarios/advanced/case_mst_papua.yaml).
    2. API key ORS sama seperti fetch_distances (file .env atau environment variable).
    3. Uji dulu dua edge:   python -m scripts.fetch_routes --limit 2
    4. Jalankan semua:      python -m scripts.fetch_routes

Hasil: data/route_geometry.json (kunci "i-j" = id node, i < j).
Progres disimpan setelah SETIAP edge, jadi kalau terhenti (batas permintaan ORS,
koneksi putus) cukup jalankan lagi: edge yang sudah ada tidak diambil ulang.
Pakai --refresh untuk memaksa mengambil ulang semuanya.
"""
import argparse
import datetime
import json
import math
import sys
import time
import urllib.error
import urllib.request

import yaml

from config.settings import BASE_DIR
from scripts import fetch_distances as fd

ROUTES_FILE = BASE_DIR / "data" / "route_geometry.json"
# profil sama dengan matriks jarak (driving-car), supaya jaraknya konsisten
DIRECTIONS_URL = fd.ORS_URL.replace("/matrix/", "/directions/")
PRECISION = 5
TOL_JARAK = 0.05       # selisih jarak Directions vs YAML yang masih wajar (5%)
MAX_RETRY_429 = 3
MAX_MB = 5.0


class RouteNotFound(Exception):
    """ORS tidak menemukan rute / menolak koordinat untuk pasangan ini."""

    def __init__(self, status, body):
        super().__init__(f"HTTP {status}: {body[:300]}")
        self.status, self.body = status, body

    @property
    def code(self):
        """Kode galat ORS (mis. 2010 = titik tidak ada jalan dalam radius), atau None."""
        try:
            return json.loads(self.body)["error"]["code"]
        except (ValueError, KeyError, TypeError):
            return None


# ---------- polyline (format Google, presisi 5, dipakai ORS) ----------

def decode_polyline(s, precision=PRECISION):
    """String polyline -> [(lat, lon), ...]."""
    factor = 10 ** precision
    lat = lon = idx = 0
    pts = []
    while idx < len(s):
        for axis in (0, 1):
            shift = result = 0
            while True:
                b = ord(s[idx]) - 63
                idx += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            delta = ~(result >> 1) if result & 1 else result >> 1
            if axis == 0:
                lat += delta
            else:
                lon += delta
        pts.append((lat / factor, lon / factor))
    return pts


def encode_polyline(pts, precision=PRECISION):
    """[(lat, lon), ...] -> string polyline."""
    factor = 10 ** precision
    out, plat, plon = [], 0, 0
    for lat, lon in pts:
        ilat, ilon = round(lat * factor), round(lon * factor)
        for v in (ilat - plat, ilon - plon):
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 0x20:
                out.append(chr((0x20 | (v & 0x1F)) + 63))
                v >>= 5
            out.append(chr(v + 63))
        plat, plon = ilat, ilon
    return "".join(out)


def polyline_km(pts):
    """Panjang rangkaian titik (km), jumlah jarak haversine tiap ruas."""
    return sum(fd.straight_km(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


def simplify(pts, tol_m):
    """Douglas-Peucker (iteratif). tol_m <= 0 berarti tidak disederhanakan."""
    if tol_m <= 0 or len(pts) < 3:
        return pts
    lat0 = math.radians(pts[0][0])
    xy = [(lon * math.cos(lat0) * 111320.0, lat * 110540.0) for lat, lon in pts]
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = xy[a]
        dx, dy = xy[b][0] - ax, xy[b][1] - ay
        seg2 = dx * dx + dy * dy
        dmax, imax = -1.0, -1
        for i in range(a + 1, b):
            px, py = xy[i]
            if seg2 == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / seg2))
                d = math.hypot(px - (ax + t * dx), py - (ay + t * dy))
            if d > dmax:
                dmax, imax = d, i
        if dmax > tol_m:
            keep[imax] = True
            stack.append((a, imax))
            stack.append((imax, b))
    return [p for p, k in zip(pts, keep) if k]


# ---------- panggilan ORS ----------

def fetch_route(a, b, key, radius=0):
    """a, b = (lat, lon). Kembalikan (polyline, jarak_m, durasi_s).
    radius: jarak maksimum (m) titik boleh digeser ke jalan terdekat; 0 = bawaan ORS (350 m), -1 = tanpa batas."""
    body = {
        "coordinates": [[a[1], a[0]], [b[1], b[0]]],  # ORS memakai urutan lon, lat
        "instructions": False,
    }
    if radius:
        body["radiuses"] = [radius, radius]
    req = urllib.request.Request(
        DIRECTIONS_URL,
        data=json.dumps(body).encode(),
        headers={"Authorization": key, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.load(resp)
    except urllib.error.HTTPError as e:
        if e.code in (400, 404):
            raise RouteNotFound(e.code, e.read().decode(errors="replace")[:1000])
        raise                       # badan respons dibaca nanti di fetch_with_retry
    route = data["routes"][0]
    return route["geometry"], route["summary"]["distance"], route["summary"]["duration"]


def fetch_with_retry(a, b, key, radius=0):
    """Ulangi bila kena batas permintaan (429). Kuota habis / key salah -> berhenti."""
    for attempt in range(MAX_RETRY_429 + 1):
        try:
            return fetch_route(a, b, key, radius)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < MAX_RETRY_429:
                retry = e.headers.get("Retry-After") if e.headers else None
                wait = int(retry) if retry and str(retry).isdigit() else 60
                print(f"   batas permintaan ORS (429), menunggu {wait} detik...")
                time.sleep(wait)
                continue
            detail = e.read().decode(errors="replace")[:300]
            if e.code in (401, 403):
                hint = "Periksa API key dan kuota harian."
            elif e.code == 429:
                hint = "Batas permintaan ORS tercapai; naikkan --delay atau tunggu."
            else:
                hint = ("Cek https://status.openrouteservice.org. Host lama api.openrouteservice.org sudah dimatikan; "
                    "pakai https://api.heigit.org/openrouteservice (lihat ORS_URL di fetch_distances.py).")
            sys.exit(f"[BERHENTI] ORS menolak (HTTP {e.code}): {detail}\n{hint} "
                     "Progres sudah tersimpan, jalankan lagi nanti.")
        except urllib.error.URLError as e:
            sys.exit(f"[BERHENTI] Koneksi ke ORS gagal: {e.reason}. Progres sudah tersimpan, jalankan lagi.")


# ---------- data ----------

def load_edges():
    """Edge dari skenario statis + koordinat (lat, lon) dari nodes.yaml."""
    nodes = yaml.safe_load(fd.NODES_FILE.read_text(encoding="utf-8"))["nodes"]
    pos = {n["id"]: tuple(n["pos"]) for n in nodes}
    label = {n["id"]: n["label"] for n in nodes}
    if not fd.OUT_FILE.exists():
        sys.exit(f"{fd.OUT_FILE} belum ada. Jalankan python -m scripts.fetch_distances dulu.")
    scenario = yaml.safe_load(fd.OUT_FILE.read_text(encoding="utf-8"))
    edges = []
    for e in scenario["edges"]:
        i, j = sorted((e["from"], e["to"]))
        edges.append((i, j, e))
    edges.sort(key=lambda t: (t[0], t[1]))
    return pos, label, edges


def load_cache():
    if ROUTES_FILE.exists():
        return json.loads(ROUTES_FILE.read_text(encoding="utf-8"))
    return {"meta": {}, "routes": {}}


def save_cache(data):
    data["meta"] = {
        "source": "openrouteservice " + DIRECTIONS_URL.rsplit("/", 1)[1],
        "fetched": datetime.date.today().isoformat(),
        "polyline_precision": PRECISION,
    }
    ROUTES_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = ROUTES_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(ROUTES_FILE)


def is_fresh(entry, a, b):
    """Entri cache masih dipakai: bukan fallback dan koordinatnya tidak berubah."""
    return bool(entry) and not entry.get("fallback") and entry.get("coords") == [list(a), list(b)]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--refresh", action="store_true", help="ambil ulang semua edge, abaikan cache")
    parser.add_argument("--limit", type=int, default=0, help="ambil paling banyak N edge baru (untuk uji coba)")
    parser.add_argument("--delay", type=float, default=2.0, help="jeda antar permintaan, detik (default 2)")
    parser.add_argument("--radius", type=int, default=0,
                        help="radius geser titik ke jalan terdekat, meter (0 = bawaan ORS 350; -1 = tanpa batas)")
    parser.add_argument("--simplify", type=float, default=0.0,
                        help="sederhanakan geometri dengan toleransi N meter (0 = tidak, default)")
    args = parser.parse_args(argv)

    pos, label, edges = load_edges()
    data = load_cache()
    routes = data.setdefault("routes", {})

    todo = []
    for i, j, e in edges:
        key = f"{i}-{j}"
        if args.refresh or not is_fresh(routes.get(key), pos[i], pos[j]):
            todo.append((i, j, e))
    n_cache = len(edges) - len(todo)
    if args.limit:
        todo = todo[: args.limit]

    api_key = None
    n_new = 0
    for k, (i, j, e) in enumerate(todo, 1):
        key = f"{i}-{j}"
        a, b = pos[i], pos[j]
        if api_key is None:
            api_key = fd.get_api_key()
        print(f"[{k}/{len(todo)}] {label[i]} - {label[j]} ...", end=" ", flush=True)
        entry = {"from": label[i], "to": label[j], "coords": [list(a), list(b)]}
        try:
            poly, dist_m, dur_s = fetch_with_retry(a, b, api_key, args.radius)
            pts = simplify(decode_polyline(poly), args.simplify)
            entry.update(distance_km=round(dist_m / 1000, 2), duration_min=round(dur_s / 60, 1),
                         polyline=encode_polyline(pts) if args.simplify > 0 else poly, fallback=False)
            print(f"{entry['distance_km']} km, {len(pts)} titik")
        except RouteNotFound as err:
            entry.update(distance_km=e["distance_km"], duration_min=e.get("duration_min"),
                         polyline=None, fallback=True, error_status=err.status, error_code=err.code,
                         error=err.body[:200])
            print(f"TANPA RUTE -> garis lurus ({err})")
        routes[key] = entry
        save_cache(data)        # simpan tiap edge: aman bila terhenti di tengah jalan
        n_new += 1
        if k < len(todo):
            time.sleep(args.delay)

    # ---- pemeriksaan ----
    print()
    fallback = [k for k, r in routes.items() if r.get("fallback")]
    for i, j, e in edges:
        r = routes.get(f"{i}-{j}")
        if not r or r.get("fallback"):
            continue
        nama = f"{label[i]} - {label[j]}"
        selisih = abs(r["distance_km"] - e["distance_km"]) / max(e["distance_km"], 0.1)
        if selisih > TOL_JARAK:
            print(f"[BEDA JARAK] {nama}: Directions {r['distance_km']} km vs YAML {e['distance_km']} km "
                  f"({selisih:.0%}); wajar bila ada jalan satu arah")
        pts = decode_polyline(r["polyline"])
        if abs(polyline_km(pts) - r["distance_km"]) / max(r["distance_km"], 0.1) > TOL_JARAK:
            print(f"[GEOMETRI] {nama}: panjang polyline {polyline_km(pts):.1f} km vs {r['distance_km']} km")
        for ujung, p in ((pts[0], pos[i]), (pts[-1], pos[j])):
            if fd.straight_km(ujung, p) > 0.5:
                print(f"[SNAP] {nama}: ujung rute {fd.straight_km(ujung, p) * 1000:.0f} m dari koordinat titik")

    ukuran = ROUTES_FILE.stat().st_size / 1e6 if ROUTES_FILE.exists() else 0
    print(f"{len(edges)} edge | baru diambil {n_new} | dari cache {n_cache} | "
          f"tanpa rute (garis lurus) {len(fallback)} | {ukuran:.2f} MB")
    missing = len(edges) - sum(1 for i, j, _ in edges if f"{i}-{j}" in routes)
    if missing:
        print(f"Masih {missing} edge belum diambil. Jalankan lagi tanpa --limit.")
    if ukuran > MAX_MB:
        print(f"[UKURAN] {ukuran:.1f} MB > {MAX_MB} MB. Jalankan dengan --simplify 20 --refresh "
              "(toleransi 20 m) untuk memperkecil.")
    if fallback:
        print("Tanpa rute: " + ", ".join(f"{routes[k]['from']} - {routes[k]['to']}" for k in fallback))
        print("\nPenyebab (dikelompokkan):")
        groups = {}
        for k in fallback:
            r = routes[k]
            groups.setdefault((r.get("error_status"), r.get("error_code")), []).append(r)
        for (status, code), rs in sorted(groups.items(), key=lambda t: -len(t[1])):
            print(f"  {len(rs)}x HTTP {status}, kode ORS {code}: {rs[0].get('error', '')[:160]}")


if __name__ == "__main__":
    main()