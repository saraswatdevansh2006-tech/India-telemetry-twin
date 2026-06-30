/**
 * ClimateTwin AI — Shared Type Definitions (PRD v3.0)
 *
 * Master type system for the H3 hexagonal grid data assimilation engine.
 * All types are used across the engine, UI components, and data layers.
 */

// ============================================================================
// H3 CELL STATE — Core data unit for each hexagonal cell
// ============================================================================

/** Single H3 hexagonal cell state at a given simulation tick */
export interface H3CellState {
  /** H3 index string at resolution 5 */
  h3Index: string;
  /** Latitude of cell centroid */
  lat: number;
  /** Longitude of cell centroid */
  lng: number;
  /** State ID this cell belongs to */
  stateId: string;
  /** Mean surface temperature (°C) */
  temperature: number;
  /** Maximum temperature (°C) */
  tempMax: number;
  /** Minimum temperature (°C) */
  tempMin: number;
  /** Monthly rainfall (mm) */
  rainfall: number;
  /** Relative humidity (%) */
  humidity: number;
  /** Wind speed (km/h) */
  windSpeed: number;
  /** River gauge level (m) */
  riverLevel: number;
  /** Volumetric soil moisture (%) */
  soilMoisture: number;
  /** Air Quality Index (0–500) */
  aqi: number;
  /** Normalized Difference Vegetation Index (0–1) */
  ndvi: number;
  /** Land Surface Temperature anomaly (°C) */
  lstAnomaly: number;
  /** Elevation in meters */
  elevation: number;
  /** Forest cover fraction (0–1) */
  forestCover: number;
  /** Urban fraction (0–1) */
  urbanFraction: number;
  /** Flood risk score (0–100) */
  floodRisk: number;
  /** Drought risk score (0–100) */
  droughtRisk: number;
  /** Heatwave risk score (0–100) */
  heatwaveRisk: number;
  /** Landslide risk score (0–100) */
  landslideRisk: number;
}

// ============================================================================
// SIMULATION TICK — One timestep of the entire grid
// ============================================================================

/** A single simulation tick representing the entire grid state at one point in time */
export interface SimulationTick {
  /** Tick index (0-based) within the simulation timeline */
  tickIndex: number;
  /** Calendar month (1–12) */
  month: number;
  /** Calendar year (2020–2030) */
  year: number;
  /** Human-readable date label e.g. "Jan 2024" */
  label: string;
  /** All H3 cell states for this tick */
  cells: H3CellState[];
  /** Aggregated state-level summaries */
  stateSummaries: Record<string, StateSummary>;
}

/** Aggregated state summary computed from underlying H3 cells */
export interface StateSummary {
  stateId: string;
  stateName: string;
  /** Mean values across all cells in this state */
  avgTemperature: number;
  avgTempMax: number;
  avgTempMin: number;
  totalRainfall: number;
  avgHumidity: number;
  avgWindSpeed: number;
  avgRiverLevel: number;
  avgSoilMoisture: number;
  avgAqi: number;
  avgNdvi: number;
  avgLstAnomaly: number;
  /** Risk scores (max across cells in state) */
  maxFloodRisk: number;
  maxDroughtRisk: number;
  maxHeatwaveRisk: number;
  maxLandslideRisk: number;
  /** Cell count for this state */
  cellCount: number;
}

// ============================================================================
// SCENARIO PARAMETERS
// ============================================================================

/** Adjustable scenario input parameters */
export interface ScenarioParams {
  /** Rainfall deviation percentage (-50 to +50) */
  rainfallChange: number;
  /** Temperature deviation (°C) (-3 to +5) */
  temperatureChange: number;
  /** Forest cover deviation percentage (-40 to +20) */
  forestCoverChange: number;
  /** Urbanization rate percentage (-10 to +30) */
  urbanizationRate: number;
  /** Population growth percentage (0 to +25) */
  populationGrowth: number;
  /** Industrial emissions deviation percentage (-30 to +50) */
  industrialEmissions: number;
}

/** Scenario preset from scenario-presets.json */
export interface ScenarioPreset {
  name: string;
  description: string;
  scenarioGradient: [string, string];
  params: ScenarioParams;
}

export type ScenarioPresetsMap = Record<string, ScenarioPreset>;

// ============================================================================
// SIMULATION OUTPUTS
// ============================================================================

/** Results from running a scenario simulation on state-level data */
export interface SimulationOutputs {
  /** Flood risk percentage (0–100) */
  floodRisk: number;
  /** Drought risk percentage (0–100) */
  droughtRisk: number;
  /** Crop yield impact percentage change (-100 to +100) */
  cropYieldImpact: number;
  /** Groundwater level change in meters */
  groundwaterImpact: number;
  /** Health score (0–100) */
  healthScore: number;
  /** Predicted AQI value */
  aqiPredicted: number;
  /** Predicted soil moisture (%) */
  soilMoisturePredicted: number;
}

