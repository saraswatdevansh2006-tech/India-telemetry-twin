"use client";

import React from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ClimateMonthRecord } from "@/data/climate-data";

interface ClimateChartsProps {
  historyData: ClimateMonthRecord[];
  currentIndex: number;
}

export default function ClimateCharts({ historyData, currentIndex }: ClimateChartsProps) {
  // Extract a trailing 12-month window for visualization based on the timeline position
  const startIndex = Math.max(0, currentIndex - 11);
  const chartData = historyData.slice(startIndex, currentIndex + 1);

  // Custom tooltips with glassmorphism styling
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0d1230]/95 border border-white/10 backdrop-blur-md rounded-xl p-3 shadow-2xl text-xs">
          <p className="font-bold text-white mb-1.5">{label}</p>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {payload.map((item: any, i: number) => {
            const rawPayload = item.payload as { unit?: string } | undefined;
            const unit = rawPayload?.unit || "";
            return (
              <div key={i} className="flex items-center gap-2 mt-0.5" style={{ color: item.color }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-400 font-medium">{item.name}:</span>
                <span className="font-bold text-white">
                  {Number(item.value).toFixed(1)} {unit}
                </span>
              </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
      {/* 1. TEMPERATURE PROFILE */}
      <div className="glass-panel rounded-2xl p-5 h-80 flex flex-col justify-between">
        <div>
          <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
            Temperature Profile (12-Month Window)
          </h3>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
            Mean vs Min/Max Limits
          </p>
        </div>

        <div className="flex-grow w-full h-[200px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis 
                dataKey="month" 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
                unit="°"
              />
              <Tooltip content={CustomTooltip} />
              <Area
                name="Max Temp"
                type="monotone"
                dataKey="tempMax"
                stroke="#ef4444"
                strokeWidth={1}
                fill="none"
                dot={false}
              />
              <Area
                name="Mean Temp"
                type="monotone"
                dataKey="temperature"
                stroke="#f59e0b"
                strokeWidth={2}
                fill="url(#tempGrad)"
                unit="°C"
                dot={{ r: 3, strokeWidth: 1 }}
              />
              <Area
                name="Min Temp"
                type="monotone"
                dataKey="tempMin"
                stroke="#3b82f6"
                strokeWidth={1}
                fill="none"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. RAINFALL VOLUMES */}
      <div className="glass-panel rounded-2xl p-5 h-80 flex flex-col justify-between">
        <div>
          <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
            Rainfall Distribution (12-Month Window)
          </h3>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
            Monthly precipitation levels
          </p>
        </div>

        <div className="flex-grow w-full h-[200px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis 
                dataKey="month" 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
                unit=" mm"
              />
              <Tooltip content={CustomTooltip} />
              <Bar 
                name="Rainfall" 
                dataKey="rainfall" 
                fill="#3b82f6" 
                radius={[4, 4, 0, 0]} 
                unit=" mm"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. AIR QUALITY & SOIL MOISTURE */}
      <div className="glass-panel rounded-2xl p-5 h-80 flex flex-col justify-between">
        <div>
          <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
            AQI & Soil Moisture Trends
          </h3>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
            Environmental health indicators
          </p>
        </div>

        <div className="flex-grow w-full h-[200px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis 
                dataKey="month" 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
              />
              <Tooltip content={CustomTooltip} />
              <Line
                name="AQI Index"
                type="monotone"
                dataKey="aqi"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                name="Soil Moisture"
                type="monotone"
                dataKey="soilMoisture"
                stroke="#10b981"
                strokeWidth={2}
                unit="%"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. RIVER DISCHARGE LEVEL */}
      <div className="glass-panel rounded-2xl p-5 h-80 flex flex-col justify-between">
        <div>
          <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
            Hydrological Stream Level
          </h3>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
            Average water levels in meters
          </p>
        </div>

        <div className="flex-grow w-full h-[200px] mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="riverGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis 
                dataKey="month" 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9} 
                tickLine={false} 
                axisLine={false} 
                unit="m"
              />
              <Tooltip content={CustomTooltip} />
              <Area
                name="River Level"
                type="monotone"
                dataKey="riverLevel"
                stroke="#06b6d4"
                strokeWidth={2}
                fill="url(#riverGrad)"
                unit="m"
                dot={{ r: 3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
