# Starter Kit Matematika Diskrit Lanjut: Baseline Architecture & Semantic Logging

Proyek ini adalah *starter kit* pembelajaran dan eksperimen algoritma graf berbasis **SOLID Principles**, **Data-Driven Testing (YAML)**, dan **Quantitative-First Semantic Logging**.

Tujuan utama dari arsitektur ini adalah menyediakan fondasi kode yang modular, efisien, dan siap digunakan oleh mahasiswa untuk analisis *white-box trace* algoritma graf dasar (Baseline) hingga State-of-the-Art (SOTA).

> 🎬 **Video Demo:** [Matdis Video (Google Drive)]() — rekaman demo simulasi dan aplikasi visualisasi web.

---

## 📐 Arsitektur & Prinsip Desain (SOLID)

Arsitektur proyek memisahkan tanggung jawab modul secara tegas sesuai prinsip rekayasa perangkat lunak:

1. **Single Responsibility Principle (SRP):**
   - `core/base_algorithm.py`: Hanya mengurus abstraksi algoritma dan pencatatan log kuantitatif murni.
   - `core/graph_model.py`: Menyediakan wrapper spasial untuk NetworkX `DiGraph`.
   - `cases/scenario_loader.py`: Hanya mengurus pembacaan YAML dan rekonstruksi model graf.
   - `scripts/`: Khusus untuk eksekusi simulasi, visualisasi, dan pengujian performa.
   - `tests/`: Khusus untuk pengujian unit otomatis (*headless*) dan diagnostik *scaffolding*.

2. **Open/Closed Principle (OCP) & Inheritance:**
   - Semua algoritma pencarian harus menuruni (*inherit*) `BaseGraphAlgorithm`.
   - Algoritma SOTA wajib menuruni kelas Baseline Parent-nya dan melakukan *override* pada metode spesifik (misalnya `handle_dynamic_event`).

3. **Separation of Execution & Testing:**
   - Folder `tests/` berjalan secara *headless* (tanpa memunculkan popup jendela GUI) agar kompatibel dengan *test runner* otomatis seperti `pytest`.
   - Folder `scripts/` menyediakan *entry point* interaktif untuk menampilkan grafik spasial (`SimpleGraphVisualizer`) dan mengekspor log JSON.

---

## 📁 Struktur Direktori Terstandar (Strict Layout)

```text
matdis-sota-starterkit/
├── README.md                      # Dokumentasi & Panduan Utama
├── TUTORIAL.md                    # Tutorial Data-Driven Simulation Runner
├── GLOSSARY.md                    # Panduan Kosa Kata Semantic Logging
├── CASESS.md                      # Daftar 28 Kasus & Pemetaan Algoritma
├── requirements.txt               # Dependencies (networkx, pyyaml, matplotlib)
│
├── config/
│   └── settings.py                # Konfigurasi Path, Batch, & Parameter Global
│
├── core/                          # Core Abstract Infrastructure
│   ├── base_algorithm.py          # Abstract Parent Class + Quantitative Logger
│   ├── graph_model.py             # SpatialGraphModel Wrapper
│   ├── simulation_runner.py       # Orkestrasi Fase Simulasi + Timer
│   ├── simulation_observers.py    # Observer Konsol, Visualizer, & Trace Export
│   └── visualizer.py              # SimpleGraphVisualizer (Matplotlib)
│
├── cases/                         # Data-Driven Scenario Management
│   ├── scenario_loader.py         # YAML Parser to SpatialGraphModel
│   └── scenarios/                 # Naskah Kasus YAML (28 Kasus + skenario MST Papua)
│       └── case_mst_papua_dynamic.yaml  # Skenario 7 event dinamis (Kelompok 5)
│
├── algorithms/                    # Algorithm Implementations
│   ├── registry.py                # AlgorithmRegistry (Factory + Alias Kategori)
│   └── pathfinding/
│       └── static_dijkstra.py     # Baseline Dijkstra Parent Implementation
│
├── data/                          # Data Pendukung Proyek MST (Kelompok 5)
│   ├── route_geometry.json        # Geometri jalan asli Trans Papua (ORS/OSM)
│   └── dynamic_expected.json      # Hasil acuan (oracle) skenario dinamis
│
├── visualizer/                    # Aplikasi Web Statis (tanpa backend)
│   ├── index.html                 # Entry point: klik dua kali untuk membuka
│   ├── vendor/                    # Leaflet offline
│   └── data/data.js               # Data gabungan hasil build_visualizer_data
│
├── output/                        # Hasil ekspor trace JSON & gambar PNG
│
├── tests/                         # AUTOMATED TESTING & SCAFFOLDING (PyTest Ready)
│   ├── test_scenario_loader.py    # Unit Test YAML Loader & Graph Builder
│   ├── test_dijkstra.py           # Unit Test Kebenaran Algoritma Dijkstra
│   ├── test_scaffolding.py        # Framework Auditor Diagnostik untuk SOTA
│   └── test_all_scenarios.py      # Audit Parametrized Kontrak 28 Skenario
│
└── scripts/                       # EXECUTION RUNNERS (Simulations & Benchmarks)
    ├── cli_utils.py               # Resolver Path Skenario (file/folder/--all)
    ├── run_simulation.py          # Entry Point Utama: Visualisasi + Export JSON
    ├── run_benchmark.py           # Entry Point Benchmark: Runtime & Step Count
    ├── run_mst.py                 # Entry Point MST: Kruskal / Subtree Repair / HDT
    └── build_visualizer_data.py   # Builder data.js untuk aplikasi web
```

