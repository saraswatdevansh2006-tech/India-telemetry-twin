"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldAlert, Activity, ArrowRight, BarChart3, Database } from "lucide-react";

// Dynamically import the 3D globe to avoid SSR compilation errors from Three.js
const Globe3D = dynamic(() => import("@/components/Globe3D"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center w-[500px] h-[500px]">
      <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
      <p className="text-slate-400 font-medium text-sm tracking-widest animate-pulse">
        CALIBRATING DIGITAL TWIN GLOBE...
      </p>
    </div>
  ),
});

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#0a0e27] overflow-hidden flex flex-col justify-between">
      {/* Cinematic Top Nav */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-400/20">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-outfit text-xl font-bold tracking-tight text-white">
              ClimateTwin <span className="text-blue-400">AI</span>
            </span>
            <div className="text-[9px] uppercase tracking-widest text-slate-400 font-bold leading-none mt-0.5">
              North India Digital Twin
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-xs uppercase font-semibold text-slate-400 hover:text-white transition-colors tracking-wider"
          >
            Dashboard
          </Link>
          <span className="w-1 h-1 rounded-full bg-slate-600" />
          <Link
            href="/simulator"
            className="text-xs uppercase font-semibold text-slate-400 hover:text-white transition-colors tracking-wider"
          >
            Simulator
          </Link>
        </div>
      </header>

      {/* Hero Section / Content Grid */}
      <main className="w-full max-w-7xl mx-auto px-6 py-6 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center z-10 flex-grow">
        
        {/* Left Side: Copy and Controls */}
        <div className="lg:col-span-6 flex flex-col justify-center text-left space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400 mb-4 tracking-wider uppercase">
              <ShieldAlert className="w-3.5 h-3.5" /> North Indian Risk Twin
            </div>
            
            <h1 className="font-outfit text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              India&apos;s Intelligent <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 glow-text-blue">
                Climate Digital Twin
              </span>
            </h1>
            
            <p className="mt-4 text-slate-300 text-base sm:text-lg max-w-xl font-normal leading-relaxed">
              Analyze historical climate layers, simulate future risk metrics (2020–2030), and predict water levels, crop yields, and warning risks across the North Indian agricultural belt.
            </p>
          </motion.div>

          {/* Core Stats Counter */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="grid grid-cols-2 gap-4 max-w-lg mt-2"
          >
            <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white font-outfit">6</div>
                <div className="text-xs text-slate-400">States Tracked</div>
              </div>
            </div>
            <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-white font-outfit">130+</div>
                <div className="text-xs text-slate-400">Monthly Records</div>
              </div>
            </div>
          </motion.div>

          {/* Action CTA Button */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="pt-4"
          >
            <Link
              href="/dashboard"
              className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-2xl shadow-lg shadow-blue-500/20 border border-blue-400/30 overflow-hidden transition-all duration-300 transform active:scale-95"
            >
              {/* Shimmer Effect */}
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />
              
              <span>Launch ClimateTwin Console</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* Right Side: Dynamic Globe View */}
        <div className="lg:col-span-6 flex items-center justify-center min-h-[400px] lg:min-h-[500px]">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="w-full flex justify-center"
          >
            <Globe3D />
          </motion.div>
        </div>
      </main>

      {/* Footer / Info tickers */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4 z-10">
        <div>
          © {new Date().getFullYear()} ClimateTwin AI. Powered by Advanced Earth Observation Datasets.
        </div>
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Sensor Telemetry Online
          </span>
          <span>•</span>
          <span>Uttarakhand, Delhi, UP, Bihar, Haryana, Punjab</span>
        </div>
      </footer>
    </div>
  );
}
