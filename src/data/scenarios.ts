import type { StateClimateData, StateWaterResource, ScenarioParams, SimulationOutputs } from '@/types/climate';

export type SimulationInputs = ScenarioParams;

export type { SimulationOutputs };

/**
 * Run state-level scenario simulation with physics-based impact models.
 * Produces flood/drought risk, crop yields, groundwater, health, AQI, soil moisture.
 */
export function runSimulation(
  stateData: StateClimateData,
  waterData: StateWaterResource | undefined,
  inputs: SimulationInputs
): SimulationOutputs {
  // Get recent average baseline (using latest year data as current baseline)
  const recentRecords = stateData.data.slice(-12); // last 12 months
  const avgSoilMoisture = recentRecords.reduce((acc, r) => acc + r.soilMoisture, 0) / 12;
  const avgAQI = recentRecords.reduce((acc, r) => acc + r.aqi, 0) / 12;

  // 1. FLOOD RISK
  // Baseline risk is higher in states like Bihar/Uttarakhand, lower in Delhi/Haryana
  let baseFlood = 20;
  if (stateData.id === 'bihar') baseFlood = 65;
  if (stateData.id === 'uttarakhand') baseFlood = 55;
  if (stateData.id === 'uttarPradesh') baseFlood = 40;

  // Modifiers
  const rainfallMod = inputs.rainfallChange * 1.3;
  const urbanMod = Math.max(0, inputs.urbanizationRate) * 0.8;
  const forestMod = inputs.forestCoverChange * -0.6;
  const floodRisk = Math.min(100, Math.max(0, baseFlood + rainfallMod + urbanMod + forestMod));

  // 2. DROUGHT RISK
  // Baseline risk is higher in Haryana/Punjab/Rajasthan, lower in Bihar/Uttarakhand
  let baseDrought = 25;
  if (stateData.id === 'haryana') baseDrought = 60;
  if (stateData.id === 'punjab') baseDrought = 50;
  if (stateData.id === 'delhi') baseDrought = 55;
  if (waterData) {
    baseDrought = waterData.droughtProbability;
  }

  // Modifiers
  const droughtRainfallMod = inputs.rainfallChange * -1.2;
  const tempMod = inputs.temperatureChange * 8;
  const droughtForestMod = inputs.forestCoverChange * -0.4;
  const droughtRisk = Math.min(100, Math.max(0, baseDrought + droughtRainfallMod + tempMod + droughtForestMod));

  // 3. CROP YIELD IMPACT (%)
  // High heatwaves and extreme dry/wet reduce yields. Reforestation improves microclimate.
  let cropYieldImpact = 0;
  // Temperature stress
  if (inputs.temperatureChange > 0) {
    cropYieldImpact -= inputs.temperatureChange * 6; // -6% per °C rise
  } else if (inputs.temperatureChange < -1) {
    cropYieldImpact += inputs.temperatureChange * 2; // slight drop for excessive cold
  }
  // Rainfall stress
  if (inputs.rainfallChange > 20) {
    cropYieldImpact -= (inputs.rainfallChange - 20) * 0.4; // flood damage to crops
  } else if (inputs.rainfallChange < 0) {
    cropYieldImpact += inputs.rainfallChange * 0.7; // drought water deficit
  }
  // Forest/Soil moisture help
  cropYieldImpact += inputs.forestCoverChange * 0.3;
  // Bound yield impact between -80% and +30%
  cropYieldImpact = Math.min(30, Math.max(-80, cropYieldImpact));

  // 4. GROUNDWATER IMPACT (change in meters)
  // Positive means water table rose (good), negative means dropped (bad)
  let groundwaterChange = 0;
  groundwaterChange += (inputs.rainfallChange * 0.08); // recharge
  groundwaterChange -= (inputs.populationGrowth * 0.12); // extraction
  groundwaterChange -= (Math.max(0, inputs.urbanizationRate) * 0.08); // runoff prevention
  groundwaterChange += (inputs.forestCoverChange * 0.05); // infiltration
  
  // 5. HEALTH SCORE & AQI
  // AQI calculations
  const aqiBase = avgAQI;
  const aqiEmissions = inputs.industrialEmissions * 1.5;
  const aqiUrban = Math.max(0, inputs.urbanizationRate) * 0.9;
  const aqiForest = inputs.forestCoverChange * -1.1;
  const aqiPredicted = Math.min(500, Math.max(0, Math.round(aqiBase + aqiEmissions + aqiUrban + aqiForest)));

  // Health Score (100 = perfect, 0 = critical)
  let healthScore = 85;
  // AQI penalty
  if (aqiPredicted > 100) healthScore -= (aqiPredicted - 100) * 0.15;
  // Heat stress penalty
  if (inputs.temperatureChange > 0) healthScore -= inputs.temperatureChange * 5;
  // Urbanization penalty
  healthScore -= Math.max(0, inputs.urbanizationRate) * 0.3;
  // Forest cover bonus
  healthScore += inputs.forestCoverChange * 0.2;
  healthScore = Math.min(100, Math.max(10, Math.round(healthScore)));

  // 6. SOIL MOISTURE
  const soilMoisturePredicted = Math.min(100, Math.max(5, Math.round(avgSoilMoisture + (inputs.rainfallChange * 0.3) - (inputs.temperatureChange * 2))));

  return {
    floodRisk: Math.round(floodRisk),
    droughtRisk: Math.round(droughtRisk),
    cropYieldImpact: Math.round(cropYieldImpact * 10) / 10,
    groundwaterImpact: Math.round(groundwaterChange * 10) / 10,
    healthScore,
    aqiPredicted,
    soilMoisturePredicted,
  };
}
