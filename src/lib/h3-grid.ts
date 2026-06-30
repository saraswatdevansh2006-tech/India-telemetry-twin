import { latLngToCell, cellToBoundary } from 'h3-js';
import type { H3CellState, StateClimateData, ClimateMonthRecord } from '@/types/climate';
import geojsonBoundariesRaw from '@/data/sources/geojson-boundaries.json';
import climateHistoryRaw from '@/data/sources/climate-history.json';

const geojsonBoundaries = geojsonBoundariesRaw as GeoJSON.FeatureCollection;
const climateHistory = climateHistoryRaw as StateClimateData[];

let cachedGrid: H3CellState[] | null = null;

export function getH3Grid(): H3CellState[] {
  if (cachedGrid) return cachedGrid;
  cachedGrid = generateH3Grid();
  return cachedGrid;
}

export function generateH3Grid(resolution: number = 5): H3CellState[] {
  const cells: H3CellState[] = [];
  const bounds = { minLat: 24.5, maxLat: 32.5, minLng: 74.0, maxLng: 88.0 };
  const step = 0.3;

  const stateBaselines: Record<string, ClimateMonthRecord> = {};
  
  climateHistory.forEach(s => {
    stateBaselines[s.id] = s.data[0];
  });

  const elevations: Record<string, [number, number]> = {
    uttarakhand: [1500, 3500],
    delhi: [220, 220],
    uttarPradesh: [100, 200],
    bihar: [50, 100],
    haryana: [250, 250],
    punjab: [300, 300]
  };

  const forestCovers: Record<string, number> = {
    uttarakhand: 0.45, bihar: 0.07, delhi: 0.05, uttarPradesh: 0.06, haryana: 0.04, punjab: 0.05
  };

  const urbanFractions: Record<string, number> = {
    delhi: 0.85, haryana: 0.25, punjab: 0.20, uttarPradesh: 0.15, bihar: 0.08, uttarakhand: 0.05
  };

  let cellIndex = 0;
  const uniqueCells = new Set<string>();

  for (let lat = bounds.minLat; lat <= bounds.maxLat; lat += step) {
    for (let lng = bounds.minLng; lng <= bounds.maxLng; lng += step) {
      const h3Index = latLngToCell(lat, lng, resolution);
      if (uniqueCells.has(h3Index)) continue;
      
      const assignedState = assignState(lat, lng);
      if (!assignedState) continue;

      uniqueCells.add(h3Index);

      const baseline = stateBaselines[assignedState];
      if (!baseline) continue;

      const seed = cellIndex * 137 + Math.round(lat * 100) * 97 + Math.round(lng * 100);
      const rng = seededRandom(seed);
      const noise = () => 0.95 + rng() * 0.1;

      const elevRange = elevations[assignedState] || [100, 300];
      const elevNorm = (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat);
      const elevation = elevRange[0] + (elevRange[1] - elevRange[0]) * elevNorm * (0.8 + rng() * 0.4);

      const forestCover = forestCovers[assignedState] || 0.1;
      const urbanFraction = urbanFractions[assignedState] || 0.1;

      const cell: H3CellState = {
        h3Index,
        lat,
        lng,
        stateId: assignedState,
        temperature: baseline.temperature * noise(),
        tempMax: baseline.tempMax * noise(),
        tempMin: baseline.tempMin * noise(),
        rainfall: baseline.rainfall * noise(),
        humidity: baseline.humidity * noise(),
        windSpeed: baseline.windSpeed * noise(),
        riverLevel: baseline.riverLevel * noise(),
        soilMoisture: baseline.soilMoisture * noise(),
        aqi: baseline.aqi * noise(),
        ndvi: baseline.ndvi * noise(),
        lstAnomaly: (baseline.temperature - 25) * 0.2 * noise(),
        elevation,
        forestCover,
        urbanFraction,
        floodRisk: 0,
        droughtRisk: 0,
        heatwaveRisk: 0,
        landslideRisk: 0
      };

      cells.push(cell);
      cellIndex++;
    }
  }

  return cells;
}

function assignState(lat: number, lng: number): string | null {
  for (const feature of geojsonBoundaries.features) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const geom = feature.geometry as any;
    const coords = geom.coordinates[0] as number[][];
    if (pointInPolygon(lat, lng, coords)) {
      return (feature.properties?.id as string) || null;
    }
  }
  return null;
}

function pointInPolygon(lat: number, lng: number, polygon: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][1];
    const yi = polygon[i][0];
    const xj = polygon[j][1];
    const yj = polygon[j][0];
    const intersect = ((yi > lng) !== (yj > lng)) && (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getCellBoundary(h3Index: string): [number, number][] {
  const boundary = cellToBoundary(h3Index);
  return boundary.map(p => [p[0], p[1]] as [number, number]);
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
