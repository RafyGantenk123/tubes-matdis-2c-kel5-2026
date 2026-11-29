# Panduan Bahasa Semantic Logging (Versi Membumi & Terukur)

Dokumen ini berisi panduan penulisan `action_narrative` pada log JSON agar mudah dibaca oleh mahasiswa, dosen, maupun pembaca umum.

Gunakan bahasa sehari-hari yang membumi, tetapi **selalu cantumkan perubahan angkanya** dan **hindari kata-kata yang berlebihan/hiperbolik** (seperti: *parah banget, membludak, super cepat*).

---

## 1. Kata Kerja Proses Utama (Action Verbs)

Gunakan istilah proses sehari-hari yang sudah biasa dipakai saat ngoding:

* **Inisialisasi / Setup (`INITIALIZE`)**: Persiapan awal graf dan variabel.
  * *Contoh:* `"Set jarak awal Pos Damkar (Node 0) = 0, node lainnya = infinity."`
* **Cek Tetangga (`EVALUATE`)**: Memeriksa jalan/gang yang terhubung dari posisi saat ini.
  * *Contoh:* `"Mengecek jalan dari Node 0 ke Node 2 (Gang B) dengan jarak 2 meter."`
* **Perbarui Jarak (`RELAX / UPDATE`)**: Menemukan jalan yang lebih cepat/pendek.
  * *Contoh:* `"Jarak ke Simpang (Node 3) diperbarui dari infinity menjadi 3 meter lewat Gang B."`
* **Ubah Bobot Jalan (`UPDATE_WEIGHT`)**: Perubahan kondisi jalan akibat kejadian di lapangan.
  * *Contoh:* `"Bobot Gang B (Edge 2 -> 3) naik dari 1 menjadi 50 karena ada kerumunan warga."`
* **Hitung Ulang Rute (`RECALCULATE`)**: Algoritma mencari jalan memutar karena rute lama tersumbat.
  * *Contoh:* `"Rute lama tersumbat. Algoritma menghitung ulang rute dari Pos Damkar."`
* **Rute Ditemukan (`PATH_FOUND`)**: Jalur terbaik sudah didapatkan.
  * *Contoh:* `"Rute terbaik ditemukan: [0, 1, 3, 4] dengan total jarak 10 meter."`

---

## 2. Contoh Perbandingan Kalimat Log

Berikut adalah contoh cara merubah kalimat agar membumi namun tetap terukur:

### Kasus 1: Hambatan Kerumunan Warga

* ❌ **Terlalu Kaku/Akademis:** `"INJECT_SPATIAL_PENALTY on edge (2, 3): Weight updated from 1.0 to 50.0."`
* ❌ **Hiperbolik:** `"Gang B macet parah banget gara-gara penonton membludak!"`
* ✅ **Membumi & Terukur:** `"Bobot Gang B (Edge 2 -> 3) naik dari 1 jadi 50 karena kerumunan warga. Algoritma menghitung ulang rute."`

### Kasus 2: Penemuan Rute Baru

* ❌ **Terlalu Kaku/Akademis:** `"RECONSTRUCT_PATH yields sequence [0, 1, 3, 4] with accumulated_cost=10.0."`
* ❌ **Hiperbolik:** `"Damkar berhasil menemukan rute ajaib yang super cepat melompati kemacetan!"`
* ✅ **Membumi & Terukur:** `"Rute baru dipilih memutar lewat Gang A [0, 1, 3, 4] dengan total waktu 10 menit (lebih cepat dibanding lewat Gang B yang totalnya 54 menit)."`

---

## 3. Aturan Sederhana untuk Mahasiswa

1. **Gunakan Bahasa Indonesia / Inggris Santai yang Jelas.**
2. **Sebutkan Nama Tempatnya:** Gunakan label tempat seperti `Pos Damkar`, `Gang A`, bukan cuma `Node 0`.
3. **Selalu Tulis Angkanya:** Jangan cuma bilang *"jaraknya bertambah"*, tapi tulis *"jarak naik dari 2 jadi 50"*.

## 4. Contoh System Prompt untuk Gemini
```
  Kamu adalah asisten pengajar Matematika Diskrit. Berikut adalah data JSON hasil trace algoritma Dijkstra (kuantitatif) dan file YAML skenario. Tolong buatkan kolom action_narrative di setiap step menggunakan bahasa Indonesia yang membumi, komunikatif, sebutkan nama tempatnya dari label YAML, dan sebutkan perubahan angkanya tanpa kata-kata hiperbolik.
```


---

## 5. Kosa Kata Trace MST (spanning tree)

Istilah berikut dipakai pada `event_type` dan `mutations` di trace ketiga algoritma
MST (`docs/TRACE_CONTRACT.md`).

| Istilah | Arti |
|---|---|
| **Edge kandidat** | Ruas jalan yang boleh dipakai MST. Pada data Papua ada 68 edge kandidat. |
| **Edge pohon (tree edge)** | Edge yang saat ini menjadi bagian MST. |
| **Edge non-pohon** | Edge kandidat yang tidak dipakai MST; bersama jalur pohon membentuk siklus. |
| **Potongan (cut)** | Pembagian node menjadi dua himpunan setelah satu edge pohon dilepas. Edge termurah yang melintasi potongan adalah pengganti yang sah. |
| **Subpohon** | Bagian pohon yang terbentuk setelah satu edge pohon dilepas (dua subpohon). |
| **`INITIALIZATION`** | Algoritma mulai dari nol: graf, jumlah node, dan jumlah edge dicatat. |
| **`EDGE_ADDED`** | Edge diterima ke MST beserta bobot dan total biaya berjalan. |
| **`EDGE_REJECTED`** | Edge ditolak karena kedua ujungnya sudah terhubung (membentuk siklus). |
| **`MST_COMPLETE`** | MST/hutan awal selesai dibangun (jumlah edge, total biaya, jumlah penolakan). |
| **`EVENT_RECEIVED`** | Perubahan bobot masuk: edge, bobot lama, bobot baru. |
| **`TREE_EDGE_REMOVED`** | Edge pohon naik/ditutup sehingga pohon terpotong menjadi dua subpohon. |
| **`REPLACEMENT_FOUND`** | Edge pengganti termurah yang melintasi potongan ditemukan dan dipasang. |
| **`EDGE_SWAPPED`** | Edge non-pohon yang turun menggantikan edge terberat pada siklusnya. |
| **`NO_CHANGE`** | Event tidak mengubah struktur MST; alasannya ditulis di field `reason`. |
| **`DISCONNECTED`** | Tidak ada edge pengganti / graf masukan terputus; hasilnya hutan rentang minimum. |
| **`MST_UPDATED`** | Pemrosesan satu event selesai: total biaya baru dan jumlah edge yang berganti. |
| **Level (HDT)** | Angka 0…L pada tiap edge; edge pengganti naik satu level di atas edge yang dilepas, dan level ikut tercatat di trace. |
| **`F_i` (hutan level i)** | Hutan yang dibentuk edge pohon dengan level ≥ i. Pada versi sederhana repo ini `F_i` **tidak** dibangun ulang per event karena tidak dipakai mencari pengganti; yang disimpan hanya level per edge. |
| **Aturan tie** | Bobot sama diurutkan dengan `(id_u, id_v)`; penggantian hanya bila bobot benar-benar lebih kecil/besar, supaya hasil deterministik. |
