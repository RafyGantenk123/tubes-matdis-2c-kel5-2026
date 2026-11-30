/**
 * Aplikasi Peta Interaktif MST Trans Papua (D3, D4 Replayer Kruskal, D6 Ringkasan)
 *
 * Menggunakan Leaflet offline (visualizer/vendor/) dan data statis dari
 * window.MST_DATA (visualizer/data/data.js) sehingga dapat dibuka langsung
 * via file:// tanpa server backend.
 */

(function () {
  "use strict";

  // ---------- Helper Format & Utilitas ----------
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

  function canonicalEdgeKey(u, v) {
    const a = Number(u);
    const b = Number(v);
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  // ---------- Cek Ketersediaan Data ----------
  const DATA = window.MST_DATA;
  if (!DATA || !DATA.scenario || !DATA.routes || !DATA.summary) {
    document.getElementById("data-error").classList.remove("hidden");
    return;
  }

  const { scenario, routes, summary, traces = {}, validation = {} } = DATA;
  const hasRoadGeometry = Boolean(routes.meta && routes.meta.has_road_geometry);

  const edgeByKey = new Map();
  scenario.edges.forEach((e) => edgeByKey.set(e.key, e));
  const nodeById = new Map();
  scenario.nodes.forEach((n) => nodeById.set(n.id, n));

  // State Aplikasi
  const state = {
    activeTab: "map",
    geometryMode: hasRoadGeometry ? "road" : "straight",
    showMst: true,
    showCandidates: true,
    showPermanentLabels: false,
  };

  // ---------- Isi Header, KPI Ringkasan, & Strip Bawah ----------
  const titleEl = document.getElementById("app-title");
  if (titleEl) {
    titleEl.textContent = "Optimasi Jaringan Logistik Material";
  }

  const geomPill = document.getElementById("pill-geometry");
  if (geomPill) {
    if (hasRoadGeometry) {
      geomPill.textContent = `Jalan Asli ORS (${routes.meta.road_edges_count}/${routes.meta.total_edges_count})`;
      geomPill.className = "status-chip chip-ok";
    } else {
      geomPill.textContent = "Geometri: Garis Lurus (Menunggu A7)";
      geomPill.className = "status-chip chip-warn";
    }
  }

  const mstCount = scenario.edges.filter((e) => e.in_mst).length;
  const candCount = scenario.edges.length - mstCount;

  document.getElementById("kpi-mst").textContent = fmtNumber(summary.mst_total, 1);
  document.getElementById("kpi-mst-count").textContent = String(mstCount);
  document.getElementById("kpi-save-cand").textContent = `${fmtNumber(summary.savings_vs_candidate_pct, 1)}%`;
  document.getElementById("kpi-cand-total").textContent = `dari ${fmtNumber(summary.candidate_total, 1)}`;
  document.getElementById("kpi-save-spt").textContent = `${fmtNumber(summary.savings_vs_spt_pct, 1)}%`;
  document.getElementById("kpi-spt-total").textContent = `dari ${fmtNumber(summary.spt_total, 1)}`;

  document.getElementById("count-mst").textContent = String(mstCount);
  document.getElementById("count-cand").textContent = String(candCount);
  document.getElementById("legend-mst-count").textContent = String(mstCount);
  document.getElementById("legend-cand-count").textContent = String(candCount);

  // Strip statistik bawah (dinamis dari summary)
  document.getElementById("strip-nodes").textContent = String(summary.n_nodes);
  document.getElementById("strip-candidates").textContent = String(summary.n_edges_candidate);
  document.getElementById("strip-mst-edges").textContent = String(summary.n_edges_mst);
  document.getElementById("strip-total-cost").textContent = fmtNumber(summary.mst_total, 1);

  // ---------- Inisialisasi Peta Leaflet ----------
  const map = L.map("map", {
    zoomControl: true,
    preferCanvas: false,
  });

  // Pane khusus agar urutan tumpukan selalu rapi
  map.createPane("candidatesPane");
  map.getPane("candidatesPane").style.zIndex = 410;
  map.createPane("mstPane");
  map.getPane("mstPane").style.zIndex = 420;
  map.createPane("replayerHaloPane");
  map.getPane("replayerHaloPane").style.zIndex = 430;
  map.createPane("replayerActivePane");
  map.getPane("replayerActivePane").style.zIndex = 435;
  map.createPane("nodesPane");
  map.getPane("nodesPane").style.zIndex = 450;

  // Ubin Peta: Esri World Topo & Street sebagai default agar aman dibuka langsung di file:///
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
  let activeBasemapKey = "esri_topo";
  activeBasemap.addTo(map);

  // Skala jarak metrik (km) di pojok kiri bawah peta
  L.control.scale({ metric: true, imperial: false, position: "bottomleft", maxWidth: 150 }).addTo(map);

  // Layer Group Statis & Replayer
  const candidateLayerGroup = L.layerGroup().addTo(map);
  const mstLayerGroup = L.layerGroup().addTo(map);
  const replayerLayerGroup = L.layerGroup();
  const nodeLayerGroup = L.layerGroup().addTo(map);

  // Koleksi referensi objek peta
  const edgeLayers = new Map(); // key -> { edge, route, polyline, baseStyle }
  const nodeMarkers = new Map(); // id -> { node, marker }
  const allCoordsForBounds = [];

  // ---------- Pembuat Popup Edge & Titik ----------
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

  // ---------- Render 68 Edge Statis (Kandidat + MST) ----------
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

    const opt = document.createElement("option");
    opt.value = String(node.id);
    opt.textContent = `${node.id}. ${node.label} (${node.category})`;
    selectNodeEl.appendChild(opt);
  });

  function fitAllNodes() {
    if (allCoordsForBounds.length > 0) {
      map.fitBounds(L.latLngBounds(allCoordsForBounds), { padding: [40, 40] });
    }
  }
  fitAllNodes();

  function focusEdgeOnMap(edgeKey) {
    const target = edgeLayers.get(edgeKey);
    if (!target) return;

    // Jika sedang di tab Replayer, jangan paksa keluar; cukup zoom ke edge
    if (state.activeTab !== "replayer") {
      if (target.edge.in_mst && !state.showMst) {
        document.getElementById("chk-mst").checked = true;
        state.showMst = true;
        map.addLayer(mstLayerGroup);
      }
      if (!target.edge.in_mst && !state.showCandidates) {
        document.getElementById("chk-candidates").checked = true;
        state.showCandidates = true;
        map.addLayer(candidateLayerGroup);
      }
    }

    const bounds = target.polyline.getBounds();
    map.fitBounds(bounds, { padding: [90, 90], maxZoom: 10 });
    if (state.activeTab !== "replayer") {
      setTimeout(() => {
        target.polyline.openPopup(bounds.getCenter());
      }, 280);
    }
  }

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

  // ---------- Kontrol Tab Peta Dasar (D3) ----------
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

    if (state.activeTab === "replayer") {
      renderReplayerStep(replayer.currentIndex, replayer.isEvaluatingPhase);
    }

    if (hasRoadGeometry) {
      geomNoteEl.textContent =
        mode === "road"
          ? "Menampilkan jalur jalan asli ORS/OSM."
          : "Mode garis lurus (perbandingan jarak geografis vs jalan asli).";
    } else {
      geomNoteEl.textContent =
        "Geometri jalan asli (A7) belum tersedia — sementara garis lurus; klik edge untuk lihat km jalan vs lurus.";
    }
  }

  btnRoad.addEventListener("click", () => updateGeometryMode("road"));
  btnStraight.addEventListener("click", () => updateGeometryMode("straight"));
  updateGeometryMode(state.geometryMode);

  document.getElementById("btn-focus-stockpile").addEventListener("click", () => {
    focusEdgeOnMap("9-10");
  });

  document.getElementById("chk-mst").addEventListener("change", (ev) => {
    state.showMst = ev.target.checked;
    if (state.activeTab === "replayer") return;
    if (state.showMst) map.addLayer(mstLayerGroup);
    else map.removeLayer(mstLayerGroup);
  });

  document.getElementById("chk-candidates").addEventListener("change", (ev) => {
    state.showCandidates = ev.target.checked;
    if (state.activeTab === "replayer") return;
    if (state.showCandidates) map.addLayer(candidateLayerGroup);
    else map.removeLayer(candidateLayerGroup);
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
      if (state.showPermanentLabels) marker.openTooltip();
    });
  });

  document.getElementById("btn-fit-bounds").addEventListener("click", () => {
    selectNodeEl.value = "";
    fitAllNodes();
  });

  const selectBasemapEl = document.getElementById("select-basemap");
  function setBasemap(key) {
    const nextLayer = basemapRegistry[key];
    if (!nextLayer || nextLayer === activeBasemap) return;
    map.removeLayer(activeBasemap);
    activeBasemap = nextLayer;
    activeBasemapKey = key;
    tileErrorCount = 0;
    tileWarningEl.classList.add("hidden");
    activeBasemap.addTo(map);
    if (selectBasemapEl) selectBasemapEl.value = key;
  }

  if (selectBasemapEl) {
    selectBasemapEl.addEventListener("change", (ev) => {
      setBasemap(ev.target.value);
    });
  }

  // Tombol cepat di pojok kanan atas peta: siklus Topografi -> Jalan -> Polos Offline
  const btnCycleBasemap = document.getElementById("btn-cycle-basemap");
  const cycleOrder = ["esri_topo", "esri_street", "offline"];
  if (btnCycleBasemap) {
    btnCycleBasemap.addEventListener("click", () => {
      const idx = cycleOrder.indexOf(activeBasemapKey);
      const nextKey = cycleOrder[(idx + 1) % cycleOrder.length];
      setBasemap(nextKey);
    });
  }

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

  // =========================================================================
  // TUGAS D4 — REPLAYER KRUSKAL
  // =========================================================================
  const kruskalTrace = traces.static_kruskal || { steps: [], available: false };
  const rawSteps = Array.isArray(kruskalTrace.steps) ? kruskalTrace.steps : [];

  // Normalisasi langkah trace agar aman terhadap variasi field
  const replaySteps = rawSteps.map((st, idx) => {
    const mut = st.mutations || {};
    const pair = mut.edge || mut.added_edge || null;
    const key = pair ? canonicalEdgeKey(pair[0], pair[1]) : null;
    return {
      index: idx + 1, // 1-based; 0 berarti belum mulai (reset)
      eventType: st.event_type,
      edgePair: pair ? [Number(pair[0]), Number(pair[1])] : null,
      edgeKey: key,
      weight: mut.weight !== undefined ? Number(mut.weight) : null,
      totalCost: mut.total_cost !== undefined ? Number(mut.total_cost) : null,
      reason: mut.reason || null,
      raw: st,
    };
  });

  const evalSteps = replaySteps.filter(
    (s) => s.eventType === "EDGE_ADDED" || s.eventType === "EDGE_REJECTED"
  );

  const replayer = {
    currentIndex: 0, // 0 .. replaySteps.length
    isPlaying: false,
    isEvaluatingPhase: false,
    timerId: null,
    subTimerId: null,
  };

  // Elemen DOM Replayer
  const repSourceBadgeEl = document.getElementById("replayer-source-badge");
  const repStepLabelEl = document.getElementById("rep-step-label");
  const repSliderEl = document.getElementById("rep-slider");
  const repSpeedEl = document.getElementById("rep-speed");
  const repRunningCostEl = document.getElementById("rep-running-cost");
  const repAcceptedEl = document.getElementById("rep-edges-accepted");
  const repRejectedEl = document.getElementById("rep-edges-rejected");
  const repStatusBannerEl = document.getElementById("rep-status-banner");
  const repTableBodyEl = document.getElementById("rep-table-body");
  const repTableWrapEl = document.getElementById("rep-table-wrap");
  const repTableCountEl = document.getElementById("rep-table-count");
  const btnRepReset = document.getElementById("btn-rep-reset");
  const btnRepPrev = document.getElementById("btn-rep-prev");
  const btnRepPlay = document.getElementById("btn-rep-play");
  const btnRepNext = document.getElementById("btn-rep-next");

  repSourceBadgeEl.textContent = kruskalTrace.is_standin
    ? "Kruskal (Stand-in)"
    : "static_kruskal";
  repSliderEl.max = String(replaySteps.length);
  repTableCountEl.textContent = `${evalSteps.length} edge dievaluasi`;

  // Bangun tabel urutan evaluasi edge Kruskal sekali di awal
  const repRowByStepIndex = new Map();
  evalSteps.forEach((step, orderIdx) => {
    const edgeInfo = edgeByKey.get(step.edgeKey);
    const labelA = edgeInfo
      ? edgeInfo.from_label
      : (nodeById.get(step.edgePair[0])?.label || step.edgePair[0]);
    const labelB = edgeInfo
      ? edgeInfo.to_label
      : (nodeById.get(step.edgePair[1])?.label || step.edgePair[1]);

    const tr = document.createElement("tr");
    tr.dataset.stepIndex = String(step.index);
    tr.innerHTML = `
      <td>${orderIdx + 1}</td>
      <td>${escapeHtml(labelA)} &harr; ${escapeHtml(labelB)}</td>
      <td class="num">${fmtNumber(step.weight, 1)}</td>
      <td class="rep-row-status"><span class="status-tag status-tag-wait">Belum</span></td>
    `;
    tr.addEventListener("click", () => {
      pauseReplayer();
      renderReplayerStep(step.index, false);
    });
    repTableBodyEl.appendChild(tr);
    repRowByStepIndex.set(step.index, tr);
  });

  function clearReplayerTimers() {
    if (replayer.timerId !== null) {
      clearTimeout(replayer.timerId);
      replayer.timerId = null;
    }
    if (replayer.subTimerId !== null) {
      clearTimeout(replayer.subTimerId);
      replayer.subTimerId = null;
    }
  }

  function pauseReplayer() {
    replayer.isPlaying = false;
    replayer.isEvaluatingPhase = false;
    clearReplayerTimers();
    btnRepPlay.innerHTML = "&#x25B6; Play";
    btnRepPlay.classList.remove("playing");
  }

  function getEdgeDisplayName(step) {
    if (!step || !step.edgeKey) return "-";
    const info = edgeByKey.get(step.edgeKey);
    if (info) return `${info.from_label} ↔ ${info.to_label}`;
    if (step.edgePair) {
      const a = nodeById.get(step.edgePair[0])?.label || step.edgePair[0];
      const b = nodeById.get(step.edgePair[1])?.label || step.edgePair[1];
      return `${a} ↔ ${b}`;
    }
    return step.edgeKey;
  }

  function renderReplayerStep(stepIndex, evaluatingPhase = false) {
    const clamped = Math.max(0, Math.min(stepIndex, replaySteps.length));
    replayer.currentIndex = clamped;
    replayer.isEvaluatingPhase = evaluatingPhase;

    // Hitung status kumulatif sampai langkah `clamped`
    const acceptedKeys = new Set();
    const rejectedKeys = new Set();
    let runningCost = 0.0;
    let activeStep = clamped > 0 ? replaySteps[clamped - 1] : null;

    // Untuk fase "sedang dievaluasi" (kuning), edge pada langkah aktif belum masuk set accepted/rejected
    const limitExclusive =
      evaluatingPhase &&
      activeStep &&
      (activeStep.eventType === "EDGE_ADDED" || activeStep.eventType === "EDGE_REJECTED")
        ? clamped - 1
        : clamped;

    for (let i = 0; i < limitExclusive; i += 1) {
      const st = replaySteps[i];
      if (st.eventType === "EDGE_ADDED" && st.edgeKey) {
        acceptedKeys.add(st.edgeKey);
        if (st.totalCost !== null) runningCost = st.totalCost;
        else if (st.weight !== null) runningCost += st.weight;
      } else if (st.eventType === "EDGE_REJECTED" && st.edgeKey) {
        rejectedKeys.add(st.edgeKey);
      }
    }

    // Perbarui UI panel Replayer
    repStepLabelEl.textContent = `Langkah ${clamped} / ${replaySteps.length}`;
    repSliderEl.value = String(clamped);
    repRunningCostEl.textContent = fmtNumber(runningCost, 1);
    repAcceptedEl.textContent = `${acceptedKeys.size} / ${summary.n_edges_mst}`;
    repRejectedEl.textContent = String(rejectedKeys.size);

    btnRepPrev.disabled = clamped <= 0;
    btnRepReset.disabled = clamped <= 0;
    btnRepNext.disabled = clamped >= replaySteps.length;

    // Perbarui banner status langkah aktif
    repStatusBannerEl.className = "rep-status-banner";
    if (!activeStep) {
      repStatusBannerEl.classList.add("rep-status-idle");
      repStatusBannerEl.innerHTML =
        "Tekan <strong>Play</strong> atau <strong>Maju</strong> untuk memutar langkah evaluasi Kruskal satu per satu.";
    } else if (activeStep.eventType === "INITIALIZATION") {
      repStatusBannerEl.classList.add("rep-status-idle");
      repStatusBannerEl.innerHTML =
        `<strong>Inisialisasi:</strong> ${summary.n_nodes} titik &amp; ${summary.n_edges_candidate} edge diurutkan dari bobot terkecil.`;
    } else if (activeStep.eventType === "MST_COMPLETE") {
      repStatusBannerEl.classList.add("rep-status-complete");
      repStatusBannerEl.innerHTML =
        `<strong>MST Selesai!</strong> Terpilih ${acceptedKeys.size} edge dengan total biaya <strong>${fmtNumber(runningCost, 1)}</strong> (${rejectedKeys.size} edge ditolak karena siklus).`;
    } else if (evaluatingPhase) {
      repStatusBannerEl.classList.add("rep-status-eval");
      repStatusBannerEl.innerHTML =
        `<strong>Mengevaluasi (Kuning):</strong> ${escapeHtml(getEdgeDisplayName(activeStep))} (bobot <strong>${fmtNumber(activeStep.weight, 1)}</strong>)...`;
    } else if (activeStep.eventType === "EDGE_ADDED") {
      repStatusBannerEl.classList.add("rep-status-accepted");
      repStatusBannerEl.innerHTML =
        `<strong>DITERIMA (Hijau):</strong> ${escapeHtml(getEdgeDisplayName(activeStep))} (+${fmtNumber(activeStep.weight, 1)}) &rarr; Total <strong>${fmtNumber(runningCost, 1)}</strong>.`;
    } else if (activeStep.eventType === "EDGE_REJECTED") {
      repStatusBannerEl.classList.add("rep-status-rejected");
      repStatusBannerEl.innerHTML =
        `<strong>DITOLAK (Merah Putus-putus):</strong> ${escapeHtml(getEdgeDisplayName(activeStep))} (bobot ${fmtNumber(activeStep.weight, 1)}) membentuk siklus.`;
    }

    // Perbarui sorotan baris di tabel evaluasi
    let activeRowEl = null;
    evalSteps.forEach((st) => {
      const tr = repRowByStepIndex.get(st.index);
      if (!tr) return;
      const statusCell = tr.querySelector(".rep-row-status");
      const isCurrent = activeStep && activeStep.index === st.index;

      tr.classList.remove("row-active", "row-accepted", "row-rejected");
      if (isCurrent) {
        tr.classList.add("row-active");
        activeRowEl = tr;
      }

      if (st.index <= limitExclusive) {
        if (st.eventType === "EDGE_ADDED") {
          tr.classList.add("row-accepted");
          statusCell.innerHTML = '<span class="status-tag status-tag-ok">Diterima</span>';
        } else {
          tr.classList.add("row-rejected");
          statusCell.innerHTML = '<span class="status-tag status-tag-rej">Siklus</span>';
        }
      } else if (isCurrent && evaluatingPhase) {
        statusCell.innerHTML = '<span class="status-tag" style="background:#fef08a;color:#854d0e;">Cek...</span>';
      } else {
        statusCell.innerHTML = '<span class="status-tag status-tag-wait">Belum</span>';
      }
    });

    if (activeRowEl) {
      const wrapRect = repTableWrapEl.getBoundingClientRect();
      const rowRect = activeRowEl.getBoundingClientRect();
      if (rowRect.top < wrapRect.top + 28 || rowRect.bottom > wrapRect.bottom - 8) {
        repTableWrapEl.scrollTop +=
          rowRect.top - wrapRect.top - repTableWrapEl.clientHeight / 2 + activeRowEl.clientHeight / 2;
      }
    }

    // Gambar ulang layer peta khusus Replayer
    replayerLayerGroup.clearLayers();

    // 1. Dasar samar semua 68 edge kandidat
    scenario.edges.forEach((edge) => {
      const route = (routes.edges && routes.edges[edge.key]) || null;
      const latlngs = getCoordsForMode(route, state.geometryMode);
      if (latlngs.length < 2) return;

      const isAccepted = acceptedKeys.has(edge.key);
      const isRejected = rejectedKeys.has(edge.key);
      const isCurrent = activeStep && activeStep.edgeKey === edge.key;

      if (!isAccepted && !isRejected && !isCurrent) {
        L.polyline(latlngs, {
          color: "#94a3b8",
          weight: 1.2,
          opacity: 0.28,
          dashArray: "4, 6",
          pane: "candidatesPane",
          interactive: false,
        }).addTo(replayerLayerGroup);
      }
    });

    // 2. Edge yang sudah ditolak (merah putus-putus halus)
    rejectedKeys.forEach((key) => {
      if (activeStep && activeStep.edgeKey === key) return;
      const entry = edgeLayers.get(key);
      if (!entry) return;
      const latlngs = getCoordsForMode(entry.route, state.geometryMode);
      L.polyline(latlngs, {
        color: "#dc2626",
        weight: 2.2,
        opacity: 0.42,
        dashArray: "6, 6",
        pane: "candidatesPane",
      })
        .bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 })
        .addTo(replayerLayerGroup);
    });

    // 3. Edge yang sudah diterima masuk MST (hijau tebal — pakai jalan asli saat diterima!)
    acceptedKeys.forEach((key) => {
      if (activeStep && activeStep.edgeKey === key) return;
      const entry = edgeLayers.get(key);
      if (!entry) return;
      const latlngs = getCoordsForMode(entry.route, state.geometryMode);
      L.polyline(latlngs, {
        color: "#15803d",
        weight: 4.5,
        opacity: 0.92,
        pane: "mstPane",
      })
        .bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 })
        .addTo(replayerLayerGroup);
    });

    // 4. Edge pada langkah aktif saat ini (kuning saat dievaluasi; halo kuning + hijau/merah setelah diputuskan)
    if (
      activeStep &&
      activeStep.edgeKey &&
      (activeStep.eventType === "EDGE_ADDED" || activeStep.eventType === "EDGE_REJECTED")
    ) {
      const entry = edgeLayers.get(activeStep.edgeKey);
      if (entry) {
        const latlngs = getCoordsForMode(entry.route, state.geometryMode);
        // Halo kuning terang agar mata langsung tertuju ke edge aktif
        L.polyline(latlngs, {
          color: "#facc15",
          weight: evaluatingPhase ? 8.5 : 9.0,
          opacity: evaluatingPhase ? 0.95 : 0.72,
          pane: "replayerHaloPane",
          interactive: false,
        }).addTo(replayerLayerGroup);

        if (evaluatingPhase) {
          L.polyline(latlngs, {
            color: "#eab308",
            weight: 4.5,
            opacity: 1.0,
            pane: "replayerActivePane",
          })
            .bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 })
            .addTo(replayerLayerGroup);
        } else if (activeStep.eventType === "EDGE_ADDED") {
          L.polyline(latlngs, {
            color: "#16a34a",
            weight: 5.0,
            opacity: 1.0,
            pane: "replayerActivePane",
          })
            .bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 })
            .addTo(replayerLayerGroup);
        } else {
          L.polyline(latlngs, {
            color: "#dc2626",
            weight: 4.2,
            opacity: 1.0,
            dashArray: "7, 7",
            pane: "replayerActivePane",
          })
            .bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 })
            .addTo(replayerLayerGroup);
        }
      }
    }
  }

  function scheduleNextReplayStep() {
    if (!replayer.isPlaying) return;
    if (replayer.currentIndex >= replaySteps.length) {
      pauseReplayer();
      return;
    }

    const nextIdx = replayer.currentIndex + 1;
    const nextStep = replaySteps[nextIdx - 1];
    const totalDelay = Number(repSpeedEl.value) || 650;

    if (
      nextStep &&
      (nextStep.eventType === "EDGE_ADDED" || nextStep.eventType === "EDGE_REJECTED")
    ) {
      // Fase 1: Tampilkan kuning (sedang dievaluasi)
      const evalDelay = Math.max(70, Math.round(totalDelay * 0.42));
      const verdictDelay = Math.max(70, totalDelay - evalDelay);
      renderReplayerStep(nextIdx, true);

      replayer.subTimerId = setTimeout(() => {
        if (!replayer.isPlaying) return;
        // Fase 2: Tampilkan keputusan (hijau diterima / merah putus-putus ditolak)
        renderReplayerStep(nextIdx, false);
        replayer.timerId = setTimeout(scheduleNextReplayStep, verdictDelay);
      }, evalDelay);
    } else {
      renderReplayerStep(nextIdx, false);
      replayer.timerId = setTimeout(scheduleNextReplayStep, Math.round(totalDelay * 0.6));
    }
  }

  function startReplayer() {
    if (replaySteps.length === 0) return;
    if (replayer.currentIndex >= replaySteps.length) {
      renderReplayerStep(0, false);
    }
    replayer.isPlaying = true;
    btnRepPlay.innerHTML = "&#x23F8; Pause";
    btnRepPlay.classList.add("playing");
    scheduleNextReplayStep();
  }

  btnRepPlay.addEventListener("click", () => {
    if (replayer.isPlaying) pauseReplayer();
    else startReplayer();
  });

  btnRepReset.addEventListener("click", () => {
    pauseReplayer();
    renderReplayerStep(0, false);
  });

  btnRepPrev.addEventListener("click", () => {
    pauseReplayer();
    renderReplayerStep(replayer.currentIndex - 1, false);
  });

  btnRepNext.addEventListener("click", () => {
    pauseReplayer();
    renderReplayerStep(replayer.currentIndex + 1, false);
  });

  repSliderEl.addEventListener("input", (ev) => {
    pauseReplayer();
    renderReplayerStep(Number(ev.target.value), false);
  });

  // =========================================================================
  // TUGAS D6 — PANEL RINGKASAN (DIAGRAM BATANG, TABEL 20 EDGE, KETERBATASAN)
  // =========================================================================
  function buildSummaryPanel() {
    // 1. Diagram batang perbandingan biaya
    const chartEl = document.getElementById("summary-bar-chart");
    const maxVal = Math.max(summary.candidate_total, summary.spt_total, summary.mst_total, 1);
    const items = [
      {
        label: `Semua Kandidat (${summary.n_edges_candidate} edge)`,
        value: summary.candidate_total,
        cls: "bar-fill-cand",
      },
      {
        label: `SPT / Dijkstra dari Pelabuhan (${summary.n_edges_mst} edge)`,
        value: summary.spt_total,
        cls: "bar-fill-spt",
      },
      {
        label: `MST Kruskal (${summary.n_edges_mst} edge)`,
        value: summary.mst_total,
        cls: "bar-fill-mst",
      },
    ];

    chartEl.innerHTML = items
      .map((item) => {
        const pct = Math.max(4, (item.value / maxVal) * 100);
        return `
          <div class="bar-row">
            <div class="bar-label-row">
              <span>${escapeHtml(item.label)}</span>
              <strong>${fmtNumber(item.value, 1)}</strong>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${item.cls}" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("summary-savings-text").innerHTML =
      `MST menghemat <strong>${fmtNumber(summary.savings_vs_candidate_pct, 1)}%</strong> dibanding membangun seluruh jalur kandidat, dan <strong>${fmtNumber(summary.savings_vs_spt_pct, 1)}%</strong> dibanding pohon rute terpendek (SPT) dari Pelabuhan Jayapura.`;

    // 2. Tabel 20 Edge MST (interaktif: klik baris langsung zoom ke edge di peta)
    const tbody = document.getElementById("summary-mst-body");
    tbody.innerHTML = "";
    (summary.mst_edges_table || []).forEach((row) => {
      const tr = document.createElement("tr");
      tr.title = "Klik untuk menyorot edge ini di peta";
      tr.innerHTML = `
        <td>${row.rank}</td>
        <td>${escapeHtml(row.from_label)} &harr; ${escapeHtml(row.to_label)}</td>
        <td class="num">${fmtNumber(row.distance_km, 1)}</td>
        <td class="num">${fmtNumber(row.terrain, 1)}</td>
        <td class="num">${fmtNumber(row.weight, 1)}</td>
        <td class="num">${fmtNumber(row.cumulative_weight, 1)}</td>
      `;
      tr.addEventListener("click", () => {
        tbody.querySelectorAll("tr.row-active").forEach((r) => r.classList.remove("row-active"));
        tr.classList.add("row-active");
        focusEdgeOnMap(row.key);
      });
      tbody.appendChild(tr);
    });

    // 3. Catatan Keterbatasan Data
    const limEl = document.getElementById("summary-limitations");
    limEl.innerHTML = (summary.limitations || [])
      .map((note) => `<li>${escapeHtml(note)}</li>`)
      .join("");
  }

  buildSummaryPanel();

  // =========================================================================
  // NAVIGASI TAB TOPBAR (Peta Jaringan | Proses MST | Simulasi Dinamis | Analisis)
  // =========================================================================
  const tabButtons = document.querySelectorAll(".nav-pill");
  const tabPanels = {
    map: document.getElementById("panel-map"),
    replayer: document.getElementById("panel-replayer"),
    dynamic: document.getElementById("panel-dynamic"),
    summary: document.getElementById("panel-summary"),
  };
  const legendStaticEl = document.getElementById("legend-lines-static");
  const legendReplayerEl = document.getElementById("legend-lines-replayer");

  function switchTab(tabName) {
    if (!tabPanels[tabName]) return;
    state.activeTab = tabName;

    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    Object.entries(tabPanels).forEach(([key, panel]) => {
      panel.classList.toggle("active", key === tabName);
    });

    if (tabName === "replayer") {
      map.closePopup();
      map.removeLayer(mstLayerGroup);
      map.removeLayer(candidateLayerGroup);
      map.addLayer(replayerLayerGroup);
      legendStaticEl.classList.add("hidden");
      legendReplayerEl.classList.remove("hidden");
      renderReplayerStep(replayer.currentIndex, false);
    } else {
      pauseReplayer();
      map.removeLayer(replayerLayerGroup);
      if (state.showCandidates) map.addLayer(candidateLayerGroup);
      if (state.showMst) map.addLayer(mstLayerGroup);
      legendReplayerEl.classList.add("hidden");
      legendStaticEl.classList.remove("hidden");
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
})();
