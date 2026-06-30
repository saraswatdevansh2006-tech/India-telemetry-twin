"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import { 
  climateHistory, 
  cropsSpecifications, 
  getStateById 
} from "@/data/climate-data";
import { analyzeCropSuitability } from "@/lib/agri-engine";
import { 
  Sprout, 
  Droplet, 
  Calendar, 
  Thermometer, 
  CheckCircle2,
  Info
} from "lucide-react";

export default function Agriculture() {
  const [selectedStateId, setSelectedStateId] = useState("uttarakhand");
  const [selectedCropId, setSelectedCropId] = useState("rice");
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(6); // Default to July (monsoon)

  const stateData = getStateById(selectedStateId) || climateHistory[0];
  const cropData = cropsSpecifications.find(c => c.id === selectedCropId) || cropsSpecifications[0];

  // Retrieve climate record for selected month
  const currentRecord = stateData.data[selectedMonthIndex] || stateData.data[0];

  // Engine analyzes crop suitability
  const analysis = analyzeCropSuitability(cropData, currentRecord, selectedStateId);

  return (
    <div className="flex min-h-screen bg-[#0a0e27]">
      <Sidebar />

      <main className="flex-grow p-6 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6 mb-6">
          <div>
            <h1 className="font-outfit text-3xl font-extrabold text-white tracking-tight">
              AI Agricultural Planner
            </h1>
            <p className="text-sm text-slate-400">
              Calculate crop suitability, predict yields, and monitor soil metrics for regional planting.
            </p>
          </div>

          <div className="flex gap-2">
            {/* State selection */}
            <select
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-white font-semibold text-xs tracking-wider focus:outline-none focus:border-blue-500"
            >
              {climateHistory.map(state => (
                <option key={state.id} value={state.id}>{state.name}</option>
              ))}
            </select>
            
            {/* Crop selection */}
            <select
              value={selectedCropId}
              onChange={(e) => setSelectedCropId(e.target.value)}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-blue-400 font-semibold text-xs tracking-wider focus:outline-none focus:border-blue-500"
            >
              {cropsSpecifications.map(crop => (
                <option key={crop.id} value={crop.id}>{crop.icon} {crop.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Grid Content */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Suitability Indicators (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            
            {/* Suitability Cards Grid */}
            <div className="glass-panel p-6 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-5 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-emerald-400" /> Suitability Telemetry ({currentRecord.month.split(" ")[0]})
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Temperature Card */}
                <div className={`p-5 rounded-2xl border flex flex-col gap-3 transition-all ${analysis.tempSuitability.status === 'optimal' ? 'border-emerald-500/20 bg-emerald-500/5' : analysis.tempSuitability.status === 'marginal' ? 'border-amber-500/20 bg-amber-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase font-bold tracking-wider">Thermal Limits</span>
                    <Thermometer className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-outfit text-white">
                      {currentRecord.temperature.toFixed(1)}°C
                    </div>
                    <div className={`text-[10px] opacity-85 mt-0.5 ${analysis.tempSuitability.color}`}>{analysis.tempSuitability.text}</div>
                  </div>
                  <div className="text-[9px] opacity-70 border-t border-white/10 pt-2">
                    Optimal limits: {cropData.optimalTemp.min}°C – {cropData.optimalTemp.max}°C
                  </div>
                </div>

                {/* Rainfall Card */}
                <div className={`p-5 rounded-2xl border flex flex-col gap-3 transition-all ${analysis.rainSuitability.status === 'optimal' ? 'border-emerald-500/20 bg-emerald-500/5' : analysis.rainSuitability.status === 'deficit' ? 'border-amber-500/20 bg-amber-500/5' : 'border-blue-500/20 bg-blue-500/5'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase font-bold tracking-wider">Water Availability</span>
                    <Droplet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold font-outfit text-white">
                      {currentRecord.rainfall.toFixed(0)} mm
                    </div>
                    <div className={`text-[10px] opacity-85 mt-0.5 ${analysis.rainSuitability.color}`}>{analysis.rainSuitability.text}</div>
                  </div>
                  <div className="text-[9px] opacity-70 border-t border-white/10 pt-2">
                    Optimal range: {cropData.optimalRainfall.min}mm – {cropData.optimalRainfall.max}mm
                  </div>
                </div>

              </div>
            </div>

            {/* Sowing Calendars */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" /> Sowing Feasibility Calendar
              </h2>
              
              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Select a month index to analyze feasibility. Ideal sowing window for {cropData.name} in this region is <strong className="text-white">{cropData.sowingMonths}</strong>, with harvesting around <strong className="text-white">{cropData.harvestMonths}</strong>.
              </p>

              <div className="grid grid-cols-6 gap-2">
                {stateData.data.slice(0, 12).map((rec, i) => {
                  const isSelected = selectedMonthIndex === i;
                  const monthName = rec.month.split(" ")[0];
                  
                  const isSowingWindow = cropData.sowingMonths.includes(monthName);
                  const isHarvestWindow = cropData.harvestMonths.includes(monthName);

                  let bg = "bg-white/5 border-transparent text-slate-400";
                  if (isSowingWindow) bg = "bg-emerald-500/10 border-emerald-500/30 text-emerald-400";
                  else if (isHarvestWindow) bg = "bg-amber-500/10 border-amber-500/30 text-amber-400";

                  if (isSelected) bg += " ring-2 ring-blue-500";

                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedMonthIndex(i)}
                      className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${bg}`}
                    >
                      <span className="text-[10px] font-bold uppercase">{monthName}</span>
                      <span className="text-[8px] font-normal opacity-85 leading-none">
                        {isSowingWindow ? "Sowing" : isHarvestWindow ? "Harvest" : "Growth"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Advice panel */}
            <div className="glass-panel p-5 rounded-3xl">
              <h3 className="font-outfit text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-400" /> Actionable Advice
              </h3>
              <p className="mt-3 text-[11px] text-slate-300 leading-relaxed">
                {analysis.sowingAdvice}
              </p>
            </div>

          </div>

          {/* Right Column: Dynamic Yields & Recommendations (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            
            {/* Predictions Panel */}
            <div className="glass-panel p-5 rounded-3xl flex flex-col gap-5">
              <h2 className="font-outfit text-sm font-bold text-white">AI Harvest Predictions</h2>
              
              {/* Predicted Yield Metric */}
              <div className="flex items-center gap-4 bg-white/5 rounded-2xl p-4 border border-white/5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
                  <Sprout className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs uppercase font-bold text-slate-400 leading-none">Expected Crop Yield</div>
                  <div className="text-2xl font-extrabold text-white font-outfit mt-1 leading-none">
                    {analysis.predictedYield.toFixed(2)} <span className="text-xs font-semibold text-slate-400">tonnes/ha</span>
                  </div>
                </div>
              </div>

              {/* Water Requirement progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Seasonal Water Requirement</span>
                  <span className="text-blue-400 font-bold">{cropData.waterRequirement} mm</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full transition-all" 
                    style={{ width: `${Math.min(100, (currentRecord.rainfall / cropData.waterRequirement) * 100)}%` }}
                  />
                </div>
                <div className="text-[8px] text-slate-500 uppercase tracking-widest text-right flex justify-between">
                  <span>Irrigation Gap: {analysis.irrigationNeeded.toFixed(0)}mm</span>
                  <span>Rainfall coverage: {((currentRecord.rainfall / cropData.waterRequirement) * 100).toFixed(0)}%</span>
                </div>
              </div>

              {/* Disease Risk Index */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Fungal Pathogen / Pest Risk</span>
                  <span className={`font-bold ${
                    analysis.diseaseRisk > 70 ? "text-red-400" : analysis.diseaseRisk > 40 ? "text-amber-500" : "text-emerald-400"
                  }`}>{analysis.diseaseRisk}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all ${
                      analysis.diseaseRisk > 70 ? "bg-red-500" : analysis.diseaseRisk > 40 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${analysis.diseaseRisk}%` }}
                  />
                </div>
              </div>

              {/* Soil Moisture Index */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Active Soil Moisture</span>
                  <span className="text-cyan-400 font-bold">{currentRecord.soilMoisture.toFixed(1)}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-cyan-500 rounded-full transition-all" 
                    style={{ width: `${currentRecord.soilMoisture}%` }}
                  />
                </div>
              </div>

            </div>

            {/* Quick Soil Info Match Card */}
            <div className="glass-panel p-5 rounded-3xl">
              <h3 className="font-outfit text-xs font-bold uppercase tracking-widest text-slate-400">Soil Condition Check</h3>
              <div className="mt-3 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-[10px] text-slate-300 space-y-1 leading-relaxed">
                  <div><strong className="text-white">Soil Match</strong>: Crop demands <span className="underline">{cropData.soilType}</span>.</div>
                  <div>This matches the major sedimentary profiles of the alluvial Indo-Gangetic Plains. Soil moisture at {currentRecord.soilMoisture.toFixed(0)}% indicates adequate capillary retention.</div>
                  <div className="mt-2 text-emerald-400 font-semibold">Overall Suitability Score: {analysis.overallScore}/100</div>
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
