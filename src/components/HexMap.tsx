"use client";

import React, { useMemo, useCallback, useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Polygon,
  Tooltip,
  Marker,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import type { LatLngExpression } from "leaflet";
import type { H3CellState, HexMetric } from "@/types/climate";
import { METRIC_CONFIGS } from "@/types/climate";
import WeatherOverlay from "./WeatherOverlay";

const STATE_NAMES: Record<string, string> = {
  uttarakhand: "Uttarakhand",
  delhi: "Delhi NCR",
  uttarPradesh: "Uttar Pradesh",
  bihar: "Bihar",
  haryana: "Haryana",
  punjab: "Punjab"
};

// ============================================================================
// PROPS
// ============================================================================

interface HexMapProps {
  /** Array of H3 cell states to render */
  cells: H3CellState[];
  /** Which metric to color the hexagons by */
  metric: HexMetric;
  /** Currently selected state ID (for highlighting) */
  selectedState?: string;
  /** Callback when a hex cell is clicked */
  onCellClick?: (cell: H3CellState) => void;
  /** Callback when a state boundary is clicked */
  onStateClick?: (stateId: string) => void;
  /** GeoJSON boundaries for state outlines */
  geojsonData?: GeoJSON.FeatureCollection;
  /** Map height in CSS */
  height?: string;
  /** Show state boundary outlines */
  showBoundaries?: boolean;
}

// ============================================================================
// COLOR INTERPOLATION
// ============================================================================

/** Parse hex color to RGB */
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [128, 128, 128];
  return [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16),
  ];
}

/** Convert RGB to hex string */
function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => {
        const hex = Math.round(Math.max(0, Math.min(255, v))).toString(16);
        return hex.length === 1 ? "0" + hex : hex;
      })
      .join("")
  );
}

/** Interpolate between color stops based on a normalized value (0-1) */
function interpolateColor(value: number, colors: string[]): string {
  if (colors.length === 0) return "#808080";
  if (colors.length === 1) return colors[0];

  const t = Math.max(0, Math.min(1, value));
  const segmentCount = colors.length - 1;
  const segment = Math.min(Math.floor(t * segmentCount), segmentCount - 1);
  const segmentT = (t * segmentCount - segment);

  const [r1, g1, b1] = hexToRgb(colors[segment]);
  const [r2, g2, b2] = hexToRgb(colors[segment + 1]);

  return rgbToHex(
    r1 + (r2 - r1) * segmentT,
    g1 + (g2 - g1) * segmentT,
    b1 + (b2 - b1) * segmentT
  );
}

/** Get the color for a cell based on the selected metric */
function getCellColor(cell: H3CellState, metric: HexMetric): string {
  const config = METRIC_CONFIGS[metric];
  if (!config) return "#808080";

  const rawValue = cell[metric as keyof H3CellState] as number;
  const normalized = (rawValue - config.min) / (config.max - config.min);
  return interpolateColor(normalized, config.colors);
}

/** Get cell value for display */
function getCellValue(cell: H3CellState, metric: HexMetric): string {
  const rawValue = cell[metric as keyof H3CellState] as number;

  if (metric === "ndvi" || metric === "forestCover" || metric === "urbanFraction") {
    return rawValue.toFixed(2);
  }
  if (metric === "temperature" || metric === "rainfall") {
    return rawValue.toFixed(1);
  }
  return Math.round(rawValue).toString();
}

// ============================================================================
// MAP VIEW CONTROLLER
// ============================================================================

interface MapViewControllerProps {
  center: LatLngExpression;
  zoom: number;
}

function MapViewController({ center, zoom }: MapViewControllerProps) {
  const map = useMap();
  React.useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 });
  }, [map, center, zoom]);
  return null;
}

// ============================================================================
// HEX CELL COMPONENT
// ============================================================================

interface HexCellProps {
  cell: H3CellState;
  metric: HexMetric;
  isSelectedState: boolean;
  onClick?: (cell: H3CellState) => void;
}

