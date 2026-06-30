"use client";

import React, { useRef, useEffect } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import L from "leaflet";
import { geojsonBoundaries } from "@/data/climate-data";

// Custom type for Leaflet layers
interface MapFeatureProperties {
  id: string;
  name: string;
  isTarget?: boolean;
}

interface IndiaMapProps {
  selectedState: string;
  onSelectState: (stateId: string) => void;
}

// Color scale for states based on baseline risk levels
const STATE_COLORS: Record<string, string> = {
  uttarakhand: "#10b981", // Emerald (High Forest Cover, lower temp but landslide risk)
  delhi: "#ef4444",      // Crimson (Critical AQI / Urban heat island)
  uttarPradesh: "#f59e0b", // Amber (Mixed floods & droughts)
  bihar: "#f97316",      // Orange (Extreme monsoon flooding)
  haryana: "#a855f7",    // Purple (Critical water depletion)
  punjab: "#ec4899",     // Pink (Stubble burning / groundwater crisis)
};

export default function IndiaMap({ selectedState, onSelectState }: IndiaMapProps) {
  const geoJsonRef = useRef<L.GeoJSON>(null);
  
  // Center of North India
  const centerLat = 28.5;
  const centerLng = 79.5;
  const zoom = 5.5;

  // React to selecting state from parent by updating map selection styles
  useEffect(() => {
    if (!geoJsonRef.current) return;
    
    geoJsonRef.current.eachLayer((layer: L.Layer) => {
      const pathLayer = layer as L.Path & { feature?: { properties: MapFeatureProperties } };
      if (pathLayer.feature) {
        const featureProps = pathLayer.feature.properties;
        const isCurrentSelected = featureProps.id === selectedState;
        
        pathLayer.setStyle({
          weight: isCurrentSelected ? 3 : 1,
          color: isCurrentSelected ? "#3b82f6" : "rgba(255, 255, 255, 0.2)",
          fillColor: STATE_COLORS[featureProps.id] || "#334155",
          fillOpacity: isCurrentSelected ? 0.65 : 0.45,
        });
      }
    });
  }, [selectedState]);

  // Leaflet GeoJSON layer styling and mouse events
  const onEachFeature = (feature: { properties: MapFeatureProperties }, layer: L.Layer) => {
    const props = feature.properties;
    const isSelected = props.id === selectedState;
    const pathLayer = layer as L.Path;

    pathLayer.setStyle({
      fillColor: STATE_COLORS[props.id] || "#334155",
      fillOpacity: isSelected ? 0.65 : 0.45,
      color: isSelected ? "#3b82f6" : "rgba(255, 255, 255, 0.2)",
      weight: isSelected ? 3 : 1,
    });

    pathLayer.on({
      mouseover: (e: L.LeafletEvent) => {
        const target = e.target as L.Path;
        target.setStyle({
          fillOpacity: 0.8,
          color: "#60a5fa",
          weight: 2,
        });
        target.bindTooltip(
          `<div class="font-outfit text-xs font-bold text-white">${props.name}</div>
           <div class="text-[10px] text-slate-300">Click to load twin datasets</div>`,
          { direction: "top", sticky: true, opacity: 0.95 }
        ).openTooltip();
      },
      mouseout: (e: L.LeafletEvent) => {
        const target = e.target as L.Path;
        const currentSelected = props.id === selectedState;
        
        target.setStyle({
          fillOpacity: currentSelected ? 0.65 : 0.45,
          color: currentSelected ? "#3b82f6" : "rgba(255, 255, 255, 0.2)",
          weight: currentSelected ? 3 : 1,
        });
      },
      click: () => {
        onSelectState(props.id);
      },
    });
  };

  return (
    <div className="relative w-full h-[450px] rounded-2xl overflow-hidden shadow-2xl border border-white/5 bg-[#0a0e27]">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={zoom}
        style={{ width: "100%", height: "100%" }}
        zoomControl={true}
        scrollWheelZoom={true}
        doubleClickZoom={true}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <GeoJSON
          ref={geoJsonRef}
          data={geojsonBoundaries as unknown as GeoJSON.GeoJsonObject}
          onEachFeature={onEachFeature as unknown as (feature: import("geojson").Feature<import("geojson").Geometry, MapFeatureProperties>, layer: L.Layer) => void}
        />
      </MapContainer>

      {/* Floating Map Legend */}
      <div className="absolute bottom-4 right-4 z-[1000] bg-[#0d1230]/90 backdrop-blur-md border border-white/10 rounded-xl p-3 text-[10px] flex flex-col gap-1.5 shadow-lg select-none">
        <span className="font-bold text-slate-300 uppercase tracking-widest text-[9px] mb-1">Risk Profile Layer</span>
        {Object.entries(STATE_COLORS).map(([id, color]) => {
          const name = id === "delhi" ? "Delhi NCR" : id === "uttarPradesh" ? "Uttar Pradesh" : id.charAt(0).toUpperCase() + id.slice(1);
          return (
            <div key={id} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: color }} />
              <span className="text-slate-300 font-semibold">{name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
