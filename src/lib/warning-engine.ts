import type { H3CellState, ClimateMonthRecord, WarningAlert, StateRiskProfile, RiskCategory, SeverityLevel } from '@/types/climate';

export function generateStateRiskProfile(
  stateId: string,
  stateName: string,
  cells: H3CellState[],
  climateRecord: ClimateMonthRecord
): StateRiskProfile {
  let floodRisk = calcFloodRisk(stateId, climateRecord);
  let heatwaveRisk = calcHeatwaveRisk(climateRecord);
  let landslideRisk = calcLandslideRisk(stateId, climateRecord);
  let droughtRisk = calcDroughtRisk(stateId, climateRecord);

  // Consider max risks from cells if available
  if (cells && cells.length > 0) {
    cells.forEach(c => {
      if (c.floodRisk > floodRisk) floodRisk = c.floodRisk;
      if (c.heatwaveRisk > heatwaveRisk) heatwaveRisk = c.heatwaveRisk;
      if (c.landslideRisk > landslideRisk) landslideRisk = c.landslideRisk;
      if (c.droughtRisk > droughtRisk) droughtRisk = c.droughtRisk;
    });
  }

  const compositeRisk = Math.round(floodRisk * 0.3 + heatwaveRisk * 0.25 + droughtRisk * 0.25 + landslideRisk * 0.2);
  
  let dominantRisk: RiskCategory = 'flood';
  let maxR = floodRisk;
  if (heatwaveRisk > maxR) { maxR = heatwaveRisk; dominantRisk = 'heatwave'; }
  if (droughtRisk > maxR) { maxR = droughtRisk; dominantRisk = 'drought'; }
  if (landslideRisk > maxR) { maxR = landslideRisk; dominantRisk = 'landslide'; }

  const alerts = generateWarnings(stateId, floodRisk, heatwaveRisk, landslideRisk, droughtRisk, climateRecord);

  return {
    stateId,
    stateName,
    floodRisk,
    heatwaveRisk,
    landslideRisk,
    droughtRisk,
    compositeRisk,
    dominantRisk,
    alerts
  };
}

export function calcFloodRisk(stateId: string, record: ClimateMonthRecord): number {
  let risk = record.rainfall * 0.3;
  if (record.riverLevel > 2.5) risk += 20;
  if (stateId === 'bihar') risk += 25;
  if (stateId === 'uttarakhand') risk += 15;
  if (stateId === 'uttarPradesh') risk += 10;
  return Math.min(100, Math.max(5, Math.round(risk)));
}

export function calcHeatwaveRisk(record: ClimateMonthRecord): number {
  if (record.tempMax < 25) return 0;
  let risk = (record.tempMax - 25) * 5;
  if (record.humidity < 30) risk += 10;
  return Math.min(100, Math.max(0, Math.round(risk)));
}

export function calcLandslideRisk(stateId: string, record: ClimateMonthRecord): number {
  if (stateId !== 'uttarakhand') return 5;
  let risk = record.rainfall * 0.45;
  if (record.soilMoisture > 30) risk += 20;
  return Math.min(100, Math.max(10, Math.round(risk)));
}

export function calcDroughtRisk(stateId: string, record: ClimateMonthRecord, droughtProbability?: number): number {
  let base = 25;
  if (droughtProbability) base = droughtProbability;
  else if (stateId === 'haryana') base = 60;
  else if (stateId === 'punjab') base = 50;
  else if (stateId === 'delhi') base = 55;

  const rainfallDeficit = Math.max(0, 100 - record.rainfall);
  const soilDeficit = Math.max(0, 35 - record.soilMoisture) * 1.5;
  
  const risk = (base + rainfallDeficit + soilDeficit) / 2;
  return Math.min(100, Math.max(10, Math.round(risk)));
}

export function getSeverity(score: number): SeverityLevel {
  if (score > 80) return 'extreme';
  if (score > 60) return 'high';
  if (score > 35) return 'moderate';
  return 'low';
}