/** Generate approximate hexagonal boundary from H3 cell centroid */
function generateHexBoundary(lat: number, lng: number, sizeDeg: number = 0.12): LatLngExpression[] {
  const angles = [0, 60, 120, 180, 240, 300];
  return angles.map((angle) => {
    const rad = (angle * Math.PI) / 180;
    return [
      lat + sizeDeg * Math.cos(rad),
      lng + sizeDeg * Math.sin(rad) / Math.cos((lat * Math.PI) / 180),
    ] as LatLngExpression;
  });
}

const HexCell = React.memo(function HexCell({
  cell,
  metric,
  isSelectedState,
  onClick,
}: HexCellProps) {
  const color = getCellColor(cell, metric);
  const value = getCellValue(cell, metric);
  const config = METRIC_CONFIGS[metric];

  const boundary = useMemo(
    () => generateHexBoundary(cell.lat, cell.lng),
    [cell.lat, cell.lng]
  );

  const handleClick = useCallback(() => {
    onClick?.(cell);
  }, [onClick, cell]);

  return (
    <Polygon
      positions={boundary}
      pathOptions={{
        fillColor: color,
        fillOpacity: isSelectedState ? 0.75 : 0.55,
        weight: isSelectedState ? 1.5 : 0.5,
        color: isSelectedState ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.15)",
        opacity: 1,
      }}
      eventHandlers={{ click: handleClick }}
    >
      <Tooltip
        direction="top"
        offset={[0, -10]}
        opacity={0.95}
        className="hex-tooltip"
      >
        <div className="text-[10px] font-semibold leading-tight space-y-0.5">
          <div className="text-white font-bold">{STATE_NAMES[cell.stateId] || cell.stateId}</div>
          <div className="text-slate-300">
            {config.label}: <span className="text-white font-bold">{value}{config.unit}</span>
          </div>
          <div className="text-slate-400">
            Lat: {cell.lat.toFixed(3)}, Lng: {cell.lng.toFixed(3)}
          </div>
        </div>
      </Tooltip>
    </Polygon>
  );
});

// ============================================================================
// COLOR LEGEND
// ============================================================================

interface ColorLegendProps {
  metric: HexMetric;
}

