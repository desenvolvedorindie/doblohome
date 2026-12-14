import { dbGet, dbSet } from '../../data/db';
import {
  SavedConfig,
  SolarPanelPreset,
  CargoBoxPreset,
  InternalGridConfig,
  InternalBoxItem,
  PartsGroupFilter,
  ProjectData,
  DEFAULT_AIR_CONDITIONER_CONFIG
} from '../../types';
import { DEFAULT_CEILING_CONFIG, DEFAULT_INTERNAL_GRID } from '../../data/internalBoxesPresets';
import { ProjectManager } from '../../data/projectManager';

import {
  loadActivePresetId,
  saveActivePresetId,
  reconcilePanelPresets,
  savePanelPresets
} from '../../data/solarPanelPresets';
import {
  loadActiveCargoPresetId,
  saveActiveCargoPresetId
} from '../../data/cargoBoxPresets';
import {
  loadActiveFridgePresetId,
  saveActiveFridgePresetId
} from '../../data/fridgePresets';
import {
  loadActivePortaPottiPresetId,
  saveActivePortaPottiPresetId
} from '../../data/portaPottiPresets';
import {
  loadActiveStovePresetId,
  saveActiveStovePresetId
} from '../../data/stovePresets';
import {
  loadBatteryPresets,
  loadActiveBatteryPresetId,
  saveActiveBatteryPresetId
} from '../../data/batteryPresets';
import {
  loadActiveMpptPresetId,
  saveActiveMpptPresetId
} from '../../data/mpptPresets';
import {
  loadB2bPresets,
  loadActiveB2bPresetId,
  saveActiveB2bPresetId
} from '../../data/b2bPresets';
import {
  saveActiveWaterPumpPresetId
} from '../../data/waterPumpPresets';
import {
  saveActiveInverterPresetId
} from '../../data/inverterPresets';

export interface RestoreHandlers {
  setStackLevelsState: (val: any) => void;
  setLevel1State: (val: any) => void;
  setLevel2State: (val: any) => void;
  setLevel3State?: (val: any) => void;
  setStructureMaterialState: (val: any) => void;
  setSteelProfileUnitState: (val: any) => void;
  setAluminumColorState: (val: any) => void;
  setMetalonColorState: (val: any) => void;
  setMetalonWallThicknessState: (val: any) => void;
  setMetalonThickness40State: (val: any) => void;
  setMetalonThickness30State: (val: any) => void;
  setPanelSpacingMmState?: (val: any) => void;
  setPanelFrameGapMmState?: (val: any) => void;
  setSlideRailTypeState?: (val: any) => void;
  setRackJointTypeState?: (val: any) => void;
  setCargoBoxState: (val: any) => void;
  setCabinCargoItemsState?: (val: any) => void;
  setWaterTankState: (val: any) => void;
  setUnderbodyWaterTankState?: (val: any) => void;
  setAwningState: (val: any) => void;
  setShowerTentState?: (val: any) => void;
  setAirConditionerState?: (val: any) => void;
  setStarlinkMiniState?: (val: any) => void;
  setTvMonitorState?: (val: any) => void;
  setCabinFansState?: (val: any) => void;
  setIsWaterWeightFullState?: (val: boolean) => void;
  setIsUnderbodyWaterWeightFullState?: (val: boolean) => void;
  setIsCargoBoxWeightFullState?: (val: boolean) => void;
  setIsPortaPottiWeightFullState?: (val: boolean) => void;
  setIncludeOccupantsInWeightState?: (val: boolean) => void;
  setB2BCharger: (updater: (prev: any) => any) => void;
  setActivePanelPresetIdState: (val: string) => void;
  setActiveCargoPresetIdState: (val: string) => void;
  setActiveFridgePresetIdState?: (val: string) => void;
  setActivePortaPottiPresetIdState?: (val: string) => void;
  setActiveStovePresetIdState?: (val: string) => void;
  setActiveBatteryPresetIdState?: (val: string) => void;
  setActiveMpptPresetIdState?: (val: string) => void;
  setActiveB2bPresetIdState?: (val: string) => void;
  setActiveWaterPumpPresetIdState?: (val: string) => void;
  setActiveInverterPresetIdState?: (val: string) => void;
  setOffsetZState: (val: number) => void;
  setOffsetYState: (val: number) => void;
  setExpansionProgressState: (val: number) => void;
  setPanelPresetsState: (val: any) => void;
  setCargoBoxPresetsState: (val: any) => void;
  setInternalGridState: (val: any) => void;
  setInternalBoxesState: (val: any) => void;
  setPartsFilterState: (val: any) => void;
  setIsVehicleVisibleState?: (val: boolean) => void;
  setIsPanelsVisibleState?: (val: boolean) => void;
  setIsCargoBoxVisibleState?: (val: boolean) => void;
  setIsWaterTankVisibleState?: (val: boolean) => void;
  setIsUnderbodyWaterTankVisibleState?: (val: boolean) => void;
  setIsBaseRackVisibleState?: (val: boolean) => void;
  setIsTraysVisibleState?: (val: boolean) => void;
  setIsRailsVisibleState?: (val: boolean) => void;
  setIsAwningVisibleState?: (val: boolean) => void;
  setIsAirConditionerVisibleState?: (val: boolean) => void;
  setIsAirConditionerStructureVisibleState?: (val: boolean) => void;
  setIsCorkVisibleState?: (val: boolean) => void;
  setVehicleOpacityState?: (val: number) => void;
  setIsDimensionsVisibleState?: (val: boolean) => void;
  setIsTransparentState?: (val: boolean) => void;
  setIsSoundEnabledState?: (val: boolean) => void;
  setIsTechnicalDrawingState?: (val: boolean) => void;
  setShowWeldBeadsState?: (val: boolean) => void;
  loadPanelPresets?: () => SolarPanelPreset[];
  loadCargoBoxPresets?: () => CargoBoxPreset[];
  sceneManager?: any;
  updateCalculations?: () => void;
}

/**
 * Lê de forma síncrona a última configuração salva do localStorage para inicialização
 * instantânea de estado (evita race condition e perda de painéis no reload/F5/HMR).
 */
export function getSavedConfigSync(): Partial<SavedConfig> | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem('doblo_solar_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignora erro de JSON ou acesso
  }
  return null;
}

