import { useEffect, useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { useProject } from '../../context/ProjectContext';
import { calculateWeightBalance, WeightCategory } from '../../utils/weightCalculator';
import { dbGet } from '../../data/db';
import { STORAGE_KEY_DIAGRAM } from '../electrical/planar/planarNodeNormalizers';
import { ElectricalBomSummary, calculateElectricalBom } from '../../utils/electrical/bomAndFuseSync';

export function useWeightsSummary(selectedCategory: WeightCategory | 'all', search: string) {
  const solar = useSolar();
  const { currentProject } = useProject();
  const [electricalBom, setElectricalBom] = useState<ElectricalBomSummary | null>(null);

  useEffect(() => {
    let active = true;
    dbGet<{ nodes?: any[]; edges?: any[] }>(STORAGE_KEY_DIAGRAM)
      .then((diagram) => {
        if (!active) return;
        if (diagram && Array.isArray(diagram.nodes) && Array.isArray(diagram.edges)) {
          setElectricalBom(calculateElectricalBom(diagram.nodes, diagram.edges));
        } else {
          setElectricalBom(null);
        }
      })
      .catch(() => {
        if (active) setElectricalBom(null);
      });
    return () => {
      active = false;
    };
  }, [currentProject?.id]);

  const summary = useMemo(() => {
    return calculateWeightBalance({
      structureMaterial: solar.structureMaterial,
      steelProfileUnit: solar.steelProfileUnit,
      metalonThickness40: solar.metalonThickness40,
      metalonThickness30: solar.metalonThickness30,
      stackLevels: solar.stackLevels,
      panelCount: solar.energyStats.panelCount || 4,
      level1: solar.level1,
      level2: solar.level2,
      activePanelPreset: solar.activePanelPreset,
      cargoBox: solar.cargoBox,
      activeCargoBoxPreset: solar.activeCargoBoxPreset,
      waterTank: solar.waterTank,
      underbodyWaterTank: solar.underbodyWaterTank,
      awning: solar.awning,
      showerTent: solar.showerTent,
      airConditioner: solar.airConditioner,
      internalGrid: solar.internalGrid,
      internalBoxes: solar.internalBoxes,
      activeBatteryPreset: solar.activeBatteryPreset,
      activeMpptPreset: solar.activeMpptPreset,
      activeB2bPreset: solar.activeB2bPreset,
      activeFridgePreset: solar.activeFridgePreset,
      activePortaPottiPreset: solar.activePortaPottiPreset,
      activeStovePreset: solar.activeStovePreset,
      activeSinkPreset: solar.activeSinkPreset,
      batteryPresets: solar.batteryPresets,
      mpptPresets: solar.mpptPresets,
      b2bPresets: solar.b2bPresets,
      fridgePresets: solar.fridgePresets,
      portaPottiPresets: solar.portaPottiPresets,
      stovePresets: solar.stovePresets,
      sinkPresets: solar.sinkPresets,
      b2bCharger: solar.b2bCharger,
      usinaCharger: solar.usinaCharger,
      cabinCargoItems: solar.cabinCargoItems,
      humanFigures: solar.humanFigures,
      slideRailType: solar.slideRailType,
      rackJointType: solar.rackJointType,
      includeOccupants: solar.includeOccupantsInWeight,
      isWaterFull: solar.isWaterWeightFull,
      isUnderbodyWaterFull: solar.isUnderbodyWaterWeightFull,
      isPortaPottiFull: solar.isPortaPottiWeightFull,
      isCargoBoxFull: solar.isCargoBoxWeightFull,
      electricalBom,
    });
  }, [
    solar.structureMaterial,
    solar.steelProfileUnit,
    solar.metalonThickness40,
    solar.metalonThickness30,
    solar.stackLevels,
    solar.energyStats.panelCount,
    solar.level1,
    solar.level2,
    solar.activePanelPreset,
    solar.cargoBox,
    solar.activeCargoBoxPreset,
    solar.waterTank,
    solar.underbodyWaterTank,
    solar.awning,
    solar.showerTent,
    solar.airConditioner,
    solar.internalGrid,
    solar.internalBoxes,
    solar.activeBatteryPreset,
    solar.activeMpptPreset,
    solar.activeB2bPreset,
    solar.activeFridgePreset,
    solar.activePortaPottiPreset,
    solar.activeStovePreset,
    solar.activeSinkPreset,
    solar.batteryPresets,
    solar.mpptPresets,
    solar.b2bPresets,
    solar.fridgePresets,
    solar.portaPottiPresets,
    solar.stovePresets,
    solar.sinkPresets,
    solar.b2bCharger,
    solar.usinaCharger,
    solar.cabinCargoItems,
    solar.humanFigures,
    solar.slideRailType,
    solar.rackJointType,
    solar.includeOccupantsInWeight,
    solar.isWaterWeightFull,
    solar.isUnderbodyWaterWeightFull,
    solar.isPortaPottiWeightFull,
    solar.isCargoBoxWeightFull,
    electricalBom,
  ]);

  const filteredItems = useMemo(() => {
    return summary.items.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        search.trim() === '' ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.location.toLowerCase().includes(search.toLowerCase()) ||
        item.specification.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [summary.items, selectedCategory, search]);

  return { solar, summary, filteredItems };
}
