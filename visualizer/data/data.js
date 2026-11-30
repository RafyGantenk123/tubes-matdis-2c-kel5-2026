// File ini dihasilkan otomatis oleh scripts/build_visualizer_data.py
// Dimuat via <script> agar visualizer/index.html bisa dibuka langsung (file://).
window.MST_DATA = {
  "generated_at": "2026-11-29T14:19:59+00:00",
  "scenario": {
    "meta": {
      "case_id": "case_mst_papua",
      "title": "Optimasi Jaringan Logistik Material Trans Papua dengan MST",
      "description": "MST jaringan logistik material, 21 titik, 68 jalur. Jarak jalan dari OpenRouteService.",
      "start_node": 0,
      "goal_node": 11
    },
    "categories": {
      "Pelabuhan": "#2563eb",
      "Bandara": "#06b6d4",
      "Hub": "#eab308",
      "Base camp": "#dc2626",
      "Quarry": "#f97316",
      "Stockpile": "#9333ea",
      "Kota tujuan": "#16a34a",
      "Lainnya": "#64748b"
    },
    "nodes": [
      {
        "id": 0,
        "label": "Pelabuhan Jayapura",
        "lat": -2.544018,
        "lon": 140.707103,
        "category": "Pelabuhan",
        "color": "#2563eb",
        "terrain": 1.0
      },
      {
        "id": 1,
        "label": "Depapre",
        "lat": -2.461958,
        "lon": 140.367516,
        "category": "Pelabuhan",
        "color": "#2563eb",
        "terrain": 1.0
      },
      {
        "id": 2,
        "label": "Sentani",
        "lat": -2.568238,
        "lon": 140.512377,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.0
      },
      {
        "id": 3,
        "label": "Genyem",
        "lat": -2.618722,
        "lon": 140.174167,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.0
      },
      {
        "id": 4,
        "label": "Lereh",
        "lat": -2.771682,
        "lon": 140.67101,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.5
      },
      {
        "id": 5,
        "label": "Kasonaweja",
        "lat": -2.060066,
        "lon": 139.066283,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.5
      },
      {
        "id": 6,
        "label": "Dabra",
        "lat": -3.428057,
        "lon": 140.780429,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.5
      },
      {
        "id": 7,
        "label": "BC Mamberamo",
        "lat": -3.590421,
        "lon": 140.780909,
        "category": "Base camp",
        "color": "#dc2626",
        "terrain": 2.0
      },
      {
        "id": 8,
        "label": "Quarry Mamberamo",
        "lat": -3.396993,
        "lon": 140.795903,
        "category": "Quarry",
        "color": "#f97316",
        "terrain": 2.0
      },
      {
        "id": 9,
        "label": "Stockpile Tengah",
        "lat": -3.735857,
        "lon": 140.384258,
        "category": "Stockpile",
        "color": "#9333ea",
        "terrain": 2.0
      },
      {
        "id": 10,
        "label": "BC Elelim",
        "lat": -3.784864,
        "lon": 139.365939,
        "category": "Base camp",
        "color": "#dc2626",
        "terrain": 2.0
      },
      {
        "id": 11,
        "label": "Wamena",
        "lat": -4.097374,
        "lon": 138.945079,
        "category": "Kota tujuan",
        "color": "#16a34a",
        "terrain": 2.0
      },
      {
        "id": 12,
        "label": "Bandara Sentani",
        "lat": -2.568701,
        "lon": 140.523909,
        "category": "Bandara",
        "color": "#06b6d4",
        "terrain": 1.0
      },
      {
        "id": 13,
        "label": "Nimbokrang",
        "lat": -2.581127,
        "lon": 140.130517,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.0
      },
      {
        "id": 14,
        "label": "Unurum Guay",
        "lat": -2.4412,
        "lon": 139.8125,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.0
      },
      {
        "id": 15,
        "label": "Namblong",
        "lat": -2.634062,
        "lon": 140.215291,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.0
      },
      {
        "id": 16,
        "label": "Sarmi",
        "lat": -1.878169,
        "lon": 138.751018,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.5
      },
      {
        "id": 17,
        "label": "Bonggo",
        "lat": -2.307411,
        "lon": 139.565676,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 1.5
      },
      {
        "id": 18,
        "label": "Kobakma",
        "lat": -3.681221,
        "lon": 139.062982,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 2.0
      },
      {
        "id": 19,
        "label": "Kurulu",
        "lat": -3.953969,
        "lon": 138.917355,
        "category": "Hub",
        "color": "#eab308",
        "terrain": 2.0
      },
      {
        "id": 20,
        "label": "Bandara Wamena",
        "lat": -4.104694,
        "lon": 138.954767,
        "category": "Bandara",
        "color": "#06b6d4",
        "terrain": 2.0
      }
    ],
    "edges": [
      {
        "key": "2-12",
        "from": 2,
        "to": 12,
        "from_label": "Sentani",
        "to_label": "Bandara Sentani",
        "weight": 29.5,
        "distance_km": 1.9,
        "duration_min": 2.1,
        "terrain": 1.0,
        "straight_km": 1.28,
        "ratio_road_straight": 1.48,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "11-20",
        "from": 11,
        "to": 20,
        "from_label": "Wamena",
        "to_label": "Bandara Wamena",
        "weight": 36.0,
        "distance_km": 1.6,
        "duration_min": 1.8,
        "terrain": 2.0,
        "straight_km": 1.35,
        "ratio_road_straight": 1.19,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "6-8",
        "from": 6,
        "to": 8,
        "from_label": "Dabra",
        "to_label": "Quarry Mamberamo",
        "weight": 59.7,
        "distance_km": 3.97,
        "duration_min": 2.8,
        "terrain": 2.0,
        "straight_km": 3.86,
        "ratio_road_straight": 1.03,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "3-15",
        "from": 3,
        "to": 15,
        "from_label": "Genyem",
        "to_label": "Namblong",
        "weight": 72.4,
        "distance_km": 10.49,
        "duration_min": 21.1,
        "terrain": 1.0,
        "straight_km": 4.88,
        "ratio_road_straight": 2.15,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "3-13",
        "from": 3,
        "to": 13,
        "from_label": "Genyem",
        "to_label": "Nimbokrang",
        "weight": 90.0,
        "distance_km": 14.0,
        "duration_min": 25.9,
        "terrain": 1.0,
        "straight_km": 6.4,
        "ratio_road_straight": 2.19,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "13-15",
        "from": 13,
        "to": 15,
        "from_label": "Nimbokrang",
        "to_label": "Namblong",
        "weight": 130.1,
        "distance_km": 22.02,
        "duration_min": 36.0,
        "terrain": 1.0,
        "straight_km": 11.1,
        "ratio_road_straight": 1.98,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "1-2",
        "from": 1,
        "to": 2,
        "from_label": "Depapre",
        "to_label": "Sentani",
        "weight": 154.5,
        "distance_km": 26.89,
        "duration_min": 33.7,
        "terrain": 1.0,
        "straight_km": 19.97,
        "ratio_road_straight": 1.35,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "1-12",
        "from": 1,
        "to": 12,
        "from_label": "Depapre",
        "to_label": "Bandara Sentani",
        "weight": 159.4,
        "distance_km": 27.87,
        "duration_min": 33.6,
        "terrain": 1.0,
        "straight_km": 21.04,
        "ratio_road_straight": 1.32,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "0-12",
        "from": 0,
        "to": 12,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Bandara Sentani",
        "weight": 181.9,
        "distance_km": 32.39,
        "duration_min": 23.0,
        "terrain": 1.0,
        "straight_km": 20.53,
        "ratio_road_straight": 1.58,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "0-2",
        "from": 0,
        "to": 2,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Sentani",
        "weight": 191.3,
        "distance_km": 34.26,
        "duration_min": 25.1,
        "terrain": 1.0,
        "straight_km": 21.8,
        "ratio_road_straight": 1.57,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "11-19",
        "from": 11,
        "to": 19,
        "from_label": "Wamena",
        "to_label": "Kurulu",
        "weight": 229.2,
        "distance_km": 20.92,
        "duration_min": 18.3,
        "terrain": 2.0,
        "straight_km": 16.24,
        "ratio_road_straight": 1.29,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "1-15",
        "from": 1,
        "to": 15,
        "from_label": "Depapre",
        "to_label": "Namblong",
        "weight": 236.5,
        "distance_km": 43.29,
        "duration_min": 50.6,
        "terrain": 1.0,
        "straight_km": 25.54,
        "ratio_road_straight": 1.69,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "19-20",
        "from": 19,
        "to": 20,
        "from_label": "Kurulu",
        "to_label": "Bandara Wamena",
        "weight": 244.7,
        "distance_km": 22.47,
        "duration_min": 19.3,
        "terrain": 2.0,
        "straight_km": 17.27,
        "ratio_road_straight": 1.3,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "14-17",
        "from": 14,
        "to": 17,
        "from_label": "Unurum Guay",
        "to_label": "Bonggo",
        "weight": 278.7,
        "distance_km": 34.49,
        "duration_min": 24.3,
        "terrain": 1.5,
        "straight_km": 31.2,
        "ratio_road_straight": 1.11,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "2-15",
        "from": 2,
        "to": 15,
        "from_label": "Sentani",
        "to_label": "Namblong",
        "weight": 284.7,
        "distance_km": 52.94,
        "duration_min": 50.5,
        "terrain": 1.0,
        "straight_km": 33.8,
        "ratio_road_straight": 1.57,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "1-3",
        "from": 1,
        "to": 3,
        "from_label": "Depapre",
        "to_label": "Genyem",
        "weight": 284.9,
        "distance_km": 52.97,
        "duration_min": 55.3,
        "terrain": 1.0,
        "straight_km": 27.66,
        "ratio_road_straight": 1.92,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "12-15",
        "from": 12,
        "to": 15,
        "from_label": "Bandara Sentani",
        "to_label": "Namblong",
        "weight": 289.6,
        "distance_km": 53.92,
        "duration_min": 50.4,
        "terrain": 1.0,
        "straight_km": 35.04,
        "ratio_road_straight": 1.54,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "13-14",
        "from": 13,
        "to": 14,
        "from_label": "Nimbokrang",
        "to_label": "Unurum Guay",
        "weight": 289.6,
        "distance_km": 53.92,
        "duration_min": 43.4,
        "terrain": 1.0,
        "straight_km": 38.6,
        "ratio_road_straight": 1.4,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "1-13",
        "from": 1,
        "to": 13,
        "from_label": "Depapre",
        "to_label": "Nimbokrang",
        "weight": 299.0,
        "distance_km": 55.8,
        "duration_min": 52.4,
        "terrain": 1.0,
        "straight_km": 29.47,
        "ratio_road_straight": 1.89,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "6-7",
        "from": 6,
        "to": 7,
        "from_label": "Dabra",
        "to_label": "BC Mamberamo",
        "weight": 313.0,
        "distance_km": 29.3,
        "duration_min": 55.8,
        "terrain": 2.0,
        "straight_km": 18.05,
        "ratio_road_straight": 1.62,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "0-1",
        "from": 0,
        "to": 1,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Depapre",
        "weight": 321.2,
        "distance_km": 60.24,
        "duration_min": 56.6,
        "terrain": 1.0,
        "straight_km": 38.81,
        "ratio_road_straight": 1.55,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "2-3",
        "from": 2,
        "to": 3,
        "from_label": "Sentani",
        "to_label": "Genyem",
        "weight": 333.1,
        "distance_km": 62.62,
        "duration_min": 55.2,
        "terrain": 1.0,
        "straight_km": 37.99,
        "ratio_road_straight": 1.65,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "3-12",
        "from": 3,
        "to": 12,
        "from_label": "Genyem",
        "to_label": "Bandara Sentani",
        "weight": 338.0,
        "distance_km": 63.6,
        "duration_min": 55.1,
        "terrain": 1.0,
        "straight_km": 39.25,
        "ratio_road_straight": 1.62,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "3-14",
        "from": 3,
        "to": 14,
        "from_label": "Genyem",
        "to_label": "Unurum Guay",
        "weight": 342.6,
        "distance_km": 64.52,
        "duration_min": 56.3,
        "terrain": 1.0,
        "straight_km": 44.76,
        "ratio_road_straight": 1.44,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "2-13",
        "from": 2,
        "to": 13,
        "from_label": "Sentani",
        "to_label": "Nimbokrang",
        "weight": 347.2,
        "distance_km": 65.44,
        "duration_min": 52.3,
        "terrain": 1.0,
        "straight_km": 42.44,
        "ratio_road_straight": 1.54,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "7-8",
        "from": 7,
        "to": 8,
        "from_label": "BC Mamberamo",
        "to_label": "Quarry Mamberamo",
        "weight": 352.6,
        "distance_km": 33.26,
        "duration_min": 58.6,
        "terrain": 2.0,
        "straight_km": 21.57,
        "ratio_road_straight": 1.54,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "14-15",
        "from": 14,
        "to": 15,
        "from_label": "Unurum Guay",
        "to_label": "Namblong",
        "weight": 382.7,
        "distance_km": 72.54,
        "duration_min": 66.3,
        "terrain": 1.0,
        "straight_km": 49.62,
        "ratio_road_straight": 1.46,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "0-4",
        "from": 0,
        "to": 4,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Lereh",
        "weight": 398.9,
        "distance_km": 50.52,
        "duration_min": 47.3,
        "terrain": 1.5,
        "straight_km": 25.63,
        "ratio_road_straight": 1.97,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "5-16",
        "from": 5,
        "to": 16,
        "from_label": "Kasonaweja",
        "to_label": "Sarmi",
        "weight": 425.8,
        "distance_km": 54.11,
        "duration_min": 48.2,
        "terrain": 1.5,
        "straight_km": 40.45,
        "ratio_road_straight": 1.34,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "0-15",
        "from": 0,
        "to": 15,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Namblong",
        "weight": 451.4,
        "distance_km": 86.28,
        "duration_min": 73.4,
        "terrain": 1.0,
        "straight_km": 55.54,
        "ratio_road_straight": 1.55,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-12",
        "from": 4,
        "to": 12,
        "from_label": "Lereh",
        "to_label": "Bandara Sentani",
        "weight": 516.9,
        "distance_km": 66.25,
        "duration_min": 57.2,
        "terrain": 1.5,
        "straight_km": 27.86,
        "ratio_road_straight": 2.38,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "2-4",
        "from": 2,
        "to": 4,
        "from_label": "Sentani",
        "to_label": "Lereh",
        "weight": 531.0,
        "distance_km": 68.13,
        "duration_min": 59.3,
        "terrain": 1.5,
        "straight_km": 28.67,
        "ratio_road_straight": 2.38,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "1-14",
        "from": 1,
        "to": 14,
        "from_label": "Depapre",
        "to_label": "Unurum Guay",
        "weight": 551.6,
        "distance_km": 106.32,
        "duration_min": 82.8,
        "terrain": 1.0,
        "straight_km": 61.7,
        "ratio_road_straight": 1.72,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "5-17",
        "from": 5,
        "to": 17,
        "from_label": "Kasonaweja",
        "to_label": "Bonggo",
        "weight": 577.7,
        "distance_km": 74.36,
        "duration_min": 62.5,
        "terrain": 1.5,
        "straight_km": 61.93,
        "ratio_road_straight": 1.2,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "13-17",
        "from": 13,
        "to": 17,
        "from_label": "Nimbokrang",
        "to_label": "Bonggo",
        "weight": 683.1,
        "distance_km": 88.41,
        "duration_min": 67.7,
        "terrain": 1.5,
        "straight_km": 69.74,
        "ratio_road_straight": 1.27,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "18-19",
        "from": 18,
        "to": 19,
        "from_label": "Kobakma",
        "to_label": "Kurulu",
        "weight": 705.0,
        "distance_km": 68.5,
        "duration_min": 114.5,
        "terrain": 2.0,
        "straight_km": 34.36,
        "ratio_road_straight": 1.99,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "1-4",
        "from": 1,
        "to": 4,
        "from_label": "Depapre",
        "to_label": "Lereh",
        "weight": 725.8,
        "distance_km": 94.1,
        "duration_min": 90.7,
        "terrain": 1.5,
        "straight_km": 48.19,
        "ratio_road_straight": 1.95,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "7-9",
        "from": 7,
        "to": 9,
        "from_label": "BC Mamberamo",
        "to_label": "Stockpile Tengah",
        "weight": 739.2,
        "distance_km": 71.92,
        "duration_min": 143.5,
        "terrain": 2.0,
        "straight_km": 46.89,
        "ratio_road_straight": 1.53,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "3-17",
        "from": 3,
        "to": 17,
        "from_label": "Genyem",
        "to_label": "Bonggo",
        "weight": 762.6,
        "distance_km": 99.02,
        "duration_min": 80.6,
        "terrain": 1.5,
        "straight_km": 75.95,
        "ratio_road_straight": 1.3,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "6-9",
        "from": 6,
        "to": 9,
        "from_label": "Dabra",
        "to_label": "Stockpile Tengah",
        "weight": 816.7,
        "distance_km": 79.67,
        "duration_min": 155.8,
        "terrain": 2.0,
        "straight_km": 55.72,
        "ratio_road_straight": 1.43,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "15-17",
        "from": 15,
        "to": 17,
        "from_label": "Namblong",
        "to_label": "Bonggo",
        "weight": 822.8,
        "distance_km": 107.04,
        "duration_min": 90.7,
        "terrain": 1.5,
        "straight_km": 80.79,
        "ratio_road_straight": 1.32,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "5-14",
        "from": 5,
        "to": 14,
        "from_label": "Kasonaweja",
        "to_label": "Unurum Guay",
        "weight": 836.4,
        "distance_km": 108.85,
        "duration_min": 86.9,
        "terrain": 1.5,
        "straight_km": 93.11,
        "ratio_road_straight": 1.17,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "8-9",
        "from": 8,
        "to": 9,
        "from_label": "Quarry Mamberamo",
        "to_label": "Stockpile Tengah",
        "weight": 856.3,
        "distance_km": 83.63,
        "duration_min": 158.6,
        "terrain": 2.0,
        "straight_km": 59.22,
        "ratio_road_straight": 1.41,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "11-18",
        "from": 11,
        "to": 18,
        "from_label": "Wamena",
        "to_label": "Kobakma",
        "weight": 914.1,
        "distance_km": 89.41,
        "duration_min": 132.8,
        "terrain": 2.0,
        "straight_km": 48.09,
        "ratio_road_straight": 1.86,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-15",
        "from": 4,
        "to": 15,
        "from_label": "Lereh",
        "to_label": "Namblong",
        "weight": 921.1,
        "distance_km": 120.15,
        "duration_min": 107.6,
        "terrain": 1.5,
        "straight_km": 52.88,
        "ratio_road_straight": 2.27,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "18-20",
        "from": 18,
        "to": 20,
        "from_label": "Kobakma",
        "to_label": "Bandara Wamena",
        "weight": 929.6,
        "distance_km": 90.96,
        "duration_min": 133.8,
        "terrain": 2.0,
        "straight_km": 48.59,
        "ratio_road_straight": 1.87,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "16-17",
        "from": 16,
        "to": 17,
        "from_label": "Sarmi",
        "to_label": "Bonggo",
        "weight": 937.8,
        "distance_km": 122.37,
        "duration_min": 86.4,
        "terrain": 1.5,
        "straight_km": 102.34,
        "ratio_road_straight": 1.2,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-6",
        "from": 4,
        "to": 6,
        "from_label": "Lereh",
        "to_label": "Dabra",
        "weight": 970.7,
        "distance_km": 126.76,
        "duration_min": 100.1,
        "terrain": 1.5,
        "straight_km": 73.99,
        "ratio_road_straight": 1.71,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "0-6",
        "from": 0,
        "to": 6,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Dabra",
        "weight": 1120.5,
        "distance_km": 146.73,
        "duration_min": 104.8,
        "terrain": 1.5,
        "straight_km": 98.64,
        "ratio_road_straight": 1.49,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "10-19",
        "from": 10,
        "to": 19,
        "from_label": "BC Elelim",
        "to_label": "Kurulu",
        "weight": 1126.4,
        "distance_km": 110.64,
        "duration_min": 188.2,
        "terrain": 2.0,
        "straight_km": 53.2,
        "ratio_road_straight": 2.08,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "14-16",
        "from": 14,
        "to": 16,
        "from_label": "Unurum Guay",
        "to_label": "Sarmi",
        "weight": 1196.5,
        "distance_km": 156.86,
        "duration_min": 110.7,
        "terrain": 1.5,
        "straight_km": 133.53,
        "ratio_road_straight": 1.17,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "5-13",
        "from": 5,
        "to": 13,
        "from_label": "Kasonaweja",
        "to_label": "Nimbokrang",
        "weight": 1240.8,
        "distance_km": 162.77,
        "duration_min": 130.3,
        "terrain": 1.5,
        "straight_km": 131.67,
        "ratio_road_straight": 1.24,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-8",
        "from": 4,
        "to": 8,
        "from_label": "Lereh",
        "to_label": "Quarry Mamberamo",
        "weight": 1248.0,
        "distance_km": 122.8,
        "duration_min": 97.3,
        "terrain": 2.0,
        "straight_km": 70.9,
        "ratio_road_straight": 1.73,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "3-5",
        "from": 3,
        "to": 5,
        "from_label": "Genyem",
        "to_label": "Kasonaweja",
        "weight": 1320.3,
        "distance_km": 173.38,
        "duration_min": 143.1,
        "terrain": 1.5,
        "straight_km": 137.87,
        "ratio_road_straight": 1.26,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "10-11",
        "from": 10,
        "to": 11,
        "from_label": "BC Elelim",
        "to_label": "Wamena",
        "weight": 1335.6,
        "distance_km": 131.56,
        "duration_min": 206.4,
        "terrain": 2.0,
        "straight_km": 58.2,
        "ratio_road_straight": 2.26,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "10-20",
        "from": 10,
        "to": 20,
        "from_label": "BC Elelim",
        "to_label": "Bandara Wamena",
        "weight": 1351.1,
        "distance_km": 133.11,
        "duration_min": 207.5,
        "terrain": 2.0,
        "straight_km": 57.84,
        "ratio_road_straight": 2.3,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "0-8",
        "from": 0,
        "to": 8,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Quarry Mamberamo",
        "weight": 1447.7,
        "distance_km": 142.77,
        "duration_min": 102.0,
        "terrain": 2.0,
        "straight_km": 95.36,
        "ratio_road_straight": 1.5,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-7",
        "from": 4,
        "to": 7,
        "from_label": "Lereh",
        "to_label": "BC Mamberamo",
        "weight": 1580.6,
        "distance_km": 156.06,
        "duration_min": 155.9,
        "terrain": 2.0,
        "straight_km": 91.85,
        "ratio_road_straight": 1.7,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "13-16",
        "from": 13,
        "to": 16,
        "from_label": "Nimbokrang",
        "to_label": "Sarmi",
        "weight": 1600.8,
        "distance_km": 210.78,
        "duration_min": 154.1,
        "terrain": 1.5,
        "straight_km": 172.06,
        "ratio_road_straight": 1.23,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "10-18",
        "from": 10,
        "to": 18,
        "from_label": "BC Elelim",
        "to_label": "Kobakma",
        "weight": 1666.8,
        "distance_km": 164.68,
        "duration_min": 292.5,
        "terrain": 2.0,
        "straight_km": 35.54,
        "ratio_road_straight": 4.63,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "3-16",
        "from": 3,
        "to": 16,
        "from_label": "Genyem",
        "to_label": "Sarmi",
        "weight": 1680.4,
        "distance_km": 221.39,
        "duration_min": 167.0,
        "terrain": 1.5,
        "straight_km": 178.28,
        "ratio_road_straight": 1.24,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "0-7",
        "from": 0,
        "to": 7,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "BC Mamberamo",
        "weight": 1780.3,
        "distance_km": 176.03,
        "duration_min": 160.6,
        "terrain": 2.0,
        "straight_km": 116.64,
        "ratio_road_straight": 1.51,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "4-9",
        "from": 4,
        "to": 9,
        "from_label": "Lereh",
        "to_label": "Stockpile Tengah",
        "weight": 2084.3,
        "distance_km": 206.43,
        "duration_min": 255.9,
        "terrain": 2.0,
        "straight_km": 111.84,
        "ratio_road_straight": 1.85,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "9-10",
        "from": 9,
        "to": 10,
        "from_label": "Stockpile Tengah",
        "to_label": "BC Elelim",
        "weight": 2207.8,
        "distance_km": 218.78,
        "duration_min": 403.1,
        "terrain": 2.0,
        "straight_km": 113.12,
        "ratio_road_straight": 1.93,
        "in_mst": true,
        "source": "ORS/OSM"
      },
      {
        "key": "9-19",
        "from": 9,
        "to": 19,
        "from_label": "Stockpile Tengah",
        "to_label": "Kurulu",
        "weight": 3247.8,
        "distance_km": 322.78,
        "duration_min": 579.3,
        "terrain": 2.0,
        "straight_km": 164.54,
        "ratio_road_straight": 1.96,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "9-11",
        "from": 9,
        "to": 11,
        "from_label": "Stockpile Tengah",
        "to_label": "Wamena",
        "weight": 3456.9,
        "distance_km": 343.69,
        "duration_min": 597.5,
        "terrain": 2.0,
        "straight_km": 164.64,
        "ratio_road_straight": 2.09,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "9-20",
        "from": 9,
        "to": 20,
        "from_label": "Stockpile Tengah",
        "to_label": "Bandara Wamena",
        "weight": 3472.4,
        "distance_km": 345.24,
        "duration_min": 598.6,
        "terrain": 2.0,
        "straight_km": 163.8,
        "ratio_road_straight": 2.11,
        "in_mst": false,
        "source": "ORS/OSM"
      },
      {
        "key": "9-18",
        "from": 9,
        "to": 18,
        "from_label": "Stockpile Tengah",
        "to_label": "Kobakma",
        "weight": 3788.2,
        "distance_km": 376.82,
        "duration_min": 683.6,
        "terrain": 2.0,
        "straight_km": 146.74,
        "ratio_road_straight": 2.57,
        "in_mst": false,
        "source": "ORS/OSM"
      }
    ]
  },
  "routes": {
    "meta": {
      "source": "straight-line fallback (menunggu data/route_geometry.json dari A7)",
      "has_road_geometry": false,
      "road_edges_count": 0,
      "total_edges_count": 68
    },
    "edges": {
      "2-12": {
        "from": "Sentani",
        "to": "Bandara Sentani",
        "distance_km": 1.9,
        "duration_min": 2.1,
        "coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "straight_coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "fallback": true
      },
      "11-20": {
        "from": "Wamena",
        "to": "Bandara Wamena",
        "distance_km": 1.6,
        "duration_min": 1.8,
        "coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "straight_coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "fallback": true
      },
      "6-8": {
        "from": "Dabra",
        "to": "Quarry Mamberamo",
        "distance_km": 3.97,
        "duration_min": 2.8,
        "coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "straight_coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "fallback": true
      },
      "3-15": {
        "from": "Genyem",
        "to": "Namblong",
        "distance_km": 10.49,
        "duration_min": 21.1,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "3-13": {
        "from": "Genyem",
        "to": "Nimbokrang",
        "distance_km": 14.0,
        "duration_min": 25.9,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "fallback": true
      },
      "13-15": {
        "from": "Nimbokrang",
        "to": "Namblong",
        "distance_km": 22.02,
        "duration_min": 36.0,
        "coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "1-2": {
        "from": "Depapre",
        "to": "Sentani",
        "distance_km": 26.89,
        "duration_min": 33.7,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.568238,
            140.512377
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.568238,
            140.512377
          ]
        ],
        "fallback": true
      },
      "1-12": {
        "from": "Depapre",
        "to": "Bandara Sentani",
        "distance_km": 27.87,
        "duration_min": 33.6,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "fallback": true
      },
      "0-12": {
        "from": "Pelabuhan Jayapura",
        "to": "Bandara Sentani",
        "distance_km": 32.39,
        "duration_min": 23.0,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "fallback": true
      },
      "0-2": {
        "from": "Pelabuhan Jayapura",
        "to": "Sentani",
        "distance_km": 34.26,
        "duration_min": 25.1,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.568238,
            140.512377
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.568238,
            140.512377
          ]
        ],
        "fallback": true
      },
      "11-19": {
        "from": "Wamena",
        "to": "Kurulu",
        "distance_km": 20.92,
        "duration_min": 18.3,
        "coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "straight_coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "fallback": true
      },
      "1-15": {
        "from": "Depapre",
        "to": "Namblong",
        "distance_km": 43.29,
        "duration_min": 50.6,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "19-20": {
        "from": "Kurulu",
        "to": "Bandara Wamena",
        "distance_km": 22.47,
        "duration_min": 19.3,
        "coords": [
          [
            -3.953969,
            138.917355
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "straight_coords": [
          [
            -3.953969,
            138.917355
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "fallback": true
      },
      "14-17": {
        "from": "Unurum Guay",
        "to": "Bonggo",
        "distance_km": 34.49,
        "duration_min": 24.3,
        "coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "2-15": {
        "from": "Sentani",
        "to": "Namblong",
        "distance_km": 52.94,
        "duration_min": 50.5,
        "coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "1-3": {
        "from": "Depapre",
        "to": "Genyem",
        "distance_km": 52.97,
        "duration_min": 55.3,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.618722,
            140.174167
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.618722,
            140.174167
          ]
        ],
        "fallback": true
      },
      "12-15": {
        "from": "Bandara Sentani",
        "to": "Namblong",
        "distance_km": 53.92,
        "duration_min": 50.4,
        "coords": [
          [
            -2.568701,
            140.523909
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.568701,
            140.523909
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "13-14": {
        "from": "Nimbokrang",
        "to": "Unurum Guay",
        "distance_km": 53.92,
        "duration_min": 43.4,
        "coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "straight_coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "fallback": true
      },
      "1-13": {
        "from": "Depapre",
        "to": "Nimbokrang",
        "distance_km": 55.8,
        "duration_min": 52.4,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "fallback": true
      },
      "6-7": {
        "from": "Dabra",
        "to": "BC Mamberamo",
        "distance_km": 29.3,
        "duration_min": 55.8,
        "coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "straight_coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "fallback": true
      },
      "0-1": {
        "from": "Pelabuhan Jayapura",
        "to": "Depapre",
        "distance_km": 60.24,
        "duration_min": 56.6,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.461958,
            140.367516
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.461958,
            140.367516
          ]
        ],
        "fallback": true
      },
      "2-3": {
        "from": "Sentani",
        "to": "Genyem",
        "distance_km": 62.62,
        "duration_min": 55.2,
        "coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.618722,
            140.174167
          ]
        ],
        "straight_coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.618722,
            140.174167
          ]
        ],
        "fallback": true
      },
      "3-12": {
        "from": "Genyem",
        "to": "Bandara Sentani",
        "distance_km": 63.6,
        "duration_min": 55.1,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "fallback": true
      },
      "3-14": {
        "from": "Genyem",
        "to": "Unurum Guay",
        "distance_km": 64.52,
        "duration_min": 56.3,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "fallback": true
      },
      "2-13": {
        "from": "Sentani",
        "to": "Nimbokrang",
        "distance_km": 65.44,
        "duration_min": 52.3,
        "coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "straight_coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "fallback": true
      },
      "7-8": {
        "from": "BC Mamberamo",
        "to": "Quarry Mamberamo",
        "distance_km": 33.26,
        "duration_min": 58.6,
        "coords": [
          [
            -3.590421,
            140.780909
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "straight_coords": [
          [
            -3.590421,
            140.780909
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "fallback": true
      },
      "14-15": {
        "from": "Unurum Guay",
        "to": "Namblong",
        "distance_km": 72.54,
        "duration_min": 66.3,
        "coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "0-4": {
        "from": "Pelabuhan Jayapura",
        "to": "Lereh",
        "distance_km": 50.52,
        "duration_min": 47.3,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "fallback": true
      },
      "5-16": {
        "from": "Kasonaweja",
        "to": "Sarmi",
        "distance_km": 54.11,
        "duration_min": 48.2,
        "coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "straight_coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "fallback": true
      },
      "0-15": {
        "from": "Pelabuhan Jayapura",
        "to": "Namblong",
        "distance_km": 86.28,
        "duration_min": 73.4,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "4-12": {
        "from": "Lereh",
        "to": "Bandara Sentani",
        "distance_km": 66.25,
        "duration_min": 57.2,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -2.568701,
            140.523909
          ]
        ],
        "fallback": true
      },
      "2-4": {
        "from": "Sentani",
        "to": "Lereh",
        "distance_km": 68.13,
        "duration_min": 59.3,
        "coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "straight_coords": [
          [
            -2.568238,
            140.512377
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "fallback": true
      },
      "1-14": {
        "from": "Depapre",
        "to": "Unurum Guay",
        "distance_km": 106.32,
        "duration_min": 82.8,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "fallback": true
      },
      "5-17": {
        "from": "Kasonaweja",
        "to": "Bonggo",
        "distance_km": 74.36,
        "duration_min": 62.5,
        "coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "13-17": {
        "from": "Nimbokrang",
        "to": "Bonggo",
        "distance_km": 88.41,
        "duration_min": 67.7,
        "coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "18-19": {
        "from": "Kobakma",
        "to": "Kurulu",
        "distance_km": 68.5,
        "duration_min": 114.5,
        "coords": [
          [
            -3.681221,
            139.062982
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "straight_coords": [
          [
            -3.681221,
            139.062982
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "fallback": true
      },
      "1-4": {
        "from": "Depapre",
        "to": "Lereh",
        "distance_km": 94.1,
        "duration_min": 90.7,
        "coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "straight_coords": [
          [
            -2.461958,
            140.367516
          ],
          [
            -2.771682,
            140.67101
          ]
        ],
        "fallback": true
      },
      "7-9": {
        "from": "BC Mamberamo",
        "to": "Stockpile Tengah",
        "distance_km": 71.92,
        "duration_min": 143.5,
        "coords": [
          [
            -3.590421,
            140.780909
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "straight_coords": [
          [
            -3.590421,
            140.780909
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "fallback": true
      },
      "3-17": {
        "from": "Genyem",
        "to": "Bonggo",
        "distance_km": 99.02,
        "duration_min": 80.6,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "6-9": {
        "from": "Dabra",
        "to": "Stockpile Tengah",
        "distance_km": 79.67,
        "duration_min": 155.8,
        "coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "straight_coords": [
          [
            -3.428057,
            140.780429
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "fallback": true
      },
      "15-17": {
        "from": "Namblong",
        "to": "Bonggo",
        "distance_km": 107.04,
        "duration_min": 90.7,
        "coords": [
          [
            -2.634062,
            140.215291
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -2.634062,
            140.215291
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "5-14": {
        "from": "Kasonaweja",
        "to": "Unurum Guay",
        "distance_km": 108.85,
        "duration_min": 86.9,
        "coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "straight_coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.4412,
            139.8125
          ]
        ],
        "fallback": true
      },
      "8-9": {
        "from": "Quarry Mamberamo",
        "to": "Stockpile Tengah",
        "distance_km": 83.63,
        "duration_min": 158.6,
        "coords": [
          [
            -3.396993,
            140.795903
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "straight_coords": [
          [
            -3.396993,
            140.795903
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "fallback": true
      },
      "11-18": {
        "from": "Wamena",
        "to": "Kobakma",
        "distance_km": 89.41,
        "duration_min": 132.8,
        "coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "straight_coords": [
          [
            -4.097374,
            138.945079
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "fallback": true
      },
      "4-15": {
        "from": "Lereh",
        "to": "Namblong",
        "distance_km": 120.15,
        "duration_min": 107.6,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -2.634062,
            140.215291
          ]
        ],
        "fallback": true
      },
      "18-20": {
        "from": "Kobakma",
        "to": "Bandara Wamena",
        "distance_km": 90.96,
        "duration_min": 133.8,
        "coords": [
          [
            -3.681221,
            139.062982
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "straight_coords": [
          [
            -3.681221,
            139.062982
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "fallback": true
      },
      "16-17": {
        "from": "Sarmi",
        "to": "Bonggo",
        "distance_km": 122.37,
        "duration_min": 86.4,
        "coords": [
          [
            -1.878169,
            138.751018
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "straight_coords": [
          [
            -1.878169,
            138.751018
          ],
          [
            -2.307411,
            139.565676
          ]
        ],
        "fallback": true
      },
      "4-6": {
        "from": "Lereh",
        "to": "Dabra",
        "distance_km": 126.76,
        "duration_min": 100.1,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.428057,
            140.780429
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.428057,
            140.780429
          ]
        ],
        "fallback": true
      },
      "0-6": {
        "from": "Pelabuhan Jayapura",
        "to": "Dabra",
        "distance_km": 146.73,
        "duration_min": 104.8,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.428057,
            140.780429
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.428057,
            140.780429
          ]
        ],
        "fallback": true
      },
      "10-19": {
        "from": "BC Elelim",
        "to": "Kurulu",
        "distance_km": 110.64,
        "duration_min": 188.2,
        "coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "straight_coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "fallback": true
      },
      "14-16": {
        "from": "Unurum Guay",
        "to": "Sarmi",
        "distance_km": 156.86,
        "duration_min": 110.7,
        "coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "straight_coords": [
          [
            -2.4412,
            139.8125
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "fallback": true
      },
      "5-13": {
        "from": "Kasonaweja",
        "to": "Nimbokrang",
        "distance_km": 162.77,
        "duration_min": 130.3,
        "coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "straight_coords": [
          [
            -2.060066,
            139.066283
          ],
          [
            -2.581127,
            140.130517
          ]
        ],
        "fallback": true
      },
      "4-8": {
        "from": "Lereh",
        "to": "Quarry Mamberamo",
        "distance_km": 122.8,
        "duration_min": 97.3,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "fallback": true
      },
      "3-5": {
        "from": "Genyem",
        "to": "Kasonaweja",
        "distance_km": 173.38,
        "duration_min": 143.1,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.060066,
            139.066283
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -2.060066,
            139.066283
          ]
        ],
        "fallback": true
      },
      "10-11": {
        "from": "BC Elelim",
        "to": "Wamena",
        "distance_km": 131.56,
        "duration_min": 206.4,
        "coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -4.097374,
            138.945079
          ]
        ],
        "straight_coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -4.097374,
            138.945079
          ]
        ],
        "fallback": true
      },
      "10-20": {
        "from": "BC Elelim",
        "to": "Bandara Wamena",
        "distance_km": 133.11,
        "duration_min": 207.5,
        "coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "straight_coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "fallback": true
      },
      "0-8": {
        "from": "Pelabuhan Jayapura",
        "to": "Quarry Mamberamo",
        "distance_km": 142.77,
        "duration_min": 102.0,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.396993,
            140.795903
          ]
        ],
        "fallback": true
      },
      "4-7": {
        "from": "Lereh",
        "to": "BC Mamberamo",
        "distance_km": 156.06,
        "duration_min": 155.9,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "fallback": true
      },
      "13-16": {
        "from": "Nimbokrang",
        "to": "Sarmi",
        "distance_km": 210.78,
        "duration_min": 154.1,
        "coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "straight_coords": [
          [
            -2.581127,
            140.130517
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "fallback": true
      },
      "10-18": {
        "from": "BC Elelim",
        "to": "Kobakma",
        "distance_km": 164.68,
        "duration_min": 292.5,
        "coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "straight_coords": [
          [
            -3.784864,
            139.365939
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "fallback": true
      },
      "3-16": {
        "from": "Genyem",
        "to": "Sarmi",
        "distance_km": 221.39,
        "duration_min": 167.0,
        "coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "straight_coords": [
          [
            -2.618722,
            140.174167
          ],
          [
            -1.878169,
            138.751018
          ]
        ],
        "fallback": true
      },
      "0-7": {
        "from": "Pelabuhan Jayapura",
        "to": "BC Mamberamo",
        "distance_km": 176.03,
        "duration_min": 160.6,
        "coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "straight_coords": [
          [
            -2.544018,
            140.707103
          ],
          [
            -3.590421,
            140.780909
          ]
        ],
        "fallback": true
      },
      "4-9": {
        "from": "Lereh",
        "to": "Stockpile Tengah",
        "distance_km": 206.43,
        "duration_min": 255.9,
        "coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "straight_coords": [
          [
            -2.771682,
            140.67101
          ],
          [
            -3.735857,
            140.384258
          ]
        ],
        "fallback": true
      },
      "9-10": {
        "from": "Stockpile Tengah",
        "to": "BC Elelim",
        "distance_km": 218.78,
        "duration_min": 403.1,
        "coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.784864,
            139.365939
          ]
        ],
        "straight_coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.784864,
            139.365939
          ]
        ],
        "fallback": true
      },
      "9-19": {
        "from": "Stockpile Tengah",
        "to": "Kurulu",
        "distance_km": 322.78,
        "duration_min": 579.3,
        "coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "straight_coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.953969,
            138.917355
          ]
        ],
        "fallback": true
      },
      "9-11": {
        "from": "Stockpile Tengah",
        "to": "Wamena",
        "distance_km": 343.69,
        "duration_min": 597.5,
        "coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -4.097374,
            138.945079
          ]
        ],
        "straight_coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -4.097374,
            138.945079
          ]
        ],
        "fallback": true
      },
      "9-20": {
        "from": "Stockpile Tengah",
        "to": "Bandara Wamena",
        "distance_km": 345.24,
        "duration_min": 598.6,
        "coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "straight_coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -4.104694,
            138.954767
          ]
        ],
        "fallback": true
      },
      "9-18": {
        "from": "Stockpile Tengah",
        "to": "Kobakma",
        "distance_km": 376.82,
        "duration_min": 683.6,
        "coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "straight_coords": [
          [
            -3.735857,
            140.384258
          ],
          [
            -3.681221,
            139.062982
          ]
        ],
        "fallback": true
      }
    }
  },
  "traces": {
    "static_kruskal": {
      "available": true,
      "is_standin": true,
      "solver_class": "NetworkXStandInKruskal",
      "note": "Menggunakan stand-in NetworkX sementara (menunggu PR static_kruskal dari Peran B).",
      "total_cost": 9122.5,
      "mst_edges": [
        {
          "edge": [
            2,
            12
          ],
          "key": "2-12",
          "weight": 29.5
        },
        {
          "edge": [
            11,
            20
          ],
          "key": "11-20",
          "weight": 36.0
        },
        {
          "edge": [
            6,
            8
          ],
          "key": "6-8",
          "weight": 59.7
        },
        {
          "edge": [
            3,
            15
          ],
          "key": "3-15",
          "weight": 72.4
        },
        {
          "edge": [
            3,
            13
          ],
          "key": "3-13",
          "weight": 90.0
        },
        {
          "edge": [
            1,
            2
          ],
          "key": "1-2",
          "weight": 154.5
        },
        {
          "edge": [
            0,
            12
          ],
          "key": "0-12",
          "weight": 181.9
        },
        {
          "edge": [
            11,
            19
          ],
          "key": "11-19",
          "weight": 229.2
        },
        {
          "edge": [
            1,
            15
          ],
          "key": "1-15",
          "weight": 236.5
        },
        {
          "edge": [
            14,
            17
          ],
          "key": "14-17",
          "weight": 278.7
        },
        {
          "edge": [
            13,
            14
          ],
          "key": "13-14",
          "weight": 289.6
        },
        {
          "edge": [
            6,
            7
          ],
          "key": "6-7",
          "weight": 313.0
        },
        {
          "edge": [
            0,
            4
          ],
          "key": "0-4",
          "weight": 398.9
        },
        {
          "edge": [
            5,
            16
          ],
          "key": "5-16",
          "weight": 425.8
        },
        {
          "edge": [
            5,
            17
          ],
          "key": "5-17",
          "weight": 577.7
        },
        {
          "edge": [
            18,
            19
          ],
          "key": "18-19",
          "weight": 705.0
        },
        {
          "edge": [
            7,
            9
          ],
          "key": "7-9",
          "weight": 739.2
        },
        {
          "edge": [
            4,
            6
          ],
          "key": "4-6",
          "weight": 970.7
        },
        {
          "edge": [
            10,
            19
          ],
          "key": "10-19",
          "weight": 1126.4
        },
        {
          "edge": [
            9,
            10
          ],
          "key": "9-10",
          "weight": 2207.8
        }
      ],
      "stats": {
        "operations": 64,
        "edges_examined": 64,
        "replacement_candidates": 0,
        "time_ms": 3.3734
      },
      "steps": [
        {
          "step": 1,
          "event_type": "INITIALIZATION",
          "mutations": {
            "algorithm": "networkx_standin",
            "n_nodes": 21,
            "n_edges": 68
          }
        },
        {
          "step": 2,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              2,
              12
            ],
            "weight": 29.5,
            "total_cost": 29.5
          }
        },
        {
          "step": 3,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              11,
              20
            ],
            "weight": 36.0,
            "total_cost": 65.5
          }
        },
        {
          "step": 4,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              6,
              8
            ],
            "weight": 59.7,
            "total_cost": 125.2
          }
        },
        {
          "step": 5,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              3,
              15
            ],
            "weight": 72.4,
            "total_cost": 197.6
          }
        },
        {
          "step": 6,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              3,
              13
            ],
            "weight": 90.0,
            "total_cost": 287.6
          }
        },
        {
          "step": 7,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              13,
              15
            ],
            "weight": 130.1,
            "reason": "cycle"
          }
        },
        {
          "step": 8,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              1,
              2
            ],
            "weight": 154.5,
            "total_cost": 442.1
          }
        },
        {
          "step": 9,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              1,
              12
            ],
            "weight": 159.4,
            "reason": "cycle"
          }
        },
        {
          "step": 10,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              0,
              12
            ],
            "weight": 181.9,
            "total_cost": 624.0
          }
        },
        {
          "step": 11,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              2
            ],
            "weight": 191.3,
            "reason": "cycle"
          }
        },
        {
          "step": 12,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              11,
              19
            ],
            "weight": 229.2,
            "total_cost": 853.2
          }
        },
        {
          "step": 13,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              1,
              15
            ],
            "weight": 236.5,
            "total_cost": 1089.7
          }
        },
        {
          "step": 14,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              19,
              20
            ],
            "weight": 244.7,
            "reason": "cycle"
          }
        },
        {
          "step": 15,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              14,
              17
            ],
            "weight": 278.7,
            "total_cost": 1368.4
          }
        },
        {
          "step": 16,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              2,
              15
            ],
            "weight": 284.7,
            "reason": "cycle"
          }
        },
        {
          "step": 17,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              1,
              3
            ],
            "weight": 284.9,
            "reason": "cycle"
          }
        },
        {
          "step": 18,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              12,
              15
            ],
            "weight": 289.6,
            "reason": "cycle"
          }
        },
        {
          "step": 19,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              13,
              14
            ],
            "weight": 289.6,
            "total_cost": 1658.0
          }
        },
        {
          "step": 20,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              1,
              13
            ],
            "weight": 299.0,
            "reason": "cycle"
          }
        },
        {
          "step": 21,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              6,
              7
            ],
            "weight": 313.0,
            "total_cost": 1971.0
          }
        },
        {
          "step": 22,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              1
            ],
            "weight": 321.2,
            "reason": "cycle"
          }
        },
        {
          "step": 23,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              2,
              3
            ],
            "weight": 333.1,
            "reason": "cycle"
          }
        },
        {
          "step": 24,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              3,
              12
            ],
            "weight": 338.0,
            "reason": "cycle"
          }
        },
        {
          "step": 25,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              3,
              14
            ],
            "weight": 342.6,
            "reason": "cycle"
          }
        },
        {
          "step": 26,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              2,
              13
            ],
            "weight": 347.2,
            "reason": "cycle"
          }
        },
        {
          "step": 27,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              7,
              8
            ],
            "weight": 352.6,
            "reason": "cycle"
          }
        },
        {
          "step": 28,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              14,
              15
            ],
            "weight": 382.7,
            "reason": "cycle"
          }
        },
        {
          "step": 29,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              0,
              4
            ],
            "weight": 398.9,
            "total_cost": 2369.9
          }
        },
        {
          "step": 30,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              5,
              16
            ],
            "weight": 425.8,
            "total_cost": 2795.7
          }
        },
        {
          "step": 31,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              15
            ],
            "weight": 451.4,
            "reason": "cycle"
          }
        },
        {
          "step": 32,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              4,
              12
            ],
            "weight": 516.9,
            "reason": "cycle"
          }
        },
        {
          "step": 33,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              2,
              4
            ],
            "weight": 531.0,
            "reason": "cycle"
          }
        },
        {
          "step": 34,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              1,
              14
            ],
            "weight": 551.6,
            "reason": "cycle"
          }
        },
        {
          "step": 35,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              5,
              17
            ],
            "weight": 577.7,
            "total_cost": 3373.4
          }
        },
        {
          "step": 36,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              13,
              17
            ],
            "weight": 683.1,
            "reason": "cycle"
          }
        },
        {
          "step": 37,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              18,
              19
            ],
            "weight": 705.0,
            "total_cost": 4078.4
          }
        },
        {
          "step": 38,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              1,
              4
            ],
            "weight": 725.8,
            "reason": "cycle"
          }
        },
        {
          "step": 39,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              7,
              9
            ],
            "weight": 739.2,
            "total_cost": 4817.6
          }
        },
        {
          "step": 40,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              3,
              17
            ],
            "weight": 762.6,
            "reason": "cycle"
          }
        },
        {
          "step": 41,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              6,
              9
            ],
            "weight": 816.7,
            "reason": "cycle"
          }
        },
        {
          "step": 42,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              15,
              17
            ],
            "weight": 822.8,
            "reason": "cycle"
          }
        },
        {
          "step": 43,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              5,
              14
            ],
            "weight": 836.4,
            "reason": "cycle"
          }
        },
        {
          "step": 44,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              8,
              9
            ],
            "weight": 856.3,
            "reason": "cycle"
          }
        },
        {
          "step": 45,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              11,
              18
            ],
            "weight": 914.1,
            "reason": "cycle"
          }
        },
        {
          "step": 46,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              4,
              15
            ],
            "weight": 921.1,
            "reason": "cycle"
          }
        },
        {
          "step": 47,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              18,
              20
            ],
            "weight": 929.6,
            "reason": "cycle"
          }
        },
        {
          "step": 48,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              16,
              17
            ],
            "weight": 937.8,
            "reason": "cycle"
          }
        },
        {
          "step": 49,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              4,
              6
            ],
            "weight": 970.7,
            "total_cost": 5788.3
          }
        },
        {
          "step": 50,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              6
            ],
            "weight": 1120.5,
            "reason": "cycle"
          }
        },
        {
          "step": 51,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              10,
              19
            ],
            "weight": 1126.4,
            "total_cost": 6914.7
          }
        },
        {
          "step": 52,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              14,
              16
            ],
            "weight": 1196.5,
            "reason": "cycle"
          }
        },
        {
          "step": 53,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              5,
              13
            ],
            "weight": 1240.8,
            "reason": "cycle"
          }
        },
        {
          "step": 54,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              4,
              8
            ],
            "weight": 1248.0,
            "reason": "cycle"
          }
        },
        {
          "step": 55,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              3,
              5
            ],
            "weight": 1320.3,
            "reason": "cycle"
          }
        },
        {
          "step": 56,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              10,
              11
            ],
            "weight": 1335.6,
            "reason": "cycle"
          }
        },
        {
          "step": 57,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              10,
              20
            ],
            "weight": 1351.1,
            "reason": "cycle"
          }
        },
        {
          "step": 58,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              8
            ],
            "weight": 1447.7,
            "reason": "cycle"
          }
        },
        {
          "step": 59,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              4,
              7
            ],
            "weight": 1580.6,
            "reason": "cycle"
          }
        },
        {
          "step": 60,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              13,
              16
            ],
            "weight": 1600.8,
            "reason": "cycle"
          }
        },
        {
          "step": 61,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              10,
              18
            ],
            "weight": 1666.8,
            "reason": "cycle"
          }
        },
        {
          "step": 62,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              3,
              16
            ],
            "weight": 1680.4,
            "reason": "cycle"
          }
        },
        {
          "step": 63,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              0,
              7
            ],
            "weight": 1780.3,
            "reason": "cycle"
          }
        },
        {
          "step": 64,
          "event_type": "EDGE_REJECTED",
          "mutations": {
            "edge": [
              4,
              9
            ],
            "weight": 2084.3,
            "reason": "cycle"
          }
        },
        {
          "step": 65,
          "event_type": "EDGE_ADDED",
          "mutations": {
            "edge": [
              9,
              10
            ],
            "weight": 2207.8,
            "total_cost": 9122.5
          }
        },
        {
          "step": 66,
          "event_type": "MST_COMPLETE",
          "mutations": {
            "edges_count": 20,
            "total_cost": 9122.5,
            "rejected_count": 44
          }
        }
      ]
    },
    "subtree_repair": {
      "available": false,
      "is_standin": false,
      "note": "Menunggu implementasi 'subtree_repair' dari Peran B.",
      "total_cost": null,
      "mst_edges": [],
      "stats": {},
      "steps": []
    },
    "dynamic_hdt": {
      "available": false,
      "is_standin": false,
      "note": "Menunggu implementasi 'dynamic_hdt' dari Peran B.",
      "total_cost": null,
      "mst_edges": [],
      "stats": {},
      "steps": []
    }
  },
  "dynamic": {
    "available": false,
    "note": "Menunggu skenario dinamis case_mst_papua_dynamic.yaml (A8).",
    "events": [],
    "expected": null,
    "traces": {}
  },
  "validation": {},
  "summary": {
    "n_nodes": 21,
    "n_edges_candidate": 68,
    "n_edges_mst": 20,
    "candidate_total": 59299.8,
    "spt_total": 23314.1,
    "mst_total": 9122.5,
    "savings_vs_candidate_pct": 84.6,
    "savings_vs_spt_pct": 60.9,
    "stockpile_edges_weight": 2947.0,
    "stockpile_edges_share_pct": 32.3,
    "mst_edges_table": [
      {
        "rank": 1,
        "key": "2-12",
        "from": 2,
        "to": 12,
        "from_label": "Sentani",
        "to_label": "Bandara Sentani",
        "distance_km": 1.9,
        "straight_km": 1.28,
        "duration_min": 2.1,
        "terrain": 1.0,
        "weight": 29.5,
        "cumulative_weight": 29.5
      },
      {
        "rank": 2,
        "key": "11-20",
        "from": 11,
        "to": 20,
        "from_label": "Wamena",
        "to_label": "Bandara Wamena",
        "distance_km": 1.6,
        "straight_km": 1.35,
        "duration_min": 1.8,
        "terrain": 2.0,
        "weight": 36.0,
        "cumulative_weight": 65.5
      },
      {
        "rank": 3,
        "key": "6-8",
        "from": 6,
        "to": 8,
        "from_label": "Dabra",
        "to_label": "Quarry Mamberamo",
        "distance_km": 3.97,
        "straight_km": 3.86,
        "duration_min": 2.8,
        "terrain": 2.0,
        "weight": 59.7,
        "cumulative_weight": 125.2
      },
      {
        "rank": 4,
        "key": "3-15",
        "from": 3,
        "to": 15,
        "from_label": "Genyem",
        "to_label": "Namblong",
        "distance_km": 10.49,
        "straight_km": 4.88,
        "duration_min": 21.1,
        "terrain": 1.0,
        "weight": 72.4,
        "cumulative_weight": 197.6
      },
      {
        "rank": 5,
        "key": "3-13",
        "from": 3,
        "to": 13,
        "from_label": "Genyem",
        "to_label": "Nimbokrang",
        "distance_km": 14.0,
        "straight_km": 6.4,
        "duration_min": 25.9,
        "terrain": 1.0,
        "weight": 90.0,
        "cumulative_weight": 287.6
      },
      {
        "rank": 6,
        "key": "1-2",
        "from": 1,
        "to": 2,
        "from_label": "Depapre",
        "to_label": "Sentani",
        "distance_km": 26.89,
        "straight_km": 19.97,
        "duration_min": 33.7,
        "terrain": 1.0,
        "weight": 154.5,
        "cumulative_weight": 442.1
      },
      {
        "rank": 7,
        "key": "0-12",
        "from": 0,
        "to": 12,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Bandara Sentani",
        "distance_km": 32.39,
        "straight_km": 20.53,
        "duration_min": 23.0,
        "terrain": 1.0,
        "weight": 181.9,
        "cumulative_weight": 624.0
      },
      {
        "rank": 8,
        "key": "11-19",
        "from": 11,
        "to": 19,
        "from_label": "Wamena",
        "to_label": "Kurulu",
        "distance_km": 20.92,
        "straight_km": 16.24,
        "duration_min": 18.3,
        "terrain": 2.0,
        "weight": 229.2,
        "cumulative_weight": 853.2
      },
      {
        "rank": 9,
        "key": "1-15",
        "from": 1,
        "to": 15,
        "from_label": "Depapre",
        "to_label": "Namblong",
        "distance_km": 43.29,
        "straight_km": 25.54,
        "duration_min": 50.6,
        "terrain": 1.0,
        "weight": 236.5,
        "cumulative_weight": 1089.7
      },
      {
        "rank": 10,
        "key": "14-17",
        "from": 14,
        "to": 17,
        "from_label": "Unurum Guay",
        "to_label": "Bonggo",
        "distance_km": 34.49,
        "straight_km": 31.2,
        "duration_min": 24.3,
        "terrain": 1.5,
        "weight": 278.7,
        "cumulative_weight": 1368.4
      },
      {
        "rank": 11,
        "key": "13-14",
        "from": 13,
        "to": 14,
        "from_label": "Nimbokrang",
        "to_label": "Unurum Guay",
        "distance_km": 53.92,
        "straight_km": 38.6,
        "duration_min": 43.4,
        "terrain": 1.0,
        "weight": 289.6,
        "cumulative_weight": 1658.0
      },
      {
        "rank": 12,
        "key": "6-7",
        "from": 6,
        "to": 7,
        "from_label": "Dabra",
        "to_label": "BC Mamberamo",
        "distance_km": 29.3,
        "straight_km": 18.05,
        "duration_min": 55.8,
        "terrain": 2.0,
        "weight": 313.0,
        "cumulative_weight": 1971.0
      },
      {
        "rank": 13,
        "key": "0-4",
        "from": 0,
        "to": 4,
        "from_label": "Pelabuhan Jayapura",
        "to_label": "Lereh",
        "distance_km": 50.52,
        "straight_km": 25.63,
        "duration_min": 47.3,
        "terrain": 1.5,
        "weight": 398.9,
        "cumulative_weight": 2369.9
      },
      {
        "rank": 14,
        "key": "5-16",
        "from": 5,
        "to": 16,
        "from_label": "Kasonaweja",
        "to_label": "Sarmi",
        "distance_km": 54.11,
        "straight_km": 40.45,
        "duration_min": 48.2,
        "terrain": 1.5,
        "weight": 425.8,
        "cumulative_weight": 2795.7
      },
      {
        "rank": 15,
        "key": "5-17",
        "from": 5,
        "to": 17,
        "from_label": "Kasonaweja",
        "to_label": "Bonggo",
        "distance_km": 74.36,
        "straight_km": 61.93,
        "duration_min": 62.5,
        "terrain": 1.5,
        "weight": 577.7,
        "cumulative_weight": 3373.4
      },
      {
        "rank": 16,
        "key": "18-19",
        "from": 18,
        "to": 19,
        "from_label": "Kobakma",
        "to_label": "Kurulu",
        "distance_km": 68.5,
        "straight_km": 34.36,
        "duration_min": 114.5,
        "terrain": 2.0,
        "weight": 705.0,
        "cumulative_weight": 4078.4
      },
      {
        "rank": 17,
        "key": "7-9",
        "from": 7,
        "to": 9,
        "from_label": "BC Mamberamo",
        "to_label": "Stockpile Tengah",
        "distance_km": 71.92,
        "straight_km": 46.89,
        "duration_min": 143.5,
        "terrain": 2.0,
        "weight": 739.2,
        "cumulative_weight": 4817.6
      },
      {
        "rank": 18,
        "key": "4-6",
        "from": 4,
        "to": 6,
        "from_label": "Lereh",
        "to_label": "Dabra",
        "distance_km": 126.76,
        "straight_km": 73.99,
        "duration_min": 100.1,
        "terrain": 1.5,
        "weight": 970.7,
        "cumulative_weight": 5788.3
      },
      {
        "rank": 19,
        "key": "10-19",
        "from": 10,
        "to": 19,
        "from_label": "BC Elelim",
        "to_label": "Kurulu",
        "distance_km": 110.64,
        "straight_km": 53.2,
        "duration_min": 188.2,
        "terrain": 2.0,
        "weight": 1126.4,
        "cumulative_weight": 6914.7
      },
      {
        "rank": 20,
        "key": "9-10",
        "from": 9,
        "to": 10,
        "from_label": "Stockpile Tengah",
        "to_label": "BC Elelim",
        "distance_km": 218.78,
        "straight_km": 113.12,
        "duration_min": 403.1,
        "terrain": 2.0,
        "weight": 2207.8,
        "cumulative_weight": 9122.5
      }
    ],
    "limitations": [
      "Dua edge MST yang menyentuh Stockpile Tengah menyumbang 2,947.0 (32.3% dari total MST) dan tidak memiliki rute di Google Maps (keterbatasan data jalan OSM/ORS).",
      "Jarak jalan pada data dasar diambil dari OpenRouteService (berbasis OpenStreetMap); jalur Stockpile Tengah–BC Elelim sepanjang 218,78 km jalan dibandingkan ~113 km garis lurus.",
      "Tiga titik (BC Mamberamo, Quarry Mamberamo, Stockpile Tengah) merupakan titik yang dinamai tim pada koordinat jalan nyata."
    ]
  }
};
