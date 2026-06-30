"use client";

import React, { useEffect, useState } from "react";
import { Play, Pause, ChevronLeft, ChevronRight, FastForward } from "lucide-react";

interface TimelineSliderProps {
  currentIndex: number;
  maxIndex: number;
  onChangeIndex: (index: number) => void;
  monthsList: { month: string; year: number }[];
}

export default function TimelineSlider({
  currentIndex,
  maxIndex,
  onChangeIndex,
  monthsList,
}: TimelineSliderProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1); // 1 = 1x (1000ms), 2 = 2x (500ms), 4 = 4x (250ms)

  // Timeline Auto-Advance logic
  useEffect(() => {
    if (!isPlaying) return;

    const intervalTime = speed === 1 ? 1000 : speed === 2 ? 500 : 250;
    
    const interval = setInterval(() => {
      if (currentIndex >= maxIndex) {
        setIsPlaying(false);
      } else {
        onChangeIndex(currentIndex + 1);
      }
    }, intervalTime);

    return () => clearInterval(interval);
  }, [isPlaying, currentIndex, maxIndex, speed, onChangeIndex]);

  const togglePlay = () => {
    if (currentIndex >= maxIndex) {
      // Loop back to start if finished
      onChangeIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handlePrev = () => {
    if (currentIndex > 0) onChangeIndex(currentIndex - 1);
  };

  const handleNext = () => {
    if (currentIndex < maxIndex) onChangeIndex(currentIndex + 1);
  };

  const currentLabel = monthsList[currentIndex] 
    ? monthsList[currentIndex].month 
    : `Month ${currentIndex}`;

  return (
    <div className="w-full glass-panel rounded-2xl p-5 flex flex-col md:flex-row items-center gap-6 justify-between select-none">
      
      {/* Playback Controls & Label */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={togglePlay}
          className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all ${
            isPlaying 
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20" 
              : "bg-blue-600 to-indigo-600 hover:bg-blue-500 text-white border-blue-400/20 shadow-md shadow-blue-500/10"
          }`}
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
        </button>

        <div className="flex items-center gap-1 border border-white/5 bg-white/5 rounded-xl p-1">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleNext}
            disabled={currentIndex === maxIndex}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Multiplier */}
        <button
          onClick={() => setSpeed(s => (s === 1 ? 2 : s === 2 ? 4 : 1))}
          className="flex items-center gap-1 px-3 py-2 rounded-xl border border-white/5 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 text-xs font-bold tracking-wider transition-all"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>{speed}x</span>
        </button>
      </div>

      {/* Slider Bar */}
      <div className="flex-grow flex items-center gap-4 w-full">
        <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">2020</span>
        
        <div className="relative flex-grow flex items-center">
          <input
            type="range"
            min="0"
            max={maxIndex}
            value={currentIndex}
            onChange={(e) => {
              onChangeIndex(parseInt(e.target.value));
              setIsPlaying(false); // Pause on manual scrub
            }}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
          />
          {/* Progress bar underlay */}
          <div 
            className="absolute top-1/2 -translate-y-1/2 left-0 h-1.5 bg-blue-500/50 rounded-l-lg pointer-events-none" 
            style={{ width: `${(currentIndex / maxIndex) * 100}%` }}
          />
        </div>
        
        <span className="text-[10px] font-bold text-slate-500 tracking-widest uppercase">2030</span>
      </div>

      {/* Date Indicator display */}
      <div className="shrink-0 text-center md:text-right min-w-[120px]">
        <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest leading-none">Simulation Timeline</div>
        <div className="text-xl font-extrabold text-white font-outfit tracking-tight mt-1 leading-none">
          {currentLabel}
        </div>
      </div>
    </div>
  );
}
