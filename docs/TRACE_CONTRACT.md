# Kontrak Trace — Algoritma Spanning Tree

**Pemilik:** Jen (074) · **Berlaku untuk:** `static_kruskal`, `subtree_repair`, `dynamic_hdt`, dan pembanding tambahan `static_prim`
**Konsumen:** C (`tests/`, benchmark) dan D (`visualizer/`, replayer)
**Status:** final (B2). Perubahan berikutnya wajib lewat PR dan meminta review C dan D.

---

## 1. Bentuk berkas trace

Trace memakai infrastruktur bawaan `BaseGraphAlgorithm`, tidak ada format baru:

```json
{
  "metadata": {"case_id": "case_mst_papua", "algorithm": "StaticKruskal"},
  "total_steps": 66,
  "initial_topology": {"nodes": [...], "edges": [...]},
  "raw_quantitative_trace": [
    {"step": 1, "event_type": "INITIALIZATION", "mutations": {"...": "..."}},
    {"step": 2, "event_type": "EDGE_ADDED", "mutations": {"edge": [2, 12], "weight": 29.5, "total_cost": 29.5}}
  ]
}
```

* `step` mulai dari 1 dan naik terus; `delta_logs` **tidak** direset di antara `run()`
  dan `handle_dynamic_event()` sehingga satu berkas memuat seluruh sesi.
* Semua field event berada di dalam objek `mutations` (bukan di level atas).
* `edge`, `added`, `removed`, `heaviest_on_cycle` selalu `[u, v]` berisi **id node**,
  bukan label. Urutan endpoint mengikuti arah edge di YAML.
* `components` berisi daftar komponen, tiap komponen daftar id node terurut naik.
* Contoh lengkap dan valid: `tests/fixtures/trace_example.json`.

## 1b. Format masukan event (`handle_dynamic_event`)

Ketiga algoritma menerima `dict` yang sama. Di YAML skenario, event ditulis dengan
`target_edge`; runner/skrip (`run_mst.py`, `build_visualizer_data.py`,
`verify_dynamic.py`) menerjemahkannya ke kunci `edge`.

| Kunci | Wajib | Keterangan |
|---|---|---|
| `edge` | ya | `(u, v)` id node; arah boleh terbalik, dinormalisasi ke arah di graf |
| `new_weight` | ya | bobot baru (`float`); `inf` berarti ruas ditutup |
| `event_id` | tidak | bila kosong dipakai `step`, lalu `None`; hanya untuk label trace |
| `type` | tidak | hanya `DYNAMIC_EDGE_WEIGHT` yang didukung (`SUPPORTED_EVENT_TYPES`) |

Edge yang tidak ada di graf memunculkan `KeyError`. Kembalian: `(mst_edges, total_cost)`.

---

## 2. Event trace

| `event_type` | Kapan dikeluarkan | Field wajib di `mutations` | Field tambahan (opsional) |
|---|---|---|---|
| `INITIALIZATION` | awal setiap `run()` | `algorithm`, `n_nodes`, `n_edges` | `run_index`, `mode` (`"full_rebuild"`), `max_level` (HDT) |
| `EDGE_ADDED` | edge diterima | `edge`, `weight`, `total_cost`, `edges_count` | `evaluation_order` (Kruskal), `level` (HDT) |
| `EDGE_REJECTED` | edge ditolak karena siklus | `edge`, `weight`, `reason` (`"cycle"`), `total_cost` | `evaluation_order`, `level` |
| `MST_COMPLETE` | MST/forest awal selesai | `edges_count`, `total_cost`, `rejected_count`, `edges_examined` | `max_level` (HDT) |
| `EVENT_RECEIVED` | event dinamis masuk | `event_id`, `edge`, `old_weight`, `new_weight` | `was_tree_edge`, `level` |
| `TREE_EDGE_REMOVED` | edge pohon naik/ditutup, pohon terpotong | `edge`, `weight` (bobot baru), `components` | `previous_weight`, `level` |
| `REPLACEMENT_FOUND` | edge pengganti ditemukan | `removed`, `added`, `weight`, `candidates_checked` | `removed_weight`, `level`, `total_cost` |
| `EDGE_SWAPPED` | edge non-pohon turun menggantikan edge terberat di siklus | `added`, `removed`, `weight`, `candidates_checked` | `removed_weight`, `level`, `total_cost` |
| `NO_CHANGE` | event tidak mengubah MST | `reason` | `edge`, `total_cost`, `heaviest_on_cycle`, `heaviest_weight`, `level` |
| `DISCONNECTED` | MST/forest tidak mencapai V−1 edge | `components`, `edges_count`, `expected_edges` | — |
| `MST_UPDATED` | akhir pemrosesan event | `total_cost`, `edges_changed` | — |

`edges_changed` = setengah dari selisih simetris himpunan edge sebelum dan sesudah
event (jadi satu pertukaran = 1, bukan 2). `candidates_checked` = banyak edge
non-pohon yang benar-benar diperiksa saat mencari pengganti.

### Perilaku tiap algoritma

