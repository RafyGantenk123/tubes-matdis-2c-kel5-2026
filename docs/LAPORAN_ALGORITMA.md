# Bagian Laporan — Algoritma MST (B)

**Peran B (Jen, 074)** · Bahan untuk bagian "Algoritma" laporan. Angka diambil dari
`cases/scenarios/advanced/case_mst_papua.yaml` (21 titik, 68 edge, MST 20 edge,
total **9.122,5**).

---

## 1. Kruskal + Union-Find (`static_kruskal`)

### Cara kerja

1. Semua edge diurutkan naik menurut bobot; bila bobot sama diurutkan menurut
   `(id_u, id_v)` agar hasil deterministik.
2. Setiap edge diperiksa sekali. Edge diterima bila kedua ujungnya berada di
   komponen berbeda (sifat **cut**: edge termurah yang melintasi potongan selalu
   aman dimasukkan ke MST). Edge yang kedua ujungnya sudah terhubung ditolak
   (sifat **cycle**).
3. Iterasi berhenti setelah V−1 = 20 edge diterima.

Union-Find memakai **path compression** dan **union by rank**, sehingga biaya
per operasi hampir konstan (α(V)). Total: pengurutan O(E log E) + O(E α(V)).

### Contoh langkah dari tabel acuan

| evaluasi ke- | edge | bobot | keputusan | total |
|---|---|---|---|---|
| 1 | Sentani – Bandara Sentani (2, 12) | 29,5 | diterima (2 dan 12 belum terhubung) | 29,5 |
| 8 | Depapre – Bandara Sentani (1, 12) | 159,4 | ditolak: 1 dan 12 sudah terhubung lewat 2 | 442,1 |
| 64 | Stockpile Tengah – BC Elelim (9, 10) | 2.207,8 | diterima, melengkapi V−1 edge | **9.122,5** |

Dari 64 edge yang dievaluasi: **20 diterima, 44 ditolak**, sisa 4 edge tidak perlu
diperiksa karena MST sudah lengkap.

### Penanganan event

`DYNAMIC_EDGE_WEIGHT` diperbarui di graf lalu MST dihitung ulang dari nol
(`run()` mereset Union-Find, jadi aman dipanggil berulang). Cara ini paling
sederhana dan menjadi pembanding biaya bagi dua algoritma dinamis.

---

## 2. Subtree repair (`subtree_repair`)

MST tidak dibangun ulang; hanya bagian yang terpengaruh event yang diperbaiki.
Empat kasus:

| Kejadian | Tindakan | Biaya |
|---|---|---|
| edge pohon **naik / ditutup** | lepas edge → pohon terpotong menjadi dua subpohon; pindai edge non-pohon yang melintasi potongan **hanya dari sisi yang lebih kecil**, ambil yang termurah, pasang sebagai pengganti | O(n + d_kecil) |
| edge non-pohon **turun** | edge membentuk siklus dengan jalur pohon; cari edge terberat pada jalur itu dan tukar bila edge baru lebih ringan | O(n) |
| edge pohon turun | struktur tidak berubah; bobot diperbarui dan total dihitung ulang dari V−1 edge MST | O(n) |
| edge non-pohon naik | struktur tidak berubah | O(1) |

`d_kecil` = jumlah edge yang menyentuh sisi potongan yang lebih kecil; setiap edge
penyambung pasti menyentuh sisi itu, jadi pemindaian tetap benar. Indeks bobot dan
adjacency dibangun sekali di `run()`, sehingga tidak ada salinan + pengurutan
seluruh graf pada setiap event (sebelumnya O(m log m) per event).

**Invarian yang dijaga:** setelah setiap event, himpunan edge selalu (a) memiliki
tepat V−1 edge, (b) terhubung, dan (c) tidak memiliki siklus. Ketiga sifat ini
diperiksa ulang terhadap oracle NetworkX pada 120 event acak per algoritma
(pemeriksaan lokal oleh B, tanpa selisih; test resmi menyusul di
`tests/test_mst_dynamic.py` milik C).

**Aturan tie:** pertukaran hanya terjadi bila edge baru *benar-benar* lebih
ringan/berat, sehingga bobot sama tidak mengubah struktur dan hasil deterministik.

---

## 3. Dynamic HDT (`dynamic_hdt`)

Versi bergaya Holm–de Lichtenberg–Thorup:

* setiap edge memiliki **level** `0 … L`, dengan `L = ⌈log₂ n⌉ + 1` (untuk n = 21, L = 6);
  semua edge mulai di level 0;
* saat edge pohon dilepas, edge pengganti dicari pada potongan pohon — hanya edge
  yang menyentuh sisi potongan yang lebih kecil — lalu pengganti itu dinaikkan
  satu level di atas edge yang dilepas (aturan penyederhanaan);
* saat edge non-pohon turun dan menang atas edge terberat pada siklusnya, edge
  baru mewarisi level tertinggi antara dirinya dan edge yang digantikan;
* level tersebut ikut dicatat di trace, sehingga struktur bertingkat HDT tetap
  terlihat walau tanpa Euler tour tree.

### Bagian yang disederhanakan dan alasannya

1. **Euler tour tree tidak diimplementasikan.** Penggantinya penelusuran pohon
   BFS biasa (O(n) per potongan). Pada n = 21 keuntungan amortisasi
   polilogaritmik HDT tidak terasa, sedangkan implementasi ETT menambah
   kompleksitas kode yang jauh lebih besar.
