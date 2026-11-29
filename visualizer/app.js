/**
 * Aplikasi Peta Interaktif MST Trans Papua (Tugas D3)
 *
 * Menggunakan Leaflet offline (visualizer/vendor/) dan data statis dari
 * window.MST_DATA (visualizer/data/data.js) sehingga dapat dibuka langsung
 * via file:// tanpa server backend.
 */

(function () {
  "use strict";

  // ---------- Helper Format Angka ----------
  function fmtNumber(val, decimals = 1) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "-";
    return Number(val).toLocaleString("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function fmtDuration(minutes) {
    if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) return "-";
    const totalMin = Math.round(Number(minutes));
    if (totalMin < 60) return `${totalMin} mnt`;
    const hours = Math.floor(totalMin / 60);
    const rem = totalMin % 60;
    return `${hours} jam ${rem} mnt (${fmtNumber(minutes, 1)} mnt)`;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- Cek Ketersediaan Data ----------
  const DATA = window.MST_DATA;
  if (!DATA || !DATA.scenario || !DATA.routes || !DATA.summary) {
    document.getElementById("data-error").classList.remove("hidden");
    return;
  }

  const { scenario, routes, summary, validation = {} } = DATA;
  const hasRoadGeometry = Boolean(routes.meta && routes.meta.has_road_geometry);

  // State UI Peta
  const state = {
    geometryMode: hasRoadGeometry ? "road" : "straight",
    showMst: true,
    showCandidates: true,
    showPermanentLabels: false,
  };

  // ---------- Isi Header & KPI Ringkasan ----------
  document.getElementById("app-title").textContent =
    scenario.meta.title || "Optimasi Jaringan Logistik Material Trans Papua";

  document.getElementById("pill-counts").textContent =
    `${summary.n_nodes} Titik · ${summary.n_edges_candidate} Kandidat · ${summary.n_edges_mst} MST`;

  const geomPill = document.getElementById("pill-geometry");
  if (hasRoadGeometry) {
    geomPill.textContent = `Jalan Asli ORS (${routes.meta.road_edges_count}/${routes.meta.total_edges_count})`;
    geomPill.className = "pill pill-ok";
  } else {
    geomPill.textContent = "Geometri: Garis Lurus (Menunggu A7)";
    geomPill.className = "pill pill-warn";
  }

  document.getElementById("kpi-mst").textContent = fmtNumber(summary.mst_total, 1);
  document.getElementById("kpi-save-cand").textContent = `${fmtNumber(summary.savings_vs_candidate_pct, 1)}%`;
  document.getElementById("kpi-cand-total").textContent = `dari ${fmtNumber(summary.candidate_total, 1)}`;
  document.getElementById("kpi-save-spt").textContent = `${fmtNumber(summary.savings_vs_spt_pct, 1)}%`;
  document.getElementById("kpi-spt-total").textContent = `dari ${fmtNumber(summary.spt_total, 1)}`;

  const mstCount = scenario.edges.filter((e) => e.in_mst).length;
  const candCount = scenario.edges.length - mstCount;
  document.getElementById("count-mst").textContent = String(mstCount);
  document.getElementById("count-cand").textContent = String(candCount);

  // ---------- Inisialisasi Peta Leaflet ----------
  const map = L.map("map", {
    zoomControl: true,
    preferCanvas: false,
  });

  // Pane khusus agar urutan gambar selalu rapi: kandidat < MST < marker titik
  map.createPane("candidatesPane");
  map.getPane("candidatesPane").style.zIndex = 410;
  map.createPane("mstPane");
  map.getPane("mstPane").style.zIndex = 420;
  map.createPane("nodesPane");
  map.getPane("nodesPane").style.zIndex = 450;

  // Ubin Peta: memakai Esri World Street Map & Esri World Topo Map sebagai default
  // karena server tile.openstreetmap.org memblokir akses langsung dari file:/// ("Access blocked")
  // dan CARTO memerlukan API key.
  const tileWarningEl = document.getElementById("tile-warning");
  let tileErrorCount = 0;

  function attachTileListeners(layer) {
    layer.on("tileerror", () => {
      tileErrorCount += 1;
      if (tileErrorCount >= 3) {
        tileWarningEl.classList.remove("hidden");
      }
    });
    layer.on("tileload", () => {
      tileWarningEl.classList.add("hidden");
    });
    return layer;
  }

  const esriStreet = attachTileListeners(
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        attribution:
          'Tiles &copy; Esri &mdash; Data jalan &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }
    )
  );

  const esriTopo = attachTileListeners(
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        attribution:
          'Tiles &copy; Esri &mdash; Data jalan &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }
    )
  );

  const osmStandard = attachTileListeners(
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
  );

  const offlineBlank = L.layerGroup();

  const basemapRegistry = {
    esri_street: esriStreet,
    esri_topo: esriTopo,
    osm_std: osmStandard,
    offline: offlineBlank,
  };

  let activeBasemap = esriTopo;
  activeBasemap.addTo(map);

  // Layer Group untuk kontrol tampil/sembunyi
  const candidateLayerGroup = L.layerGroup().addTo(map);
  const mstLayerGroup = L.layerGroup().addTo(map);
  const nodeLayerGroup = L.layerGroup().addTo(map);

  // Koleksi referensi objek peta
  const edgeLayers = new Map(); // key -> { edge, route, polyline, baseStyle }
  const nodeMarkers = new Map(); // id -> { node, marker }
  const allCoordsForBounds = [];

  // ---------- Pembuat Popup Edge ----------
  function buildEdgePopupHtml(edge, route) {
    const isMst = Boolean(edge.in_mst);
    const badgeClass = isMst ? "popup-badge-mst" : "popup-badge-cand";
    const badgeText = isMst ? "Edge MST" : "Kandidat Non-MST";

    const geomLabel =
      state.geometryMode === "road" && !route.fallback
        ? "Jalan asli (ORS/OSM)"
        : route.fallback
          ? "Garis lurus (fallback)"
          : "Garis lurus (mode perbandingan)";

    // Validasi Google Maps (A9 opsional)
    const gmapsInfo = validation[edge.key] || null;
    let validationHtml = "";
    if (gmapsInfo) {
      const gmapsDetail = gmapsInfo.status || gmapsInfo.note || `${fmtNumber(gmapsInfo.gmaps_km, 2)} km`;
      validationHtml = `
        <tr>
          <td>Validasi GMaps</td>
          <td>${escapeHtml(gmapsDetail)}</td>
        </tr>`;
    } else if (isMst && (edge.from === 9 || edge.to === 9)) {
      validationHtml = `
        <tr>
          <td>Validasi GMaps</td>
          <td>Tidak ada rute (keterbatasan OSM/GMaps)</td>
        </tr>`;
    }

    const stockpileNote =
      edge.key === "9-10"
        ? `<div class="popup-note">
             <strong>Edge MST Termahal:</strong> Jalur jalan ORS 218,78 km dibanding 113,12 km garis lurus (rasio 1,93&times;) di medan berat (2.0).
           </div>`
        : "";

    return `
      <div class="popup-card">
        <div class="popup-header">
          <div class="popup-title">${escapeHtml(edge.from_label)} &harr; ${escapeHtml(edge.to_label)}</div>
          <span class="popup-badge ${badgeClass}">${badgeText}</span>
        </div>
        <table class="popup-table">
          <tr><td>ID Edge</td><td>${edge.from} &ndash; ${edge.to}</td></tr>
          <tr><td>Bobot Biaya</td><td>${fmtNumber(edge.weight, 1)}</td></tr>
          <tr><td>Jarak Jalan</td><td>${fmtNumber(edge.distance_km, 2)} km</td></tr>
          <tr><td>Garis Lurus</td><td>${fmtNumber(edge.straight_km, 2)} km (${fmtNumber(edge.ratio_road_straight, 2)}&times;)</td></tr>
          <tr><td>Estimasi Durasi</td><td>${fmtDuration(edge.duration_min)}</td></tr>
          <tr><td>Faktor Medan</td><td>${fmtNumber(edge.terrain, 1)}</td></tr>
          <tr><td>Sumber Data</td><td>${escapeHtml(edge.source || "ORS/OSM")}</td></tr>
          <tr><td>Geometri Peta</td><td>${escapeHtml(geomLabel)}</td></tr>
          ${validationHtml}
        </table>
        ${stockpileNote}
      </div>
    `;
  }

  // ---------- Pembuat Popup Titik ----------
  function buildNodePopupHtml(node) {
    return `
      <div class="popup-card">
        <div class="popup-header">
          <div class="popup-title">${node.id}. ${escapeHtml(node.label)}</div>
          <span class="popup-badge" style="background:${escapeHtml(node.color)}">${escapeHtml(node.category)}</span>
        </div>
        <table class="popup-table">
          <tr><td>ID Titik</td><td>${node.id}</td></tr>
          <tr><td>Kategori</td><td>${escapeHtml(node.category)}</td></tr>
          <tr><td>Faktor Medan</td><td>${fmtNumber(node.terrain, 1)}</td></tr>
          <tr><td>Koordinat</td><td>${node.lat.toFixed(5)}, ${node.lon.toFixed(5)}</td></tr>
        </table>
      </div>
    `;
  }

  function getCoordsForMode(route, mode) {
    if (mode === "road" && route && !route.fallback && Array.isArray(route.coords) && route.coords.length >= 2) {
      return route.coords;
    }
    return (route && route.straight_coords) || (route && route.coords) || [];
  }

  // ---------- Render 68 Edge (Kandidat + MST) ----------
  scenario.edges.forEach((edge) => {
    const route = (routes.edges && routes.edges[edge.key]) || {
      coords: [],
      straight_coords: [],
      fallback: true,
    };
    const latlngs = getCoordsForMode(route, state.geometryMode);
    if (latlngs.length < 2) return;

    const isMst = Boolean(edge.in_mst);
    const baseStyle = isMst
      ? {
          color: "#15803d",
          weight: 4.5,
          opacity: 0.92,
          dashArray: null,
          pane: "mstPane",
        }
      : {
          color: "#64748b",
          weight: 1.7,
          opacity: 0.55,
          dashArray: "5, 6",
          pane: "candidatesPane",
        };

    const polyline = L.polyline(latlngs, baseStyle);

    polyline.on("mouseover", () => {
      polyline.setStyle({
        weight: isMst ? 6.5 : 3.2,
        opacity: 1.0,
        color: isMst ? "#16a34a" : "#334155",
      });
    });

    polyline.on("mouseout", () => {
      polyline.setStyle(baseStyle);
    });

    polyline.bindPopup(() => buildEdgePopupHtml(edge, route), { maxWidth: 320 });

    if (isMst) {
      polyline.addTo(mstLayerGroup);
    } else {
      polyline.addTo(candidateLayerGroup);
    }

    edgeLayers.set(edge.key, { edge, route, polyline, baseStyle });
  });

  // ---------- Render 21 Marker Titik ----------
  const selectNodeEl = document.getElementById("select-node");
  const sortedNodes = [...scenario.nodes].sort((a, b) => a.id - b.id);

  sortedNodes.forEach((node) => {
    allCoordsForBounds.push([node.lat, node.lon]);

    const marker = L.circleMarker([node.lat, node.lon], {
      radius: 8,
      fillColor: node.color,
      color: "#0f172a",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.95,
      pane: "nodesPane",
    });

    marker.bindTooltip(`${node.id}: ${node.label}`, {
      direction: "top",
      offset: [0, -8],
      className: "node-permanent-label",
      permanent: state.showPermanentLabels,
    });

    marker.bindPopup(buildNodePopupHtml(node), { maxWidth: 300 });
    marker.addTo(nodeLayerGroup);
    nodeMarkers.set(node.id, { node, marker });

    // Tambahkan ke dropdown fokus cepat
    const opt = document.createElement("option");
    opt.value = String(node.id);
    opt.textContent = `${node.id}. ${node.label} (${node.category})`;
    selectNodeEl.appendChild(opt);
  });

  // ---------- Fit Bounds Otomatis ----------
  function fitAllNodes() {
    if (allCoordsForBounds.length > 0) {
      map.fitBounds(L.latLngBounds(allCoordsForBounds), {
        padding: [40, 40],
      });
    }
  }
  fitAllNodes();

  // ---------- Bangun Legenda Kategori Titik ----------
  const legendCategoriesEl = document.getElementById("legend-categories");
  const presentCategories = new Set(scenario.nodes.map((n) => n.category));
  Object.entries(scenario.categories || {}).forEach(([catName, color]) => {
    if (!presentCategories.has(catName)) return;
    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `<span class="legend-dot" style="background:${escapeHtml(color)}"></span><span>${escapeHtml(catName)}</span>`;
    legendCategoriesEl.appendChild(item);
  });

  // ---------- Kontrol Toggle Geometri (Jalan Asli <-> Garis Lurus) ----------
  const btnRoad = document.getElementById("btn-geom-road");
  const btnStraight = document.getElementById("btn-geom-straight");
  const geomNoteEl = document.getElementById("geom-note");

  function updateGeometryMode(mode) {
    state.geometryMode = mode;
    btnRoad.classList.toggle("active", mode === "road");
    btnStraight.classList.toggle("active", mode === "straight");

    edgeLayers.forEach(({ route, polyline }) => {
      const nextCoords = getCoordsForMode(route, mode);
      if (nextCoords.length >= 2) {
        polyline.setLatLngs(nextCoords);
      }
    });

    if (hasRoadGeometry) {
      geomNoteEl.textContent =
        mode === "road"
          ? "Menampilkan jalur jalan asli dari OpenRouteService (ORS/OSM)."
          : "Menampilkan garis lurus antar titik untuk membandingkan jarak geografis vs jalan asli.";
    } else {
      geomNoteEl.textContent =
        "Data jalur jalan asli (route_geometry.json dari A7) belum tersedia, sehingga peta sementara menampilkan garis lurus. Klik edge untuk melihat perbandingan km jalan vs garis lurus.";
    }
  }

  btnRoad.addEventListener("click", () => updateGeometryMode("road"));
  btnStraight.addEventListener("click", () => updateGeometryMode("straight"));
  updateGeometryMode(state.geometryMode);

  // ---------- Tombol Sorot Stockpile Tengah – BC Elelim ----------
  document.getElementById("btn-focus-stockpile").addEventListener("click", () => {
    const target = edgeLayers.get("9-10");
    if (!target) return;
    if (!state.showMst) {
      document.getElementById("chk-mst").checked = true;
      state.showMst = true;
      map.addLayer(mstLayerGroup);
    }
    const bounds = target.polyline.getBounds();
    map.fitBounds(bounds, { padding: [90, 90], maxZoom: 10 });
    setTimeout(() => {
      target.polyline.openPopup(bounds.getCenter());
    }, 300);
  });

  // ---------- Kontrol Layer Checkbox ----------
  document.getElementById("chk-mst").addEventListener("change", (ev) => {
    state.showMst = ev.target.checked;
    if (state.showMst) {
      map.addLayer(mstLayerGroup);
    } else {
      map.removeLayer(mstLayerGroup);
    }
  });

  document.getElementById("chk-candidates").addEventListener("change", (ev) => {
    state.showCandidates = ev.target.checked;
    if (state.showCandidates) {
      map.addLayer(candidateLayerGroup);
    } else {
      map.removeLayer(candidateLayerGroup);
    }
  });

  document.getElementById("chk-labels").addEventListener("change", (ev) => {
    state.showPermanentLabels = ev.target.checked;
    nodeMarkers.forEach(({ node, marker }) => {
      marker.unbindTooltip();
      marker.bindTooltip(`${node.id}: ${node.label}`, {
        direction: "top",
        offset: [0, -8],
        className: "node-permanent-label",
        permanent: state.showPermanentLabels,
      });
      if (state.showPermanentLabels) {
        marker.openTooltip();
      }
    });
  });

  document.getElementById("btn-fit-bounds").addEventListener("click", () => {
    selectNodeEl.value = "";
    fitAllNodes();
  });

  // ---------- Pemilih Peta Dasar (Basemap) ----------
  const selectBasemapEl = document.getElementById("select-basemap");
  if (selectBasemapEl) {
    selectBasemapEl.addEventListener("change", (ev) => {
      const nextLayer = basemapRegistry[ev.target.value];
      if (!nextLayer || nextLayer === activeBasemap) return;
      map.removeLayer(activeBasemap);
      activeBasemap = nextLayer;
      tileErrorCount = 0;
      tileWarningEl.classList.add("hidden");
      activeBasemap.addTo(map);
    });
  }

  // ---------- Dropdown Fokus Titik ----------
  selectNodeEl.addEventListener("change", (ev) => {
    const val = ev.target.value;
    if (val === "") {
      fitAllNodes();
      return;
    }
    const found = nodeMarkers.get(Number(val));
    if (!found) return;
    map.flyTo([found.node.lat, found.node.lon], 11, { duration: 0.7 });
    found.marker.openPopup();
  });
})();