// ============================================================================
// RISK & WARNING TYPES
// ============================================================================

/** Risk category enumeration */
export type RiskCategory = 'flood' | 'heatwave' | 'landslide' | 'drought';

/** Severity level for warnings */
export type SeverityLevel = 'low' | 'moderate' | 'high' | 'extreme';

/** A generated warning/alert object */
export interface WarningAlert {
  id: string;
  type: 'danger' | 'warning' | 'success' | 'info';
  category: string;
  title: string;
  desc: string;
  time: string;
  severity: SeverityLevel;
  riskCategory: RiskCategory;
  affectedArea: string;
  riskScore: number;
}

/** Multi-hazard risk scores for a state */
export interface StateRiskProfile {
  stateId: string;
  stateName: string;
  floodRisk: number;
  heatwaveRisk: number;
  landslideRisk: number;
  droughtRisk: number;
  compositeRisk: number;
  dominantRisk: RiskCategory;
  alerts: WarningAlert[];
}

// ============================================================================
// AGRICULTURE TYPES
// ============================================================================

/** Crop suitability analysis result */
export interface CropSuitabilityResult {
  cropId: string;
  cropName: string;
  /** Overall suitability score (0–100) */
  overallScore: number;
  /** Temperature suitability */
  tempSuitability: {
    status: 'optimal' | 'marginal' | 'unsuitable';
    score: number;
    text: string;
    color: string;
  };
  /** Rainfall suitability */
  rainSuitability: {
    status: 'optimal' | 'deficit' | 'surplus';
    score: number;
    text: string;
    color: string;
  };
  /** Predicted yield in tonnes/hectare */
  predictedYield: number;
  /** Disease/pest risk (0–100) */
  diseaseRisk: number;
  /** Irrigation requirement in mm */
  irrigationNeeded: number;
  /** Sowing recommendation text */
  sowingAdvice: string;
}

/** Crop optimal range */
export interface CropOptimalRange {
  min: number;
  max: number;
}

/** Crop specification from crops-specifications.json */
export interface CropSpecification {
  id: string;
  name: string;
  icon: string;
  season: 'kharif' | 'rabi' | 'zaid';
  sowingMonths: string;
  harvestMonths: string;
  waterRequirement: number;
  optimalTemp: CropOptimalRange;
  optimalRainfall: CropOptimalRange;
  soilType: string;
  growingDays: number;
}

// ============================================================================
// WATER RESOURCE TYPES
// ============================================================================

/** Reservoir information */
export interface ReservoirInfo {
  name: string;
  capacity: number;
  currentLevel: number;
  percentage: number;
}

/** State water resource data */
export interface StateWaterResource {
  stateId: string;
  reservoirs: ReservoirInfo[];
  groundwaterDepth: number;
  groundwaterTrend: 'stable' | 'declining' | 'critical';
  annualRainfall: number;
  waterDemand: number;
  waterAvailability: number;
  droughtProbability: number;
}

/** Enhanced water analysis result */
export interface WaterAnalysisResult {
  stateId: string;
  /** Overall water stress index (0–100, higher = more stress) */
  waterStressIndex: number;
  /** Groundwater sustainability score (0–100) */
  groundwaterSustainability: number;
  /** Supply-demand balance (BCM) */
  supplyDemandBalance: number;
  /** Drought severity index (0–4, where 4 = exceptional drought) */
  droughtSeverityIndex: number;
  /** Projected groundwater depth in 5 years (m) */
  projectedGwDepth5yr: number;
  /** Reservoir health category */
  reservoirHealth: 'healthy' | 'moderate' | 'stressed' | 'critical';
  /** Recommendations */
  recommendations: string[];
}

// ============================================================================
// CLIMATE DATA TYPES (Historical)
// ============================================================================

/** Monthly climate record from climate-history.json */
export interface ClimateMonthRecord {
  month: string;
  monthIndex: number;
  year: number;
  temperature: number;
  tempMax: number;
  tempMin: number;
  rainfall: number;
  humidity: number;
  windSpeed: number;
  riverLevel: number;
  soilMoisture: number;
  aqi: number;
  ndvi: number;
}

/** State climate data container */
export interface StateClimateData {
  id: string;
  name: string;
  capital: string;
  area: number;
  population: number;
  lat: number;
  lng: number;
  elevation: number;
  keyRivers: string[];
  keyRisks: string[];
  data: ClimateMonthRecord[];
}

// ============================================================================
// MAP TYPES
// ============================================================================

/** Map coordinate with zoom level */
export interface MapCoordinate {
  lat: number;
  lng: number;
  zoom: number;
}

export type MapCentersMap = Record<string, MapCoordinate>;

// ============================================================================
// H3 GRID CONFIGURATION
// ============================================================================

/** Configuration for H3 grid generation */
export interface H3GridConfig {
  /** H3 resolution (default: 5) */
  resolution: number;
  /** Bounding box for North India */
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
  /** State boundary polygons for cell assignment */
  stateBoundaries: StatePolygon[];
}