2. **Hutan `F_i` tidak lagi dibangun ulang setiap event.** Versi sebelumnya
   memelihara `F_0 … F_L` tetapi tidak pernah membacanya saat mencari pengganti,
   sehingga biayanya murni tambahan. Sekarang level disimpan sebagai label per
   edge (untuk promosi dan trace), tanpa struktur hutan yang tidak terpakai.
3. **Pencarian pengganti tidak berhenti pada level pertama yang berisi kandidat.**
   Level HDT tidak mengurutkan bobot, jadi berhenti lebih awal bisa memilih
   pengganti yang bukan termurah; seluruh kandidat di sisi kecil tetap
   dibandingkan agar hasilnya sama dengan MST NetworkX.
4. **Bobot `inf` (ruas ditutup) didukung.** `total_cost` dihitung ulang dari
   daftar edge MST, bukan `total - lama + baru`, sehingga `inf - inf` tidak
   menghasilkan `nan`.

Konsekuensinya, kompleksitas praktis versi ini sama dengan `subtree_repair`
(O(n + d_kecil) per event). Perbedaan yang tersisa adalah level edge dan isi trace;
keunggulan asimptotik HDT baru muncul bila ETT ditambahkan, dan itu dicatat apa
adanya di laporan.

---

## 4. Tabel kompleksitas

| Algoritma | Bangun awal | Per event | Struktur tambahan | Hasil uji data Papua |
|---|---|---|---|---|
| `static_kruskal` | O(E log E) | O(E log E) — hitung ulang penuh | Union-Find (array parent/rank) | 20 edge, 9.122,5 |
| `subtree_repair` | O(E log E) | O(n + d_kecil) bila edge pohon naik; O(n) bila edge non-pohon turun; O(n) bila edge pohon turun; O(1) selain itu | adjacency pohon + indeks bobot | 20 edge, 9.122,5 |
| `dynamic_hdt` | O(E log E) | O(n + d_kecil) pada versi sederhana (HDT asli: O(log² n) amortisasi dengan ETT) | level edge per edge | 20 edge, 9.122,5 |

`n` = jumlah titik, `m` = jumlah edge kandidat (21 dan 68 pada data Papua),
`d_kecil` = edge yang menyentuh sisi potongan yang lebih kecil. Biaya pengurutan
awal `E log E` dibayar sekali di `run()`, bukan di setiap event.

## 5. Verifikasi yang sudah dijalankan

```text
registry            : ['dynamic_hdt', 'static_dijkstra', 'static_kruskal', 'subtree_repair']
networkx MST        : 20 edge, 9122.5
static_kruskal      : 20 edge, 9122.5, himpunan edge == networkx
subtree_repair      : 20 edge, 9122.5, himpunan edge == networkx
dynamic_hdt         : 20 edge, 9122.5, himpunan edge == networkx
trace statis        : INITIALIZATION di langkah 1, 20 EDGE_ADDED, 44 EDGE_REJECTED,
                      MST_COMPLETE di langkah terakhir
event acak          : 120 pembaruan bobot per algoritma dinamis, 0 selisih
                      (total dan himpunan edge selalu sama dengan NetworkX)
bobot inf           : edge 1-2 ditutup pada graf 4 titik -> total 14,0
                      (static_kruskal, subtree_repair, dynamic_hdt)
sertifikat MST      : 14.640 pemeriksaan (80 graf acak x 3 algoritma x 61
                      keadaan, 15% event memakai bobot inf): 0 gagal. Sertifikat
                      = jumlah edge V-k, merentang, asiklik, total == NetworkX,
                      dan cycle property terpenuhi.
```

Catatan: pemeriksaan acak dan sertifikat di atas dijalankan B secara lokal;
skripnya belum masuk repo. Yang bisa direproduksi dari repo saat ini:
`python -m scripts.verify_dynamic` (8 keadaan, oracle `data/dynamic_expected.json`).
Test otomatis resmi akan ditulis C.

Angka benchmark skala besar (n = 100 … 5.000) adalah tugas C (`scripts/bench_mst.py`)
dan akan ditambahkan ke bagian ini setelah tersedia.

## 6. Catatan keterbatasan

* Ketiga algoritma memakai bobot statis dari ORS; perubahan bobot hanya
  disimulasikan lewat event (`DYNAMIC_EDGE_WEIGHT`).
* Karena bobot hanya berubah (tidak ada edge yang benar-benar dihapus), graf yang
  semula terhubung tidak pernah terputus; perilaku `DISCONNECTED` hanya muncul
  bila model masukan memang terputus (lihat `docs/TRACE_CONTRACT.md` §4).
* `dynamic_hdt` adalah versi sederhana; klaim kompleksitas HDT asli tidak berlaku
  untuk implementasi ini.

---

## Lampiran. Prim (`static_prim`), pembanding tambahan

* Prim tumbuh dari satu titik dengan antrean prioritas (heap): ambil edge termurah yang menyeberangi potongan (sudah masuk pohon, belum), O(E log V).
* Seperti Kruskal, Prim **membangun ulang dari nol** setiap event; ia bukan algoritma pemelihara pohon seperti `subtree_repair` dan `dynamic_hdt`. Perannya: pembanding "hitung ulang penuh" kedua.
* Kunci heap `(bobot, a, b)` sama dengan aturan *tie* Kruskal, sehingga kedua algoritma menghasilkan himpunan edge yang sama, bukan hanya total yang sama.
* Graf terputus: Prim dijalankan dari tiap komponen (hutan rentang minimum), sama dengan Kruskal.
* Pengujian oleh B: delapan keadaan skenario dinamis cocok dengan oracle, dan 300 graf acak (bobot kecil agar banyak *tie*) dengan 4.500 pembaruan acak tanpa selisih terhadap NetworkX dan Kruskal.
