import { useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { SolarTrayBuilder } from '../../three/SolarTrayBuilder';
import { calculateRackWeightItems } from '../../utils/rackWeightCalculator';
import { MIN_RACK_WIDTH_MM } from '../../three/solar/SolarDefaults';

export function useRackWeightAndHeight() {
  const {
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    rackJointType,
    stackLevels,
    energyStats,
    activePanelPreset,
    waterTank,
    cargoBox,
    activeCargoBoxPreset,
    awning,
    showerTent,
    level1,
    level2,
    isWaterWeightFull,
    setIsWaterWeightFull,
    isCargoBoxWeightFull,
    setIsCargoBoxWeightFull,
  } = useSolar();

  const [showWeightDetails, setShowWeightDetails] = useState<boolean>(false);

  // --- ESTIMATIVA DE PESO DO RACK (TETO DA FIAT DOBLÒ) SINCRONIZADA COM PESOS & CARGAS ---
  const rackWeightStats = useMemo(() => {
    const isSteel = structureMaterial === 'steel';
    const isAluTube = structureMaterial === 'aluminum_tube';
    const isTSlot = structureMaterial === 'aluminum';
    const isTelescopic = (cargoBox.isTelescopic !== false);
    const t40 = metalonThickness40 || 2.0;
    const t30 = metalonThickness30 || 1.5;
    const panelCount = energyStats.panelCount || 4;
    const panelUnitWeightKg = activePanelPreset?.weightKg ?? 1.8;

    const rackCalc = calculateRackWeightItems({
      structureMaterial,
      steelProfileUnit,
      metalonThickness40: t40,
      metalonThickness30: t30,
      slideRailType: slideRailType || 'window_profile',
      rackJointType: rackJointType || 'welded',
      stackLevels,
      panelCount,
      level1,
      level2,
      activePanelPreset,
      cargoBox,
      activeCargoBoxPreset,
      waterTank,
      awning,
      showerTent,
      isWaterFull: isWaterWeightFull,
      isCargoBoxFull: isCargoBoxWeightFull,
    });

    const getKg = (id: string) => rackCalc.items.find((i) => i.id === id)?.totalWeightKg ?? 0;

    const baseWeight = getKg('rack_base_frame');
    const slidingTotal = getKg('sliding_trays_slides');
    const bracketsWeight = getKg('rack_corner_brackets');
    const traysWeight = slidingTotal;
    const slidesWeight = 0;
    const structureWeight = +(baseWeight + slidingTotal + bracketsWeight).toFixed(1);
    const panelsWeight = getKg('solar_panels');
    const waterLiters = rackCalc.waterLiters;
    const pipeWeight = rackCalc.pipeWeightKg;
    const waterWeight = isWaterWeightFull ? waterLiters : 0;
    const waterSystemWeight = +(pipeWeight + waterWeight).toFixed(1);
    const cargoBoxTareKg = rackCalc.cargoBoxTareKg;
    const cargoBoxItemsKg = rackCalc.cargoBoxItemsWeightKg;
    const cargoBoxPotentialItemsKg = rackCalc.cargoBoxPotentialItemsWeightKg;
    const cargoBoxWeight = +(cargoBoxTareKg + cargoBoxItemsKg).toFixed(1);
    const awningWeight = getKg('awning');
    const showerTentWeight = getKg('shower_tent');
    const hardwareWeight = getKg('rack_hardware');

    const totalDry = +(structureWeight + panelsWeight + pipeWeight + cargoBoxWeight + awningWeight + showerTentWeight + hardwareWeight).toFixed(1);
    const totalFull = +(totalDry + waterLiters).toFixed(1);
    const activeTotal = isWaterWeightFull ? totalFull : totalDry;

    // Limites de Carga do Teto da Fiat Doblò
    const limitDynamicRoofKg = 100;
    const limitStaticRoofKg = 300;
    const pctDynamic = Math.round((activeTotal / limitDynamicRoofKg) * 100);
    const marginDynamicKg = +(limitDynamicRoofKg - activeTotal).toFixed(1);

    return {
      isSteel,
      isAluTube,
      isTSlot,
      isTelescopic,
      structureWeight,
      baseWeight,
      traysWeight,
      slidesWeight,
      panelCount,
      panelUnitWeightKg,
      panelsWeight,
      waterEnabled: waterTank.enabled,
      waterDiameterMm: waterTank.diameterMm,
      waterLengthMm: waterTank.lengthMm,
      waterLiters,
      pipeWeight,
      waterWeight,
      waterSystemWeight,
      cargoBoxEnabled: cargoBox.enabled,
      cargoBoxTareKg,
      cargoBoxItemsKg,
      cargoBoxPotentialItemsKg,
      cargoBoxWeight,
      isCargoBoxWeightFull,
      awningEnabled: awning.enabled,
      awningWeight,
      awningType: awning.type,
      showerTentEnabled: showerTent.enabled,
      showerTentWeight,
      hardwareWeight,
      totalDry,
      totalFull,
      activeTotal,
      limitDynamicRoofKg,
      limitStaticRoofKg,
      pctDynamic,
      marginDynamicKg,
      t40,
      t30
    };
  }, [
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    rackJointType,
    stackLevels,
    level1,
    level2,
    energyStats.panelCount,
    activePanelPreset,
    waterTank,
    isWaterWeightFull,
    isCargoBoxWeightFull,
    cargoBox,
    activeCargoBoxPreset,
    awning,
    showerTent
  ]);

  // --- ESTIMATIVA DE ALTURA & GABARITO DO CONJUNTO (CONTRAN RES. 955/2022) ---
  const rackHeightStats = useMemo(() => {
    const baseProfileMm = 40;
    let cargoBoxH_Mm = 0;
    let verticalLiftMm = 0;
    let clearanceHingesMm = 0;
    const isTelescopic = (cargoBox.isTelescopic !== false);

    if (cargoBox.enabled) {
      cargoBoxH_Mm = cargoBox.height || 330;
      clearanceHingesMm = 5;
      const maxLiftMm = isTelescopic ? Math.max(60, cargoBoxH_Mm - 100) : 0;
      verticalLiftMm = isTelescopic ? Math.min(maxLiftMm, Math.max(0, cargoBox.verticalLiftMm || 0)) : 0;
    }

    const isL1Fixed = !level1?.direction || level1.direction === 'fixed' || (level1 as any).slideDirection === 'fixed';
    const isL2Fixed = !level2?.direction || level2.direction === 'fixed' || (level2 as any).slideDirection === 'fixed';
    const subLevelsH_Mm =
      (!isL1Fixed && Boolean(level1?.subLevels) ? 40 : 0) +
      (stackLevels >= 2 && !isL2Fixed && Boolean(level2?.subLevels) ? 40 : 0);
    const l1H_Mm = (stackLevels === 1 && isL1Fixed) ? 0 : 40;
    const l2H_Mm = stackLevels >= 2 ? (isL2Fixed ? 30 : 40) : 0;
    const l3H_Mm = stackLevels === 3 ? 30 : 0;
    const solarTraysH_Mm = l1H_Mm + l2H_Mm + l3H_Mm + subLevelsH_Mm;
    const panelThicknessMm = Math.round((activePanelPreset?.thickness ?? 0.003) * 1000);

    const totalRackHeightMm = baseProfileMm + cargoBoxH_Mm + clearanceHingesMm + verticalLiftMm + solarTraysH_Mm + panelThicknessMm;
    const totalRackHeightCm = +(totalRackHeightMm / 10).toFixed(1);
    const totalRackHeightM = +(totalRackHeightMm / 1000).toFixed(2);

    const limitContranMm = 500;
    const limitContranCm = 50.0;

    const diffMm = totalRackHeightMm - limitContranMm;
    const diffCm = +(diffMm / 10).toFixed(1);
    const pctOfLimit = Math.round((totalRackHeightMm / limitContranMm) * 100);
    const isAboveLimit = totalRackHeightMm > limitContranMm;
    const pctAbove = isAboveLimit ? Math.round(((totalRackHeightMm - limitContranMm) / limitContranMm) * 100) : 0;

    const vehicleBaseHeightM = 1.84;
    const totalVehicleHeightM = +(vehicleBaseHeightM + totalRackHeightM).toFixed(2);
    const totalVehicleHeightCm = Math.round(totalVehicleHeightM * 100);

    return {
      baseProfileMm,
      cargoBoxH_Mm,
      clearanceHingesMm,
      verticalLiftMm,
      solarTraysH_Mm,
      panelThicknessMm,
      totalRackHeightMm,
      totalRackHeightCm,
      totalRackHeightM,
      limitContranMm,
      limitContranCm,
      diffMm,
      diffCm,
      pctOfLimit,
      isAboveLimit,
      pctAbove,
      vehicleBaseHeightM,
      totalVehicleHeightM,
      totalVehicleHeightCm
    };
  }, [
    cargoBox.enabled,
    cargoBox.height,
    cargoBox.verticalLiftMm,
    cargoBox.isTelescopic,
    stackLevels,
    activePanelPreset?.thickness,
    level1?.subLevels,
    level2,
    level2?.direction,
    (level2 as any)?.slideDirection
  ]);

  // --- ESTIMATIVA DE LARGURA DO RACK & PLACAS vs LIMITE DA CARROCERIA (FIAT DOBLÒ) ---
  const rackWidthStats = useMemo(() => {
    const pSpecs = activePanelPreset ?? { width: 0.59, length: 0.875, thickness: 0.003 };
    const l1Dir = (level1 as any)?.slideDirection ?? level1?.direction;
    const isL1Fixed = !l1Dir || l1Dir === 'fixed';
    const isSingleFixedLevel = (stackLevels === 1 && isL1Fixed);
    const dimsL1 = SolarTrayBuilder.calculateTrayDimensions(level1.panels, level1.orientation, pSpecs);
    const dimsL2 = stackLevels === 2
      ? SolarTrayBuilder.calculateTrayDimensions(level2.panels, level2.orientation, pSpecs)
      : dimsL1;

    const trayWidthL1Mm = Math.round(dimsL1.trayWidth * 1000);
    const trayWidthL2Mm = stackLevels === 2 ? Math.round(dimsL2.trayWidth * 1000) : 0;
    const maxSolarWidthMm = Math.max(trayWidthL1Mm, trayWidthL2Mm);

    // Folga lateral para gavetas e trilhos de correr (30mm de cada lado = 60mm) quando não é 1 nível fixo
    const neededRackWidthMm = isSingleFixedLevel
      ? Math.max(MIN_RACK_WIDTH_MM, maxSolarWidthMm)
      : Math.max(MIN_RACK_WIDTH_MM, maxSolarWidthMm + 60);

    // Largura do subchassi (baú de teto + caixa d'água opcional em U)
    let subchassisWidthMm = MIN_RACK_WIDTH_MM;
    const isWaterOutside = Boolean(waterTank.enabled && waterTank.pipePlacement === 'outside');
    const waterDiamMm = Math.max(80, Math.min(350, Math.round(waterTank.diameterMm || 200)));
    if (cargoBox.enabled) {
      const boxWMm = cargoBox.width || activeCargoBoxPreset?.width || 1000;
      if (waterTank.enabled && !isWaterOutside) {
        subchassisWidthMm = Math.max(MIN_RACK_WIDTH_MM, boxWMm + 2 * waterDiamMm + 20);
      } else {
        subchassisWidthMm = Math.max(MIN_RACK_WIDTH_MM, boxWMm + 80 + 60);
      }
    }

    const rackWidthMm = cargoBox.enabled
      ? Math.max(subchassisWidthMm, neededRackWidthMm)
      : neededRackWidthMm;

    const outsideWaterWidthMm = isWaterOutside
      ? (subchassisWidthMm + 2 * (waterDiamMm + 8))
      : 0;
    const effectiveWidthMm = Math.max(maxSolarWidthMm, rackWidthMm, outsideWaterWidthMm);
    const effectiveWidthM = +(effectiveWidthMm / 1000).toFixed(3);
    const effectiveWidthCm = +(effectiveWidthMm / 10).toFixed(1);

    // Limite máximo da carroceria da Fiat Doblò (sem retrovisores - CONTRAN Res. 349/2010): 1.72 m (1720 mm)
    const limitVehicleWidthMm = 1720;
    const limitVehicleWidthM = 1.72;
    const limitVehicleWidthCm = 172.0;

    const diffMm = effectiveWidthMm - limitVehicleWidthMm;
    const diffCm = +(diffMm / 10).toFixed(1);
    const pctOfLimit = Math.round((effectiveWidthMm / limitVehicleWidthMm) * 100);
    const isAboveLimit = effectiveWidthMm > limitVehicleWidthMm;
    const pctAbove = isAboveLimit ? Math.round(((effectiveWidthMm - limitVehicleWidthMm) / limitVehicleWidthMm) * 100) : 0;

    // Folga lateral até a borda da lataria em cada lado
    const marginSideMm = Math.max(0, Math.round((limitVehicleWidthMm - effectiveWidthMm) / 2));
    const marginSideCm = +(marginSideMm / 10).toFixed(1);

    return {
      trayWidthL1Mm,
      trayWidthL2Mm,
      maxSolarWidthMm,
      rackWidthMm,
      effectiveWidthMm,
      effectiveWidthM,
      effectiveWidthCm,
      limitVehicleWidthMm,
      limitVehicleWidthM,
      limitVehicleWidthCm,
      diffMm,
      diffCm,
      pctOfLimit,
      isAboveLimit,
      pctAbove,
      marginSideMm,
      marginSideCm
    };
  }, [
    level1.panels,
    level1.orientation,
    level1.direction,
    (level1 as any)?.slideDirection,
    level2.panels,
    level2.orientation,
    stackLevels,
    activePanelPreset,
    cargoBox.enabled,
    cargoBox.width,
    activeCargoBoxPreset?.width,
    waterTank.enabled,
    waterTank.diameterMm,
    waterTank.pipePlacement
  ]);

  // --- ESTIMATIVA DE COMPRIMENTO DO RACK & PLACAS vs LIMITE DA CARROCERIA (CONTRAN RES. 955/2022) ---
  const rackLengthStats = useMemo(() => {
    const pSpecs = activePanelPreset ?? { width: 0.59, length: 0.875, thickness: 0.003 };
    const dimsL1 = SolarTrayBuilder.calculateTrayDimensions(level1.panels, level1.orientation, pSpecs);
    const dimsL2 = stackLevels === 2
      ? SolarTrayBuilder.calculateTrayDimensions(level2.panels, level2.orientation, pSpecs)
      : dimsL1;

    const trayLengthL1Mm = Math.round(dimsL1.trayLength * 1000);
    const trayLengthL2Mm = stackLevels === 2 ? Math.round(dimsL2.trayLength * 1000) : 0;
    const maxSolarLengthMm = Math.max(trayLengthL1Mm, trayLengthL2Mm);

    const isWaterOutside = Boolean(waterTank.enabled && waterTank.pipePlacement === 'outside');
    const waterDiamMm = Math.max(80, Math.min(350, Math.round(waterTank.diameterMm || 200)));

    let subchassisLengthMm = 1800;
    if (cargoBox.enabled) {
      const boxLMm = cargoBox.length || activeCargoBoxPreset?.length || 1600;
      if (waterTank.enabled && !isWaterOutside) {
        subchassisLengthMm = Math.max(1800, Math.round(boxLMm * 1.025 + waterDiamMm + 80 + 35));
      } else {
        subchassisLengthMm = Math.max(1800, Math.round(boxLMm * 1.025 + 80 + 35));
      }
    }

    const rackLengthMm = cargoBox.enabled
      ? Math.max(subchassisLengthMm, maxSolarLengthMm, 1800)
      : Math.max(maxSolarLengthMm, 1800);

    const outsideWaterLengthMm = isWaterOutside
      ? (subchassisLengthMm + waterDiamMm + 8)
      : 0;
    const effectiveLengthMm = Math.max(maxSolarLengthMm, rackLengthMm, outsideWaterLengthMm);
    const effectiveLengthCm = +(effectiveLengthMm / 10).toFixed(1);
    const effectiveLengthM = +(effectiveLengthMm / 1000).toFixed(2);

    // Limite máximo da carroceria da Fiat Doblò (para-choque a para-choque - CONTRAN Res. 955/2022): 4.33 m (4330 mm)
    const limitVehicleLengthMm = 4330;
    const limitVehicleLengthCm = 433.0;
    const roofLengthMm = 2350; // Vão útil aproximado do teto da Doblò (para-brisa à traseira)

    const diffMm = effectiveLengthMm - limitVehicleLengthMm;
    const diffCm = +(diffMm / 10).toFixed(1);
    const pctOfLimit = Math.round((effectiveLengthMm / limitVehicleLengthMm) * 100);
    const isAboveLimit = effectiveLengthMm > limitVehicleLengthMm;
    const isAboveRoof = effectiveLengthMm > roofLengthMm;
    const pctAbove = isAboveLimit ? Math.round(((effectiveLengthMm - limitVehicleLengthMm) / limitVehicleLengthMm) * 100) : 0;

    return {
      trayLengthL1Mm,
      trayLengthL2Mm,
      maxSolarLengthMm,
      subchassisLengthMm,
      rackLengthMm,
      effectiveLengthMm,
      effectiveLengthCm,
      effectiveLengthM,
      limitVehicleLengthMm,
      limitVehicleLengthCm,
      roofLengthMm,
      diffMm,
      diffCm,
      pctOfLimit,
      isAboveLimit,
      isAboveRoof,
      pctAbove
    };
  }, [
    level1.panels,
    level1.orientation,
    level2.panels,
    level2.orientation,
    stackLevels,
    activePanelPreset,
    cargoBox.enabled,
    cargoBox.length,
    activeCargoBoxPreset?.length,
    waterTank.enabled,
    waterTank.diameterMm,
    waterTank.pipePlacement
  ]);

  return {
    isWaterWeightFull,
    setIsWaterWeightFull,
    isCargoBoxWeightFull,
    setIsCargoBoxWeightFull,
    showWeightDetails,
    setShowWeightDetails,
    rackWeightStats,
    rackHeightStats,
    rackWidthStats,
    rackLengthStats,
  };
}
