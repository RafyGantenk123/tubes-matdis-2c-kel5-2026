"""Visualisasi statis Minimum Spanning Tree (MST) berbasis Matplotlib.

Modul ini dibuat khusus untuk graf MST (kumpulan edge tak berarah) tanpa
mengubah ``core/visualizer.py`` bawaan template yang hanya mendukung rute
pathfinding berurutan.
"""

from __future__ import annotations

from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

import networkx as nx

# Pemetaan kategori 21 titik logistik Trans Papua (sesuai data/laporan/titik.md)
PAPUA_NODE_CATEGORIES: Dict[int, str] = {
    0: "Pelabuhan",
    1: "Pelabuhan",
    2: "Hub",
    3: "Hub",
    4: "Hub",
    5: "Hub",
    6: "Hub",
    7: "Base camp",
    8: "Quarry",
    9: "Stockpile",
    10: "Base camp",
    11: "Kota tujuan",
    12: "Bandara",
    13: "Hub",
    14: "Hub",
    15: "Hub",
    16: "Hub",
    17: "Hub",
    18: "Hub",
    19: "Hub",
    20: "Bandara",
}

# Warna marker per kategori (selaras dengan slide & spesifikasi D3)
CATEGORY_COLORS: Dict[str, str] = {
    "Pelabuhan": "#2563eb",    # biru
    "Bandara": "#06b6d4",      # biru muda / cyan
    "Hub": "#eab308",          # kuning
    "Base camp": "#dc2626",    # merah
    "Quarry": "#f97316",       # oranye
    "Stockpile": "#9333ea",    # ungu
    "Kota tujuan": "#16a34a",  # hijau
    "Lainnya": "#64748b",      # abu-abu
}

# Geseran label (dalam satuan koordinat lon/lat) untuk titik yang berdekatan
# agar nama titik di PNG tidak saling bertumpuk.
_LABEL_OFFSETS: Dict[int, Tuple[float, float]] = {
    0: (0.10, 0.08),      # Pelabuhan Jayapura
    2: (-0.06, -0.10),    # Sentani (dekat Bandara Sentani)
    12: (0.00, 0.09),     # Bandara Sentani
    3: (-0.06, -0.10),    # Genyem (dekat Namblong & Nimbokrang)
    13: (-0.09, 0.07),    # Nimbokrang
    15: (0.07, -0.10),    # Namblong
    6: (-0.17, -0.02),    # Dabra (dekat Quarry Mamberamo)
    8: (0.06, 0.07),      # Quarry Mamberamo
    7: (0.02, -0.12),     # BC Mamberamo
    11: (-0.17, 0.02),    # Wamena (dekat Bandara Wamena)
    20: (0.20, -0.07),    # Bandara Wamena
}


def infer_node_categories(graph: nx.Graph) -> Dict[int, str]:
    """Menentukan kategori tiap node untuk pewarnaan visualisasi.

    Jika graf memiliki tepat 21 node dengan ID 0..20 (skenario Trans Papua),
    gunakan pemetaan ``PAPUA_NODE_CATEGORIES``. Jika skenario lain, gunakan
    atribut ``category`` pada node (jika ada) atau ``"Lainnya"``.
    """
    node_ids = set(graph.nodes())
    if node_ids == set(PAPUA_NODE_CATEGORIES.keys()):
        return dict(PAPUA_NODE_CATEGORIES)
    return {
        node_id: data.get("category", "Lainnya")
        for node_id, data in graph.nodes(data=True)
    }


