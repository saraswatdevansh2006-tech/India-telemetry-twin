"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import Sidebar from "@/components/Sidebar";
import { 
  climateHistory, 
  getStateById, 
  getStateWaterResources,
  scenarioPresets,
  geojsonBoundaries
} from "@/data/climate-data";
import { runSimulation, SimulationInputs } from "@/data/scenarios";
import type { HexMetric, H3CellState } from "@/types/climate";
import { 
  Sliders, 
  Sparkles, 
  Activity, 
  Heart, 
  Sprout, 
  Droplet, 
  AlertTriangle,
  Hexagon,
  RotateCcw
} from "lucide-react";

// Dynamically import HexMap
const HexMap = dynamic(() => import("@/components/HexMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[350px] bg-[#0d1230]/50 rounded-2xl border border-white/5 flex items-center justify-center text-slate-400 font-semibold animate-pulse">
      <Hexagon className="w-5 h-5 mr-2 animate-spin" />
      LOADING SCENARIO GRID...
    </div>
  ),
});

// ============================================================================
// CELL GENERATOR FOR SCENARIO VIEW
// ============================================================================

function generateScenarioCells(
  stateId: string,
  inputs: SimulationInputs
): H3CellState[] {
  const cells: H3CellState[] = [];
  const features = geojsonBoundaries.features;
  const step = 0.35;

  const stateData = getStateById(stateId) || climateHistory[0];
  const baseline = stateData.data[6] || stateData.data[0]; // Use July baseline

  let cellIndex = 0;

  for (let lat = 24.5; lat <= 32.5; lat += step) {
    for (let lng = 74.0; lng <= 88.0; lng += step) {
      let assignedState: string | null = null;
      for (const feature of features) {
        const coords = feature.geometry.coordinates[0] as number[][];
        if (pointInPolygon(lat, lng, coords)) {
          assignedState = feature.properties.id;
          break;
        }
      }
      if (!assignedState) continue;

      const seed = cellIndex * 137 + Math.round(lat * 100) * 97 + Math.round(lng * 100);
      const rng = seededRandom(seed);
      const noise = () => 0.92 + rng() * 0.16;

      // Apply scenario modifications
      const tempMod = baseline.temperature * noise() + inputs.temperatureChange;
      const rainMod = baseline.rainfall * noise() * (1 + inputs.rainfallChange / 100);
      const humMod = baseline.humidity * noise();
      const smMod = Math.max(5, baseline.soilMoisture * noise() + inputs.rainfallChange * 0.3 - inputs.temperatureChange * 2);

      const forestBase = ({ uttarakhand: 0.45, delhi: 0.05, uttarPradesh: 0.06, bihar: 0.07, haryana: 0.04, punjab: 0.05 } as Record<string, number>)[assignedState] || 0.1;
      const forestCover = Math.max(0, Math.min(1, forestBase * (1 + inputs.forestCoverChange / 100) * (0.5 + rng())));
      const urbanBase = ({ uttarakhand: 0.05, delhi: 0.85, uttarPradesh: 0.15, bihar: 0.08, haryana: 0.25, punjab: 0.20 } as Record<string, number>)[assignedState] || 0.1;
      const urbanFraction = Math.max(0, Math.min(1, urbanBase + inputs.urbanizationRate / 100));

      cells.push({
        h3Index: `scn_${cellIndex}_${assignedState}`,
        lat, lng,
        stateId: assignedState,
        temperature: tempMod,
        tempMax: tempMod + 4 + rng() * 3,
        tempMin: tempMod - 4 - rng() * 3,
        rainfall: Math.max(0, rainMod),
        humidity: Math.max(10, Math.min(100, humMod)),
        windSpeed: baseline.windSpeed * noise(),
        riverLevel: baseline.riverLevel * noise() * (1 + inputs.rainfallChange / 200),
        soilMoisture: Math.max(5, Math.min(60, smMod)),
        aqi: Math.max(0, Math.min(500, baseline.aqi * noise() + inputs.industrialEmissions * 1.5 + inputs.urbanizationRate * 0.9)),
        ndvi: Math.max(0, Math.min(1, baseline.ndvi * noise() * (1 + inputs.forestCoverChange / 200))),
        lstAnomaly: inputs.temperatureChange * 1.2,
        elevation: 200 + rng() * 1000,
        forestCover,
        urbanFraction,
        floodRisk: Math.min(100, Math.max(0, Math.round(rainMod * 0.25 + (assignedState === 'bihar' ? 25 : assignedState === 'uttarakhand' ? 15 : 0) + urbanFraction * 15 - forestCover * 20))),
        droughtRisk: Math.min(100, Math.max(0, Math.round(Math.max(0, 80 - rainMod) * 0.4 + Math.max(0, 30 - smMod) * 0.8 + inputs.temperatureChange * 5))),
        heatwaveRisk: Math.min(100, Math.max(0, Math.round(Math.max(0, tempMod - 35) * 10))),
        landslideRisk: assignedState === 'uttarakhand' ? Math.min(100, Math.max(5, Math.round(rainMod * 0.3 + (smMod > 35 ? 20 : 0)))) : 5,
      });
      cellIndex++;
    }
  }

  return cells;
}

