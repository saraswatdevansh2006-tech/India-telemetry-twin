import type { H3CellState, ScenarioParams, SimulationOutputs, SimulationTick, StateSummary } from '@/types/climate';

export function applyScenario(tick: SimulationTick, params: ScenarioParams): SimulationTick {
  const modifiedCells = tick.cells.map(cell => {
    let newCell = { ...cell };
    newCell.rainfall = Math.max(0, cell.rainfall * (1 + params.rainfallChange / 100));
    newCell.temperature += params.temperatureChange;
    newCell.tempMax += params.temperatureChange;
    newCell.tempMin += params.temperatureChange;
    newCell.forestCover = Math.max(0, Math.min(1, cell.forestCover * (1 + params.forestCoverChange / 100)));
    newCell.urbanFraction = Math.max(0, Math.min(1, cell.urbanFraction + params.urbanizationRate / 100));
    
    // adjust specific variables based on temp and rain
    newCell.soilMoisture = Math.max(0, Math.min(100, cell.soilMoisture + params.rainfallChange * 0.1 - params.temperatureChange * 1.5));
    newCell.riverLevel = Math.max(0, cell.riverLevel * (1 + params.rainfallChange / 100));
    
    newCell = computeScenarioRisks(newCell);
    return newCell;
  });

  // Recompute state summaries
  const summaries: Record<string, StateSummary> = {};
  // For simplicity, we just clone and update max risks
  for (const [stateId, oldSummary] of Object.entries(tick.stateSummaries)) {
    const stateCells = modifiedCells.filter(c => c.stateId === stateId);
    let maxFlood = 0, maxDrought = 0, maxHeat = 0, maxLandslide = 0;
    
    stateCells.forEach(c => {
      if (c.floodRisk > maxFlood) maxFlood = c.floodRisk;
      if (c.droughtRisk > maxDrought) maxDrought = c.droughtRisk;
      if (c.heatwaveRisk > maxHeat) maxHeat = c.heatwaveRisk;
      if (c.landslideRisk > maxLandslide) maxLandslide = c.landslideRisk;
    });

    summaries[stateId] = {
      ...oldSummary,
      maxFloodRisk: maxFlood,
      maxDroughtRisk: maxDrought,
      maxHeatwaveRisk: maxHeat,
      maxLandslideRisk: maxLandslide
    };
  }

  return {
    ...tick,
    cells: modifiedCells,
    stateSummaries: summaries
  };
}

function computeScenarioRisks(cell: H3CellState): H3CellState {
  let floodRisk = cell.rainfall * 0.25 + cell.riverLevel * 10 + (1 - cell.forestCover) * 15 + cell.urbanFraction * 10;
  if (cell.stateId === 'bihar') floodRisk += 20;
  if (cell.stateId === 'uttarakhand') floodRisk += 15;
  
  let heatwaveRisk = 0;
  if (cell.tempMax > 35) heatwaveRisk += (cell.tempMax - 35) * 10;
  if (cell.humidity < 30) heatwaveRisk += 15;
  
  let landslideRisk = 5;
  if (cell.stateId === 'uttarakhand') {
    landslideRisk = cell.rainfall * 0.3 + cell.soilMoisture * 0.5;
    if (cell.elevation > 1500) landslideRisk += 10;
  }
  
  let droughtRisk = 0;
  if (cell.rainfall < 100) droughtRisk += (100 - cell.rainfall) * 0.3;
  if (cell.soilMoisture < 30) droughtRisk += (30 - cell.soilMoisture) * 0.8;
  if (cell.ndvi < 0.3) droughtRisk += (0.3 - cell.ndvi) * 20;
  
  return {
    ...cell,
    floodRisk: Math.min(100, Math.max(0, Math.round(floodRisk))),
    heatwaveRisk: Math.min(100, Math.max(0, Math.round(heatwaveRisk))),
    landslideRisk: Math.min(100, Math.max(0, Math.round(landslideRisk))),
    droughtRisk: Math.min(100, Math.max(0, Math.round(droughtRisk)))
  };
}

