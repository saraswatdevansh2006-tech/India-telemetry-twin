"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import { climateHistory, getStateById } from "@/data/climate-data";
import { generateStateRiskProfile } from "@/lib/warning-engine";
import { 
  ShieldAlert, 
  Waves, 
  Flame, 
  Compass, 
  Sun, 
  AlertTriangle, 
  CheckCircle, 
  Info 
} from "lucide-react";

export default function Warnings() {
  const [selectedStateId, setSelectedStateId] = useState("uttarakhand");
  const [selectedMonth, setSelectedMonth] = useState("Jul"); // default to July (monsoon peak)
  const [selectedYear, setSelectedYear] = useState(2025);

  const stateData = getStateById(selectedStateId) || climateHistory[0];

  // Find record matching month and year
  const currentRecord = stateData.data.find(
    (r) => r.month.startsWith(selectedMonth) && r.year === selectedYear
  ) || stateData.data[0];

  // Get risk profile from engine
  const riskProfile = generateStateRiskProfile(selectedStateId, stateData.name, [], currentRecord);
  const activeAlerts = riskProfile.alerts;

  return (
    <div className="flex min-h-screen bg-[#0a0e27]">
      <Sidebar />

      <main className="flex-grow p-6 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6 mb-6">
          <div>
            <h1 className="font-outfit text-3xl font-extrabold text-white tracking-tight">
              Early Warning & Risk Center
            </h1>
            <p className="text-sm text-slate-400">
              Multi-hazard risk models with AI-generated alert generation.
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-slate-300 font-semibold text-xs focus:outline-none"
            >
              {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-slate-300 font-semibold text-xs focus:outline-none"
            >
              {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <select
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
              className="px-4 py-2 rounded-xl bg-[#0d1230] border border-white/10 text-white font-semibold text-xs focus:outline-none focus:border-red-500"
            >
              {climateHistory.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Risk Dashboards (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            
            {/* Risk Gauges panel */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-6">Threat Level Gauges</h2>
              
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Flood Risk Gauge */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Waves className="w-4 h-4 text-blue-400" /> Flood Risk
                    </span>
                    <span className="text-2xl font-extrabold text-white font-outfit mt-1">{riskProfile.floodRisk}%</span>
                  </div>
                  <div className="w-16 h-16 relative flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="transparent" />
                      <circle cx="32" cy="32" r="26" stroke="#3b82f6" strokeWidth="6" fill="transparent" strokeDasharray={163} strokeDashoffset={163 - (163 * riskProfile.floodRisk) / 100} strokeLinecap="round" className="transition-all duration-300" />
                    </svg>
                  </div>
                </div>

                {/* 2. Heatwave Risk Gauge */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-orange-400" /> Heatwave
                    </span>
                    <span className="text-2xl font-extrabold text-white font-outfit mt-1">{riskProfile.heatwaveRisk}%</span>
                  </div>
                  <div className="w-16 h-16 relative flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="transparent" />
                      <circle cx="32" cy="32" r="26" stroke="#f97316" strokeWidth="6" fill="transparent" strokeDasharray={163} strokeDashoffset={163 - (163 * riskProfile.heatwaveRisk) / 100} strokeLinecap="round" className="transition-all duration-300" />
                    </svg>
                  </div>
                </div>

                {/* 3. Landslide Risk Gauge */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-emerald-400" /> Landslide
                    </span>
                    <span className="text-2xl font-extrabold text-white font-outfit mt-1">{riskProfile.landslideRisk}%</span>
                  </div>
                  <div className="w-16 h-16 relative flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="transparent" />
                      <circle cx="32" cy="32" r="26" stroke="#10b981" strokeWidth="6" fill="transparent" strokeDasharray={163} strokeDashoffset={163 - (163 * riskProfile.landslideRisk) / 100} strokeLinecap="round" className="transition-all duration-300" />
                    </svg>
                  </div>
                </div>

                {/* 4. Drought Risk Gauge */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-purple-400" /> Drought Risk
                    </span>
                    <span className="text-2xl font-extrabold text-white font-outfit mt-1">{riskProfile.droughtRisk}%</span>
                  </div>
                  <div className="w-16 h-16 relative flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.05)" strokeWidth="6" fill="transparent" />
                      <circle cx="32" cy="32" r="26" stroke="#8b5cf6" strokeWidth="6" fill="transparent" strokeDasharray={163} strokeDashoffset={163 - (163 * riskProfile.droughtRisk) / 100} strokeLinecap="round" className="transition-all duration-300" />
                    </svg>
                  </div>
                </div>

              </div>
            </div>

            {/* State Comparative Risk Table */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-4">Inter-State Risk Levels Comparison</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-2.5">State</th>
                      <th className="py-2.5">Flood</th>
                      <th className="py-2.5">Heatwave</th>
                      <th className="py-2.5">Landslide</th>
                      <th className="py-2.5">Drought</th>
                    </tr>
                  </thead>
                  <tbody>
                    {climateHistory.map((state) => {
                      const rec = state.data.find(r => r.month.startsWith(selectedMonth) && r.year === selectedYear) || state.data[0];
                      const prof = generateStateRiskProfile(state.id, state.name, [], rec);

                      const getRiskBadge = (score: number) => {
                        if (score > 70) return <span className="text-red-400 font-bold">HIGH ({score}%)</span>;
                        if (score > 40) return <span className="text-amber-500 font-bold">MED ({score}%)</span>;
                        return <span className="text-emerald-400">LOW ({score}%)</span>;
                      };

                      return (
                        <tr key={state.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-3 font-semibold text-white">{state.name}</td>
                          <td className="py-3">{getRiskBadge(prof.floodRisk)}</td>
                          <td className="py-3">{getRiskBadge(prof.heatwaveRisk)}</td>
                          <td className="py-3">{getRiskBadge(prof.landslideRisk)}</td>
                          <td className="py-3">{getRiskBadge(prof.droughtRisk)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column: Warnings Panel (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            
            {/* Active alerts log panel */}
            <div className="glass-panel p-5 rounded-3xl">
              <h2 className="font-outfit text-sm font-bold text-white mb-4 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500 animate-pulse" /> Active Alert Stream
              </h2>

              <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto pr-1">
                {activeAlerts.map((alert) => {
                  const colors = {
                    danger: "border-red-500/30 bg-red-500/10 text-red-400 icon-red",
                    warning: "border-amber-500/30 bg-amber-500/10 text-amber-400 icon-amber",
                    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 icon-emerald",
                    info: "border-blue-500/30 bg-blue-500/10 text-blue-400 icon-blue",
                  }[alert.type] || "border-white/10 bg-white/5 text-slate-300";

                  const Icon = {
                    danger: AlertTriangle,
                    warning: Info,
                    success: CheckCircle,
                    info: Info,
                  }[alert.type] || Info;

                  return (
                    <div 
                      key={alert.id} 
                      className={`p-4 rounded-2xl border flex items-start gap-3 transition-all ${colors}`}
                    >
                      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                      <div className="flex-grow space-y-1">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] uppercase font-bold tracking-widest leading-none">
                            {alert.category}
                          </span>
                          <span className="text-[8px] font-semibold opacity-60">
                            {alert.time}
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-xs tracking-tight">
                          {alert.title}
                        </h4>
                        <p className="text-[10px] text-slate-300 leading-relaxed font-normal">
                          {alert.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick action guidelines card */}
            <div className="glass-panel p-5 rounded-3xl">
              <h3 className="font-outfit text-xs font-bold uppercase tracking-widest text-slate-400">Adaptation Directives</h3>
              <ul className="mt-3 text-[10px] text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
                <li><strong className="text-white">Excessive Heat</strong>: Activate municipal water misters, deploy green roofs, schedule labor cycles outside peak temperatures.</li>
                <li><strong className="text-white">Extreme Rainfall</strong>: Open barrage channels, send landslide alerts to high-slope zones, implement drainage barriers.</li>
                <li><strong className="text-white">Water Stress</strong>: Implement strict crop cycles, enforce micro-drip irrigation, initiate groundwater recharge wells.</li>
              </ul>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
