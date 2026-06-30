"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import Sidebar from "@/components/Sidebar";
import ClimateCards from "@/components/ClimateCards";
import TimelineSlider from "@/components/TimelineSlider";
import { climateHistory, getStateById, geojsonBoundaries } from "@/data/climate-data";
import type { HexMetric, H3CellState } from "@/types/climate";
import { Activity, ShieldAlert, Waves, Hexagon, BarChart3 } from "lucide-react";

// Dynamically import HexMap (Leaflet requires browser window)
const HexMap = dynamic(() => import("@/components/HexMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[450px] bg-[#0d1230]/50 rounded-2xl border border-white/5 flex items-center justify-center text-slate-400 font-semibold animate-pulse">
      <Hexagon className="w-5 h-5 mr-2 animate-spin" />
      GENERATING H3 HEXAGONAL GRID...
    </div>
  ),
});

// Dynamically import IndiaMap as fallback
const IndiaMap = dynamic(() => import("@/components/IndiaMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[450px] bg-[#0d1230]/50 rounded-2xl border border-white/5 flex items-center justify-center text-slate-400 font-semibold animate-pulse">
      INITIALIZING GEOGRAPHIC SENSORS...
    </div>
  ),
});

// Dynamically import ClimateCharts since Recharts can cause SSR hydration errors
const ClimateCharts = dynamic(() => import("@/components/ClimateCharts"), { ssr: false });

// ============================================================================
// METRIC SELECTOR OPTIONS
// ============================================================================

const METRIC_OPTIONS: { value: HexMetric; label: string; icon: string }[] = [
  { value: "temperature", label: "Temperature", icon: "🌡️" },
  { value: "rainfall", label: "Rainfall", icon: "🌧️" },
  { value: "humidity", label: "Humidity", icon: "💧" },
  { value: "aqi", label: "Air Quality", icon: "🏭" },
  { value: "ndvi", label: "Vegetation", icon: "🌿" },
  { value: "soilMoisture", label: "Soil Moisture", icon: "🪨" },
  { value: "floodRisk", label: "Flood Risk", icon: "🌊" },
  { value: "droughtRisk", label: "Drought Risk", icon: "☀️" },
  { value: "heatwaveRisk", label: "Heatwave Risk", icon: "🔥" },
  { value: "landslideRisk", label: "Landslide Risk", icon: "⛰️" },
];

// ============================================================================
// H3 CELL GENERATOR (inline for immediate use)
// ============================================================================

interface SimpleH3Cell extends H3CellState {
  h3Index: string;
}

/** Generate H3-like cells covering North India for visualization */
function generateVisualizationCells(
  stateId: string | null,
  monthIndex: number
): SimpleH3Cell[] {
  const cells: SimpleH3Cell[] = [];

  // Bounding box for North India
  const bounds = {
    minLat: 24.5, maxLat: 32.5,
    minLng: 74.0, maxLng: 88.0,
  };

  // Step size for resolution 5 equivalent (~0.3 degrees)
  const step = 0.35;

  // GeoJSON features for PIP test
  const features = geojsonBoundaries.features;

  // Get climate baseline for each state
  const stateBaselines: Record<string, typeof climateHistory[0]["data"][0]> = {};
  climateHistory.forEach((s) => {
    const idx = Math.min(monthIndex, s.data.length - 1);
    stateBaselines[s.id] = s.data[idx];
  });

  // State-specific elevation ranges
  const elevations: Record<string, [number, number]> = {
    uttarakhand: [800, 3500],
    delhi: [200, 260],
    uttarPradesh: [70, 250],
    bihar: [30, 120],
    haryana: [200, 320],
    punjab: [230, 380],
  };

  // State-specific forest cover
  const forestCovers: Record<string, number> = {
    uttarakhand: 0.45, delhi: 0.05, uttarPradesh: 0.06,
    bihar: 0.07, haryana: 0.04, punjab: 0.05,
  };

  // State-specific urban fraction
  const urbanFractions: Record<string, number> = {
    uttarakhand: 0.05, delhi: 0.85, uttarPradesh: 0.15,
    bihar: 0.08, haryana: 0.25, punjab: 0.20,
  };

  let cellIndex = 0;

  for (let lat = bounds.minLat; lat <= bounds.maxLat; lat += step) {
    for (let lng = bounds.minLng; lng <= bounds.maxLng; lng += step) {
      // Point-in-polygon test
      let assignedState: string | null = null;

      for (const feature of features) {
        const coords = feature.geometry.coordinates[0] as number[][];
        if (pointInPolygon(lat, lng, coords)) {
          assignedState = feature.properties.id;
          break;
        }
      }

      if (!assignedState) continue;

      const baseline = stateBaselines[assignedState];
      if (!baseline) continue;

      // Seeded random for spatial variation
      const seed = cellIndex * 137 + Math.round(lat * 100) * 97 + Math.round(lng * 100);
      const rng = seededRandom(seed);

      // Elevation with spatial variation
      const elev = elevations[assignedState] || [100, 300];
      const elevNorm = (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat);
      const elevation = elev[0] + (elev[1] - elev[0]) * elevNorm * (0.7 + rng() * 0.6);

      // Climate values with ±8% spatial noise
      const noise = () => 0.92 + rng() * 0.16;
      const forestCover = Math.max(0, Math.min(1, (forestCovers[assignedState] || 0.1) * (0.5 + rng())));
      const urbanFraction = Math.max(0, Math.min(1, (urbanFractions[assignedState] || 0.1) * (0.6 + rng() * 0.8)));

      const cell: SimpleH3Cell = {
        h3Index: `h3_${cellIndex}_${assignedState}`,
        lat,
        lng,
        stateId: assignedState,
        temperature: baseline.temperature * noise(),
        tempMax: baseline.tempMax * noise(),
        tempMin: baseline.tempMin * noise(),
        rainfall: baseline.rainfall * noise(),
        humidity: baseline.humidity * noise(),
        windSpeed: baseline.windSpeed * noise(),
        riverLevel: baseline.riverLevel * noise(),
        soilMoisture: baseline.soilMoisture * noise(),
        aqi: baseline.aqi * noise(),
        ndvi: baseline.ndvi * (0.85 + rng() * 0.3),
        lstAnomaly: (baseline.temperature - 25) * 0.3 * noise(),
        elevation,
        forestCover,
        urbanFraction,
        floodRisk: computeFloodRisk(assignedState, baseline.rainfall * noise(), baseline.riverLevel * noise()),
        droughtRisk: computeDroughtRisk(baseline.rainfall * noise(), baseline.soilMoisture * noise(), baseline.ndvi * noise()),
        heatwaveRisk: computeHeatwaveRisk(baseline.tempMax * noise(), baseline.humidity * noise()),
        landslideRisk: computeLandslideRisk(assignedState, baseline.rainfall * noise(), baseline.soilMoisture * noise(), elevation),
      };

      cells.push(cell);
      cellIndex++;
    }
  }

  return cells;
}

