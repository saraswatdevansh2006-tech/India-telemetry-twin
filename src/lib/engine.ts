import type { H3CellState, SimulationTick, StateSummary } from '@/types/climate';
import { getH3Grid } from './h3-grid';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let cachedTimeline: SimulationTick[] | null = null;

export function getTimeline(): SimulationTick[] {
  if (cachedTimeline) return cachedTimeline;
  cachedTimeline = generateTimeline();
  return cachedTimeline;
}

export function getTick(index: number): SimulationTick | undefined {
  const timeline = getTimeline();
  return timeline[index];
}

export function getTickCount(): number {
  return getTimeline().length;
}

export function generateTimeline(): SimulationTick[] {
  const timeline: SimulationTick[] = [];
  const baseGrid = getH3Grid();
  let currentGrid = [...baseGrid];

  let tickIndex = 0;
  for (let year = 2020; year <= 2030; year++) {
    for (let month = 1; month <= 12; month++) {
      const newGrid = currentGrid.map((cell, idx) => {
        const evolvedCell = evolveCell(cell, month, year, tickIndex, idx);
        return computeRisks(evolvedCell);
      });
      
      const stateSummaries = computeStateSummaries(newGrid);
      
      timeline.push({
        tickIndex,
        month,
        year,
        label: `${MONTH_NAMES[month - 1]} ${year}`,
        cells: newGrid,
        stateSummaries
      });

      currentGrid = newGrid;
      tickIndex++;
    }
  }

  return timeline;
}

function evolveCell(cell: H3CellState, month: number, year: number, tickIndex: number, cellIndex: number): H3CellState {
  const seed = tickIndex * 1000 + cellIndex * 7;
  const rng = seededRandom(seed);
  
  let baseTemp = 25, tempAmp = 12;
  const peakMonth = 6; // June
  if (cell.stateId === 'uttarakhand') { baseTemp = 15; tempAmp = 12; }
  else if (cell.stateId === 'delhi') { baseTemp = 25; tempAmp = 12; }
  else if (cell.stateId === 'bihar') { baseTemp = 26; tempAmp = 10; }
  else if (cell.stateId === 'uttarPradesh') { baseTemp = 25; tempAmp = 11; }
  else if (cell.stateId === 'punjab' || cell.stateId === 'haryana') { baseTemp = 24; tempAmp = 13; }

  // +0.02 deg warming per year
  const yearTrend = (year - 2020) * 0.02;
  const targetTemp = baseTemp + tempAmp * Math.sin((month - peakMonth - 3) * Math.PI / 6) + yearTrend;
  
  // Seasonal Rainfall Cycle (Monsoon Jul-Sep)
  let monsoonPeak = 250;
  if (cell.stateId === 'bihar' || cell.stateId === 'uttarPradesh') monsoonPeak = 300;
  if (cell.stateId === 'uttarakhand') monsoonPeak = 350;
  if (cell.stateId === 'delhi') monsoonPeak = 200;
  
  const isMonsoon = month >= 7 && month <= 9;
  const rainTarget = isMonsoon ? monsoonPeak * (0.8 + rng() * 0.4) : (10 + rng() * 30);
  
  const humidityTarget = isMonsoon ? (70 + rng() * 20) : (35 + rng() * 20);
  
  // AQI Cycle
  let aqiTarget = 100 + rng() * 50;
  if (cell.stateId === 'delhi') {
    aqiTarget = (month >= 11 || month <= 2) ? (350 + rng() * 150) : (100 + rng() * 50);
  }

  const ndviTrend = (year - 2020) * -0.005; // -0.5% per year
  const ndviTarget = Math.max(0, Math.min(1, cell.forestCover + (isMonsoon ? 0.3 : 0.1) + ndviTrend));
  
  const tempDiff = targetTemp - cell.temperature;
  const tempMax = targetTemp + 4 + rng() * 3;
  const tempMin = targetTemp - 4 - rng() * 3;
  
  return {
    ...cell,
    temperature: targetTemp + (rng() - 0.5) * 2, // +/- 1 deg noise
    tempMax,
    tempMin,
    rainfall: rainTarget,
    humidity: humidityTarget,
    windSpeed: 5 + rng() * 15,
    riverLevel: rainTarget * 0.01 + rng() * 0.5,
    soilMoisture: Math.min(100, Math.max(0, rainTarget * 0.15 + rng() * 10)),
    aqi: aqiTarget,
    ndvi: ndviTarget,
    lstAnomaly: tempDiff
  };
}

