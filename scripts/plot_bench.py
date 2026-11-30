"""C5 - Grafik log-log dari data/laporan/benchmark.csv. Jalankan: python -m scripts.plot_bench"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")  # tanpa jendela GUI
import matplotlib.pyplot as plt
import pandas as pd

CSV = Path("data/laporan/benchmark.csv")
OUT = Path("data/laporan/benchmark_loglog.png")


def main():
    df = pd.read_csv(CSV)
    df = df[df["graf"].str.startswith("sintetis")]
    if df.empty:
        print("benchmark.csv belum berisi data. Tunggu algoritma MST (PR Lunaraya) "
              "digabung, lalu jalankan ulang: python -m scripts.bench_mst --quick")
        return
    fig, ax = plt.subplots(figsize=(6.5, 4.5))
    for name, g in df.groupby("algoritma"):
        g = g.sort_values("n")
        ax.plot(g["n"], g["ms_per_update"], marker="o", label=name)
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("Jumlah simpul (n)"); ax.set_ylabel("Waktu per update (ms)")
    ax.set_title("Waktu per pembaruan bobot vs ukuran graf (skala log-log)")
    ax.grid(True, which="both", alpha=0.3); ax.legend()
    fig.tight_layout(); fig.savefig(OUT, dpi=150)
    print(f"Tersimpan: {OUT}")


if __name__ == "__main__":
    main()