export function generateWarnings(
  stateId: string,
  floodRisk: number,
  heatwaveRisk: number,
  landslideRisk: number,
  droughtRisk: number,
  record: ClimateMonthRecord
): WarningAlert[] {
  const alerts: WarningAlert[] = [];
  const time = `${record.month} ${record.year}`;

  if (floodRisk > 70) {
    alerts.push({
      id: `fl-d-${record.month}-${record.year}`,
      type: 'danger', category: 'Flood', riskCategory: 'flood',
      title: 'CRITICAL FLOOD WARNING',
      desc: `Severe flooding imminent. Rainfall at ${record.rainfall.toFixed(1)}mm and river levels high.`,
      time, severity: getSeverity(floodRisk), affectedArea: stateId, riskScore: floodRisk
    });
  } else if (floodRisk > 45) {
    alerts.push({
      id: `fl-w-${record.month}-${record.year}`,
      type: 'warning', category: 'Flood', riskCategory: 'flood',
      title: 'High Flood Risk',
      desc: `Elevated flood risk due to ${record.rainfall.toFixed(1)}mm rainfall.`,
      time, severity: getSeverity(floodRisk), affectedArea: stateId, riskScore: floodRisk
    });
  }

  if (heatwaveRisk > 70) {
    alerts.push({
      id: `hw-d-${record.month}-${record.year}`,
      type: 'danger', category: 'Heatwave', riskCategory: 'heatwave',
      title: 'SEVERE HEATWAVE ALERT',
      desc: `Dangerous heat conditions. Max temperatures hitting ${record.tempMax.toFixed(1)}°C.`,
      time, severity: getSeverity(heatwaveRisk), affectedArea: stateId, riskScore: heatwaveRisk
    });
  } else if (heatwaveRisk > 45) {
    alerts.push({
      id: `hw-w-${record.month}-${record.year}`,
      type: 'warning', category: 'Heatwave', riskCategory: 'heatwave',
      title: 'Heatwave Warning',
      desc: `High temperatures expected (${record.tempMax.toFixed(1)}°C).`,
      time, severity: getSeverity(heatwaveRisk), affectedArea: stateId, riskScore: heatwaveRisk
    });
  }

  if (landslideRisk > 70) {
    alerts.push({
      id: `ls-d-${record.month}-${record.year}`,
      type: 'danger', category: 'Landslide', riskCategory: 'landslide',
      title: 'EXTREME LANDSLIDE RISK',
      desc: `Saturated soil (${record.soilMoisture.toFixed(1)}%) in mountainous regions.`,
      time, severity: getSeverity(landslideRisk), affectedArea: stateId, riskScore: landslideRisk
    });
  } else if (landslideRisk > 45) {
    alerts.push({
      id: `ls-w-${record.month}-${record.year}`,
      type: 'warning', category: 'Landslide', riskCategory: 'landslide',
      title: 'Landslide Warning',
      desc: `Elevated landslide risk due to heavy rains.`,
      time, severity: getSeverity(landslideRisk), affectedArea: stateId, riskScore: landslideRisk
    });
  }

  if (droughtRisk > 70) {
    alerts.push({
      id: `dr-d-${record.month}-${record.year}`,
      type: 'danger', category: 'Drought', riskCategory: 'drought',
      title: 'CRITICAL DROUGHT WARNING',
      desc: `Severe water deficit. Soil moisture at critical ${record.soilMoisture.toFixed(1)}%.`,
      time, severity: getSeverity(droughtRisk), affectedArea: stateId, riskScore: droughtRisk
    });
  } else if (droughtRisk > 45) {
    alerts.push({
      id: `dr-w-${record.month}-${record.year}`,
      type: 'warning', category: 'Drought', riskCategory: 'drought',
      title: 'Drought Risk',
      desc: `Rainfall deficit detected. Monitor water usage.`,
      time, severity: getSeverity(droughtRisk), affectedArea: stateId, riskScore: droughtRisk
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: `sys-${record.month}-${record.year}`,
      type: 'success', category: 'System', riskCategory: 'flood', // arbitrary
      title: 'System Normative',
      desc: 'All regional environmental metrics are within safe operational boundaries.',
      time, severity: 'low', affectedArea: stateId, riskScore: 0
    });
  }

  return alerts;
}