function pointInPolygon(lat: number, lng: number, polygon: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][1], yi = polygon[i][0];
    const xj = polygon[j][1], yj = polygon[j][0];
    const intersect = ((yi > lng) !== (yj > lng)) && (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// ============================================================================
// SIMULATOR COMPONENT
// ============================================================================

export default function Simulator() {
  const [selectedStateId, setSelectedStateId] = useState("uttarakhand");
  const [scenarioMetric, setScenarioMetric] = useState<HexMetric>("floodRisk");
  
  // Simulation input variables
  const [inputs, setInputs] = useState<SimulationInputs>({
    rainfallChange: 0,
    temperatureChange: 0,
    forestCoverChange: 0,
    urbanizationRate: 0,
    populationGrowth: 0,
    industrialEmissions: 0,
  });

  const stateData = getStateById(selectedStateId) || climateHistory[0];
  const waterData = getStateWaterResources(selectedStateId);

  // Run simulation reactively whenever inputs or selected state changes
  const results = runSimulation(stateData, waterData, inputs);

  // Generate scenario-modified hex cells
  const scenarioCells = useMemo(
    () => generateScenarioCells(selectedStateId, inputs),
    [selectedStateId, inputs]
  );

  // Apply scenario preset parameters from scenario-presets.json
  const applyPreset = (presetKey: string) => {
    const preset = scenarioPresets[presetKey];
    if (preset) {
      setInputs({
        rainfallChange: preset.params.rainfallChange,
        temperatureChange: preset.params.temperatureChange,
        forestCoverChange: preset.params.forestCoverChange,
        urbanizationRate: preset.params.urbanizationRate,
        populationGrowth: preset.params.populationGrowth,
        industrialEmissions: preset.params.industrialEmissions,
      });
    }
  };

  const handleSliderChange = (key: keyof SimulationInputs, val: number) => {
    setInputs((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  // Reset sliders to baseline
  const resetToBaseline = () => applyPreset("baseline");

  // Preset colors
  const presetColors: Record<string, string> = {
    baseline: "hover:border-slate-500/50 hover:bg-slate-500/5 text-slate-300",
    worstCase: "hover:border-red-500/50 hover:bg-red-500/5 text-red-400",
    bestCase: "hover:border-emerald-500/50 hover:bg-emerald-500/5 text-emerald-400",
    extremeMonsoon: "hover:border-blue-500/50 hover:bg-blue-500/5 text-blue-400",
    severeHeatwave: "hover:border-orange-500/50 hover:bg-orange-500/5 text-orange-400",
  };

  return (
    <div className="flex min-h-screen bg-[#0a0e27]">
      <Sidebar />

      <main className="flex-grow p-6 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6 mb-6">
          <div>
            <h1 className="font-outfit text-3xl font-extrabold text-white tracking-tight">
              AI Scenario Simulation Lab
            </h1>
            <p className="text-sm text-slate-400">
              H3-grid what-if modeling with real-time impact predictions across {scenarioCells.length} hexagonal cells.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={resetToBaseline}
              className="px-4 py-2 rounded-xl bg-slate-800 border border-white/5 text-slate-300 font-semibold text-xs uppercase tracking-wider hover:bg-slate-700 hover:text-white transition-all flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <select
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-white font-semibold text-xs tracking-wider focus:outline-none focus:border-blue-500"
            >
              {climateHistory.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Simulation Controls Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Sliders & Scenario Presets (6 cols) */}
          <div className="xl:col-span-6 flex flex-col gap-6">
            
            {/* Presets Grid */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Simulation Presets
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {Object.keys(scenarioPresets).map((key) => {
                  const preset = scenarioPresets[key];
                  return (
                    <button
                      key={key}
                      onClick={() => applyPreset(key)}
                      className={`p-3 rounded-xl border border-white/5 bg-white/5 text-[10px] font-bold text-left transition-all ${presetColors[key] || ""}`}
                    >
                      <div className="truncate">{preset.name}</div>
                      <div className="text-[8px] text-slate-400 font-normal truncate mt-0.5">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slider Controls */}
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-5">
              <h2 className="font-outfit text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-500" /> Parameter Sliders
              </h2>

              {/* Rainfall slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Rainfall Deviation</span>
                  <span className={inputs.rainfallChange >= 0 ? "text-blue-400" : "text-amber-500"}>
                    {inputs.rainfallChange >= 0 ? `+${inputs.rainfallChange}` : inputs.rainfallChange}%
                  </span>
                </div>
                <input type="range" min="-50" max="50" value={inputs.rainfallChange}
                  onChange={(e) => handleSliderChange("rainfallChange", parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500" />
              </div>

              {/* Temperature slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Temperature Change</span>
                  <span className={inputs.temperatureChange >= 0 ? "text-red-400" : "text-blue-400"}>
                    {inputs.temperatureChange >= 0 ? `+${inputs.temperatureChange}` : inputs.temperatureChange}°C
                  </span>
                </div>
                <input type="range" min="-3" max="5" step="0.5" value={inputs.temperatureChange}
                  onChange={(e) => handleSliderChange("temperatureChange", parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500" />
              </div>

              {/* Forest cover slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Forest Cover Deviation</span>
                  <span className={inputs.forestCoverChange >= 0 ? "text-emerald-400" : "text-rose-500"}>
                    {inputs.forestCoverChange >= 0 ? `+${inputs.forestCoverChange}` : inputs.forestCoverChange}%
                  </span>
                </div>
                <input type="range" min="-40" max="20" value={inputs.forestCoverChange}
                  onChange={(e) => handleSliderChange("forestCoverChange", parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
              </div>

              {/* Urbanization slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Urbanization Rate</span>
                  <span className="text-purple-400">
                    {inputs.urbanizationRate >= 0 ? `+${inputs.urbanizationRate}` : inputs.urbanizationRate}%
                  </span>
                </div>
                <input type="range" min="-10" max="30" value={inputs.urbanizationRate}
                  onChange={(e) => handleSliderChange("urbanizationRate", parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500" />
              </div>

              {/* Population slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Population Growth</span>
                  <span className="text-indigo-400">+{inputs.populationGrowth}%</span>
                </div>
                <input type="range" min="0" max="25" value={inputs.populationGrowth}
                  onChange={(e) => handleSliderChange("populationGrowth", parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
              </div>

              {/* Emissions slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">Industrial Emissions</span>
                  <span className={inputs.industrialEmissions >= 0 ? "text-pink-400" : "text-teal-400"}>
                    {inputs.industrialEmissions >= 0 ? `+${inputs.industrialEmissions}` : inputs.industrialEmissions}%
                  </span>
                </div>
                <input type="range" min="-30" max="50" value={inputs.industrialEmissions}
                  onChange={(e) => handleSliderChange("industrialEmissions", parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-pink-500" />
              </div>
            </div>

          </div>

          {/* Right Column: Hex Map & Prediction (6 cols) */}
          <div className="xl:col-span-6 flex flex-col gap-6">

            {/* Scenario Hex Map */}
            <div className="glass-panel p-4 rounded-3xl">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-outfit text-sm font-bold text-white flex items-center gap-2">
                  <Hexagon className="w-4 h-4 text-blue-500" /> Scenario Impact Grid
                </h2>
                <select
                  value={scenarioMetric}
                  onChange={(e) => setScenarioMetric(e.target.value as HexMetric)}
                  className="px-2 py-1 rounded-lg bg-[#0d1230] border border-white/10 text-[10px] font-bold text-blue-400 focus:outline-none"
                >
                  <option value="floodRisk">🌊 Flood Risk</option>
                  <option value="droughtRisk">☀️ Drought Risk</option>
                  <option value="heatwaveRisk">🔥 Heatwave Risk</option>
                  <option value="temperature">🌡️ Temperature</option>
                  <option value="rainfall">🌧️ Rainfall</option>
                  <option value="aqi">🏭 AQI</option>
                </select>
              </div>
              <HexMap
                cells={scenarioCells}
                metric={scenarioMetric}
                selectedState={selectedStateId}
                onStateClick={(id) => setSelectedStateId(id)}
                geojsonData={geojsonBoundaries as unknown as GeoJSON.FeatureCollection}
                height="550px"
              />
            </div>

            {/* Risk Gauges Panel */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Climate Risk Index Predictions
              </h2>

              <div className="grid grid-cols-2 gap-6">
                {/* Flood Risk Circular Gauge */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="64" cy="64" r="54" stroke="rgba(255,255,255,0.05)" strokeWidth="10" fill="transparent" />
                      <circle cx="64" cy="64" r="54" stroke="#3b82f6" strokeWidth="10" fill="transparent"
                        strokeDasharray={339} strokeDashoffset={339 - (339 * results.floodRisk) / 100}
                        strokeLinecap="round" className="transition-all duration-500" />
                    </svg>
                    <div className="absolute text-center select-none">
                      <div className="text-2xl font-extrabold text-white font-outfit">{results.floodRisk}%</div>
                      <div className="text-[8px] uppercase tracking-widest text-slate-400 font-bold mt-0.5">Flood Risk</div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    results.floodRisk > 75 ? "bg-red-500/10 text-red-400" 
                    : results.floodRisk > 40 ? "bg-amber-500/10 text-amber-400" 
                    : "bg-emerald-500/10 text-emerald-400"
                  }`}>
                    {results.floodRisk > 75 ? "CRITICAL RISK" : results.floodRisk > 40 ? "MODERATE RISK" : "STABLE LAYER"}
                  </span>
                </div>

                {/* Drought Risk Circular Gauge */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="64" cy="64" r="54" stroke="rgba(255,255,255,0.05)" strokeWidth="10" fill="transparent" />
                      <circle cx="64" cy="64" r="54" stroke="#f97316" strokeWidth="10" fill="transparent"
                        strokeDasharray={339} strokeDashoffset={339 - (339 * results.droughtRisk) / 100}
                        strokeLinecap="round" className="transition-all duration-500" />
                    </svg>
                    <div className="absolute text-center select-none">
                      <div className="text-2xl font-extrabold text-white font-outfit">{results.droughtRisk}%</div>
                      <div className="text-[8px] uppercase tracking-widest text-slate-400 font-bold mt-0.5">Drought Risk</div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    results.droughtRisk > 75 ? "bg-red-500/10 text-red-400" 
                    : results.droughtRisk > 40 ? "bg-amber-500/10 text-amber-400" 
                    : "bg-emerald-500/10 text-emerald-400"
                  }`}>
                    {results.droughtRisk > 75 ? "CRITICAL RISK" : results.droughtRisk > 40 ? "MODERATE RISK" : "STABLE LAYER"}
                  </span>
                </div>
              </div>
            </div>

            {/* Impact Metric Cards */}
            <div className="grid grid-cols-2 gap-4 w-full">
              
              {/* Crop Yield Card */}
              <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${results.cropYieldImpact >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                  <Sprout className="w-5 h-5" />
                </div>
                <div>
                  <div className={`text-xl font-bold font-outfit ${results.cropYieldImpact >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {results.cropYieldImpact >= 0 ? `+${results.cropYieldImpact}` : results.cropYieldImpact}%
                  </div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Crop Yield Impact</div>
                </div>
              </div>

              {/* Groundwater Change Card */}
              <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${results.groundwaterImpact >= 0 ? "bg-cyan-500/10 text-cyan-400" : "bg-amber-500/10 text-amber-500"}`}>
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <div className={`text-xl font-bold font-outfit ${results.groundwaterImpact >= 0 ? "text-cyan-400" : "text-amber-500"}`}>
                    {results.groundwaterImpact >= 0 ? `+${results.groundwaterImpact}` : results.groundwaterImpact} m
                  </div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Groundwater Level</div>
                </div>
              </div>

              {/* Health Score Card */}
              <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${results.healthScore > 70 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-bold font-outfit text-white">{results.healthScore}/100</div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Health Score</div>
                </div>
              </div>

              {/* AQI Prediction Card */}
              <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  results.aqiPredicted > 200 ? "bg-red-500/10 text-red-400" 
                  : results.aqiPredicted > 100 ? "bg-amber-500/10 text-amber-400" 
                  : "bg-emerald-500/10 text-emerald-400"
                }`}>
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-bold font-outfit text-white">{results.aqiPredicted}</div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">AQI Prediction</div>
                </div>
              </div>
            </div>

            {/* Analysis report */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-3">Impact Summary Report</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Applying these values in <span className="font-bold text-white">{stateData.name}</span> shifts the local microclimate across {scenarioCells.filter(c => c.stateId === selectedStateId).length} H3 cells. 
                {results.cropYieldImpact < -15 && " Severe agricultural stress is predicted, affecting regional cropping security."}
                {results.droughtRisk > 60 && " Groundwater aquifers will experience enhanced withdrawal, dropping reserve heights."}
                {results.floodRisk > 70 && " River stream overflow and flash flood probabilities are heavily elevated."}
                {results.aqiPredicted > 250 && " Hazardous respiratory conditions will cause respiratory warning triggers."}
                {results.cropYieldImpact >= -5 && results.droughtRisk < 45 && results.floodRisk < 50 && " System indicates safe environmental margins and sustainable adaptation conditions."}
              </p>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
