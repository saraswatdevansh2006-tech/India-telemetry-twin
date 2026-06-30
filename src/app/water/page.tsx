"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import { 
  climateHistory, 
  getStateById, 
  getStateWaterResources 
} from "@/data/climate-data";
import { analyzeWaterResources } from "@/lib/water-engine";
import { 
  Droplet, 
  TrendingDown, 
  TrendingUp, 
  AlertTriangle, 
  Activity, 
  Info, 
  Waves
} from "lucide-react";

export default function WaterResources() {
  const [selectedStateId, setSelectedStateId] = useState("uttarakhand");

  const stateData = getStateById(selectedStateId) || climateHistory[0];
  const waterData = getStateWaterResources(selectedStateId);

  // Retrieve river level trends for sparkline (last 12 months)
  const recentRecords = stateData.data.slice(-12);

  if (!waterData) {
    return (
      <div className="flex min-h-screen bg-[#0a0e27]">
        <Sidebar />
        <main className="flex-grow p-6 flex items-center justify-center text-slate-400">
          No water resources data found for this region.
        </main>
      </div>
    );
  }

  const analysis = analyzeWaterResources(waterData, stateData.data, selectedStateId);

  // Determine trend color and icon for groundwater
  const trendConfig = {
    stable: { color: "text-emerald-400 bg-emerald-500/10", icon: TrendingUp, text: "Stable Aquifer" },
    declining: { color: "text-amber-500 bg-amber-500/10", icon: TrendingDown, text: "Declining Level" },
    critical: { color: "text-red-400 bg-red-500/10 animate-pulse", icon: AlertTriangle, text: "CRITICAL DEPLETION" }
  }[waterData.groundwaterTrend] || { color: "text-slate-400 bg-white/5", icon: Info, text: "Unmeasured" };

  const TrendIcon = trendConfig.icon;

  return (
    <div className="flex min-h-screen bg-[#0a0e27]">
      <Sidebar />

      <main className="flex-grow p-6 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6 mb-6">
          <div>
            <h1 className="font-outfit text-3xl font-extrabold text-white tracking-tight">
              Water Resources & Hydrology
            </h1>
            <p className="text-sm text-slate-400">
              Track reservoir levels, groundwater depth trends, and regional water demand balances.
            </p>
          </div>

          <div>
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
          </div>
        </div>

        {/* Main Hydrology Layout Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Reservoirs & Wave Gauges (6 cols) */}
          <div className="xl:col-span-6 flex flex-col gap-6">
            
            {/* Reservoir Storage Card */}
            <div className="glass-panel p-6 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-5 flex items-center gap-2">
                <Waves className="w-4 h-4 text-cyan-400" /> Active Reservoir Storage levels
              </h2>

              <div className="flex flex-col gap-6">
                {waterData.reservoirs.map((res, i) => (
                  <div key={i} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
                    
                    {/* Reservoir details */}
                    <div className="flex flex-col gap-1.5 flex-grow">
                      <span className="font-bold text-white text-sm">{res.name}</span>
                      <div className="text-[10px] text-slate-400 flex gap-3">
                        <span>Capacity: <strong className="text-slate-200">{res.capacity} MCM</strong></span>
                        <span>Current: <strong className="text-slate-200">{res.currentLevel} MCM</strong></span>
                      </div>
                    </div>

                    {/* Animated Wave Indicator */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right select-none">
                        <div className="text-lg font-extrabold text-cyan-400 font-outfit">{res.percentage}%</div>
                        <div className="text-[8px] text-slate-500 uppercase tracking-wider font-bold">Filled</div>
                      </div>

                      {/* Animated water cup container */}
                      <div className="relative w-14 h-14 rounded-xl border border-cyan-500/20 bg-cyan-950/20 overflow-hidden flex items-center justify-center">
                        {/* Wave underlay */}
                        <div 
                          className="absolute bottom-0 left-1/2 w-[200%] h-[200%] bg-cyan-500/30 rounded-[42%] animate-wave"
                          style={{ 
                            bottom: `${res.percentage - 100}%`,
                            transform: `translate(-50%, 0) rotate(${Math.random() * 360}deg)`
                          }}
                        />
                        <div className="z-10 text-cyan-400">
                          <Droplet className="w-5 h-5 fill-current" />
                        </div>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-2 justify-between">
                <span className="text-xs text-slate-400">Reservoir Health:</span>
                <span className={`text-xs font-bold uppercase ${analysis.reservoirHealth === 'critical' ? 'text-red-400' : analysis.reservoirHealth === 'stressed' ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {analysis.reservoirHealth}
                </span>
              </div>
            </div>

            {/* Regional Water Demand vs Availability */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" /> Annual Water Balance
              </h2>
              
              <div className="space-y-4">
                {/* Demand bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400">Annual Regional Demand</span>
                    <span className="text-red-400 font-bold">{waterData.waterDemand} BCM</span>
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-500 rounded-full" 
                      style={{ width: `${Math.min(100, (waterData.waterDemand / Math.max(waterData.waterDemand, waterData.waterAvailability)) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Availability bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400">Annual Replenishable Availability</span>
                    <span className="text-emerald-400 font-bold">{waterData.waterAvailability} BCM</span>
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 rounded-full" 
                      style={{ width: `${Math.min(100, (waterData.waterAvailability / Math.max(waterData.waterDemand, waterData.waterAvailability)) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Balance status advisory */}
                <div className="text-[10px] text-slate-300 bg-white/5 p-3 rounded-xl border border-white/5 leading-relaxed">
                  {analysis.supplyDemandBalance < 0 ? (
                    <span className="text-red-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> DEFICIT ALERT: Regional water demand exceeds natural replenishment capacity by {Math.abs(analysis.supplyDemandBalance).toFixed(1)} BCM.
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> SURPLUS BALANCED: Natural recharge capacity covers consumption guidelines.
                    </span>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Groundwater status & Drought index (6 cols) */}
          <div className="xl:col-span-6 flex flex-col gap-6">
            
            {/* Groundwater Table Card */}
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-5">
              <h2 className="font-outfit text-sm font-bold text-white">Aquifer Depth Monitoring</h2>
              
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Groundwater Depth</span>
                  <span className="text-3xl font-extrabold text-white font-outfit mt-1">
                    {waterData.groundwaterDepth.toFixed(1)} m
                  </span>
                  <span className="text-xs text-slate-400 font-semibold mt-1">Projected (5y): {analysis.projectedGwDepth5yr} m</span>
                </div>

                <div className={`px-4 py-2.5 rounded-xl border border-white/5 flex items-center gap-2 ${trendConfig.color}`}>
                  <TrendIcon className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">{trendConfig.text}</span>
                </div>
              </div>

              {/* Graphical well indicator */}
              <div className="relative w-full h-24 bg-slate-900 rounded-2xl border border-white/5 overflow-hidden flex flex-col justify-end">
                {/* Soil layers */}
                <div className="absolute top-0 w-full h-1/2 bg-amber-950/20 border-b border-dashed border-amber-900/50 flex items-center justify-between px-4">
                  <span className="text-[8px] uppercase tracking-wider font-bold text-amber-600">Top Soil Silt Layer</span>
                  <span className="text-[8px] text-slate-500 font-semibold">0m - 10m</span>
                </div>
                
                {/* Water table */}
                <div 
                  className="w-full bg-gradient-to-t from-blue-900/40 to-blue-500/20 border-t-2 border-blue-500 flex items-center justify-between px-4 transition-all duration-700"
                  style={{ height: `${Math.max(20, 100 - (waterData.groundwaterDepth / 30) * 100)}%` }}
                >
                  <span className="text-[8px] uppercase tracking-wider font-bold text-blue-400">Saturated Aquifer Line</span>
                  <span className="text-[8px] text-blue-300 font-bold">{waterData.groundwaterDepth.toFixed(0)}m Depth</span>
                </div>
              </div>
            </div>

            {/* Drought Index Gauge Card */}
            <div className="glass-panel p-5 rounded-3xl flex flex-col justify-between">
              <div>
                <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
                  Drought Probability Index
                </h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-0.5">
                  Static probability score based on rainfall cycles
                </p>
              </div>

              {/* Progress bar and percentages */}
              <div className="flex items-center gap-4 mt-6">
                <div className="text-4xl font-extrabold text-amber-500 font-outfit shrink-0">
                  {waterData.droughtProbability}%
                </div>
                <div className="flex-grow space-y-1">
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full transition-all" 
                      style={{ width: `${waterData.droughtProbability}%` }}
                    />
                  </div>
                  <span className="text-[8px] text-slate-500 font-semibold uppercase tracking-wider">
                    Severity Index: {analysis.droughtSeverityIndex}/4 ({analysis.droughtSeverityIndex > 2 ? 'Severe' : 'Moderate'})
                  </span>
                </div>
              </div>
            </div>

            {/* Recommendations Log */}
            <div className="glass-panel p-5 rounded-3xl">
              <h3 className="font-outfit text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">
                Water Management Recommendations
              </h3>
              <ul className="text-[11px] text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
                {analysis.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>

            {/* River discharge sparkline */}
            <div className="glass-panel p-5 rounded-3xl">
              <h3 className="font-outfit text-sm font-bold text-white">River Runoff Rate (12-Month History)</h3>
              
              <div className="h-16 w-full mt-4 flex items-end">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 400 60">
                  <path
                    d={`M ${recentRecords.map((r, i) => `${(i / 11) * 380 + 10},${60 - ((r.riverLevel - 0.5) / 3) * 50}`).join(" L ")}`}
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Grid Lines */}
                  <line x1="10" y1="50" x2="390" y2="50" stroke="rgba(255,255,255,0.03)" />
                  <line x1="10" y1="10" x2="390" y2="10" stroke="rgba(255,255,255,0.03)" />
                </svg>
              </div>
              
              <div className="flex justify-between text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                <span>{recentRecords[0]?.month || "Start"}</span>
                <span>{recentRecords[11]?.month || "End"}</span>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