---

## 🛠️ Cara Menggunakan Scripts & Tests

### 1. Menjalankan Simulasi Spasial & Ekspor JSON (`scripts/`)

Untuk mengeksekusi simulasi kasus, melihat grafik rute di Matplotlib, dan mengekspor log kuantitatif ke folder `output/`:

```bash
# Menjalankan skenario default (case_08_warga_nonton.yaml)
python -m scripts.run_simulation

# Memilih file YAML skenario spesifik (bisa lebih dari satu)
python -m scripts.run_simulation cases/scenarios/case_01_kobra_banjir.yaml
python -m scripts.run_simulation cases/scenarios/case_01_kobra_banjir.yaml cases/scenarios/case_04_pasar_tumpah.yaml

# Menjalankan seluruh 28 skenario sekaligus
python -m scripts.run_simulation --all

# Memilih algoritma dari registry secara eksplisit
python -m scripts.run_simulation --all --algorithm pathfinding
```

> **Ekstensi Algoritma (Open/Closed):** Runner tidak pernah hardcode kelas solver.
> Algoritma dipilih via `AlgorithmRegistry` (`algorithms/registry.py`) dengan urutan:
> argumen CLI `--algorithm` → key `algorithm:` di YAML → `DEFAULT_ALGORITHM` di `config/settings.py`.
> Algoritma baru (mis. `spanning_tree`, `maxflow`, `coloring`) cukup mewarisi
> `BaseGraphAlgorithm`, lalu mendaftar diri dengan
> `AlgorithmRegistry.register("nama_algoritma", KelasAlgoritma)` di akhir modulnya.
> Panduan lengkap: lihat [TUTORIAL.md](TUTORIAL.md).

### 2. Analisis Performa & Trade-off (`scripts/`)

Untuk mengukur waktu eksekusi dalam milidetik (ms) dan total *step count* dari algoritma:

```bash
python -m scripts.run_benchmark
```

### 3. Pengujian Otomatis & Scaffolding Diagnostik (`tests/`)

Gunakan `pytest` untuk memastikan seluruh unit tes dan kontrak interface algoritma berjalan valid 100% tanpa bug:

```bash
# Menjalankan seluruh unit test otomatis
pytest

# Jalankan pengujian spesifik dengan output terperinci
pytest -v tests/test_dijkstra.py
```

---

## 🧪 Contoh Penggunaan & Contoh Output

### 1. Contoh Script Simulasi (`scripts/run_simulation.py`)

