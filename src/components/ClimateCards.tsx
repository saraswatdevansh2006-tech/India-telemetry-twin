"use client";

import React from "react";
import { 
  Thermometer, 
  CloudRain, 
  Droplets, 
  Wind, 
  Waves, 
  Layers, 
  Flame, 
  Leaf 
} from "lucide-react";
import { ClimateMonthRecord } from "@/data/climate-data";

interface ClimateCardsProps {
  currentRecord: ClimateMonthRecord;
  previousRecord?: ClimateMonthRecord;
  historyData: ClimateMonthRecord[];
}

interface MetricConfig {
  key: keyof ClimateMonthRecord;
  label: string;
  unit: string;
  icon: React.ElementType;
  color: string;
  borderColor: string;
  bgColor: string;
  decimals: number;
}

const METRICS_CONFIG: MetricConfig[] = [
  {
    key: "temperature",
    label: "Mean Temperature",
    unit: "°C",
    icon: Thermometer,
    color: "text-amber-400",
    borderColor: "group-hover:border-amber-500/30",
    bgColor: "bg-amber-500/10",
    decimals: 1
  },
  {
    key: "rainfall",
    label: "Rainfall Volume",
    unit: "mm",
    icon: CloudRain,
    color: "text-blue-400",
    borderColor: "group-hover:border-blue-500/30",
    bgColor: "bg-blue-500/10",
    decimals: 1
  },
  {
    key: "humidity",
    label: "Relative Humidity",
    unit: "%",
    icon: Droplets,
    color: "text-sky-400",
    borderColor: "group-hover:border-sky-500/30",
    bgColor: "bg-sky-500/10",
    decimals: 0
  },
  {
    key: "windSpeed",
    label: "Wind Speed",
    unit: "km/h",
    icon: Wind,
    color: "text-teal-400",
    borderColor: "group-hover:border-teal-500/30",
    bgColor: "bg-teal-500/10",
    decimals: 1
  },
  {
    key: "riverLevel",
    label: "River Level Gauges",
    unit: "m",
    icon: Waves,
    color: "text-cyan-400",
    borderColor: "group-hover:border-cyan-500/30",
    bgColor: "bg-cyan-500/10",
    decimals: 2
  },
  {
    key: "soilMoisture",
    label: "Soil Moisture Depth",
    unit: "%",
    icon: Layers,
    color: "text-emerald-400",
    borderColor: "group-hover:border-emerald-500/30",
    bgColor: "bg-emerald-500/10",
    decimals: 1
  },
  {
    key: "aqi",
    label: "Air Quality Index",
    unit: "AQI",
    icon: Flame,
    color: "text-red-400",
    borderColor: "group-hover:border-red-500/30",
    bgColor: "bg-red-500/10",
    decimals: 0
  },
  {
    key: "ndvi",
    label: "Vegetation Health (NDVI)",
    unit: "",
    icon: Leaf,
    color: "text-lime-400",
    borderColor: "group-hover:border-lime-500/30",
    bgColor: "bg-lime-500/10",
    decimals: 3
  }
];

export default function ClimateCards({ currentRecord, previousRecord, historyData }: ClimateCardsProps) {
  
  // Generate mini SVG sparkline path from the last 12 months (or up to current record)
  const generateSparklinePath = (key: keyof ClimateMonthRecord) => {
    const currentIndex = currentRecord.monthIndex;
    const startIndex = Math.max(0, currentIndex - 11);
    const dataSlice = historyData.slice(startIndex, currentIndex + 1);
    
    if (dataSlice.length < 2) return "";
    
    const values = dataSlice.map(r => Number(r[key]));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    
    const width = 100;
    const height = 30;
    const padding = 2;
    
    const points = dataSlice.map((record, i) => {
      const x = (i / (dataSlice.length - 1)) * (width - padding * 2) + padding;
      const val = Number(record[key]);
      const y = height - ((val - min) / range) * (height - padding * 2) - padding;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    
    return `M ${points.join(" L ")}`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
      {METRICS_CONFIG.map((metric) => {
        const Icon = metric.icon;
        const val = Number(currentRecord[metric.key]);
        const prevVal = previousRecord ? Number(previousRecord[metric.key]) : undefined;
        
        // Calculate difference for trend
        let diff = 0;
        let trend = "stable";
        if (prevVal !== undefined) {
          diff = val - prevVal;
          if (diff > 0.001) trend = "up";
          else if (diff < -0.001) trend = "down";
        }

        const displayVal = val.toFixed(metric.decimals);
        const sparklinePath = generateSparklinePath(metric.key);

        return (
          <div 
            key={metric.key} 
            className={`group glass-panel rounded-2xl p-4 flex flex-col justify-between h-36 ${metric.borderColor}`}
          >
            {/* Header & Icon */}
            <div className="flex items-start justify-between">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 leading-tight truncate max-w-[80%]">
                {metric.label}
              </span>
              <div className={`w-8 h-8 rounded-lg ${metric.bgColor} flex items-center justify-center ${metric.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            {/* Value & Trend */}
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-2xl font-extrabold font-outfit text-white tracking-tight">
                {displayVal}
              </span>
              {metric.unit && (
                <span className="text-xs font-semibold text-slate-400">
                  {metric.unit}
                </span>
              )}

              {prevVal !== undefined && diff !== 0 && (
                <span className={`text-[10px] font-bold ml-auto flex items-center ${trend === "up" ? "text-emerald-400" : "text-rose-400"}`}>
                  {trend === "up" ? "▲" : "▼"} {Math.abs(diff).toFixed(metric.key === "ndvi" ? 3 : 1)}
                </span>
              )}
            </div>

            {/* Sparkline Visualisation */}
            <div className="w-full h-8 mt-2 flex items-center justify-between">
              <svg className="w-2/3 h-full overflow-visible" viewBox="0 0 100 30">
                <path
                  d={sparklinePath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className={metric.color}
                />
              </svg>
              <div className="text-[8px] font-bold text-slate-500 uppercase tracking-widest leading-none text-right">
                12-M Spark
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