class MSTGraphVisualizer:
    """Renderer gambar PNG untuk graf kandidat dan hasil MST."""

    def __init__(
        self,
        graph: nx.Graph,
        node_categories: Optional[Dict[int, str]] = None,
    ):
        self.graph: nx.Graph = (
            graph.to_undirected() if graph.is_directed() else graph.copy()
        )
        raw_pos = nx.get_node_attributes(self.graph, "pos")
        self.pos: Dict[int, Tuple[float, float]] = (
            {n: (float(p[0]), float(p[1])) for n, p in raw_pos.items()}
            if raw_pos
            else nx.spring_layout(self.graph, seed=42)
        )
        self.node_categories = (
            dict(node_categories)
            if node_categories is not None
            else infer_node_categories(self.graph)
        )

    def save_mst_plot(
        self,
        mst_edges: Iterable[Tuple[int, int, float]],
        output_path: Path,
        title: str = "Minimum Spanning Tree (MST)",
        algorithm_name: str = "Kruskal",
        total_cost: Optional[float] = None,
        candidate_cost: Optional[float] = None,
        spt_cost: Optional[float] = None,
        show: bool = False,
    ) -> Path:
        """Menggambar graf kandidat + edge MST terpilih lalu menyimpannya ke PNG.

        Secara default berjalan *headless* (tanpa membuka jendela GUI) kecuali
        ``show=True``.
        """
        import matplotlib

        if not show:
            matplotlib.use("Agg")
        import matplotlib.lines as mlines
        import matplotlib.pyplot as plt

        mst_list: List[Tuple[int, int, float]] = [
            (int(u), int(v), float(w)) for u, v, w in mst_edges
        ]
        mst_pair_set = {tuple(sorted((u, v))) for u, v, _ in mst_list}
        non_mst_edges = [
            (u, v)
            for u, v in self.graph.edges()
            if tuple(sorted((u, v))) not in mst_pair_set
        ]

        if total_cost is None:
            total_cost = sum(w for _, _, w in mst_list)

        fig, ax = plt.subplots(figsize=(13, 8.5), dpi=160)
        fig.patch.set_facecolor("#ffffff")
        ax.set_facecolor("#f8fafc")

        # 1. Gambar semua edge kandidat non-MST (abu-abu tipis)
        if non_mst_edges:
            nx.draw_networkx_edges(
                self.graph,
                self.pos,
                edgelist=non_mst_edges,
                edge_color="#cbd5e1",
                width=1.0,
                style="dashed",
                alpha=0.85,
                ax=ax,
            )

        # 2. Gambar edge MST terpilih (hijau tebal)
        mst_pairs = [(u, v) for u, v, _ in mst_list]
        if mst_pairs:
            nx.draw_networkx_edges(
                self.graph,
                self.pos,
                edgelist=mst_pairs,
                edge_color="#15803d",
                width=2.8,
                alpha=0.95,
                ax=ax,
            )

        # Label bobot pada edge MST
        mst_edge_labels = {
            (u, v): f"{w:.1f}" for u, v, w in mst_list
        }
        nx.draw_networkx_edge_labels(
            self.graph,
            self.pos,
            edge_labels=mst_edge_labels,
            font_size=7,
            font_color="#14532d",
            bbox=dict(boxstyle="round,pad=0.15", facecolor="#ffffff", edgecolor="none", alpha=0.75),
            ax=ax,
        )

        # 3. Gambar node berwarna sesuai kategori
        nodes = list(self.graph.nodes())
        node_colors = [
            CATEGORY_COLORS.get(self.node_categories.get(n, "Lainnya"), "#64748b")
            for n in nodes
        ]
        nx.draw_networkx_nodes(
            self.graph,
            self.pos,
            nodelist=nodes,
            node_size=340,
            node_color=node_colors,
            edgecolors="#0f172a",
            linewidths=1.2,
            ax=ax,
        )

        # Nomor ID di dalam node
        id_labels = {n: str(n) for n in nodes}
        nx.draw_networkx_labels(
            self.graph,
            self.pos,
            labels=id_labels,
            font_size=7.5,
            font_weight="bold",
            font_color="#ffffff",
            ax=ax,
        )

        # Nama lokasi di samping node dengan sedikit geseran agar tidak menumpuk
        for n in nodes:
            x, y = self.pos[n]
            dx, dy = _LABEL_OFFSETS.get(n, (0.0, 0.055))
            label = self.graph.nodes[n].get("label", f"Node {n}")
            ax.text(
                x + dx,
                y + dy,
                label,
                fontsize=7.8,
                fontweight="normal",
                color="#0f172a",
                ha="center",
                va="bottom",
                bbox=dict(
                    boxstyle="round,pad=0.15",
                    facecolor="#ffffff",
                    edgecolor="#e2e8f0",
                    alpha=0.82,
                ),
            )

        # 4. Judul dan subjudul ringkasan biaya
        subtitle_parts = [
            f"Algoritma: {algorithm_name}",
            f"MST: {total_cost:,.1f} ({len(mst_list)} edge)",
        ]
        if candidate_cost and candidate_cost > 0:
            hemat_cand = (1.0 - total_cost / candidate_cost) * 100.0
            subtitle_parts.append(
                f"vs Kandidat {candidate_cost:,.1f} (hemat {hemat_cand:.1f}%)"
            )
        if spt_cost and spt_cost > 0:
            hemat_spt = (1.0 - total_cost / spt_cost) * 100.0
            subtitle_parts.append(
                f"vs SPT {spt_cost:,.1f} (hemat {hemat_spt:.1f}%)"
            )

        ax.set_title(
            f"{title}\n" + "  |  ".join(subtitle_parts),
            fontsize=11.5,
            fontweight="bold",
            color="#0f172a",
            pad=14,
        )
        ax.set_xlabel("Bujur (Longitude)", fontsize=9, color="#334155")
        ax.set_ylabel("Lintang (Latitude)", fontsize=9, color="#334155")
        ax.grid(True, linestyle=":", linewidth=0.6, color="#cbd5e1", alpha=0.8)

        # 5. Legenda kategori titik + jenis edge
        present_categories = []
        for cat in CATEGORY_COLORS:
            if cat in self.node_categories.values():
                present_categories.append(cat)

        legend_handles = [
            mlines.Line2D(
                [], [], color="#15803d", linewidth=2.8, label=f"Edge MST ({len(mst_list)})"
            ),
            mlines.Line2D(
                [], [], color="#94a3b8", linewidth=1.2, linestyle="--",
                label=f"Edge Kandidat Non-MST ({len(non_mst_edges)})",
            ),
        ]
        for cat in present_categories:
            legend_handles.append(
                mlines.Line2D(
                    [],
                    [],
                    marker="o",
                    color="none",
                    markerfacecolor=CATEGORY_COLORS[cat],
                    markeredgecolor="#0f172a",
                    markersize=8,
                    label=cat,
                )
            )
        ax.legend(
            handles=legend_handles,
            loc="center left",
            frameon=True,
            facecolor="#ffffff",
            edgecolor="#cbd5e1",
            fontsize=8.2,
            ncol=2,
        )

        # Beri margin agar label tepi tidak terpotong
        ax.margins(x=0.10, y=0.12)
        fig.tight_layout()

        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(output_path, dpi=180, bbox_inches="tight")

        if show:
            plt.show()
        plt.close(fig)
        return output_path
