import climateHistoryRaw from './sources/climate-history.json';
import cropsSpecificationsRaw from './sources/crops-specifications.json';
import geojsonBoundariesRaw from './sources/geojson-boundaries.json';
import mapCentersRaw from './sources/map-centers.json';
import scenarioPresetsRaw from './sources/scenario-presets.json';
import waterResourcesRaw from './sources/water-resources.json';

import type {
  StateClimateData,
  ClimateMonthRecord,
  CropSpecification,
  StateWaterResource,
  ScenarioPreset,
  ScenarioPresetsMap,
  MapCoordinate,
  MapCentersMap,
} from '@/types/climate';

// Re-export types for convenience
export type {
  StateClimateData,
  ClimateMonthRecord,
  CropSpecification,
  StateWaterResource,
  ScenarioPreset,
  ScenarioPresetsMap,
  MapCoordinate,
  MapCentersMap,
};

// --- Typed Exports ---
export const climateHistory: StateClimateData[] = climateHistoryRaw as StateClimateData[];
export const cropsSpecifications: CropSpecification[] = cropsSpecificationsRaw as unknown as CropSpecification[];
export const geojsonBoundaries = geojsonBoundariesRaw;
export const mapCenters: MapCentersMap = mapCentersRaw as MapCentersMap;
export const scenarioPresets: ScenarioPresetsMap = scenarioPresetsRaw as unknown as ScenarioPresetsMap;
export const waterResources: Record<string, StateWaterResource> = waterResourcesRaw as unknown as Record<string, StateWaterResource>;

// --- State Name Lookup ---
const STATE_NAMES: Record<string, string> = {
  uttarakhand: 'Uttarakhand',
  delhi: 'Delhi NCR',
  uttarPradesh: 'Uttar Pradesh',
  bihar: 'Bihar',
  haryana: 'Haryana',
  punjab: 'Punjab',
};

export function getStateName(stateId: string): string {
  return STATE_NAMES[stateId] || stateId;
}

export function getStateIds(): string[] {
  return climateHistory.map(s => s.id);
}

// --- Helper Utilities ---
export function getStateById(id: string): StateClimateData | undefined {
  return climateHistory.find(state => state.id.toLowerCase() === id.toLowerCase());
}

export function getStateWaterResources(stateId: string): StateWaterResource | undefined {
  const normalizedId = stateId === 'delhi' ? 'delhi' : stateId === 'uttarPradesh' ? 'uttarPradesh' : stateId.toLowerCase();
  
  // Find key in case of mismatch
  const key = Object.keys(waterResources).find(k => k.toLowerCase() === normalizedId.toLowerCase());
  return key ? waterResources[key] : undefined;
}

export function getCropById(id: string): CropSpecification | undefined {
  return cropsSpecifications.find(crop => crop.id === id);
}

export function getMapCenter(stateId: string): MapCoordinate {
  const normalizedId = stateId === 'delhi' ? 'delhi' : stateId === 'uttarPradesh' ? 'uttarPradesh' : stateId.toLowerCase();
  const key = Object.keys(mapCenters).find(k => k.toLowerCase() === normalizedId.toLowerCase());
  return key ? mapCenters[key] : { lat: 28.6139, lng: 77.2090, zoom: 6 }; // Default center of India
}

/**
 * Get a specific month record for a state
 */
export function getStateMonthRecord(
  stateId: string,
  month: string,
  year: number
): ClimateMonthRecord | undefined {
  const state = getStateById(stateId);
  if (!state) return undefined;
  return state.data.find(r => r.month.startsWith(month) && r.year === year);
}

/**
 * Get the latest 12-month records for a state
 */
export function getRecentRecords(stateId: string, count: number = 12): ClimateMonthRecord[] {
  const state = getStateById(stateId);
  if (!state) return [];
  return state.data.slice(-count);
}

/**
 * Get all available years in the dataset
 */
export function getAvailableYears(): number[] {
  const years = new Set<number>();
  climateHistory[0]?.data.forEach(r => years.add(r.year));
  return Array.from(years).sort();
}

/**
 * Get the month labels for display
 */
export function getMonthLabels(): string[] {
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
}