```python
import sys
from algorithms.pathfinding.static_dijkstra import StaticDijkstra
from cases.scenario_loader import ScenarioLoader
from config.settings import DEFAULT_YAML_SCENARIO
from core.visualizer import SimpleGraphVisualizer


def run_simulation(yaml_path: str):
    # 1. Load Scenario & Build Spatial Graph Model
    loader = ScenarioLoader(yaml_path)
    metadata = loader.get_metadata()
    graph_model = loader.build_graph_model()
    plan = loader.get_execution_plan()

    start_node = plan["start_node"]
    goal_node = plan["goal_node"]

    # 2. Inisialisasi Visualizer & Solver
    viz = SimpleGraphVisualizer(graph_model.nx_graph)
    solver = StaticDijkstra(graph_model)

    print(f"=== RUNNING SIMULATION: {metadata['title']} ===")

    # 3. Phase 1: Initial Route
    path_1, cost_1 = solver.run(start_node, goal_node)
    print(f"-> Rute Awal  : {path_1} (Cost: {cost_1})")
    viz.draw_snapshot(
        title=f"Kondisi Normal - Rute: {path_1} (Cost: {cost_1})", active_path=path_1
    )

    # 4. Phase 2: Dynamic Event Injection
    for event in plan.get("events", []):
        target_edge = tuple(event["target_edge"])
        event_data = {
            "edge": target_edge,
            "new_weight": event["new_weight"],
            "start": start_node,
            "goal": goal_node,
        }

        path_2, cost_2 = solver.handle_dynamic_event(event_data)
        print(f"-> Rute Baru  : {path_2} (Cost: {cost_2})")
        viz.draw_snapshot(
            title=f"Event Injected - Rute Baru: {path_2} (Cost: {cost_2})",
            active_path=path_2,
            highlighted_edge=target_edge,
        )

    # 5. Export Quantitative Trace JSON
    output_filename = f"output_{metadata['case_id']}.json"
    saved_path = solver.export_trace_json(
        output_filename, metadata={**metadata, "algorithm": solver.__class__.__name__}
    )
    print(f"\n[SUCCESS] Quantitative Trace Log exported to: {saved_path}")


if __name__ == "__main__":
    yaml_file = sys.argv[1] if len(sys.argv) > 1 else str(DEFAULT_YAML_SCENARIO)
    run_simulation(yaml_file)
```

### 2. Contoh Unit Test Algoritma (`tests/test_dijkstra.py`)

```python
import pytest
from algorithms.pathfinding.static_dijkstra import StaticDijkstra
from cases.scenario_loader import ScenarioLoader
from config.settings import DEFAULT_YAML_SCENARIO


@pytest.fixture
def loaded_scenario():
    loader = ScenarioLoader(DEFAULT_YAML_SCENARIO)
    model = loader.build_graph_model()
    plan = loader.get_execution_plan()
    return model, plan


def test_dijkstra_initial_run(loaded_scenario):
    """Memastikan Dijkstra menemukan rute terpendek awal [0, 2, 3, 4] dengan cost 5."""
    model, plan = loaded_scenario
    solver = StaticDijkstra(model)

    path, cost = solver.run(plan["start_node"], plan["goal_node"])

    assert path == [0, 2, 3, 4]
    assert cost == 5


def test_dijkstra_dynamic_event_rerouting(loaded_scenario):
    """Memastikan Dijkstra berhasil menghitung ulang rute memutar [0, 1, 3, 4] dengan cost 10 pasca event."""
    model, plan = loaded_scenario
    solver = StaticDijkstra(model)
    start, goal = plan["start_node"], plan["goal_node"]

    solver.run(start, goal)

    event = plan["events"][0]
    event_data = {
        "edge": tuple(event["target_edge"]),
        "new_weight": event["new_weight"],
        "start": start,
        "goal": goal,
    }

    new_path, new_cost = solver.handle_dynamic_event(event_data)

    assert new_path == [0, 1, 3, 4]
    assert new_cost == 10
```

### 3. Contoh Scaffolding Auditor SOTA (`tests/test_scaffolding.py`)

Ketika mahasiswa mengimplementasikan algoritma SOTA baru (misalnya D* Lite), mereka dapat mengaudit kodingan mereka sendiri menggunakan `SOTAScaffoldingAuditor` untuk mendeteksi *error breakdown*:

```python
from tests.test_scaffolding import SOTAScaffoldingAuditor
from config.settings import DEFAULT_YAML_SCENARIO
# Import kelas algoritma SOTA buatan mahasiswa
from algorithms.pathfinding.static_dijkstra import StaticDijkstra


def test_audit_sota_algorithm():
    auditor = SOTAScaffoldingAuditor(StaticDijkstra, str(DEFAULT_YAML_SCENARIO))
    # Menjalankan 4 Stage Audit: Class Structure, Initial Path, Dynamic Events, & Trace Integrity
    assert auditor.run_full_diagnostic() is True
```

---

## 📊 Workflow Alur Kerja Mahasiswa

```text
1. Modifikasi/Buat Algoritma Baru (algorithms/pathfinding/)
                        │
                        ▼
2. Jalankan Headless Unit Test & Scaffolding (pytest)
   -> Memastikan tidak ada bug / exception / logika rute salah
                        │
                        ▼
3. Menjalankan Simulasi Spasial (python -m scripts.run_simulation)
   -> Memeriksa pergerakan rute secara intuitif via Matplotlib
                        │
                        ▼
4. Analisis Performa & Trade-off (python -m scripts.run_benchmark)
   -> Mencatat runtime (ms) dan total steps untuk laporan/TA
```