* `static_kruskal`: `EVENT_RECEIVED` → (`INITIALIZATION`, `EDGE_ADDED`/`EDGE_REJECTED`,
  `MST_COMPLETE`) → `MST_UPDATED`. Trace memuat pembangunan MST dari nol setiap event;
  replayer D sebaiknya me-reset tampilan pada `INITIALIZATION` dengan `run_index > 1`.
* `subtree_repair` / `dynamic_hdt`: `EVENT_RECEIVED` → satu di antara
  (`TREE_EDGE_REMOVED` + `REPLACEMENT_FOUND`), `EDGE_SWAPPED`, atau `NO_CHANGE` →
  `MST_UPDATED`. Struktur pohon **tidak** dibangun ulang, jadi tidak ada
  `INITIALIZATION` baru.

## 3. Aturan tie (deterministik)

1. Edge unik per pasangan node dengan kunci `(min(u, v), max(u, v))`.
2. Urutan evaluasi Kruskal: `(weight, u, v)` menaik. Ini menghasilkan urutan
   penerimaan yang sama dengan tabel acuan laporan (edge ke-20 diterima pada
   evaluasi ke-64: 20 diterima, 44 ditolak).
3. Penggantian edge hanya dilakukan bila edge baru **benar-benar** lebih ringan /
   lebih berat (`<` / `>`, bukan `<=` / `>=`). Bobot sama tidak mengubah struktur.
4. Jika NetworkX memilih edge lain pada bobot yang sama, **total biaya tetap sama**;
   pada data Papua himpunan edge ketiga algoritma identik dengan NetworkX.

## 4. Graf terputus

Keputusan yang disepakati B dan C:

* Algoritma **tidak melempar exception**. Bila graf masukan tidak terhubung,
  hasilnya adalah **hutan rentang minimum** (kurang dari V−1 edge) dan trace
  memuat `DISCONNECTED` berisi daftar komponen.
* `DYNAMIC_EDGE_WEIGHT` hanya mengubah bobot, tidak menghapus edge, sehingga graf
  yang terhubung tidak bisa menjadi terputus. "Ruas ditutup" dimodelkan dengan
  bobot sangat besar — boleh `inf` — sehingga MST memakai jalur memutar bila ada;
  bila tidak ada, edge itu tetap dipakai dan trace berisi `NO_CHANGE` dengan
  `reason` "tidak ada edge pengganti…". `total_cost` selalu dihitung ulang dari
  daftar edge MST, jadi bobot `inf` tidak menghasilkan `nan`.
* `DISCONNECTED` pada jalur event hanya muncul bila pohon benar-benar terpecah
  (tidak ada edge pengganti sama sekali) atau bila model awal sudah terputus.

## 5. Statistik solver (`solver.stats`)

| Kunci | Arti (sama untuk ketiga algoritma) |
|---|---|
| `operations` | jumlah **langkah dasar**: taksiran biaya pengurutan `m·log2(m)` + setiap panggilan `find`/`union` + setiap node dikunjungi + setiap edge dipindai |
| `edges_examined` | edge yang dievaluasi Kruskal saat bangun awal; pada event dinamis = edge non-pohon lintas-potongan yang diuji |
| `replacement_candidates` | kandidat pengganti lintas-potongan yang diuji (`0` untuk `static_kruskal` dan `static_prim`, yang menghitung ulang dari nol) |
| `time_ms` | waktu `run()`; pada event = waktu total pemrosesan event |

`stats` selalu berisi empat kunci di atas dengan tipe `int`, `int`, `int`, `float`.

Definisi `operations` disamakan agar angka benchmark C5 sebanding: algoritma yang
menghitung ulang penuh membayar taksiran pengurutan `m·log2(m)`, sedangkan
algoritma dinamis membayar penelusuran pohon (`n`) dan pemindaian edge di sisi
potongan yang lebih kecil (bukan seluruh `m`, dan tanpa pengurutan ulang).

## 6. Contoh potongan

```json
{"step": 1, "event_type": "INITIALIZATION",
 "mutations": {"algorithm": "static_kruskal", "n_nodes": 21, "n_edges": 68,
               "run_index": 1, "mode": "full_rebuild"}}
{"step": 2, "event_type": "EDGE_ADDED",
 "mutations": {"edge": [2, 12], "weight": 29.5, "total_cost": 29.5,
               "edges_count": 1, "evaluation_order": 1}}
{"step": 9, "event_type": "EDGE_REJECTED",
 "mutations": {"edge": [1, 12], "weight": 159.4, "reason": "cycle",
               "total_cost": 442.1, "evaluation_order": 8}}
{"step": 66, "event_type": "MST_COMPLETE",
 "mutations": {"edges_count": 20, "total_cost": 9122.5,
               "rejected_count": 44, "edges_examined": 64}}
```

---

## Catatan `static_prim`

Trace sama dengan `static_kruskal`: `EDGE_ADDED` (`evaluation_order` = urutan keluar dari heap), `EDGE_REJECTED` (`reason: cycle`, edge usang yang kedua ujungnya sudah di pohon), `MST_COMPLETE`. Kunci heap `(weight, a, b)` memakai aturan *tie* yang sama dengan Kruskal, sehingga himpunan edge identik. `edges_examined` = edge yang keluar dari heap; `operations` = jumlah push + pop heap.