export function runStateSimulation(
  stateId: string,
  stateSummary: StateSummary,
  waterData: { groundwaterDepth: number; droughtProbability: number; avgAqi?: number } | undefined,
  params: ScenarioParams
): SimulationOutputs {
  
  let baseFlood = 20;
  if (stateId === 'bihar') baseFlood = 65;
  if (stateId === 'uttarakhand') baseFlood = 55;
  if (stateId === 'uttarPradesh') baseFlood = 40;

  const rainfallMod = params.rainfallChange * 1.3;
  const urbanMod = Math.max(0, params.urbanizationRate) * 0.8;
  const forestMod = params.forestCoverChange * -0.6;
  const floodRisk = Math.min(100, Math.max(0, baseFlood + rainfallMod + urbanMod + forestMod));

  let baseDrought = waterData?.droughtProbability || 25;
  if (!waterData) {
    if (stateId === 'haryana') baseDrought = 60;
    if (stateId === 'punjab') baseDrought = 50;
    if (stateId === 'delhi') baseDrought = 55;
  }

  const droughtRainfallMod = params.rainfallChange * -1.2;
  const tempMod = params.temperatureChange * 8;
  const droughtForestMod = params.forestCoverChange * -0.4;
  const droughtRisk = Math.min(100, Math.max(0, baseDrought + droughtRainfallMod + tempMod + droughtForestMod));

  let cropYieldImpact = 0;
  if (params.temperatureChange > 0) cropYieldImpact -= params.temperatureChange * 6;
  else if (params.temperatureChange < -1) cropYieldImpact += params.temperatureChange * 2;
  
  if (params.rainfallChange > 20) cropYieldImpact -= (params.rainfallChange - 20) * 0.4;
  else if (params.rainfallChange < 0) cropYieldImpact += params.rainfallChange * 0.7;
  
  cropYieldImpact += params.forestCoverChange * 0.3;
  cropYieldImpact = Math.min(30, Math.max(-100, cropYieldImpact));

  let groundwaterImpact = 0;
  groundwaterImpact += (params.rainfallChange * 0.08);
  groundwaterImpact -= (params.populationGrowth * 0.12);
  groundwaterImpact -= (Math.max(0, params.urbanizationRate) * 0.08);
  groundwaterImpact += (params.forestCoverChange * 0.05);

  const aqiBase = waterData?.avgAqi || stateSummary.avgAqi || 100;
  const aqiEmissions = params.industrialEmissions * 1.5;
  const aqiUrban = Math.max(0, params.urbanizationRate) * 0.9;
  const aqiForest = params.forestCoverChange * -1.1;
  const aqiPredicted = Math.min(500, Math.max(0, Math.round(aqiBase + aqiEmissions + aqiUrban + aqiForest)));

  let healthScore = 85;
  if (aqiPredicted > 100) healthScore -= (aqiPredicted - 100) * 0.15;
  if (params.temperatureChange > 0) healthScore -= params.temperatureChange * 5;
  healthScore -= Math.max(0, params.urbanizationRate) * 0.3;
  healthScore += params.forestCoverChange * 0.2;
  healthScore = Math.min(100, Math.max(0, Math.round(healthScore)));

  const soilMoisturePredicted = Math.min(100, Math.max(0, Math.round(stateSummary.avgSoilMoisture + params.rainfallChange * 0.3 - params.temperatureChange * 2)));

  return {
    floodRisk: Math.round(floodRisk),
    droughtRisk: Math.round(droughtRisk),
    cropYieldImpact: Math.round(cropYieldImpact * 10) / 10,
    groundwaterImpact: Math.round(groundwaterImpact * 10) / 10,
    healthScore,
    aqiPredicted,
    soilMoisturePredicted
  };
}