---

## 🗺️ Optimasi Jaringan Logistik Material Trans Papua — MST & Aplikasi Web (Kelompok 5)

Proyek Kelompok 5 memodelkan jaringan logistik **21 titik lokasi** dan **68 jalur kandidat** di koridor Trans Papua menggunakan tiga algoritma **Minimum Spanning Tree (MST)**:
- `static_kruskal` — Kruskal + Union-Find (hitung ulang penuh)
- `subtree_repair` — Perbaikan subpohon lokal saat bobot ruas berubah
- `dynamic_hdt` — Pemeliharaan MST dinamis bergaya Holm–de Lichtenberg–Thorup (HDT)

### 🎬 Video Demo

Rekaman demo (simulasi CLI MST dan aplikasi visualisasi web) tersedia di folder Google Drive berikut:

👉 **[Matdis Video — Google Drive]()**

### 1. Menjalankan CLI Runner MST (`scripts/run_mst.py`)

Menjalankan ketiga algoritma MST terhadap skenario statis, mencetak tabel 20 edge terpilih, mengekspor trace JSON, serta menyimpan gambar PNG ke folder `output/`:

```bash
# Jalankan semua algoritma MST yang terdaftar (headless, simpan PNG ke output/)
python -m scripts.run_mst

# Tampilkan jendela gambar Matplotlib secara interaktif
python -m scripts.run_mst --show

# Jalankan algoritma spesifik saja (static_kruskal | subtree_repair | dynamic_hdt)
python -m scripts.run_mst -a static_kruskal
```

### 2. Membangun Data Aplikasi Web (`scripts/build_visualizer_data.py`)

Menggabungkan skenario statis, geometri jalan asli (`data/route_geometry.json`), trace ketiga algoritma, skenario 7 event dinamis (`case_mst_papua_dynamic.yaml` + `data/dynamic_expected.json`), dan ringkasan perbandingan biaya menjadi satu berkas JavaScript (`visualizer/data/data.js`):

```bash
python -m scripts.build_visualizer_data
```

### 3. Membuka Aplikasi Visualisasi Web (`visualizer/index.html`)

Aplikasi web bersifat **statis sepenuhnya** (menggunakan Leaflet offline di `visualizer/vendor/` dan memuat data dari `visualizer/data/data.js`), sehingga **tidak memerlukan server backend**:

1. Buka folder `visualizer/` di File Explorer.
2. **Klik dua kali** file `visualizer/index.html` untuk membukanya langsung di browser (Chrome / Edge / Firefox).

**Fitur utama yang tersedia:**
- **Peta Jaringan:** 21 marker berwarna sesuai kategori titik, 68 jalur jalan asli Trans Papua (ORS/OSM), toggle **Jalan Asli ↔ Garis Lurus**, pemilih peta dasar (Esri Topo, Esri Street, Mode Polos Offline), dan popup detail jarak, medan, bobot, serta validasi.
- **Proses MST (Replayer Kruskal):** Animasi langkah demi langkah pemilihan 20 edge MST dan penolakan 44 edge siklus (Play/Pause, Maju/Mundur, slider, kecepatan, dan tabel evaluasi yang tersorot otomatis).
- **Simulasi Dinamis:** Pemutar 7 event perubahan bobot ruas untuk `Subtree Repair`, `Dynamic HDT`, dan `Static Kruskal`, visualisasi 2 subpohon saat edge terpotong, panel *Sebelum → Sesudah* + verifikasi oracle, serta tabel perbandingan statistik `solver.stats` ketiga algoritma berdampingan.
- **Analisis:** Diagram batang perbandingan Semua Kandidat (`59.299,8`) vs SPT (`23.314,1`) vs MST (`9.122,5`), tabel interaktif 20 edge MST, dan catatan keterbatasan data.

> **Catatan Demo Offline:** Ubin peta dasar membutuhkan koneksi internet. Jika internet tidak tersedia saat presentasi, pilih **Mode Polos (Offline)** pada dropdown Peta Dasar — seluruh 21 titik dan 68 jalur jalan asli tetap tampil penuh. Sebagai cadangan demo, gunakan rekaman layar pada folder [Matdis Video]().