function ColorLegend({ metric }: ColorLegendProps) {
  const config = METRIC_CONFIGS[metric];
  if (!config) return null;

  const gradientId = `legend-gradient-${metric}`;

  return (
    <div className="absolute bottom-4 left-4 z-[1000] glass-panel rounded-xl p-3 max-w-[200px]">
      <div className="text-[9px] uppercase tracking-widest font-bold text-slate-400 mb-1.5">
        {config.label}
      </div>
      <div className="h-3 rounded-full overflow-hidden mb-1">
        <svg width="100%" height="12">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              {config.colors.map((color, i) => (
                <stop
                  key={i}
                  offset={`${(i / (config.colors.length - 1)) * 100}%`}
                  stopColor={color}
                />
              ))}
            </linearGradient>
          </defs>
          <rect width="100%" height="12" fill={`url(#${gradientId})`} rx="6" />
        </svg>
      </div>
      <div className="flex justify-between text-[8px] text-slate-400 font-semibold">
        <span>{config.min}{config.unit}</span>
        <span>{config.max}{config.unit}</span>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN HEXMAP COMPONENT
// ============================================================================

export default function HexMap({
  cells,
  metric,
  selectedState,
  onCellClick,
  onStateClick,
  geojsonData,
  height = "450px",
  showBoundaries = true,
}: HexMapProps) {
  const center: LatLngExpression = [28.5, 79.5];
  const zoom = 5.5;

  const [clickedCell, setClickedCell] = useState<H3CellState | null>(null);

  // Clear clicked cell when metric changes to prevent stuck tooltips/pins
  useEffect(() => {
    setClickedCell(null);
  }, [metric]);

  const handleCellClickInternal = useCallback((cell: H3CellState) => {
    setClickedCell(cell);
    onCellClick?.(cell);
  }, [onCellClick]);

  // Filter cells for performance (only render visible ones)
  const visibleCells = useMemo(() => {
    if (!cells || cells.length === 0) return [];
    // Limit to reasonable count for performance
    return cells.slice(0, 600);
  }, [cells]);

  // State boundary style
  const boundaryStyle = useCallback(
    (feature: GeoJSON.Feature | undefined) => {
      const featureId = feature?.properties?.id as string | undefined;
      const isSelected = featureId === selectedState;
      return {
        fillColor: "transparent",
        fillOpacity: 0,
        weight: isSelected ? 3 : 1.5,
        color: isSelected ? "#3b82f6" : "rgba(255,255,255,0.25)",
        opacity: 1,
        dashArray: isSelected ? "" : "4 4",
      };
    },
    [selectedState]
  );

  // Handle state boundary click
  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature, layer: L.Layer) => {
      const stateId = feature.properties?.id as string;
      const stateName = feature.properties?.name as string;

      layer.on("click", () => {
        onStateClick?.(stateId);
      });

      layer.bindTooltip(
        `<div class="text-xs font-bold text-white">${stateName}</div>`,
        {
          direction: "center",
          className: "state-label-tooltip",
          permanent: false,
          opacity: 0.9,
        }
      );
    },
    [onStateClick]
  );

  return (
    <div className="relative rounded-2xl overflow-hidden border border-white/10" style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        minZoom={4.5}
        maxBounds={[
          [6.0, 68.0],
          [38.0, 98.0]
        ]}
        maxBoundsViscosity={1.0}
        className="w-full h-full"
        zoomControl={false}
        attributionControl={false}
        style={{ background: "#0d1230" }}
      >
        {/* Dark mode tile layer */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={18}
          bounds={[
            [6.0, 68.0],
            [38.0, 98.0]
          ]}
        />

        {/* H3 hexagonal cells */}
        {visibleCells.map((cell) => (
          <HexCell
            key={cell.h3Index}
            cell={cell}
            metric={metric}
            isSelectedState={cell.stateId === selectedState}
            onClick={handleCellClickInternal}
          />
        ))}

        {/* State boundaries overlay */}
        {showBoundaries && geojsonData && (
          <GeoJSON
            data={geojsonData}
            style={boundaryStyle}
            onEachFeature={onEachFeature}
          />
        )}

        {/* Glowing Pin for Clicked Cell */}
        {clickedCell && (
          <Marker
            position={[clickedCell.lat, clickedCell.lng]}
            eventHandlers={{
              add: (e) => {
                const el = e.target.getElement();
                if (el) {
                  el.style.background = "transparent";
                  el.style.border = "none";
                  el.style.boxShadow = "none";
                }
              }
            }}
            icon={new L.DivIcon({
              className: "custom-glowing-icon",
              html: `<div class="relative flex items-center justify-center -ml-1.5 -mt-1.5">
                       <div class="absolute w-6 h-6 bg-blue-500 rounded-full animate-ping opacity-75"></div>
                       <div class="relative w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow-[0_0_10px_#3b82f6]"></div>
                       <div class="absolute top-4 whitespace-nowrap bg-black/90 px-2 py-1 rounded-md border border-white/20 text-white text-[10px] uppercase font-extrabold tracking-widest mt-2 shadow-xl shadow-black/50 pointer-events-none">
                         ${STATE_NAMES[clickedCell.stateId] || clickedCell.stateId}
                       </div>
                     </div>`,
              iconSize: [12, 12],
              iconAnchor: [6, 6],
            })}
          />
        )}

        {/* Auto-fly to selected state */}
        {selectedState && (
          <MapViewController
            center={center}
            zoom={zoom}
          />
        )}

        {/* Dynamic Weather Visualization Canvas Overlay */}
        <WeatherOverlay cells={cells} metric={metric} />
      </MapContainer>

      {/* Color legend */}
      <ColorLegend metric={metric} />

      {/* Cell count badge */}
      <div className="absolute top-3 right-3 z-[1000] px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm border border-white/10 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
        {visibleCells.length} H3 Cells
      </div>
    </div>
  );
}