export class SolarPersistence {
  /**
   * Aplica diretamente um objeto de dados de projeto (ProjectData) no estado da aplicação e 3D
   */
  static applyProjectData(data: ProjectData, handlers: RestoreHandlers) {
    if (!data) return;
    const cfg = data.config;

    if (cfg) {
      if (cfg.stackLevels === 1 || cfg.stackLevels === 2 || cfg.stackLevels === 3) {
        handlers.setStackLevelsState(cfg.stackLevels);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setStackLevels(cfg.stackLevels);
        }
      }
      if (cfg.level1 && typeof cfg.level1.panels === 'number' && [1, 2, 3, 4].includes(cfg.level1.panels)) {
        handlers.setLevel1State(cfg.level1);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setLevel1Panels?.(cfg.level1.panels);
          if (cfg.level1.direction) handlers.sceneManager.solarSystem?.setLevel1Direction?.(cfg.level1.direction);
          if (cfg.level1.orientation) handlers.sceneManager.solarSystem?.setLevel1Orientation?.(cfg.level1.orientation);
          if (typeof cfg.level1.subLevels === 'boolean') handlers.sceneManager.solarSystem?.setLevel1SubLevels?.(cfg.level1.subLevels);
        }
      }
      if (cfg.level2 && typeof cfg.level2.panels === 'number' && [1, 2, 3, 4].includes(cfg.level2.panels)) {
        handlers.setLevel2State(cfg.level2);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setLevel2Panels?.(cfg.level2.panels);
          if (cfg.level2.direction) handlers.sceneManager.solarSystem?.setLevel2Direction?.(cfg.level2.direction);
          if (cfg.level2.orientation) handlers.sceneManager.solarSystem?.setLevel2Orientation?.(cfg.level2.orientation);
          if (typeof cfg.level2.subLevels === 'boolean') handlers.sceneManager.solarSystem?.setLevel2SubLevels?.(cfg.level2.subLevels);
        }
      }
      if (cfg.level3 && typeof cfg.level3.panels === 'number' && [1, 2, 3, 4].includes(cfg.level3.panels)) {
        handlers.setLevel3State?.(cfg.level3);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setLevel3Panels?.(cfg.level3.panels);
          if (cfg.level3.direction) handlers.sceneManager.solarSystem?.setLevel3Direction?.(cfg.level3.direction);
          if (cfg.level3.orientation) handlers.sceneManager.solarSystem?.setLevel3Orientation?.(cfg.level3.orientation);
        }
      }
      if (cfg.structureMaterial) {
        handlers.setStructureMaterialState(cfg.structureMaterial);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setStructureMaterial(cfg.structureMaterial);
        }
      }
      if (cfg.steelProfileUnit) {
        handlers.setSteelProfileUnitState(cfg.steelProfileUnit);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setSteelProfileUnit(cfg.steelProfileUnit);
        }
      }
      if (cfg.aluminumColor) handlers.setAluminumColorState(cfg.aluminumColor);
      if (cfg.metalonColor) handlers.setMetalonColorState(cfg.metalonColor);
      if (cfg.slideRailType && handlers.setSlideRailTypeState) {
        handlers.setSlideRailTypeState(cfg.slideRailType);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setSlideRailType(cfg.slideRailType);
        }
      }
      if (cfg.rackJointType && handlers.setRackJointTypeState) {
        handlers.setRackJointTypeState(cfg.rackJointType);
        if (handlers.sceneManager?.solarSystem?.setRackJointType) {
          handlers.sceneManager.solarSystem.setRackJointType(cfg.rackJointType);
        }
      }
      if (cfg.metalonWallThickness !== undefined) handlers.setMetalonWallThicknessState(cfg.metalonWallThickness);
      if (cfg.metalonThickness40 !== undefined) handlers.setMetalonThickness40State(cfg.metalonThickness40);
      if (cfg.metalonThickness30 !== undefined) handlers.setMetalonThickness30State(cfg.metalonThickness30);
      if (cfg.panelSpacingMm !== undefined && handlers.setPanelSpacingMmState) handlers.setPanelSpacingMmState(cfg.panelSpacingMm);
      if (cfg.panelFrameGapMm !== undefined && handlers.setPanelFrameGapMmState) handlers.setPanelFrameGapMmState(cfg.panelFrameGapMm);
      if ((cfg.panelSpacingMm !== undefined || cfg.panelFrameGapMm !== undefined) && handlers.sceneManager?.solarSystem?.setPanelSpacing) {
        handlers.sceneManager.solarSystem.setPanelSpacing(cfg.panelSpacingMm ?? 1.0, cfg.panelFrameGapMm ?? 1.0);
      }

      if (cfg.cargoBox) {
        const maxLift = Math.max(60, Math.floor(((cfg.cargoBox.height || 330) - 100) / 10) * 10);
        const nextCargo = {
          ...cfg.cargoBox,
          verticalLiftMm: Math.max(0, Math.min(maxLift, cfg.cargoBox.verticalLiftMm || 0))
        };
        handlers.setCargoBoxState(nextCargo);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setCargoBox(nextCargo);
        }
      }
      if (handlers.setCabinCargoItemsState) {
        handlers.setCabinCargoItemsState(Array.isArray(cfg.cabinCargoItems) ? cfg.cabinCargoItems : []);
      }
      if (cfg.waterTank) {
        const nextWater = {
          enabled: Boolean(cfg.waterTank.enabled),
          lengthMm: Math.max(400, Math.min(2200, Math.round(cfg.waterTank.lengthMm || 2200))),
          diameterMm: Math.max(80, Math.min(350, Math.round(cfg.waterTank.diameterMm || 200))),
          connectionPosition: cfg.waterTank.connectionPosition === 'rear' ? 'rear' as const : 'front' as const,
          inletLocation: cfg.waterTank.inletLocation === 'lateral' ? 'lateral' as const : 'transverse' as const,
          connectionSide: (cfg.waterTank.connectionSide === 'left' || cfg.waterTank.connectionSide === 'right') ? cfg.waterTank.connectionSide : 'center' as const,
          teeOffsetMm: typeof cfg.waterTank.teeOffsetMm === 'number' ? cfg.waterTank.teeOffsetMm : 0,
          lateralTeePosition: (cfg.waterTank.lateralTeePosition === 'front' || cfg.waterTank.lateralTeePosition === 'rear') ? cfg.waterTank.lateralTeePosition : 'middle' as const,
          lateralTeeOffsetMm: typeof cfg.waterTank.lateralTeeOffsetMm === 'number' ? cfg.waterTank.lateralTeeOffsetMm : 0,
          outletFaucetSide: cfg.waterTank.outletFaucetSide || ('right' as const)
        };
        handlers.setWaterTankState(nextWater);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setWaterTank(nextWater);
        }
      }
      if (cfg.awning) {
        handlers.setAwningState(cfg.awning);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem.setAwningConfig(cfg.awning);
        }
      }
      if (cfg.showerTent && handlers.setShowerTentState) {
        handlers.setShowerTentState(cfg.showerTent);
        if (handlers.sceneManager?.solarSystem?.setShowerTentConfig) {
          handlers.sceneManager.solarSystem.setShowerTentConfig(cfg.showerTent);
        }
      }
      if (cfg.airConditioner && handlers.setAirConditionerState) {
        const mergedAc = { ...DEFAULT_AIR_CONDITIONER_CONFIG, ...cfg.airConditioner };
        handlers.setAirConditionerState(mergedAc);
        if (handlers.sceneManager?.setAirConditionerConfig) {
          handlers.sceneManager.setAirConditionerConfig(mergedAc);
        }
      }
      if (cfg.starlinkMini && handlers.setStarlinkMiniState) {
        const loadedSl = cfg.starlinkMini.offsetXMm === -100 ? { ...cfg.starlinkMini, offsetXMm: -360 } : cfg.starlinkMini;
        handlers.setStarlinkMiniState(loadedSl);
        if (handlers.sceneManager?.solarSystem?.setStarlinkMiniConfig) {
          handlers.sceneManager.solarSystem.setStarlinkMiniConfig(loadedSl);
        }
      }
      if (cfg.tvMonitor && handlers.setTvMonitorState) {
        const loadedTv = cfg.tvMonitor.voltage === 12.8 ? { ...cfg.tvMonitor, voltage: 19 } : cfg.tvMonitor;
        handlers.setTvMonitorState(loadedTv);
        if (handlers.sceneManager?.setTvMonitorConfig) {
          handlers.sceneManager.setTvMonitorConfig(loadedTv);
        }
      }
      if (cfg.cabinFans && handlers.setCabinFansState) {
        handlers.setCabinFansState(cfg.cabinFans);
        if (handlers.sceneManager?.setCabinFansConfig) {
          handlers.sceneManager.setCabinFansConfig(cfg.cabinFans);
        }
      }
      if (cfg.isWaterWeightFull !== undefined && handlers.setIsWaterWeightFullState) {
        handlers.setIsWaterWeightFullState(cfg.isWaterWeightFull);
      }
      if (cfg.isUnderbodyWaterWeightFull !== undefined && handlers.setIsUnderbodyWaterWeightFullState) {
        handlers.setIsUnderbodyWaterWeightFullState(cfg.isUnderbodyWaterWeightFull);
      }
      if (cfg.isCargoBoxWeightFull !== undefined && handlers.setIsCargoBoxWeightFullState) {
        handlers.setIsCargoBoxWeightFullState(cfg.isCargoBoxWeightFull);
      }
      if (cfg.isPortaPottiWeightFull !== undefined && handlers.setIsPortaPottiWeightFullState) {
        handlers.setIsPortaPottiWeightFullState(cfg.isPortaPottiWeightFull);
      }
      if (cfg.includeOccupantsInWeight !== undefined && handlers.setIncludeOccupantsInWeightState) {
        handlers.setIncludeOccupantsInWeightState(cfg.includeOccupantsInWeight);
      }
      if (cfg.underbodyWaterTank && handlers.setUnderbodyWaterTankState) {
        handlers.setUnderbodyWaterTankState(cfg.underbodyWaterTank);
        if (handlers.sceneManager?.setUnderbodyWaterTankConfig) {
          handlers.sceneManager.setUnderbodyWaterTankConfig(cfg.underbodyWaterTank);
        }
      }
      if (cfg.b2bEngineHours !== undefined) {
        handlers.setB2BCharger((prev: any) => ({ ...prev, engineHoursPerDay: cfg.b2bEngineHours! }));
      }
      if (cfg.panelPresetId) {
        handlers.setActivePanelPresetIdState(cfg.panelPresetId);
        saveActivePresetId(cfg.panelPresetId);
        if (handlers.loadPanelPresets && handlers.sceneManager) {
          const found = handlers.loadPanelPresets().find((p) => p.id === cfg.panelPresetId);
          if (found) {
            handlers.sceneManager.solarSystem.setPanelSpecs({
              width: found.width,
              length: found.length,
              thickness: found.thickness,
              weightKg: found.weightKg,
              powerWatts: found.powerWatts,
              voc: found.voc,
              vmp: found.vmp,
              isc: found.isc,
              imp: found.imp,
              name: found.name,
              cellCount: found.cellCount,
              cols: found.cols,
              rows: found.rows,
              hasAluminumFrame: found.hasAluminumFrame,
              frameProfileMm: found.frameProfileMm,
              frameWidthMm: found.frameWidthMm,
              frameColor: found.frameColor
            });
          }
        }
      }
      if (cfg.cargoBoxPresetId) {
        handlers.setActiveCargoPresetIdState(cfg.cargoBoxPresetId);
        saveActiveCargoPresetId(cfg.cargoBoxPresetId);
      }
      if (cfg.fridgePresetId) {
        handlers.setActiveFridgePresetIdState?.(cfg.fridgePresetId);
        saveActiveFridgePresetId(cfg.fridgePresetId);
      }
      if (cfg.portaPottiPresetId) {
        handlers.setActivePortaPottiPresetIdState?.(cfg.portaPottiPresetId);
        saveActivePortaPottiPresetId(cfg.portaPottiPresetId);
      }
      if (cfg.stovePresetId) {
        handlers.setActiveStovePresetIdState?.(cfg.stovePresetId);
        saveActiveStovePresetId(cfg.stovePresetId);
      }
      if (cfg.batteryPresetId) {
        handlers.setActiveBatteryPresetIdState?.(cfg.batteryPresetId);
        saveActiveBatteryPresetId(cfg.batteryPresetId);
        if (handlers.sceneManager?.solarSim) {
          const found = loadBatteryPresets().find((p) => p.id === cfg.batteryPresetId);
          if (found) {
            handlers.sceneManager.solarSim.setBatterySpecs(found.capacityAh, found.voltageNominal);
          }
        }
      }
      if (cfg.mpptPresetId) {
        handlers.setActiveMpptPresetIdState?.(cfg.mpptPresetId);
        saveActiveMpptPresetId(cfg.mpptPresetId);
      }
      if (cfg.b2bPresetId) {
        handlers.setActiveB2bPresetIdState?.(cfg.b2bPresetId);
        saveActiveB2bPresetId(cfg.b2bPresetId);
        const found = loadB2bPresets().find((p) => p.id === cfg.b2bPresetId);
        if (found) {
          handlers.setB2BCharger((prev: any) => ({
            ...prev,
            chargingAmps: found.chargingAmps,
            voltageIn: found.voltageIn,
            voltageOut: found.voltageOut,
            watts: Math.round(found.chargingAmps * found.voltageOut)
          }));
        }
      }
      if (cfg.waterPumpPresetId) {
        handlers.setActiveWaterPumpPresetIdState?.(cfg.waterPumpPresetId);
        saveActiveWaterPumpPresetId(cfg.waterPumpPresetId);
      }
      if (cfg.inverterPresetId) {
        handlers.setActiveInverterPresetIdState?.(cfg.inverterPresetId);
        saveActiveInverterPresetId(cfg.inverterPresetId);
      }
      if (cfg.offsetZ !== undefined) {
        let zVal = cfg.offsetZ > 0.1 ? -cfg.offsetZ : cfg.offsetZ;
        if (Math.abs(zVal - (-0.68)) < 0.01) {
          zVal = -1.20;
        }
        handlers.setOffsetZState(zVal);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setGroupOffsetZ?.(zVal);
        }
      }
      if (cfg.offsetY !== undefined) {
        let safeOffsetY = Math.max(-0.30, Math.min(0.50, cfg.offsetY));
        if (Math.abs(safeOffsetY) < 0.001) {
          safeOffsetY = -0.14;
        }
        handlers.setOffsetYState(safeOffsetY);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setGroupOffsetY?.(safeOffsetY);
        }
      }
      if (cfg.expansionProgress !== undefined) {
        handlers.setExpansionProgressState(cfg.expansionProgress);
        if (handlers.sceneManager) {
          handlers.sceneManager.setExpansion?.(cfg.expansionProgress);
        }
      }
      if (cfg.isVehicleVisible !== undefined && handlers.setIsVehicleVisibleState) {
        handlers.setIsVehicleVisibleState(cfg.isVehicleVisible);
        if (handlers.sceneManager?.setVehicleVisible) {
          handlers.sceneManager.setVehicleVisible(cfg.isVehicleVisible);
        } else if (handlers.sceneManager?.vehicle?.setVisible && handlers.sceneManager.viewMode === 'assembled') {
          handlers.sceneManager.vehicle.setVisible(cfg.isVehicleVisible);
        }
      }
      if (cfg.isPanelsVisible !== undefined && handlers.setIsPanelsVisibleState) {
        handlers.setIsPanelsVisibleState(cfg.isPanelsVisible);
        if (handlers.sceneManager?.solarSystem?.setPanelsVisible) {
          handlers.sceneManager.solarSystem.setPanelsVisible(cfg.isPanelsVisible);
        }
      }
      if (cfg.isCargoBoxVisible !== undefined && handlers.setIsCargoBoxVisibleState) {
        handlers.setIsCargoBoxVisibleState(cfg.isCargoBoxVisible);
        if (handlers.sceneManager?.solarSystem?.setCargoBoxVisible) {
          handlers.sceneManager.solarSystem.setCargoBoxVisible(cfg.isCargoBoxVisible);
        }
      }
      if (cfg.isWaterTankVisible !== undefined && handlers.setIsWaterTankVisibleState) {
        handlers.setIsWaterTankVisibleState(cfg.isWaterTankVisible);
        if (handlers.sceneManager?.solarSystem?.setWaterTankVisible) {
          handlers.sceneManager.solarSystem.setWaterTankVisible(cfg.isWaterTankVisible);
        }
      }
      if (cfg.isUnderbodyWaterTankVisible !== undefined && handlers.setIsUnderbodyWaterTankVisibleState) {
        handlers.setIsUnderbodyWaterTankVisibleState(cfg.isUnderbodyWaterTankVisible);
        if (handlers.sceneManager?.setUnderbodyWaterTankVisible) {
          handlers.sceneManager.setUnderbodyWaterTankVisible(cfg.isUnderbodyWaterTankVisible);
        }
      }
      if (cfg.isBaseRackVisible !== undefined && handlers.setIsBaseRackVisibleState) {
        handlers.setIsBaseRackVisibleState(cfg.isBaseRackVisible);
        if (handlers.sceneManager?.solarSystem?.setBaseRackVisible) {
          handlers.sceneManager.solarSystem.setBaseRackVisible(cfg.isBaseRackVisible);
        }
      }
      if (cfg.isTraysVisible !== undefined && handlers.setIsTraysVisibleState) {
        handlers.setIsTraysVisibleState(cfg.isTraysVisible);
        if (handlers.sceneManager?.solarSystem?.setTraysVisible) {
          handlers.sceneManager.solarSystem.setTraysVisible(cfg.isTraysVisible);
        }
      }
      if (cfg.isRailsVisible !== undefined && handlers.setIsRailsVisibleState) {
        handlers.setIsRailsVisibleState(cfg.isRailsVisible);
        if (handlers.sceneManager?.solarSystem?.setRailsVisible) {
          handlers.sceneManager.solarSystem.setRailsVisible(cfg.isRailsVisible);
        }
      }
      if (cfg.isAwningVisible !== undefined && handlers.setIsAwningVisibleState) {
        handlers.setIsAwningVisibleState(cfg.isAwningVisible);
        if (handlers.sceneManager?.solarSystem?.setAwningVisible) {
          handlers.sceneManager.solarSystem.setAwningVisible(cfg.isAwningVisible);
        }
      }
      if (cfg.isAirConditionerVisible !== undefined && handlers.setIsAirConditionerVisibleState) {
        handlers.setIsAirConditionerVisibleState(cfg.isAirConditionerVisible);
        if (handlers.sceneManager?.setAirConditionerVisible) {
          handlers.sceneManager.setAirConditionerVisible(cfg.isAirConditionerVisible);
        }
      }
      if (cfg.isAirConditionerStructureVisible !== undefined && handlers.setIsAirConditionerStructureVisibleState) {
        handlers.setIsAirConditionerStructureVisibleState(cfg.isAirConditionerStructureVisible);
        if (handlers.sceneManager?.setAirConditionerStructureVisible) {
          handlers.sceneManager.setAirConditionerStructureVisible(cfg.isAirConditionerStructureVisible);
        }
      }
      if (cfg.isCorkVisible !== undefined && handlers.setIsCorkVisibleState) {
        handlers.setIsCorkVisibleState(cfg.isCorkVisible);
        if (handlers.sceneManager?.solarSystem?.setCorkVisible) {
          handlers.sceneManager.solarSystem.setCorkVisible(cfg.isCorkVisible);
        }
      }
      if (cfg.vehicleOpacity !== undefined && handlers.setVehicleOpacityState) {
        handlers.setVehicleOpacityState(cfg.vehicleOpacity);
        if (handlers.sceneManager?.setVehicleOpacity) {
          handlers.sceneManager.setVehicleOpacity(cfg.vehicleOpacity);
        }
      }
      if (cfg.isDimensionsVisible !== undefined && handlers.setIsDimensionsVisibleState) {
        handlers.setIsDimensionsVisibleState(cfg.isDimensionsVisible);
        if (handlers.sceneManager) {
          if (typeof handlers.sceneManager.setDimensionsVisible === 'function') {
            handlers.sceneManager.setDimensionsVisible(cfg.isDimensionsVisible);
          } else if (handlers.sceneManager.solarSystem?.setDimensionsVisible) {
            handlers.sceneManager.solarSystem.setDimensionsVisible(cfg.isDimensionsVisible);
          }
        }
      }
      if (cfg.isTransparent !== undefined && handlers.setIsTransparentState) {
        handlers.setIsTransparentState(cfg.isTransparent);
        if (handlers.sceneManager?.solarSystem?.setUpperTransparency) {
          handlers.sceneManager.solarSystem.setUpperTransparency(cfg.isTransparent);
        }
      }
      if (cfg.isSoundEnabled !== undefined && handlers.setIsSoundEnabledState) {
        handlers.setIsSoundEnabledState(cfg.isSoundEnabled);
        if (handlers.sceneManager?.audio?.toggleSound) {
          handlers.sceneManager.audio.toggleSound(cfg.isSoundEnabled);
        }
      }
      if (cfg.isWireframe !== undefined && handlers.setIsTechnicalDrawingState) {
        handlers.setIsTechnicalDrawingState(cfg.isWireframe);
        if (handlers.sceneManager?.setTechnicalDrawing) {
          handlers.sceneManager.setTechnicalDrawing(cfg.isWireframe);
        }
      }
      if (cfg.showWeldBeads !== undefined && handlers.setShowWeldBeadsState) {
        handlers.setShowWeldBeadsState(cfg.showWeldBeads);
        if (handlers.sceneManager?.solarSystem?.setWeldBeadsVisible) {
          handlers.sceneManager.solarSystem.setWeldBeadsVisible(cfg.showWeldBeads);
        }
      }
    }

    // Grid interno
    if (data.internalGrid && data.internalGrid.colsX && data.internalGrid.rowsZ) {
      const grid = { ...data.internalGrid };
      if (!grid.ceiling) {
        grid.ceiling = { ...DEFAULT_CEILING_CONFIG };
      }
      handlers.setInternalGridState(grid);
    } else {
      handlers.setInternalGridState({ ...DEFAULT_INTERNAL_GRID });
    }

    // Móveis / caixas internas
    if (Array.isArray(data.internalBoxes)) {
      handlers.setInternalBoxesState(data.internalBoxes);
    } else {
      handlers.setInternalBoxesState([]);
    }

    // Filtros de peças
    if (data.partsFilter) {
      handlers.setPartsFilterState(data.partsFilter);
    }

    if (handlers.sceneManager && handlers.updateCalculations) {
      handlers.updateCalculations();
    }
  }

  static async restoreConfig(handlers: RestoreHandlers, activeProjectId?: string | null) {
    try {
      // 1. Carrega sempre as listas globais de presets (cadastráveis pertencem à conta)
      const savedPanelPresets = await dbGet<SolarPanelPreset[]>('doblo_solar_panel_presets');
      const reconciledPanels = reconcilePanelPresets(savedPanelPresets);
      handlers.setPanelPresetsState(reconciledPanels);
      savePanelPresets(reconciledPanels);
      const savedCargoPresets = await dbGet<CargoBoxPreset[]>('doblo_cargo_box_presets');
      if (savedCargoPresets && Array.isArray(savedCargoPresets) && savedCargoPresets.length > 0) {
        handlers.setCargoBoxPresetsState(savedCargoPresets);
      }

      // 2. Tenta carregar pelo projeto ativo se houver (presets ativos vêm do projeto)
      const targetProjId = activeProjectId || (await ProjectManager.getActiveProjectId());
      if (targetProjId) {
        const projData = await ProjectManager.getProjectData(targetProjId);
        if (projData) {
          this.applyProjectData(projData, handlers);
          return;
        }
      }

      // 3. Fallback para configuração global legada
      let cfg = await dbGet<SavedConfig>('doblo_solar_config');
      if (!cfg) {
        const legacyFullCfg = await dbGet<any>('doblo_solar_full_config');
        if (legacyFullCfg) {
          cfg = legacyFullCfg;
        }
      }

      if (cfg) {
        if (!cfg.level1 && (cfg as any).level1Panels) {
          cfg.level1 = {
            panels: (cfg as any).level1Panels,
            direction: 'longitudinal',
            orientation: 'longitudinal'
          };
        } else if (!cfg.level1 && (cfg as any).panelsPerLevel) {
          cfg.level1 = {
            panels: (cfg as any).panelsPerLevel,
            direction: 'longitudinal',
            orientation: 'longitudinal'
          };
        }
        if (!cfg.level2 && (cfg as any).level2Panels) {
          cfg.level2 = {
            panels: (cfg as any).level2Panels,
            direction: 'fixed',
            orientation: 'longitudinal'
          };
        }

        if (cfg.stackLevels === 1 || cfg.stackLevels === 2 || cfg.stackLevels === 3) {
          handlers.setStackLevelsState(cfg.stackLevels);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setStackLevels(cfg.stackLevels);
          }
        }
        if (cfg.level1 && typeof cfg.level1.panels === 'number' && [1, 2, 3, 4].includes(cfg.level1.panels)) {
          handlers.setLevel1State(cfg.level1);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setLevel1Panels?.(cfg.level1.panels);
            if (cfg.level1.direction) handlers.sceneManager.solarSystem?.setLevel1Direction?.(cfg.level1.direction);
            if (cfg.level1.orientation) handlers.sceneManager.solarSystem?.setLevel1Orientation?.(cfg.level1.orientation);
            if (typeof cfg.level1.subLevels === 'boolean') handlers.sceneManager.solarSystem?.setLevel1SubLevels?.(cfg.level1.subLevels);
          }
        }
        if (cfg.level2 && typeof cfg.level2.panels === 'number' && [1, 2, 3, 4].includes(cfg.level2.panels)) {
          handlers.setLevel2State(cfg.level2);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setLevel2Panels?.(cfg.level2.panels);
            if (cfg.level2.direction) handlers.sceneManager.solarSystem?.setLevel2Direction?.(cfg.level2.direction);
            if (cfg.level2.orientation) handlers.sceneManager.solarSystem?.setLevel2Orientation?.(cfg.level2.orientation);
            if (typeof cfg.level2.subLevels === 'boolean') handlers.sceneManager.solarSystem?.setLevel2SubLevels?.(cfg.level2.subLevels);
          }
        }
        if (cfg.level3 && typeof cfg.level3.panels === 'number' && [1, 2, 3, 4].includes(cfg.level3.panels)) {
        handlers.setLevel3State?.(cfg.level3);
        if (handlers.sceneManager) {
          handlers.sceneManager.solarSystem?.setLevel3Panels?.(cfg.level3.panels);
          if (cfg.level3.direction) handlers.sceneManager.solarSystem?.setLevel3Direction?.(cfg.level3.direction);
          if (cfg.level3.orientation) handlers.sceneManager.solarSystem?.setLevel3Orientation?.(cfg.level3.orientation);
        }
      }
      if (cfg.structureMaterial) {
          handlers.setStructureMaterialState(cfg.structureMaterial);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setStructureMaterial(cfg.structureMaterial);
          }
        }
        if (cfg.steelProfileUnit) {
          handlers.setSteelProfileUnitState(cfg.steelProfileUnit);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setSteelProfileUnit(cfg.steelProfileUnit);
          }
        }
        if (cfg.aluminumColor) handlers.setAluminumColorState(cfg.aluminumColor);
        if (cfg.metalonColor) handlers.setMetalonColorState(cfg.metalonColor);
        if (cfg.slideRailType && handlers.setSlideRailTypeState) {
          handlers.setSlideRailTypeState(cfg.slideRailType);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setSlideRailType(cfg.slideRailType);
          }
        }
        if (cfg.rackJointType && handlers.setRackJointTypeState) {
          handlers.setRackJointTypeState(cfg.rackJointType);
          if (handlers.sceneManager?.solarSystem?.setRackJointType) {
            handlers.sceneManager.solarSystem.setRackJointType(cfg.rackJointType);
          }
        }
        if (cfg.metalonWallThickness !== undefined) handlers.setMetalonWallThicknessState(cfg.metalonWallThickness);
        if (cfg.metalonThickness40 !== undefined) handlers.setMetalonThickness40State(cfg.metalonThickness40);
        if (cfg.metalonThickness30 !== undefined) handlers.setMetalonThickness30State(cfg.metalonThickness30);
        if (cfg.panelSpacingMm !== undefined && handlers.setPanelSpacingMmState) handlers.setPanelSpacingMmState(cfg.panelSpacingMm);
        if (cfg.panelFrameGapMm !== undefined && handlers.setPanelFrameGapMmState) handlers.setPanelFrameGapMmState(cfg.panelFrameGapMm);
        if ((cfg.panelSpacingMm !== undefined || cfg.panelFrameGapMm !== undefined) && handlers.sceneManager?.solarSystem?.setPanelSpacing) {
          handlers.sceneManager.solarSystem.setPanelSpacing(cfg.panelSpacingMm ?? 1.0, cfg.panelFrameGapMm ?? 1.0);
        }
        if (cfg.cargoBox) {
          const maxLift = Math.max(60, Math.floor(((cfg.cargoBox.height || 330) - 100) / 10) * 10);
          const nextCargo = {
            ...cfg.cargoBox,
            verticalLiftMm: Math.max(0, Math.min(maxLift, cfg.cargoBox.verticalLiftMm || 0))
          };
          handlers.setCargoBoxState(nextCargo);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setCargoBox(nextCargo);
          }
        }
        if (handlers.setCabinCargoItemsState) {
          handlers.setCabinCargoItemsState(Array.isArray(cfg.cabinCargoItems) ? cfg.cabinCargoItems : []);
        }
        if (cfg.waterTank) {
          const nextWater = {
            enabled: Boolean(cfg.waterTank.enabled),
            lengthMm: Math.max(400, Math.min(2200, Math.round(cfg.waterTank.lengthMm || 2200))),
            diameterMm: Math.max(80, Math.min(350, Math.round(cfg.waterTank.diameterMm || 200))),
            connectionPosition: cfg.waterTank.connectionPosition === 'rear' ? 'rear' as const : 'front' as const,
            inletLocation: cfg.waterTank.inletLocation === 'lateral' ? 'lateral' as const : 'transverse' as const,
            connectionSide: (cfg.waterTank.connectionSide === 'left' || cfg.waterTank.connectionSide === 'right') ? cfg.waterTank.connectionSide : 'center' as const,
            teeOffsetMm: typeof cfg.waterTank.teeOffsetMm === 'number' ? cfg.waterTank.teeOffsetMm : 0,
            lateralTeePosition: (cfg.waterTank.lateralTeePosition === 'front' || cfg.waterTank.lateralTeePosition === 'rear') ? cfg.waterTank.lateralTeePosition : 'middle' as const,
            lateralTeeOffsetMm: typeof cfg.waterTank.lateralTeeOffsetMm === 'number' ? cfg.waterTank.lateralTeeOffsetMm : 0,
            outletFaucetSide: cfg.waterTank.outletFaucetSide || ('right' as const)
          };
          handlers.setWaterTankState(nextWater);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setWaterTank(nextWater);
          }
        }
        if (cfg.awning) {
          handlers.setAwningState(cfg.awning);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem.setAwningConfig(cfg.awning);
          }
        }
        if (cfg.showerTent && handlers.setShowerTentState) {
          handlers.setShowerTentState(cfg.showerTent);
          if (handlers.sceneManager?.solarSystem?.setShowerTentConfig) {
            handlers.sceneManager.solarSystem.setShowerTentConfig(cfg.showerTent);
          }
        }
        if (cfg.airConditioner && handlers.setAirConditionerState) {
          const mergedAc = { ...DEFAULT_AIR_CONDITIONER_CONFIG, ...cfg.airConditioner };
          handlers.setAirConditionerState(mergedAc);
          if (handlers.sceneManager?.setAirConditionerConfig) {
            handlers.sceneManager.setAirConditionerConfig(mergedAc);
          }
        }
        if (cfg.starlinkMini && handlers.setStarlinkMiniState) {
          const loadedSl = cfg.starlinkMini.offsetXMm === -100 ? { ...cfg.starlinkMini, offsetXMm: -360 } : cfg.starlinkMini;
          handlers.setStarlinkMiniState(loadedSl);
          if (handlers.sceneManager?.solarSystem?.setStarlinkMiniConfig) {
            handlers.sceneManager.solarSystem.setStarlinkMiniConfig(loadedSl);
          }
        }
        if (cfg.tvMonitor && handlers.setTvMonitorState) {
          const loadedTv = cfg.tvMonitor.voltage === 12.8 ? { ...cfg.tvMonitor, voltage: 19 } : cfg.tvMonitor;
          handlers.setTvMonitorState(loadedTv);
          if (handlers.sceneManager?.setTvMonitorConfig) {
            handlers.sceneManager.setTvMonitorConfig(loadedTv);
          }
        }
        if (cfg.cabinFans && handlers.setCabinFansState) {
          handlers.setCabinFansState(cfg.cabinFans);
          if (handlers.sceneManager?.setCabinFansConfig) {
            handlers.sceneManager.setCabinFansConfig(cfg.cabinFans);
          }
        }
        if (cfg.isWaterWeightFull !== undefined && handlers.setIsWaterWeightFullState) {
          handlers.setIsWaterWeightFullState(cfg.isWaterWeightFull);
        }
        if (cfg.isCargoBoxWeightFull !== undefined && handlers.setIsCargoBoxWeightFullState) {
          handlers.setIsCargoBoxWeightFullState(cfg.isCargoBoxWeightFull);
        }
        if (cfg.isPortaPottiWeightFull !== undefined && handlers.setIsPortaPottiWeightFullState) {
          handlers.setIsPortaPottiWeightFullState(cfg.isPortaPottiWeightFull);
        }
        if (cfg.includeOccupantsInWeight !== undefined && handlers.setIncludeOccupantsInWeightState) {
          handlers.setIncludeOccupantsInWeightState(cfg.includeOccupantsInWeight);
        }
        if (cfg.underbodyWaterTank && handlers.setUnderbodyWaterTankState) {
          handlers.setUnderbodyWaterTankState(cfg.underbodyWaterTank);
          if (handlers.sceneManager?.setUnderbodyWaterTankConfig) {
            handlers.sceneManager.setUnderbodyWaterTankConfig(cfg.underbodyWaterTank);
          }
        }
        if (cfg.b2bEngineHours !== undefined) {
          handlers.setB2BCharger((prev: any) => ({ ...prev, engineHoursPerDay: cfg!.b2bEngineHours! }));
        }
        if (cfg.panelPresetId) {
          handlers.setActivePanelPresetIdState(cfg.panelPresetId);
        }
        if (cfg.cargoBoxPresetId) {
          handlers.setActiveCargoPresetIdState(cfg.cargoBoxPresetId);
        }
        if (cfg.offsetZ !== undefined) {
          let zVal = cfg.offsetZ > 0.1 ? -cfg.offsetZ : cfg.offsetZ;
          if (Math.abs(zVal - (-0.68)) < 0.01) {
            zVal = -1.20;
          }
          handlers.setOffsetZState(zVal);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setGroupOffsetZ?.(zVal);
          }
        } else {
          handlers.setOffsetZState(-1.20);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setGroupOffsetZ?.(-1.20);
          }
        }
        if (cfg.offsetY !== undefined) {
          let safeOffsetY = Math.max(-0.30, Math.min(0.50, cfg.offsetY));
          if (Math.abs(safeOffsetY) < 0.001) {
            safeOffsetY = -0.14;
          }
          handlers.setOffsetYState(safeOffsetY);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setGroupOffsetY?.(safeOffsetY);
          }
        } else {
          handlers.setOffsetYState(-0.14);
          if (handlers.sceneManager) {
            handlers.sceneManager.solarSystem?.setGroupOffsetY?.(-0.14);
          }
        }
        if (cfg.expansionProgress !== undefined) {
          handlers.setExpansionProgressState(cfg.expansionProgress);
          if (handlers.sceneManager) {
            handlers.sceneManager.setExpansion?.(cfg.expansionProgress);
          }
        }
        if (cfg.isVehicleVisible !== undefined && handlers.setIsVehicleVisibleState) {
          handlers.setIsVehicleVisibleState(cfg.isVehicleVisible);
          if (handlers.sceneManager?.setVehicleVisible) {
            handlers.sceneManager.setVehicleVisible(cfg.isVehicleVisible);
          } else if (handlers.sceneManager?.vehicle?.setVisible && handlers.sceneManager.viewMode === 'assembled') {
            handlers.sceneManager.vehicle.setVisible(cfg.isVehicleVisible);
          }
        }
        if (cfg.isPanelsVisible !== undefined && handlers.setIsPanelsVisibleState) {
          handlers.setIsPanelsVisibleState(cfg.isPanelsVisible);
          if (handlers.sceneManager?.solarSystem?.setPanelsVisible) {
            handlers.sceneManager.solarSystem.setPanelsVisible(cfg.isPanelsVisible);
          }
        }
        if (cfg.isCargoBoxVisible !== undefined && handlers.setIsCargoBoxVisibleState) {
          handlers.setIsCargoBoxVisibleState(cfg.isCargoBoxVisible);
          if (handlers.sceneManager?.solarSystem?.setCargoBoxVisible) {
            handlers.sceneManager.solarSystem.setCargoBoxVisible(cfg.isCargoBoxVisible);
          }
        }
        if (cfg.isWaterTankVisible !== undefined && handlers.setIsWaterTankVisibleState) {
          handlers.setIsWaterTankVisibleState(cfg.isWaterTankVisible);
          if (handlers.sceneManager?.solarSystem?.setWaterTankVisible) {
            handlers.sceneManager.solarSystem.setWaterTankVisible(cfg.isWaterTankVisible);
          }
        }
        if (cfg.isUnderbodyWaterTankVisible !== undefined && handlers.setIsUnderbodyWaterTankVisibleState) {
          handlers.setIsUnderbodyWaterTankVisibleState(cfg.isUnderbodyWaterTankVisible);
          if (handlers.sceneManager?.setUnderbodyWaterTankVisible) {
            handlers.sceneManager.setUnderbodyWaterTankVisible(cfg.isUnderbodyWaterTankVisible);
          }
        }
        if (cfg.isBaseRackVisible !== undefined && handlers.setIsBaseRackVisibleState) {
          handlers.setIsBaseRackVisibleState(cfg.isBaseRackVisible);
          if (handlers.sceneManager?.solarSystem?.setBaseRackVisible) {
            handlers.sceneManager.solarSystem.setBaseRackVisible(cfg.isBaseRackVisible);
          }
        }
        if (cfg.isTraysVisible !== undefined && handlers.setIsTraysVisibleState) {
          handlers.setIsTraysVisibleState(cfg.isTraysVisible);
          if (handlers.sceneManager?.solarSystem?.setTraysVisible) {
            handlers.sceneManager.solarSystem.setTraysVisible(cfg.isTraysVisible);
          }
        }
        if (cfg.isRailsVisible !== undefined && handlers.setIsRailsVisibleState) {
          handlers.setIsRailsVisibleState(cfg.isRailsVisible);
          if (handlers.sceneManager?.solarSystem?.setRailsVisible) {
            handlers.sceneManager.solarSystem.setRailsVisible(cfg.isRailsVisible);
          }
        }
        if (cfg.isAwningVisible !== undefined && handlers.setIsAwningVisibleState) {
          handlers.setIsAwningVisibleState(cfg.isAwningVisible);
          if (handlers.sceneManager?.solarSystem?.setAwningVisible) {
            handlers.sceneManager.solarSystem.setAwningVisible(cfg.isAwningVisible);
          }
        }
        if (cfg.isAirConditionerVisible !== undefined && handlers.setIsAirConditionerVisibleState) {
          handlers.setIsAirConditionerVisibleState(cfg.isAirConditionerVisible);
          if (handlers.sceneManager?.setAirConditionerVisible) {
            handlers.sceneManager.setAirConditionerVisible(cfg.isAirConditionerVisible);
          }
        }
        if (cfg.isAirConditionerStructureVisible !== undefined && handlers.setIsAirConditionerStructureVisibleState) {
          handlers.setIsAirConditionerStructureVisibleState(cfg.isAirConditionerStructureVisible);
          if (handlers.sceneManager?.setAirConditionerStructureVisible) {
            handlers.sceneManager.setAirConditionerStructureVisible(cfg.isAirConditionerStructureVisible);
          }
        }
        if (cfg.isCorkVisible !== undefined && handlers.setIsCorkVisibleState) {
          handlers.setIsCorkVisibleState(cfg.isCorkVisible);
          if (handlers.sceneManager?.solarSystem?.setCorkVisible) {
            handlers.sceneManager.solarSystem.setCorkVisible(cfg.isCorkVisible);
          }
        }
        if (cfg.vehicleOpacity !== undefined && handlers.setVehicleOpacityState) {
          handlers.setVehicleOpacityState(cfg.vehicleOpacity);
          if (handlers.sceneManager?.setVehicleOpacity) {
            handlers.sceneManager.setVehicleOpacity(cfg.vehicleOpacity);
          }
        }
        if (cfg.isDimensionsVisible !== undefined && handlers.setIsDimensionsVisibleState) {
          handlers.setIsDimensionsVisibleState(cfg.isDimensionsVisible);
          if (handlers.sceneManager) {
            if (typeof handlers.sceneManager.setDimensionsVisible === 'function') {
              handlers.sceneManager.setDimensionsVisible(cfg.isDimensionsVisible);
            } else if (handlers.sceneManager.solarSystem?.setDimensionsVisible) {
              handlers.sceneManager.solarSystem.setDimensionsVisible(cfg.isDimensionsVisible);
            }
          }
        }
        if (cfg.isTransparent !== undefined && handlers.setIsTransparentState) {
          handlers.setIsTransparentState(cfg.isTransparent);
          if (handlers.sceneManager?.solarSystem?.setUpperTransparency) {
            handlers.sceneManager.solarSystem.setUpperTransparency(cfg.isTransparent);
          }
        }
        if (cfg.isSoundEnabled !== undefined && handlers.setIsSoundEnabledState) {
          handlers.setIsSoundEnabledState(cfg.isSoundEnabled);
          if (handlers.sceneManager?.audio?.toggleSound) {
            handlers.sceneManager.audio.toggleSound(cfg.isSoundEnabled);
          }
        }
        if (cfg.isWireframe !== undefined && handlers.setIsTechnicalDrawingState) {
          handlers.setIsTechnicalDrawingState(cfg.isWireframe);
          if (handlers.sceneManager?.setTechnicalDrawing) {
            handlers.sceneManager.setTechnicalDrawing(cfg.isWireframe);
          }
        }
        if (cfg.showWeldBeads !== undefined && handlers.setShowWeldBeadsState) {
          handlers.setShowWeldBeadsState(cfg.showWeldBeads);
          if (handlers.sceneManager?.solarSystem?.setWeldBeadsVisible) {
            handlers.sceneManager.solarSystem.setWeldBeadsVisible(cfg.showWeldBeads);
          }
        }

        if (handlers.sceneManager && handlers.updateCalculations) {
          handlers.updateCalculations();
        }
      }

      const savedActivePanelId = await dbGet<string>('doblo_solar_active_preset_id');
      if (savedActivePanelId) {
        handlers.setActivePanelPresetIdState(savedActivePanelId);
      }

      const savedActiveCargoId = await dbGet<string>('doblo_active_cargo_preset_id');
      if (savedActiveCargoId) {
        handlers.setActiveCargoPresetIdState(savedActiveCargoId);
      }

      const savedGrid = await dbGet<InternalGridConfig>('doblo_internal_grid');
      if (savedGrid && savedGrid.colsX && savedGrid.rowsZ) {
        if (!savedGrid.ceiling) {
          savedGrid.ceiling = { ...DEFAULT_CEILING_CONFIG };
        }
        handlers.setInternalGridState(savedGrid);
      }

      const savedBoxes = await dbGet<InternalBoxItem[]>('doblo_internal_boxes');
      if (savedBoxes && Array.isArray(savedBoxes)) {
        handlers.setInternalBoxesState(savedBoxes);
      }

      const savedPartsFilter = await dbGet<PartsGroupFilter>('doblo_parts_filter');
      if (savedPartsFilter) {
        handlers.setPartsFilterState(savedPartsFilter);
      }
    } catch (e) {
      console.warn('Erro ao restaurar configurações do banco de dados:', e);
    }
  }

  static async saveConfig(
    config: SavedConfig,
    activeProjectId?: string | null,
    extraProjectData?: {
      internalBoxes?: InternalBoxItem[];
      internalGrid?: InternalGridConfig;
      partsFilter?: PartsGroupFilter;
    }
  ) {
    dbSet('doblo_solar_config', config);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('doblo_solar_config', JSON.stringify(config));
      } catch {
        // Ignora cota de localStorage
      }
    }

    if (activeProjectId) {
      try {
        const existingData = await ProjectManager.getProjectData(activeProjectId);
        const updatedData: ProjectData = {
          config,
          internalBoxes: extraProjectData?.internalBoxes ?? existingData?.internalBoxes ?? [],
          internalGrid: extraProjectData?.internalGrid ?? existingData?.internalGrid ?? { ...DEFAULT_INTERNAL_GRID },
          partsFilter: extraProjectData?.partsFilter ?? existingData?.partsFilter
        };
        await ProjectManager.saveProjectData(activeProjectId, updatedData);
      } catch (e) {
        console.warn(`[SolarPersistence] Erro ao sincronizar dados no projeto ${activeProjectId}:`, e);
      }
    }
  }
}
