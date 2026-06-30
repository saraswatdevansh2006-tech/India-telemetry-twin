"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Sliders, 
  ShieldAlert, 
  Sprout, 
  Droplet, 
  Home,
  Activity
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Climate Hub", icon: LayoutDashboard },
  { href: "/simulator", label: "Scenario Lab", icon: Sliders },
  { href: "/warnings", label: "Risk Warnings", icon: ShieldAlert },
  { href: "/agriculture", label: "Agri-Advisor", icon: Sprout },
  { href: "/water", label: "Water Hydrology", icon: Droplet },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-[#0d1230] border-r border-white/5 flex flex-col justify-between h-screen sticky top-0 shrink-0 z-20">
      {/* Brand Header */}
      <div className="p-6">
        <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-400/20">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-outfit text-base font-bold tracking-tight text-white">
              ClimateTwin <span className="text-blue-400">AI</span>
            </span>
            <div className="text-[8px] uppercase tracking-widest text-slate-400 font-bold leading-none mt-0.5">
              Digital Twin Console
            </div>
          </div>
        </Link>
      </div>

      {/* Main Navigation Links */}
      <nav className="flex-grow px-4 py-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                isActive 
                  ? "bg-blue-600/10 border border-blue-500/30 text-blue-400 shadow-inner" 
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-blue-400" : "text-slate-400 group-hover:text-white"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer Link back home */}
      <div className="p-4 border-t border-white/5">
        <Link
          href="/"
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <Home className="w-4 h-4" />
          <span>Exit Console</span>
        </Link>
      </div>
    </aside>
  );
}
