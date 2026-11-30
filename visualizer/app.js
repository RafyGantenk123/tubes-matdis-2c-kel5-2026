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

  const { scenario, routes, summary, traces = {}, dynamic = {}, validation = {} } = DATA;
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

  // Layer Group Statis, Replayer, & Simulasi Dinamis
  const candidateLayerGroup = L.layerGroup().addTo(map);
  const mstLayerGroup = L.layerGroup().addTo(map);
  const replayerLayerGroup = L.layerGroup();
  const dynamicLayerGroup = L.layerGroup();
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

  function decodePolyline(encoded, precision = 5) {
    if (!encoded) return [];
    const coords = [];
    const factor = Math.pow(10, precision);
    let index = 0;
    let lat = 0;
    let lng = 0;
    while (index < encoded.length) {
      for (let coordIdx = 0; coordIdx < 2; coordIdx += 1) {
        let shift = 0;
        let result = 0;
        let b;
        do {
          b = encoded.charCodeAt(index++) - 63;
          result |= (b & 0x1f) << shift;
          shift += 5;
        } while (b >= 0x20);
        const delta = (result & 1) ? ~(result >> 1) : (result >> 1);
        if (coordIdx === 0) lat += delta;
        else lng += delta;
      }
      coords.push([lat / factor, lng / factor]);
    }
    return coords;
  }

  const polylinePrecision = Number((routes.meta && routes.meta.polyline_precision) || 5);
  const decodedRouteCache = new Map();

  function getCoordsForMode(route, mode) {
    if (mode === "road" && route && !route.fallback) {
      if (Array.isArray(route.coords) && route.coords.length >= 2) {
        return route.coords;
      }
      if (route.polyline) {
        if (!decodedRouteCache.has(route.polyline)) {
          decodedRouteCache.set(
            route.polyline,
            decodePolyline(route.polyline, polylinePrecision)
          );
        }
        const decoded = decodedRouteCache.get(route.polyline);
        if (decoded && decoded.length >= 2) return decoded;
      }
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
    } else if (state.activeTab === "dynamic") {
      renderDynamicState();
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
    if (state.activeTab === "replayer" || state.activeTab === "dynamic") return;
    if (state.showMst) map.addLayer(mstLayerGroup);
    else map.removeLayer(mstLayerGroup);
  });

  document.getElementById("chk-candidates").addEventListener("change", (ev) => {
    state.showCandidates = ev.target.checked;
    if (state.activeTab === "replayer" || state.activeTab === "dynamic") return;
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
  // TUGAS D4 — REPLAYER PROSES MST (STATIC KRUSKAL & STATIC PRIM)
  // =========================================================================
  const defaultPrimRoot = Number(scenario.meta.start_node ?? 0);

  const replayer = {
    algo: "static_kruskal",
    primRoot: defaultPrimRoot,
    steps: [],
    evalSteps: [],
    rowByStepIndex: new Map(),
    currentIndex: 0, // 0 .. replayer.steps.length
    isPlaying: false,
    isEvaluatingPhase: false,
    timerId: null,
    subTimerId: null,
  };

  // Elemen DOM Replayer
  const repSourceBadgeEl = document.getElementById("replayer-source-badge");
  const repAlgoButtons = document.querySelectorAll("[data-rep-algo]");
  const repPrimRootWrapEl = document.getElementById("rep-prim-root-wrap");
  const repPrimRootSelectEl = document.getElementById("rep-prim-root");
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

  // Isi dropdown 21 titik awal untuk Static Prim
  if (repPrimRootSelectEl) {
    sortedNodes.forEach((node) => {
      const opt = document.createElement("option");
      opt.value = String(node.id);
      opt.textContent =
        node.id === defaultPrimRoot
          ? `${node.id}. ${node.label} (Default)`
          : `${node.id}. ${node.label}`;
      repPrimRootSelectEl.appendChild(opt);
    });
    repPrimRootSelectEl.value = String(defaultPrimRoot);
  }

  /**
   * Menghitung trace langkah Static Prim dari titik awal manapun (sama persis
   * aturan tie-break (weight, a, b) dengan algorithms/spanning_tree/static_prim.py).
   */
  function computePrimRawStepsFromRoot(rootId) {
    const adj = new Map();
    scenario.nodes.forEach((n) => adj.set(n.id, []));
    scenario.edges.forEach((e) => {
      const a = Math.min(e.from, e.to);
      const b = Math.max(e.from, e.to);
      const w = Number(e.weight);
      adj.get(e.from)?.push({ other: e.to, a, b, weight: w });
      adj.get(e.to)?.push({ other: e.from, a, b, weight: w });
    });

    const raw = [];
    let stepNum = 0;
    const pushLog = (eventType, mutations) => {
      stepNum += 1;
      raw.push({ step: stepNum, event_type: eventType, mutations });
    };

    pushLog("INITIALIZATION", {
      algorithm: "static_prim",
      n_nodes: scenario.nodes.length,
      n_edges: scenario.edges.length,
      root: rootId,
      mode: "full_rebuild",
    });

    const visited = new Set([rootId]);
    const pq = [];
    const pushEdges = (nodeId) => {
      (adj.get(nodeId) || []).forEach((item) => {
        if (!visited.has(item.other)) {
          pq.push(item);
        }
      });
    };
    const popMin = () => {
      let bestIdx = 0;
      for (let i = 1; i < pq.length; i += 1) {
        const cur = pq[i];
        const best = pq[bestIdx];
        if (
          cur.weight < best.weight ||
          (cur.weight === best.weight &&
            (cur.a < best.a || (cur.a === best.a && cur.b < best.b)))
        ) {
          bestIdx = i;
        }
      }
      return pq.splice(bestIdx, 1)[0];
    };

    pushEdges(rootId);
    let totalCost = 0.0;
    let accepted = 0;
    let rejected = 0;
    let examined = 0;

    while (pq.length > 0) {
      const { weight, a, b, other } = popMin();
      examined += 1;
      if (visited.has(other)) {
        rejected += 1;
        pushLog("EDGE_REJECTED", {
          edge: [a, b],
          weight,
          reason: "cycle",
          total_cost: Number(totalCost.toFixed(2)),
          evaluation_order: examined,
        });
        continue;
      }
      visited.add(other);
      accepted += 1;
      totalCost += weight;
      pushLog("EDGE_ADDED", {
        edge: [a, b],
        weight,
        total_cost: Number(totalCost.toFixed(2)),
        edges_count: accepted,
        evaluation_order: examined,
      });
      pushEdges(other);
    }

    pushLog("MST_COMPLETE", {
      edges_count: accepted,
      total_cost: Number(totalCost.toFixed(2)),
      rejected_count: rejected,
      edges_examined: examined,
    });

    return raw;
  }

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

  function loadReplayerAlgorithm(algoKey, primRootOverride = null) {
    pauseReplayer();
    if (primRootOverride !== null) {
      replayer.primRoot = Number(primRootOverride);
    }

    const traceObj = traces[algoKey] || { steps: [], available: false };
    const useCustomPrimRoot =
      algoKey === "static_prim" && replayer.primRoot !== defaultPrimRoot;
    const rawSteps = useCustomPrimRoot
      ? computePrimRawStepsFromRoot(replayer.primRoot)
      : (Array.isArray(traceObj.steps) ? traceObj.steps : []);

    replayer.algo = algoKey;
    replayer.steps = rawSteps.map((st, idx) => {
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

    replayer.evalSteps = replayer.steps.filter(
      (s) => s.eventType === "EDGE_ADDED" || s.eventType === "EDGE_REJECTED"
    );
    replayer.rowByStepIndex = new Map();
    replayer.currentIndex = 0;

    repAlgoButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.repAlgo === algoKey);
    });

    if (repPrimRootWrapEl) {
      repPrimRootWrapEl.classList.toggle("hidden", algoKey !== "static_prim");
    }
    if (repPrimRootSelectEl) {
      repPrimRootSelectEl.value = String(replayer.primRoot);
    }

    repSourceBadgeEl.textContent = traceObj.is_standin
      ? `${algoKey} (Stand-in)`
      : algoKey;
    repSliderEl.max = String(replayer.steps.length);
    repTableCountEl.textContent = `${replayer.evalSteps.length} edge dievaluasi`;

    // Bangun ulang tabel urutan evaluasi edge untuk algoritma terpilih
    repTableBodyEl.innerHTML = "";
    replayer.evalSteps.forEach((step, orderIdx) => {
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
      replayer.rowByStepIndex.set(step.index, tr);
    });
    repTableWrapEl.scrollTop = 0;

    if (state.activeTab === "replayer") {
      renderReplayerStep(0, false);
    } else {
      repStepLabelEl.textContent = `Langkah 0 / ${replayer.steps.length}`;
      repSliderEl.value = "0";
    }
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
    const steps = replayer.steps;
    const clamped = Math.max(0, Math.min(stepIndex, steps.length));
    replayer.currentIndex = clamped;
    replayer.isEvaluatingPhase = evaluatingPhase;

    const isPrim = replayer.algo === "static_prim";
    const algoLabel = isPrim ? "Prim" : "Kruskal";

    // Hitung status kumulatif sampai langkah `clamped`
    const acceptedKeys = new Set();
    const rejectedKeys = new Set();
    let runningCost = 0.0;
    const activeStep = clamped > 0 ? steps[clamped - 1] : null;

    // Untuk fase "sedang dievaluasi" (kuning), edge pada langkah aktif belum masuk set accepted/rejected
    const limitExclusive =
      evaluatingPhase &&
      activeStep &&
      (activeStep.eventType === "EDGE_ADDED" || activeStep.eventType === "EDGE_REJECTED")
        ? clamped - 1
        : clamped;

    for (let i = 0; i < limitExclusive; i += 1) {
      const st = steps[i];
      if (st.eventType === "EDGE_ADDED" && st.edgeKey) {
        acceptedKeys.add(st.edgeKey);
        if (st.totalCost !== null) runningCost = st.totalCost;
        else if (st.weight !== null) runningCost += st.weight;
      } else if (st.eventType === "EDGE_REJECTED" && st.edgeKey) {
        rejectedKeys.add(st.edgeKey);
      }
    }

    // Perbarui UI panel Replayer
    repStepLabelEl.textContent = `Langkah ${clamped} / ${steps.length}`;
    repSliderEl.value = String(clamped);
    repRunningCostEl.textContent = fmtNumber(runningCost, 1);
    repAcceptedEl.textContent = `${acceptedKeys.size} / ${summary.n_edges_mst}`;
    repRejectedEl.textContent = String(rejectedKeys.size);

    btnRepPrev.disabled = clamped <= 0;
    btnRepReset.disabled = clamped <= 0;
    btnRepNext.disabled = clamped >= steps.length;

    // Perbarui banner status langkah aktif
    const rootNodeObj = nodeById.get(replayer.primRoot) || nodeById.get(defaultPrimRoot);
    const rootDesc = rootNodeObj ? `${rootNodeObj.id} (${escapeHtml(rootNodeObj.label)})` : String(replayer.primRoot);

    repStatusBannerEl.className = "rep-status-banner";
    if (!activeStep) {
      repStatusBannerEl.classList.add("rep-status-idle");
      repStatusBannerEl.innerHTML = isPrim
        ? `<strong>Mode Static Prim:</strong> Mulai dari titik awal <strong>${rootDesc}</strong>, lalu merambat ke tetangga termurah. Tekan <strong>Play</strong> atau <strong>Maju</strong>.`
        : "<strong>Mode Static Kruskal:</strong> Mengurutkan seluruh 68 edge global dari termurah (loncat-loncat di peta). Tekan <strong>Play</strong> atau <strong>Maju</strong>.";
    } else if (activeStep.eventType === "INITIALIZATION") {
      repStatusBannerEl.classList.add("rep-status-idle");
      repStatusBannerEl.innerHTML = isPrim
        ? `<strong>Inisialisasi Prim:</strong> Mulai dari titik <strong>${rootDesc}</strong>; edge tetangga dimasukkan ke <em>priority queue</em> (heap).`
        : `<strong>Inisialisasi Kruskal:</strong> ${summary.n_nodes} titik &amp; ${summary.n_edges_candidate} edge diurutkan dari bobot terkecil.`;
    } else if (activeStep.eventType === "MST_COMPLETE") {
      repStatusBannerEl.classList.add("rep-status-complete");
      repStatusBannerEl.innerHTML =
        `<strong>MST ${algoLabel} Selesai!</strong> Terpilih ${acceptedKeys.size} edge dengan total biaya <strong>${fmtNumber(runningCost, 1)}</strong> (${rejectedKeys.size} edge ditolak karena siklus).`;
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
      repStatusBannerEl.innerHTML = isPrim
        ? `<strong>DITOLAK (Merah Putus-putus):</strong> ${escapeHtml(getEdgeDisplayName(activeStep))} (bobot ${fmtNumber(activeStep.weight, 1)}) — kedua ujung sudah masuk pohon (siklus).`
        : `<strong>DITOLAK (Merah Putus-putus):</strong> ${escapeHtml(getEdgeDisplayName(activeStep))} (bobot ${fmtNumber(activeStep.weight, 1)}) membentuk siklus.`;
    }

    // Perbarui sorotan baris di tabel evaluasi
    let activeRowEl = null;
    replayer.evalSteps.forEach((st) => {
      const tr = replayer.rowByStepIndex.get(st.index);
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

    // Pada mode Prim, tandai titik awal yang dipilih dengan ring indigo
    if (isPrim) {
      const rootNode = nodeById.get(replayer.primRoot) || nodeById.get(defaultPrimRoot);
      if (rootNode) {
        L.circleMarker([rootNode.lat, rootNode.lon], {
          radius: 15,
          color: "#3f51b5",
          weight: 3.2,
          fillColor: "#818cf8",
          fillOpacity: 0.28,
          pane: "replayerHaloPane",
          interactive: false,
        }).addTo(replayerLayerGroup);
      }
    }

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
    if (replayer.currentIndex >= replayer.steps.length) {
      pauseReplayer();
      return;
    }

    const nextIdx = replayer.currentIndex + 1;
    const nextStep = replayer.steps[nextIdx - 1];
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
    if (replayer.steps.length === 0) return;
    if (replayer.currentIndex >= replayer.steps.length) {
      renderReplayerStep(0, false);
    }
    replayer.isPlaying = true;
    btnRepPlay.innerHTML = "&#x23F8; Pause";
    btnRepPlay.classList.add("playing");
    scheduleNextReplayStep();
  }

  repAlgoButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextAlgo = btn.dataset.repAlgo;
      if (!nextAlgo || nextAlgo === replayer.algo) return;
      loadReplayerAlgorithm(nextAlgo);
    });
  });

  if (repPrimRootSelectEl) {
    repPrimRootSelectEl.addEventListener("change", (ev) => {
      loadReplayerAlgorithm("static_prim", Number(ev.target.value));
    });
  }

  // Muat default Static Kruskal saat inisialisasi
  loadReplayerAlgorithm("static_kruskal");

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
        label: `MST — Kruskal & Prim (${summary.n_edges_mst} edge)`,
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
      `Kruskal &amp; Prim sama-sama menghasilkan MST <strong>${fmtNumber(summary.mst_total, 1)}</strong> — menghemat <strong>${fmtNumber(summary.savings_vs_candidate_pct, 1)}%</strong> dibanding seluruh kandidat dan <strong>${fmtNumber(summary.savings_vs_spt_pct, 1)}%</strong> dibanding SPT dari Pelabuhan Jayapura.`;

    // 1b. Tabel Perbandingan Algoritma (Kruskal vs Prim vs Subtree Repair vs Dynamic HDT)
    const algoBodyEl = document.getElementById("summary-algo-body");
    const algoInsightEl = document.getElementById("summary-algo-insight");
    if (algoBodyEl) {
      const algoMeta = [
        { key: "static_kruskal", name: "Static Kruskal", role: "Ulang" },
        { key: "static_prim", name: "Static Prim", role: "Ulang" },
        { key: "subtree_repair", name: "Subtree Repair", role: "Dinamis" },
        { key: "dynamic_hdt", name: "Dynamic HDT", role: "Dinamis" },
      ];

      const rowsData = algoMeta
        .map((m) => {
          const st = traces[m.key]?.stats || null;
          const dy = dynamic?.traces?.[m.key]?.cumulative_event_stats || null;
          return {
            ...m,
            initOps: st && st.operations !== undefined ? Number(st.operations) : null,
            dynOps: dy && dy.operations !== undefined ? Number(dy.operations) : null,
          };
        })
        .filter((r) => r.initOps !== null || r.dynOps !== null);

      const minInit = Math.min(...rowsData.map((r) => r.initOps).filter((v) => v !== null));
      const minDyn = Math.min(...rowsData.map((r) => r.dynOps).filter((v) => v !== null));

      algoBodyEl.innerHTML = rowsData
        .map((r) => {
          const initCls = r.initOps === minInit ? "num best-cell" : "num";
          const dynCls = r.dynOps === minDyn ? "num best-cell" : "num";
          const roleTag =
            r.role === "Dinamis"
              ? '<span class="status-tag status-tag-ok">Dinamis</span>'
              : '<span class="status-tag status-tag-wait">Ulang</span>';
          return `
            <tr>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td>${roleTag}</td>
              <td class="${initCls}">${r.initOps !== null ? fmtNumber(r.initOps, 0) : "-"}</td>
              <td class="${dynCls}">${r.dynOps !== null ? fmtNumber(r.dynOps, 0) : "-"}</td>
            </tr>
          `;
        })
        .join("");

      const kInit = traces.static_kruskal?.stats?.operations;
      const pInit = traces.static_prim?.stats?.operations;
      const kDyn = dynamic?.traces?.static_kruskal?.cumulative_event_stats?.operations;
      const pDyn = dynamic?.traces?.static_prim?.cumulative_event_stats?.operations;
      const sDyn = dynamic?.traces?.subtree_repair?.cumulative_event_stats?.operations;

      if (algoInsightEl && kInit && pInit && kDyn && pDyn && sDyn) {
        const saveVsK = ((1 - sDyn / kDyn) * 100).toFixed(1);
        const saveVsP = ((1 - sDyn / pDyn) * 100).toFixed(1);
        algoInsightEl.innerHTML =
          `<strong>Bangun awal:</strong> Prim dengan <em>heap</em> (${fmtNumber(pInit, 0)} op) lebih ringan dibanding Kruskal (${fmtNumber(kInit, 0)} op) dengan hasil MST identik. ` +
          `<strong>Skenario 7 event:</strong> perbaikan lokal Subtree/HDT (${fmtNumber(sDyn, 0)} op) hemat <strong>${saveVsK}%</strong> vs Kruskal (${fmtNumber(kDyn, 0)}) &amp; <strong>${saveVsP}%</strong> vs Prim (${fmtNumber(pDyn, 0)}).`;
      }
    }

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
  // TUGAS D5 — MODE DINAMIS (SUBTREE REPAIR, DYNAMIC HDT, KRUSKAL, & PRIM)
  // =========================================================================
  const dynAvailable = Boolean(dynamic && dynamic.available && dynamic.traces);
  const dynEvents = Array.isArray(dynamic.events) ? dynamic.events : [];
  const dynAlgoKeys = ["static_kruskal", "static_prim", "subtree_repair", "dynamic_hdt"];

  const dynState = {
    algo: "subtree_repair",
    eventIndex: 0, // 0 = kondisi awal; 1..dynEvents.length = event ke-N
    phase: "result", // "event" | "process" | "result"
    isPlaying: false,
    timers: [],
  };

  const dynUnavailableEl = document.getElementById("dyn-unavailable");
  const dynContentEl = document.getElementById("dyn-content");
  const dynTimelineSecEl = document.getElementById("dyn-timeline-section");
  const dynStatsSecEl = document.getElementById("dyn-stats-section");
  const dynScenarioBadgeEl = document.getElementById("dyn-scenario-badge");
  const dynAlgoSelectEl = document.getElementById("dyn-algo-select");
  const btnDynReset = document.getElementById("btn-dyn-reset");
  const btnDynPrev = document.getElementById("btn-dyn-prev");
  const btnDynPlay = document.getElementById("btn-dyn-play");
  const btnDynNext = document.getElementById("btn-dyn-next");
  const dynPhaseButtons = document.querySelectorAll("#dyn-phase-strip .phase-btn");
  const dynStatusBannerEl = document.getElementById("dyn-status-banner");
  const dynOracleBadgeEl = document.getElementById("dyn-oracle-badge");
  const dynCostBeforeEl = document.getElementById("dyn-cost-before");
  const dynCostAfterEl = document.getElementById("dyn-cost-after");
  const dynCostDeltaEl = document.getElementById("dyn-cost-delta");
  const dynEdgeDiffEl = document.getElementById("dyn-edge-diff");
  const dynStepLabelEl = document.getElementById("dyn-step-label");
  const dynTimelineListEl = document.getElementById("dyn-timeline-list");
  const dynStatsScopeEl = document.getElementById("dyn-stats-scope");
  const dynStatsBodyEl = document.getElementById("dyn-stats-body");
  const dynStatsNoteEl = document.getElementById("dyn-stats-note");

  function clearDynTimers() {
    dynState.timers.forEach((id) => clearTimeout(id));
    dynState.timers = [];
  }

  function pauseDynamic() {
    dynState.isPlaying = false;
    clearDynTimers();
    if (btnDynPlay) {
      btnDynPlay.innerHTML = "&#x25B6; Play";
      btnDynPlay.classList.remove("playing");
    }
  }

  function edgeLabelFromKey(key) {
    const info = edgeByKey.get(key);
    if (info) return `${info.from_label} ↔ ${info.to_label}`;
    const parts = String(key).split("-").map(Number);
    if (parts.length === 2) {
      const a = nodeById.get(parts[0])?.label || parts[0];
      const b = nodeById.get(parts[1])?.label || parts[1];
      return `${a} ↔ ${b}`;
    }
    return String(key);
  }

  function getDynTraceForAlgo(algoKey) {
    return (dynamic.traces && dynamic.traces[algoKey]) || null;
  }

  function getDynEventResult(algoKey, eventIndex) {
    const tr = getDynTraceForAlgo(algoKey);
    if (!tr || !Array.isArray(tr.event_results) || eventIndex <= 0) return null;
    return tr.event_results[eventIndex - 1] || null;
  }

  function outcomeMeta(evRes) {
    if (!evRes) return { label: "Awal", cls: "outcome-none" };
    if (evRes.outcome_type === "REPLACEMENT_FOUND" || (evRes.removed_keys.length > 0 && evRes.components)) {
      return { label: "Potong & Ganti", cls: "outcome-replace" };
    }
    if (evRes.outcome_type === "EDGE_SWAPPED") {
      return { label: "Tukar Siklus", cls: "outcome-swap" };
    }
    if (evRes.added_keys.length > 0) {
      return { label: "Ganti Edge", cls: "outcome-replace" };
    }
    return { label: "Tetap", cls: "outcome-none" };
  }

  function buildDynamicTimeline() {
    if (!dynTimelineListEl) return;
    dynTimelineListEl.innerHTML = "";

    const refTrace = getDynTraceForAlgo(dynState.algo) || getDynTraceForAlgo("subtree_repair");

    // Item 0: Kondisi Awal
    const item0 = document.createElement("button");
    item0.type = "button";
    item0.className = "timeline-item";
    item0.dataset.eventIndex = "0";
    item0.innerHTML = `
      <span class="timeline-step-dot">0</span>
      <div class="timeline-body">
        <div class="timeline-top">
          <span class="timeline-title">Kondisi Awal (MST Statis)</span>
          <span class="outcome-chip outcome-none">9.122,5</span>
        </div>
        <span class="timeline-sub">20 edge MST awal sebelum perubahan bobot ruas.</span>
      </div>
    `;
    item0.addEventListener("click", () => {
      pauseDynamic();
      dynState.eventIndex = 0;
      dynState.phase = "result";
      renderDynamicState();
    });
    dynTimelineListEl.appendChild(item0);

    // Item 1..N: Event dinamis
    dynEvents.forEach((ev, i) => {
      const idx = i + 1;
      const evRes = refTrace && refTrace.event_results ? refTrace.event_results[i] : null;
      const badge = outcomeMeta(evRes);
      const oldW = evRes && evRes.old_weight !== null ? fmtNumber(evRes.old_weight, 1) : "?";
      const newW = fmtNumber(ev.new_weight, 1);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "timeline-item";
      btn.dataset.eventIndex = String(idx);
      btn.innerHTML = `
        <span class="timeline-step-dot">${idx}</span>
        <div class="timeline-body">
          <div class="timeline-top">
            <span class="timeline-title">${escapeHtml(edgeLabelFromKey(ev.key))}</span>
            <span class="outcome-chip ${badge.cls}">${badge.label}</span>
          </div>
          <span class="timeline-sub">Bobot ${oldW} &rarr; <strong>${newW}</strong></span>
        </div>
      `;
      btn.addEventListener("click", () => {
        pauseDynamic();
        selectDynamicEventWithTransition(idx);
      });
      dynTimelineListEl.appendChild(btn);
    });
  }

  function renderDynamicStatsTable() {
    if (!dynStatsBodyEl || !dynAvailable) return;
    const isInitial = dynState.eventIndex === 0;
    dynStatsScopeEl.textContent = isInitial
      ? `Total ${dynEvents.length} Event`
      : `Event #${dynState.eventIndex}`;

    const statsByAlgo = {};
    dynAlgoKeys.forEach((algo) => {
      const tr = getDynTraceForAlgo(algo);
      if (!tr) return;
      if (isInitial) {
        statsByAlgo[algo] = tr.cumulative_event_stats || tr.initial_stats;
      } else {
        const res = getDynEventResult(algo, dynState.eventIndex);
        statsByAlgo[algo] = res ? res.stats : null;
      }
    });

    const rows = [
      { key: "operations", label: "Operasi", decimals: 0 },
      { key: "edges_examined", label: "Edge Dicek", decimals: 0 },
      { key: "replacement_candidates", label: "Kandidat", decimals: 0 },
      { key: "time_ms", label: "Waktu (ms)", decimals: 3 },
    ];

    // Tandai kolom algoritma yang sedang dipilih
    const ths = document.querySelectorAll(".stats-compare-table thead th");
    if (ths.length === dynAlgoKeys.length + 1) {
      dynAlgoKeys.forEach((algo, idx) => {
        ths[idx + 1].classList.toggle("col-selected", dynState.algo === algo);
      });
    }

    dynStatsBodyEl.innerHTML = rows
      .map((row) => {
        const vals = dynAlgoKeys.map((a) =>
          statsByAlgo[a] && statsByAlgo[a][row.key] !== undefined
            ? Number(statsByAlgo[a][row.key])
            : null
        );
        const numericVals = vals.filter((v) => v !== null);
        const minVal = numericVals.length ? Math.min(...numericVals) : null;

        const cells = dynAlgoKeys
          .map((algo, i) => {
            const v = vals[i];
            const isSelected = dynState.algo === algo;
            const isBest =
              v !== null &&
              minVal !== null &&
              v === minVal &&
              row.key !== "replacement_candidates" &&
              numericVals.some((other) => other > minVal);
            const classes = ["num"];
            if (isSelected) classes.push("col-selected");
            if (isBest) classes.push("best-cell");
            return `<td class="${classes.join(" ")}">${v !== null ? fmtNumber(v, row.decimals) : "-"}</td>`;
          })
          .join("");

        return `<tr><td>${row.label}</td>${cells}</tr>`;
      })
      .join("");

    // Catatan ringkas efisiensi operasi (pemeliharaan lokal vs hitung ulang Kruskal & Prim)
    const kOps = statsByAlgo.static_kruskal?.operations || 0;
    const pOps = statsByAlgo.static_prim?.operations || 0;
    const sOps = statsByAlgo.subtree_repair?.operations || 0;
    if (kOps > 0 && pOps > 0 && sOps < pOps) {
      const pctK = ((1 - sOps / kOps) * 100).toFixed(1);
      const pctP = ((1 - sOps / pOps) * 100).toFixed(1);
      dynStatsNoteEl.innerHTML =
        `<strong>Efisiensi:</strong> Perbaikan lokal (Subtree/HDT: <strong>${fmtNumber(sOps, 0)}</strong> op) hemat <strong>${pctK}%</strong> vs Kruskal (${fmtNumber(kOps, 0)}) &amp; <strong>${pctP}%</strong> vs Prim (${fmtNumber(pOps, 0)}).`;
    } else if (kOps > 0 && sOps < kOps) {
      const pct = ((1 - sOps / kOps) * 100).toFixed(1);
      dynStatsNoteEl.innerHTML =
        `<strong>Efisiensi:</strong> Subtree Repair &amp; Dynamic HDT menghemat <strong>${pct}% operasi</strong> dibanding hitung ulang penuh Static Kruskal (${fmtNumber(sOps, 0)} vs ${fmtNumber(kOps, 0)}).`;
    } else {
      dynStatsNoteEl.textContent =
        "Membandingkan jumlah langkah dasar (operations), edge yang diperiksa, kandidat pengganti, dan waktu eksekusi.";
    }
  }

  function renderDynamicMapLayer(evRes) {
    dynamicLayerGroup.clearLayers();
    if (!dynAvailable) return;

    const tr = getDynTraceForAlgo(dynState.algo);
    if (!tr) return;

    // 1. Dasar samar 68 edge kandidat
    scenario.edges.forEach((edge) => {
      const route = (routes.edges && routes.edges[edge.key]) || null;
      const latlngs = getCoordsForMode(route, state.geometryMode);
      if (latlngs.length < 2) return;
      L.polyline(latlngs, {
        color: "#94a3b8",
        weight: 1.2,
        opacity: 0.25,
        dashArray: "4, 6",
        pane: "candidatesPane",
        interactive: false,
      }).addTo(dynamicLayerGroup);
    });

    function drawEdge(key, style, interactive = true) {
      const entry = edgeLayers.get(key);
      if (!entry) return;
      const latlngs = getCoordsForMode(entry.route, state.geometryMode);
      if (latlngs.length < 2) return;
      const line = L.polyline(latlngs, { ...style, interactive });
      if (interactive) {
        line.bindPopup(() => buildEdgePopupHtml(entry.edge, entry.route), { maxWidth: 320 });
      }
      line.addTo(dynamicLayerGroup);
    }

    // Kondisi Awal (Event 0)
    if (!evRes) {
      (tr.initial_edges || []).forEach((item) => {
        drawEdge(item.key, {
          color: "#15803d",
          weight: 4.5,
          opacity: 0.92,
          pane: "mstPane",
        });
      });
      return;
    }

    const phase = dynState.phase;
    const beforeSet = new Set((evRes.before_edges || []).map((e) => e.key));
    const afterSet = new Set((evRes.after_edges || []).map((e) => e.key));
    const removedSet = new Set(evRes.removed_keys || []);
    const addedSet = new Set(evRes.added_keys || []);

    // FASE 1: EVENT_RECEIVED (edge berubah bobot menyala oranye di atas MST lama)
    if (phase === "event") {
      beforeSet.forEach((key) => {
        if (key === evRes.key) return;
        drawEdge(key, { color: "#15803d", weight: 4.2, opacity: 0.85, pane: "mstPane" });
      });
      drawEdge(
        evRes.key,
        { color: "#fdba74", weight: 11, opacity: 0.85, pane: "replayerHaloPane" },
        false
      );
      drawEdge(evRes.key, { color: "#f97316", weight: 5.5, opacity: 1.0, pane: "replayerActivePane" });
      return;
    }

    // FASE 2: POTONG / CEK (2 subpohon berwarna berbeda + edge lepas merah + pengganti biru)
    if (phase === "process") {
      const hasCutComponents =
        Array.isArray(evRes.components) && evRes.components.length >= 2;

      if (hasCutComponents) {
        const compA = new Set(evRes.components[0]);
        const compB = new Set(evRes.components[1]);

        // Gambar halo warna komponen pada 21 titik agar pemisahan 2 subpohon terlihat jelas
        compA.forEach((nid) => {
          const nd = nodeById.get(nid);
          if (!nd) return;
          L.circleMarker([nd.lat, nd.lon], {
            radius: 13.5,
            color: "#2563eb",
            weight: 3,
            fillColor: "#60a5fa",
            fillOpacity: 0.25,
            pane: "replayerHaloPane",
            interactive: false,
          }).addTo(dynamicLayerGroup);
        });
        compB.forEach((nid) => {
          const nd = nodeById.get(nid);
          if (!nd) return;
          L.circleMarker([nd.lat, nd.lon], {
            radius: 13.5,
            color: "#9333ea",
            weight: 3,
            fillColor: "#c084fc",
            fillOpacity: 0.25,
            pane: "replayerHaloPane",
            interactive: false,
          }).addTo(dynamicLayerGroup);
        });

        // Gambar edge pohon tersisa sesuai warna subpohonnya (Biru vs Ungu)
        (evRes.before_edges || []).forEach((item) => {
          if (removedSet.has(item.key)) return;
          const [u, v] = item.edge;
          const inA = compA.has(u) && compA.has(v);
          drawEdge(item.key, {
            color: inA ? "#2563eb" : "#9333ea",
            weight: 4.5,
            opacity: 0.92,
            pane: "mstPane",
          });
        });
      } else {
        // Tanpa potongan 2 subpohon (mis. EDGE_SWAPPED / NO_CHANGE / StaticKruskal)
        beforeSet.forEach((key) => {
          if (removedSet.has(key)) return;
          drawEdge(key, { color: "#15803d", weight: 4.2, opacity: 0.85, pane: "mstPane" });
        });
      }

      // Edge dilepas (merah putus-putus)
      removedSet.forEach((key) => {
        drawEdge(key, {
          color: "#dc2626",
          weight: 4.5,
          opacity: 0.95,
          dashArray: "8, 7",
          pane: "replayerActivePane",
        });
      });

      // Edge pengganti / masuk (biru cerah)
      addedSet.forEach((key) => {
        drawEdge(
          key,
          { color: "#93c5fd", weight: 11, opacity: 0.85, pane: "replayerHaloPane" },
          false
        );
        drawEdge(key, {
          color: "#2563eb",
          weight: 5.5,
          opacity: 1.0,
          pane: "replayerActivePane",
        });
      });

      // Jika NO_CHANGE -> sorot abu-abu
      if (addedSet.size === 0 && removedSet.size === 0) {
        drawEdge(
          evRes.key,
          { color: "#cbd5e1", weight: 10, opacity: 0.85, pane: "replayerHaloPane" },
          false
        );
        drawEdge(evRes.key, {
          color: "#64748b",
          weight: 5.0,
          opacity: 1.0,
          pane: "replayerActivePane",
        });
      }
      return;
    }

    // FASE 3: HASIL MST BARU (hijau aktif + pengganti hijau menyala + dilepas merah putus halus)
    afterSet.forEach((key) => {
      if (addedSet.has(key)) return;
      drawEdge(key, { color: "#15803d", weight: 4.3, opacity: 0.9, pane: "mstPane" });
    });

    removedSet.forEach((key) => {
      drawEdge(key, {
        color: "#dc2626",
        weight: 3.2,
        opacity: 0.6,
        dashArray: "7, 7",
        pane: "candidatesPane",
      });
    });

    addedSet.forEach((key) => {
      drawEdge(
        key,
        { color: "#86efac", weight: 11.5, opacity: 0.9, pane: "replayerHaloPane" },
        false
      );
      drawEdge(key, {
        color: "#16a34a",
        weight: 5.5,
        opacity: 1.0,
        pane: "replayerActivePane",
      });
    });

    if (addedSet.size === 0 && removedSet.size === 0) {
      drawEdge(
        evRes.key,
        { color: "#cbd5e1", weight: 9.5, opacity: 0.8, pane: "replayerHaloPane" },
        false
      );
      drawEdge(evRes.key, {
        color: afterSet.has(evRes.key) ? "#15803d" : "#64748b",
        weight: 4.8,
        opacity: 1.0,
        pane: "replayerActivePane",
      });
    }
  }

  function renderDynamicState() {
    if (!dynAvailable) return;
    const evRes = getDynEventResult(dynState.algo, dynState.eventIndex);
    const tr = getDynTraceForAlgo(dynState.algo);

    dynStepLabelEl.textContent = `Event ${dynState.eventIndex} / ${dynEvents.length}`;
    btnDynPrev.disabled = dynState.eventIndex <= 0;
    btnDynReset.disabled = dynState.eventIndex <= 0;
    btnDynNext.disabled = dynState.eventIndex >= dynEvents.length;

    // Status tombol fase (aktif hanya pada Event 1..7)
    dynPhaseButtons.forEach((btn) => {
      btn.disabled = dynState.eventIndex === 0;
      btn.classList.toggle("active", dynState.eventIndex > 0 && btn.dataset.phase === dynState.phase);
    });

    // Sorot item timeline aktif
    dynTimelineListEl.querySelectorAll(".timeline-item").forEach((el) => {
      const active = Number(el.dataset.eventIndex) === dynState.eventIndex;
      el.classList.toggle("active", active);
      if (active) {
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });

    // Banner status + kartu Sebelum -> Sesudah
    dynStatusBannerEl.className = "rep-status-banner";
    if (!evRes) {
      const initCost = tr ? tr.initial_cost : summary.mst_total;
      dynStatusBannerEl.classList.add("rep-status-idle");
      dynStatusBannerEl.innerHTML =
        `<strong>Kondisi Awal (Event 0):</strong> MST statis Trans Papua (20 jalur, total biaya <strong>${fmtNumber(initCost, 1)}</strong>). Pilih event di garis waktu atau tekan <strong>Play</strong>.`;

      dynOracleBadgeEl.classList.add("hidden");
      dynCostBeforeEl.textContent = fmtNumber(initCost, 1);
      dynCostAfterEl.textContent = fmtNumber(initCost, 1);
      dynCostDeltaEl.textContent = "0,0";
      dynCostDeltaEl.className = "ba-delta";
      dynEdgeDiffEl.textContent = "Belum ada event dijalankan.";
    } else {
      const edgeName = edgeLabelFromKey(evRes.key);
      const oldW = evRes.old_weight !== null ? fmtNumber(evRes.old_weight, 1) : "-";
      const newW = fmtNumber(evRes.new_weight, 1);

      if (dynState.phase === "event") {
        dynStatusBannerEl.classList.add("rep-status-orange");
        dynStatusBannerEl.innerHTML =
          `<strong>EVENT #${evRes.step} MASUK (Oranye):</strong> ${escapeHtml(edgeName)} (${oldW} &rarr; <strong>${newW}</strong>).<br/>${escapeHtml(evRes.description || "")}`;
      } else if (dynState.phase === "process") {
        if (Array.isArray(evRes.components) && evRes.components.length >= 2) {
          const cA = evRes.components[0].length;
          const cB = evRes.components[1].length;
          const cand = evRes.stats?.replacement_candidates ?? 0;
          dynStatusBannerEl.classList.add("rep-status-blue");
          dynStatusBannerEl.innerHTML =
            `<strong>POHON TERPOTONG (2 Subpohon):</strong> Sisi A <strong>${cA} titik (Biru)</strong> &amp; Sisi B <strong>${cB} titik (Ungu)</strong>. Diuji <strong>${cand}</strong> kandidat lintas potongan &rarr; pengganti ditemukan (Biru).`;
        } else if (evRes.outcome_type === "EDGE_SWAPPED") {
          dynStatusBannerEl.classList.add("rep-status-blue");
          dynStatusBannerEl.innerHTML =
            `<strong>TUKAR SIKLUS (EDGE_SWAPPED):</strong> Menambahkan ${escapeHtml(edgeName)} membentuk siklus; ditukar dengan edge terberat pada siklus (Merah Putus).`;
        } else if (dynState.algo === "static_kruskal") {
          dynStatusBannerEl.classList.add("rep-status-blue");
          dynStatusBannerEl.innerHTML =
            `<strong>HITUNG ULANG PENUH (Static Kruskal):</strong> Mengurutkan ulang seluruh 68 edge dan menjalankan Kruskal dari nol (${fmtNumber(evRes.stats?.operations, 0)} operasi).`;
        } else if (dynState.algo === "static_prim") {
          dynStatusBannerEl.classList.add("rep-status-blue");
          dynStatusBannerEl.innerHTML =
            `<strong>HITUNG ULANG PENUH (Static Prim):</strong> Membangun ulang pohon MST dari titik awal memakai antrean prioritas heap (${fmtNumber(evRes.stats?.operations, 0)} operasi).`;
        } else {
          dynStatusBannerEl.classList.add("rep-status-gray");
          dynStatusBannerEl.innerHTML =
            `<strong>TIDAK BERUBAH (NO_CHANGE):</strong> ${escapeHtml(evRes.reason || "Struktur MST tetap optimal.")}`;
        }
      } else {
        if (evRes.edges_changed > 0) {
          dynStatusBannerEl.classList.add("rep-status-accepted");
          dynStatusBannerEl.innerHTML =
            `<strong>MST DIPERBARUI (Hijau):</strong> ${evRes.edges_changed} edge diganti. Total biaya baru <strong>${fmtNumber(evRes.after_cost, 1)}</strong> (${evRes.cost_delta >= 0 ? "+" : ""}${fmtNumber(evRes.cost_delta, 1)}).`;
        } else {
          dynStatusBannerEl.classList.add("rep-status-gray");
          dynStatusBannerEl.innerHTML =
            `<strong>STRUKTUR TETAP (NO_CHANGE):</strong> ${escapeHtml(evRes.reason || "Tidak ada edge MST yang berganti.")} Total biaya: <strong>${fmtNumber(evRes.after_cost, 1)}</strong>.`;
        }
      }

      // Badge verifikasi oracle
      if (evRes.matches_expected === true) {
        dynOracleBadgeEl.textContent = "✓ Cocok Oracle";
        dynOracleBadgeEl.className = "oracle-badge";
      } else if (evRes.matches_expected === false) {
        dynOracleBadgeEl.textContent = "✕ Beda Oracle";
        dynOracleBadgeEl.className = "oracle-badge oracle-badge-warn";
      } else {
        dynOracleBadgeEl.classList.add("hidden");
      }

      // Kartu Sebelum -> Sesudah
      dynCostBeforeEl.textContent = fmtNumber(evRes.before_cost, 1);
      dynCostAfterEl.textContent = fmtNumber(evRes.after_cost, 1);
      const delta = Number(evRes.cost_delta || 0);
      dynCostDeltaEl.textContent = `${delta > 0 ? "+" : ""}${fmtNumber(delta, 1)}`;
      dynCostDeltaEl.className =
        delta > 0 ? "ba-delta ba-delta-up" : delta < 0 ? "ba-delta ba-delta-down" : "ba-delta";

      if (evRes.removed_keys.length > 0 || evRes.added_keys.length > 0) {
        const outHtml = evRes.removed_keys
          .map((k) => `<div><span class="diff-pill diff-pill-out">Dilepas</span>${escapeHtml(edgeLabelFromKey(k))}</div>`)
          .join("");
        const inHtml = evRes.added_keys
          .map((k) => `<div><span class="diff-pill diff-pill-in">Masuk</span>${escapeHtml(edgeLabelFromKey(k))}</div>`)
          .join("");
        dynEdgeDiffEl.innerHTML = outHtml + inHtml;
      } else {
        dynEdgeDiffEl.innerHTML =
          `<div><span class="diff-pill diff-pill-same">Tetap</span>Struktur 20 edge MST tidak berubah.</div>`;
      }
    }

    renderDynamicStatsTable();
    if (state.activeTab === "dynamic") {
      renderDynamicMapLayer(evRes);
    }
  }

  function selectDynamicEventWithTransition(eventIdx) {
    clearDynTimers();
    dynState.eventIndex = Math.max(0, Math.min(eventIdx, dynEvents.length));
    if (dynState.eventIndex === 0) {
      dynState.phase = "result";
      renderDynamicState();
      return;
    }

    dynState.phase = "event";
    renderDynamicState();

    dynState.timers.push(
      setTimeout(() => {
        dynState.phase = "process";
        renderDynamicState();
      }, 550)
    );
    dynState.timers.push(
      setTimeout(() => {
        dynState.phase = "result";
        renderDynamicState();
      }, 1350)
    );
  }

  function scheduleNextDynamicPlay() {
    if (!dynState.isPlaying) return;
    if (dynState.eventIndex >= dynEvents.length) {
      pauseDynamic();
      return;
    }
    const nextIdx = dynState.eventIndex + 1;
    dynState.eventIndex = nextIdx;
    dynState.phase = "event";
    renderDynamicState();

    dynState.timers.push(
      setTimeout(() => {
        if (!dynState.isPlaying) return;
        dynState.phase = "process";
        renderDynamicState();
      }, 750)
    );
    dynState.timers.push(
      setTimeout(() => {
        if (!dynState.isPlaying) return;
        dynState.phase = "result";
        renderDynamicState();
      }, 1650)
    );
    dynState.timers.push(
      setTimeout(() => {
        scheduleNextDynamicPlay();
      }, 2700)
    );
  }

  if (dynAvailable) {
    dynUnavailableEl.classList.add("hidden");
    dynContentEl.classList.remove("hidden");
    dynTimelineSecEl.classList.remove("hidden");
    dynStatsSecEl.classList.remove("hidden");
    dynScenarioBadgeEl.textContent = `${dynEvents.length} Event`;

    buildDynamicTimeline();
    renderDynamicState();

    dynAlgoSelectEl.addEventListener("change", (ev) => {
      pauseDynamic();
      dynState.algo = ev.target.value;
      buildDynamicTimeline();
      renderDynamicState();
    });

    dynPhaseButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (dynState.eventIndex === 0) return;
        pauseDynamic();
        dynState.phase = btn.dataset.phase;
        renderDynamicState();
      });
    });

    btnDynReset.addEventListener("click", () => {
      pauseDynamic();
      dynState.eventIndex = 0;
      dynState.phase = "result";
      renderDynamicState();
    });

    btnDynPrev.addEventListener("click", () => {
      pauseDynamic();
      selectDynamicEventWithTransition(dynState.eventIndex - 1);
    });

    btnDynNext.addEventListener("click", () => {
      pauseDynamic();
      selectDynamicEventWithTransition(dynState.eventIndex + 1);
    });

    btnDynPlay.addEventListener("click", () => {
      if (dynState.isPlaying) {
        pauseDynamic();
      } else {
        if (dynState.eventIndex >= dynEvents.length) {
          dynState.eventIndex = 0;
        }
        dynState.isPlaying = true;
        btnDynPlay.innerHTML = "&#x23F8; Pause";
        btnDynPlay.classList.add("playing");
        scheduleNextDynamicPlay();
      }
    });
  } else if (dynUnavailableEl) {
    dynUnavailableEl.classList.remove("hidden");
    dynContentEl.classList.add("hidden");
    dynTimelineSecEl.classList.add("hidden");
    dynStatsSecEl.classList.add("hidden");
  }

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
  const legendDynamicEl = document.getElementById("legend-lines-dynamic");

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

    // Bersihkan mode animasi lain sebelum masuk tab tujuan
    if (tabName !== "replayer") {
      pauseReplayer();
      map.removeLayer(replayerLayerGroup);
    }
    if (tabName !== "dynamic") {
      pauseDynamic();
      map.removeLayer(dynamicLayerGroup);
    }

    legendStaticEl.classList.add("hidden");
    legendReplayerEl.classList.add("hidden");
    if (legendDynamicEl) legendDynamicEl.classList.add("hidden");

    if (tabName === "replayer") {
      map.closePopup();
      map.removeLayer(mstLayerGroup);
      map.removeLayer(candidateLayerGroup);
      map.addLayer(replayerLayerGroup);
      legendReplayerEl.classList.remove("hidden");
      renderReplayerStep(replayer.currentIndex, false);
    } else if (tabName === "dynamic" && dynAvailable) {
      map.closePopup();
      map.removeLayer(mstLayerGroup);
      map.removeLayer(candidateLayerGroup);
      map.addLayer(dynamicLayerGroup);
      if (legendDynamicEl) legendDynamicEl.classList.remove("hidden");
      renderDynamicState();
    } else {
      if (state.showCandidates) map.addLayer(candidateLayerGroup);
      if (state.showMst) map.addLayer(mstLayerGroup);
      legendStaticEl.classList.remove("hidden");
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
})();
