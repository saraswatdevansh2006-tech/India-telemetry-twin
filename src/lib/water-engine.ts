import type { StateWaterResource, WaterAnalysisResult, ClimateMonthRecord } from '@/types/climate';

export function analyzeWaterResources(
  waterData: StateWaterResource,
  climateRecords: ClimateMonthRecord[],
  stateId: string
): WaterAnalysisResult {
  // const currentRecord = climateRecords[climateRecords.length - 1];
  const recentRecords = climateRecords.slice(-6);
  
  const avgRainfall = recentRecords.reduce((acc, r) => acc + r.rainfall, 0) / recentRecords.length;
  const avgSoil = recentRecords.reduce((acc, r) => acc + r.soilMoisture, 0) / recentRecords.length;
  
  // Base water stress on supply/demand and trend
  let stressIndex = 30;
  if (waterData.waterDemand > waterData.waterAvailability) {
    stressIndex = 50 + ((waterData.waterDemand - waterData.waterAvailability) / waterData.waterDemand) * 50;
  }
  
  if (waterData.groundwaterTrend === 'critical') stressIndex += 20;
  else if (waterData.groundwaterTrend === 'declining') stressIndex += 10;
  
  stressIndex = stressIndex * (1 + (waterData.droughtProbability / 100) * 0.5);
  stressIndex = Math.min(100, Math.max(0, stressIndex));

  // Groundwater sustainability
  let gwSus = 100 - stressIndex;
  if (waterData.groundwaterTrend === 'stable') gwSus = Math.max(gwSus, 80);
  else if (waterData.groundwaterTrend === 'declining') gwSus = Math.min(gwSus, 50);
  else if (waterData.groundwaterTrend === 'critical') gwSus = Math.min(gwSus, 25);
  
  // Penalty for deeper water table
  if (waterData.groundwaterDepth > 50) gwSus -= 15;
  else if (waterData.groundwaterDepth > 20) gwSus -= 5;
  gwSus = Math.max(0, gwSus);

  const supplyDemandBalance = waterData.waterAvailability - waterData.waterDemand;

  // Palmer-like drought severity index (0-4)
  let dsi = 0;
  if (avgRainfall < 50 && avgSoil < 20) dsi = 1;
  if (avgRainfall < 30 && avgSoil < 15) dsi = 2;
  if (avgRainfall < 15 && avgSoil < 10) dsi = 3;
  if (avgRainfall < 5 && avgSoil < 5) dsi = 4;
  
  if (waterData.droughtProbability > 70 && dsi < 2) dsi = 2;

  let projDepth = waterData.groundwaterDepth;
  if (waterData.groundwaterTrend === 'stable') projDepth *= 1.05;
  else if (waterData.groundwaterTrend === 'declining') projDepth *= 1.35;
  else if (waterData.groundwaterTrend === 'critical') projDepth *= 1.60;

  const avgResLevel = waterData.reservoirs.length > 0
    ? waterData.reservoirs.reduce((acc, r) => acc + r.percentage, 0) / waterData.reservoirs.length
    : 0;

  let reservoirHealth: 'healthy' | 'moderate' | 'stressed' | 'critical' = 'healthy';
  if (avgResLevel < 35) reservoirHealth = 'critical';
  else if (avgResLevel < 55) reservoirHealth = 'stressed';
  else if (avgResLevel < 75) reservoirHealth = 'moderate';

  const recommendations = [];
  if (stressIndex > 60) recommendations.push("Implement strict water rationing for industrial and agricultural use.");
  if (waterData.groundwaterTrend === 'critical') recommendations.push("Mandate rainwater harvesting and ban new deep tube wells.");
  if (reservoirHealth === 'critical') recommendations.push("Optimize reservoir releases and prioritize drinking water supply.");
  if (dsi >= 2) recommendations.push("Activate regional drought contingency plan and provide agricultural relief.");
  if (recommendations.length === 0) recommendations.push("Continue current water resource management strategies. Maintain regular monitoring.");

  return {
    stateId,
    waterStressIndex: Math.round(stressIndex),
    groundwaterSustainability: Math.round(gwSus),
    supplyDemandBalance,
    droughtSeverityIndex: dsi,
    projectedGwDepth5yr: Math.round(projDepth * 10) / 10,
    reservoirHealth,
    recommendations
  };
}

export function calculateMonthlyBalance(
  waterData: StateWaterResource,
  record: ClimateMonthRecord
): { recharge: number; extraction: number; balance: number } {
  const areaFactor = 0.5; // abstract factor for state area
  const infiltrationCoeff = 0.15;
  
  const recharge = (record.rainfall * areaFactor * infiltrationCoeff);
  const extraction = waterData.waterDemand / 12;
  const balance = recharge - extraction;

  return {
    recharge: Math.round(recharge * 10) / 10,
    extraction: Math.round(extraction * 10) / 10,
    balance: Math.round(balance * 10) / 10
  };
}

export function projectReservoirLevels(
  waterData: StateWaterResource,
  monthsAhead: number
): { name: string; projectedPercentage: number; trend: 'rising' | 'stable' | 'falling' }[] {
  return waterData.reservoirs.map(r => {
    // simplified projection logic (assuming simulation starts around start of year)
    // For a real model, we'd need the actual month index
    let projected = r.percentage;
    let trend: 'rising' | 'stable' | 'falling' = 'stable';
    
    // just apply a slight downward trend as a default baseline projection
    const drop = monthsAhead * 0.8;
    projected -= drop;
    
    if (drop > 0) trend = 'falling';
    else if (drop < 0) trend = 'rising';
    
    return {
      name: r.name,
      projectedPercentage: Math.max(0, Math.min(100, Math.round(projected))),
      trend
    };
  });
}