/** Ray-casting point-in-polygon test (GeoJSON coords are [lng, lat]) */
function pointInPolygon(lat: number, lng: number, polygon: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][1]; // lat
    const yi = polygon[i][0]; // lng
    const xj = polygon[j][1];
    const yj = polygon[j][0];

    const intersect = ((yi > lng) !== (yj > lng)) &&
      (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Simple seeded PRNG */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Compute flood risk */
function computeFloodRisk(stateId: string, rainfall: number, riverLevel: number): number {
  let risk = rainfall * 0.25;
  if (riverLevel > 2.5) risk += 20;
  if (stateId === "bihar") risk += 25;
  if (stateId === "uttarakhand") risk += 15;
  if (stateId === "uttarPradesh") risk += 10;
  return Math.min(100, Math.max(0, Math.round(risk)));
}

/** Compute drought risk */
function computeDroughtRisk(rainfall: number, soilMoisture: number, ndvi: number): number {
  let risk = Math.max(0, 100 - rainfall) * 0.3;
  risk += Math.max(0, 30 - soilMoisture) * 0.8;
  risk += Math.max(0, 0.3 - ndvi) * 50;
  return Math.min(100, Math.max(0, Math.round(risk)));
}

/** Compute heatwave risk */
function computeHeatwaveRisk(tempMax: number, humidity: number): number {
  if (tempMax < 30) return 0;
  let risk = (tempMax - 30) * 8;
  if (humidity < 30) risk += 15;
  return Math.min(100, Math.max(0, Math.round(risk)));
}

/** Compute landslide risk */
function computeLandslideRisk(stateId: string, rainfall: number, soilMoisture: number, elevation: number): number {
  if (stateId !== "uttarakhand") return Math.min(10, Math.round(rainfall * 0.02));
  let risk = rainfall * 0.3;
  if (soilMoisture > 35) risk += 20;
  if (elevation > 1500) risk += 10;
  return Math.min(100, Math.max(5, Math.round(risk)));
}

// ============================================================================
// DASHBOARD COMPONENT
// ============================================================================

export default function Dashboard() {
  const [selectedStateId, setSelectedStateId] = useState("uttarakhand");
  const [timelineIndex, setTimelineIndex] = useState(0);
  const [selectedMetric, setSelectedMetric] = useState<HexMetric>("temperature");
  const [mapView, setMapView] = useState<"hex" | "classic">("hex");

  // Retrieve selected state metadata and history list
  const stateData = getStateById(selectedStateId) || climateHistory[0];
  const historyList = stateData.data;

  // Retrieve current active record and previous month record (for trends)
  const currentRecord = historyList[timelineIndex] || historyList[0];
  const previousRecord = timelineIndex > 0 ? historyList[timelineIndex - 1] : undefined;

  // Generate lists of months for the slider label mapping
  const monthsList = historyList.map((r) => ({
    month: r.month,
    year: r.year,
  }));

  // Generate H3 cells for visualization (memoized for performance)
  const hexCells = useMemo(
    () => generateVisualizationCells(selectedStateId, timelineIndex),
    [selectedStateId, timelineIndex]
  );

  // Handle hex cell click
  const handleCellClick = (cell: H3CellState) => {
    setSelectedStateId(cell.stateId);
  };

  // Handle state boundary click
  const handleStateClick = (stateId: string) => {
    setSelectedStateId(stateId);
  };

  return (
    <div className="flex min-h-screen bg-[#0a0e27]">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Main Console Container */}
      <main className="flex-grow p-6 overflow-y-auto max-h-screen">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6 mb-6">
          <div>
            <h1 className="font-outfit text-3xl font-extrabold text-white tracking-tight">
              Climate Intelligence Hub
            </h1>
            <p className="text-sm text-slate-400">
              H3 Hexagonal Grid Data Assimilation Engine — North India Climate Digital Twin
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Map view toggle */}
            <div className="flex items-center gap-1 bg-white/5 rounded-xl border border-white/5 p-0.5">
              <button
                onClick={() => setMapView("hex")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                  mapView === "hex"
                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Hexagon className="w-3 h-3 inline mr-1" />
                H3 Grid
              </button>
              <button
                onClick={() => setMapView("classic")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                  mapView === "classic"
                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BarChart3 className="w-3 h-3 inline mr-1" />
                Classic
              </button>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {hexCells.length} H3 Cells Active
            </div>
          </div>
        </div>

        {/* Dashboard Grid layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Geographic Control Map & State Meta (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            
            {/* Map Area */}
            <div className="glass-panel p-4 rounded-3xl">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-outfit text-base font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500" />
                  {mapView === "hex" ? "H3 Hexagonal Grid View" : "Geographic Navigation"}
                </h2>

                {/* Metric selector (only for hex view) */}
                {mapView === "hex" && (
                  <select
                    value={selectedMetric}
                    onChange={(e) => setSelectedMetric(e.target.value as HexMetric)}
                    className="px-2.5 py-1 rounded-lg bg-[#0d1230] border border-white/10 text-[10px] font-bold text-blue-400 tracking-wider focus:outline-none focus:border-blue-500"
                  >
                    {METRIC_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.icon} {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {mapView === "hex" ? (
                <HexMap
                  cells={hexCells}
                  metric={selectedMetric}
                  selectedState={selectedStateId}
                  onCellClick={handleCellClick}
                  onStateClick={handleStateClick}
                  geojsonData={geojsonBoundaries as unknown as GeoJSON.FeatureCollection}
                  height="450px"
                  showBoundaries={true}
                />
              ) : (
                <IndiaMap
                  selectedState={selectedStateId}
                  onSelectState={(id) => setSelectedStateId(id)}
                />
              )}
            </div>

            {/* State Metadata Panel */}
            <div className="glass-panel p-5 rounded-3xl flex flex-col justify-between">
              <div>
                <h3 className="font-outfit text-lg font-bold text-white tracking-tight">
                  {stateData.name} State Twin Profile
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Static regional parameters</p>
              </div>

              <div className="grid grid-cols-2 gap-4 my-4">
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Capital City</span>
                  <span className="font-bold text-sm text-white">{stateData.capital}</span>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Population</span>
                  <span className="font-bold text-sm text-white">{stateData.population} M</span>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Land Area</span>
                  <span className="font-bold text-sm text-white">{stateData.area.toLocaleString()} km²</span>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">H3 Cells</span>
                  <span className="font-bold text-sm text-white">
                    {hexCells.filter(c => c.stateId === selectedStateId).length} Active
                  </span>
                </div>
              </div>

              {/* State River and Risk Badges */}
              <div className="space-y-3 pt-3 border-t border-white/5">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Waves className="w-3 h-3 text-cyan-400" /> Primary Hydrological Stream
                  </span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {stateData.keyRivers.map((r, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-[10px] font-semibold text-cyan-400">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-rose-400" /> Regional Risk Exposures
                  </span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {stateData.keyRisks.map((r, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-[10px] font-semibold text-rose-400">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Sensor Telemetry, Timelines & Graphs (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            
            {/* Timeline controller */}
            <TimelineSlider
              currentIndex={timelineIndex}
              maxIndex={monthsList.length - 1}
              onChangeIndex={(index) => setTimelineIndex(index)}
              monthsList={monthsList}
            />

            {/* Metric cards */}
            <ClimateCards
              currentRecord={currentRecord}
              previousRecord={previousRecord}
              historyData={historyList}
            />

            {/* Recharts graphs */}
            <ClimateCharts
              historyData={historyList}
              currentIndex={timelineIndex}
            />

          </div>

        </div>
      </main>
    </div>
  );
}
