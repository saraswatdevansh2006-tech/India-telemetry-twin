"use client";

import React, { useEffect, useRef, useState } from "react";
import Globe, { GlobeMethods } from "react-globe.gl";

// Coordinates for target states in North India
const STATES_DATA = [
  { id: "delhi", name: "Delhi NCR", lat: 28.6139, lng: 77.209, color: "#3b82f6", size: 0.8 },
  { id: "uttarakhand", name: "Uttarakhand", lat: 30.0668, lng: 79.0193, color: "#10b981", size: 0.6 },
  { id: "uttarPradesh", name: "Uttar Pradesh", lat: 26.8467, lng: 80.9462, color: "#f59e0b", size: 0.6 },
  { id: "bihar", name: "Bihar", lat: 25.0961, lng: 85.3131, color: "#ef4444", size: 0.6 },
  { id: "haryana", name: "Haryana", lat: 29.0588, lng: 76.0856, color: "#8b5cf6", size: 0.6 },
  { id: "punjab", name: "Punjab", lat: 31.1471, lng: 75.3412, color: "#ec4899", size: 0.6 },
];

// Connection arcs from Delhi (center hub) to all other states
const ARCS_DATA = STATES_DATA.filter((s) => s.id !== "delhi").map((state) => ({
  startLat: 28.6139,
  startLng: 77.209,
  endLat: state.lat,
  endLng: state.lng,
  color: ["rgba(59, 130, 246, 0.8)", "rgba(139, 92, 246, 0.8)"],
}));

export default function Globe3D() {
  const globeRef = useRef<GlobeMethods>();
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 });

  // Handle resizing and container matching
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      const size = isMobile ? window.innerWidth - 40 : Math.min(window.innerHeight - 200, 700);
      setDimensions({ width: size, height: size });
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Configure globe positioning, auto-rotation, and focus zoom on North India
  useEffect(() => {
    if (!globeRef.current) return;

    // Enable auto-rotation
    globeRef.current.controls().autoRotate = true;
    globeRef.current.controls().autoRotateSpeed = 0.5;

    // Position camera closer to India after a brief timeout
    setTimeout(() => {
      if (globeRef.current) {
        globeRef.current.pointOfView(
          {
            lat: 28.6,
            lng: 77.2,
            altitude: 1.5, // Closer zoom
          },
          3000 // Transition duration in ms
        );

        // Slow down auto rotation after zoom
        setTimeout(() => {
          if (globeRef.current) {
            globeRef.current.controls().autoRotateSpeed = 0.15;
          }
        }, 3000);
      }
    }, 1500);
  }, []);

  return (
    <div className="relative flex items-center justify-center select-none w-full h-full">
      {/* Subtle background glow behind the globe */}
      <div className="absolute w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      <Globe
        ref={globeRef}
        width={dimensions.width}
        height={dimensions.height}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        showAtmosphere={true}
        atmosphereColor="#3b82f6"
        atmosphereAltitude={0.15}
        
        // Custom markers for states
        pointsData={STATES_DATA}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointRadius="size"
        pointAltitude={0.02}
        pointLabel="name"
        pointsMerge={false}

        // Connection arcs
        arcsData={ARCS_DATA}
        arcStartLat="startLat"
        arcStartLng="startLng"
        arcEndLat="endLat"
        arcEndLng="endLng"
        arcColor="color"
        arcDashLength={0.4}
        arcDashGap={0.15}
        arcDashAnimateTime={2500}
        arcStroke={0.4}
        
        // Disable zooming/panning slightly so it behaves like a cinematic dashboard element
        enablePointerInteraction={true}
      />
    </div>
  );
}