/** Simplified state polygon for point-in-polygon tests */
export interface StatePolygon {
  stateId: string;
  stateName: string;
  coordinates: [number, number][];
}

// ============================================================================
// ENGINE CONFIGURATION
// ============================================================================

/** Data assimilation engine configuration */
export interface EngineConfig {
  /** Start year of simulation */
  startYear: number;
  /** End year of simulation */
  endYear: number;
  /** H3 resolution */
  h3Resolution: number;
  /** Number of Monte Carlo ensemble members */
  ensembleSize: number;
  /** Kalman filter process noise coefficient */
  processNoiseCoeff: number;
  /** Observation noise coefficient */
  observationNoiseCoeff: number;
}

/** Default engine configuration */
export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  startYear: 2020,
  endYear: 2030,
  h3Resolution: 5,
  ensembleSize: 50,
  processNoiseCoeff: 0.05,
  observationNoiseCoeff: 0.1,
};

// ============================================================================
// METRIC DISPLAY HELPERS
// ============================================================================

/** Color scale configuration for hex map visualization */
export interface ColorScale {
  metric: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  colors: string[];
}

/** Available metrics for hex map coloring */
export type HexMetric =
  | 'temperature'
  | 'rainfall'
  | 'humidity'
  | 'aqi'
  | 'ndvi'
  | 'soilMoisture'
  | 'floodRisk'
  | 'droughtRisk'
  | 'heatwaveRisk'
  | 'landslideRisk'
  | 'elevation'
  | 'forestCover'
  | 'urbanFraction';

/** Metric display configuration */
export const METRIC_CONFIGS: Record<HexMetric, ColorScale> = {
  temperature: {
    metric: 'temperature',
    label: 'Surface Temperature',
    unit: '°C',
    min: 0,
    max: 50,
    colors: ['#3b82f6', '#22c55e', '#eab308', '#f97316', '#ef4444'],
  },
  rainfall: {
    metric: 'rainfall',
    label: 'Monthly Rainfall',
    unit: 'mm',
    min: 0,
    max: 500,
    colors: ['#fef3c7', '#93c5fd', '#3b82f6', '#1e40af', '#1e3a5f'],
  },
  humidity: {
    metric: 'humidity',
    label: 'Relative Humidity',
    unit: '%',
    min: 0,
    max: 100,
    colors: ['#fef3c7', '#bae6fd', '#38bdf8', '#0284c7'],
  },
  aqi: {
    metric: 'aqi',
    label: 'Air Quality Index',
    unit: 'AQI',
    min: 0,
    max: 500,
    colors: ['#22c55e', '#eab308', '#f97316', '#ef4444', '#7f1d1d'],
  },
  ndvi: {
    metric: 'ndvi',
    label: 'Vegetation Index',
    unit: '',
    min: 0,
    max: 1,
    colors: ['#92400e', '#f59e0b', '#84cc16', '#22c55e', '#065f46'],
  },
  soilMoisture: {
    metric: 'soilMoisture',
    label: 'Soil Moisture',
    unit: '%',
    min: 0,
    max: 60,
    colors: ['#fef3c7', '#fed7aa', '#93c5fd', '#3b82f6'],
  },
  floodRisk: {
    metric: 'floodRisk',
    label: 'Flood Risk',
    unit: '%',
    min: 0,
    max: 100,
    colors: ['#22c55e', '#eab308', '#f97316', '#ef4444'],
  },
  droughtRisk: {
    metric: 'droughtRisk',
    label: 'Drought Risk',
    unit: '%',
    min: 0,
    max: 100,
    colors: ['#22c55e', '#eab308', '#f97316', '#ef4444'],
  },
  heatwaveRisk: {
    metric: 'heatwaveRisk',
    label: 'Heatwave Risk',
    unit: '%',
    min: 0,
    max: 100,
    colors: ['#22c55e', '#eab308', '#f97316', '#ef4444'],
  },
  landslideRisk: {
    metric: 'landslideRisk',
    label: 'Landslide Risk',
    unit: '%',
    min: 0,
    max: 100,
    colors: ['#22c55e', '#eab308', '#f97316', '#ef4444'],
  },
  elevation: {
    metric: 'elevation',
    label: 'Elevation',
    unit: 'm',
    min: 0,
    max: 4000,
    colors: ['#065f46', '#22c55e', '#eab308', '#92400e', '#ffffff'],
  },
  forestCover: {
    metric: 'forestCover',
    label: 'Forest Cover',
    unit: '',
    min: 0,
    max: 1,
    colors: ['#fef3c7', '#84cc16', '#22c55e', '#065f46'],
  },
  urbanFraction: {
    metric: 'urbanFraction',
    label: 'Urban Fraction',
    unit: '',
    min: 0,
    max: 1,
    colors: ['#065f46', '#64748b', '#94a3b8', '#f97316'],
  },
};