function computeRisks(cell: H3CellState): H3CellState {
  let floodRisk = cell.rainfall * 0.25;
  if (cell.riverLevel > 2.0) floodRisk += 25;
  if (cell.stateId === 'bihar') floodRisk += 20;
  if (cell.stateId === 'uttarakhand') floodRisk += 15;
  
  let heatwaveRisk = 0;
  if (cell.tempMax > 40) heatwaveRisk += (cell.tempMax - 40) * 10;
  if (cell.humidity < 30 && cell.tempMax > 42) heatwaveRisk += 25;
  
  let landslideRisk = 5;
  if (cell.stateId === 'uttarakhand') {
    landslideRisk = cell.rainfall * 0.3;
    if (cell.soilMoisture > 35) landslideRisk += 20;
    if (cell.elevation > 1500) landslideRisk += 10;
  }
  
  let droughtRisk = 0;
  if (cell.rainfall < 30) droughtRisk += (30 - cell.rainfall);
  if (cell.soilMoisture < 15) droughtRisk += 20;
  if (cell.ndvi < 0.2) droughtRisk += 15;
  
  return {
    ...cell,
    floodRisk: Math.min(100, Math.max(0, Math.round(floodRisk))),
    heatwaveRisk: Math.min(100, Math.max(0, Math.round(heatwaveRisk))),
    landslideRisk: Math.min(100, Math.max(0, Math.round(landslideRisk))),
    droughtRisk: Math.min(100, Math.max(0, Math.round(droughtRisk)))
  };
}

function computeStateSummaries(cells: H3CellState[]): Record<string, StateSummary> {
  const summaries: Record<string, StateSummary> = {};
  
  const stateNames: Record<string, string> = {
    uttarakhand: 'Uttarakhand',
    delhi: 'Delhi NCR',
    uttarPradesh: 'Uttar Pradesh',
    bihar: 'Bihar',
    haryana: 'Haryana',
    punjab: 'Punjab'
  };

  const groups: Record<string, H3CellState[]> = {};
  cells.forEach(c => {
    if (!groups[c.stateId]) groups[c.stateId] = [];
    groups[c.stateId].push(c);
  });

  for (const [stateId, stateCells] of Object.entries(groups)) {
    const count = stateCells.length;
    let sumTemp = 0, sumTempMax = 0, sumTempMin = 0;
    let sumRain = 0, sumHum = 0, sumWind = 0;
    let sumRiver = 0, sumSoil = 0, sumAqi = 0;
    let sumNdvi = 0, sumLst = 0;
    
    let maxFlood = 0, maxDrought = 0, maxHeat = 0, maxLandslide = 0;

    stateCells.forEach(c => {
      sumTemp += c.temperature;
      sumTempMax += c.tempMax;
      sumTempMin += c.tempMin;
      sumRain += c.rainfall;
      sumHum += c.humidity;
      sumWind += c.windSpeed;
      sumRiver += c.riverLevel;
      sumSoil += c.soilMoisture;
      sumAqi += c.aqi;
      sumNdvi += c.ndvi;
      sumLst += c.lstAnomaly;

      if (c.floodRisk > maxFlood) maxFlood = c.floodRisk;
      if (c.droughtRisk > maxDrought) maxDrought = c.droughtRisk;
      if (c.heatwaveRisk > maxHeat) maxHeat = c.heatwaveRisk;
      if (c.landslideRisk > maxLandslide) maxLandslide = c.landslideRisk;
    });

    summaries[stateId] = {
      stateId,
      stateName: stateNames[stateId] || stateId,
      avgTemperature: sumTemp / count,
      avgTempMax: sumTempMax / count,
      avgTempMin: sumTempMin / count,
      totalRainfall: sumRain / count, // treating as avg rainfall per cell area
      avgHumidity: sumHum / count,
      avgWindSpeed: sumWind / count,
      avgRiverLevel: sumRiver / count,
      avgSoilMoisture: sumSoil / count,
      avgAqi: sumAqi / count,
      avgNdvi: sumNdvi / count,
      avgLstAnomaly: sumLst / count,
      maxFloodRisk: maxFlood,
      maxDroughtRisk: maxDrought,
      maxHeatwaveRisk: maxHeat,
      maxLandslideRisk: maxLandslide,
      cellCount: count
    };
  }

  return summaries;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
