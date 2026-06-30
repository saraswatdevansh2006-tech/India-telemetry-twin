import type { CropSpecification, CropSuitabilityResult, ClimateMonthRecord } from '@/types/climate';

export function analyzeCropSuitability(
  crop: CropSpecification,
  record: ClimateMonthRecord,
  stateId: string
): CropSuitabilityResult {
  let tempScore = 0;
  let tempStatus: 'optimal' | 'marginal' | 'unsuitable' = 'unsuitable';
  let tempColor = 'text-rose-400';
  let tempText = `Too hot/cold (Optimal: ${crop.optimalTemp.min}-${crop.optimalTemp.max}°C)`;

  if (record.temperature >= crop.optimalTemp.min && record.temperature <= crop.optimalTemp.max) {
    tempScore = 100;
    tempStatus = 'optimal';
    tempColor = 'text-emerald-400';
    tempText = `Optimal temperature (${record.temperature.toFixed(1)}°C)`;
  } else if (
    record.temperature >= crop.optimalTemp.min - 3 &&
    record.temperature <= crop.optimalTemp.max + 3
  ) {
    tempScore = 60;
    tempStatus = 'marginal';
    tempColor = 'text-amber-400';
    tempText = `Marginal temperature (${record.temperature.toFixed(1)}°C)`;
  } else {
    tempScore = 20;
  }

  let rainScore = 0;
  let rainStatus: 'optimal' | 'deficit' | 'surplus' = 'deficit';
  let rainColor = 'text-rose-400';
  let rainText = `Rainfall outside limits (Optimal: ${crop.optimalRainfall.min}-${crop.optimalRainfall.max}mm)`;

  if (record.rainfall >= crop.optimalRainfall.min && record.rainfall <= crop.optimalRainfall.max) {
    rainScore = 100;
    rainStatus = 'optimal';
    rainColor = 'text-emerald-400';
    rainText = `Optimal rainfall (${record.rainfall.toFixed(1)}mm)`;
  } else if (record.rainfall < crop.optimalRainfall.min) {
    const gap = crop.optimalRainfall.min - record.rainfall;
    rainScore = Math.max(10, 80 - gap * 0.5);
    rainStatus = 'deficit';
    rainColor = 'text-amber-400';
    rainText = `Deficit rainfall (${record.rainfall.toFixed(1)}mm)`;
  } else {
    const gap = record.rainfall - crop.optimalRainfall.max;
    rainScore = Math.max(10, 80 - gap * 0.3);
    rainStatus = 'surplus';
    rainColor = 'text-blue-400';
    rainText = `Surplus rainfall (${record.rainfall.toFixed(1)}mm)`;
  }

  let diseaseRisk = 10;
  if (record.humidity > 70) diseaseRisk += 45;
  else if (record.humidity > 50) diseaseRisk += 20;

  if (record.temperature >= 25 && record.temperature <= 35 && record.humidity > 60) {
    diseaseRisk += 25;
  }
  diseaseRisk = Math.min(100, Math.max(0, diseaseRisk));

  let soilScore = 100;
  if (record.soilMoisture < 15) soilScore -= 30;
  if (record.soilMoisture > 45) soilScore -= 15;

  const overallScore = Math.round(tempScore * 0.35 + rainScore * 0.35 + (100 - diseaseRisk) * 0.15 + soilScore * 0.15);

  let baseYield = 3.0;
  if (crop.id === 'rice') baseYield = 4.2;
  if (crop.id === 'sugarcane') baseYield = 70.0;
  if (crop.id === 'wheat') baseYield = 4.5;
  if (crop.id === 'cotton') baseYield = 2.2;
  if (crop.id === 'maize') baseYield = 3.5;
  if (crop.id === 'mustard') baseYield = 1.8;

  let yieldFactor = 1.0;
  if (tempStatus === 'marginal') yieldFactor -= 0.12;
  if (tempStatus === 'unsuitable') yieldFactor -= 0.35;
  if (rainStatus === 'deficit') yieldFactor -= 0.20;
  if (rainStatus === 'surplus') yieldFactor -= 0.15;
  if (record.soilMoisture < 15) yieldFactor -= 0.10;
  if (record.soilMoisture > 45) yieldFactor -= 0.05;

  if (stateId === 'punjab' || stateId === 'haryana') yieldFactor += 0.08;
  if (stateId === 'bihar' && rainStatus === 'surplus') yieldFactor -= 0.05;

  const predictedYield = Math.max(0, baseYield * yieldFactor);
  const irrigationNeeded = Math.max(0, crop.waterRequirement - record.rainfall * 4);
  const sowingAdvice = generateSowingAdvice(crop, record, tempStatus, rainStatus);

  return {
    cropId: crop.id,
    cropName: crop.name,
    overallScore,
    tempSuitability: { status: tempStatus, score: tempScore, text: tempText, color: tempColor },
    rainSuitability: { status: rainStatus, score: rainScore, text: rainText, color: rainColor },
    predictedYield,
    diseaseRisk,
    irrigationNeeded,
    sowingAdvice
  };
}

export function getAllCropSuitability(
  crops: CropSpecification[],
  record: ClimateMonthRecord,
  stateId: string
): CropSuitabilityResult[] {
  return crops.map(crop => analyzeCropSuitability(crop, record, stateId));
}

function generateSowingAdvice(
  crop: CropSpecification,
  record: ClimateMonthRecord,
  tempStatus: string,
  rainStatus: string
): string {
  if (tempStatus === 'optimal' && rainStatus === 'optimal') {
    return 'Conditions are ideal for sowing. Proceed with standard practices.';
  } else if (tempStatus === 'unsuitable' || rainStatus === 'deficit') {
    return 'High risk of failure. Delay sowing or ensure robust irrigation.';
  } else if (rainStatus === 'surplus') {
    return 'Ensure adequate field drainage before sowing to prevent root rot.';
  } else {
    return 'Conditions are acceptable but monitor weather closely during germination.';
  }
}
