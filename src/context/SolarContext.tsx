import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback, ReactNode } from 'react';
import { SceneManager } from '../three/SceneManager';
import { SavedConfig, ProjectData } from '../types';
import { loadPanelPresets } from '../data/solarPanelPresets';
import { loadCargoBoxPresets } from '../data/cargoBoxPresets';
import { SolarContextType } from './solar/SolarContextTypes';
import { useInternalBoxesManager } from './solar/useInternalBoxesManager';
import { usePresetsManager } from './solar/usePresetsManager';
import { useAppliancesManager } from './solar/useAppliancesManager';
import { useStructureActions } from './solar/useStructureActions';
import { useCargoAndEquipmentActions } from './solar/useCargoAndEquipmentActions';
import { useViewAndInspectionActions } from './solar/useViewAndInspectionActions';
import { SolarPersistence } from './solar/SolarPersistence';
import { useProject } from './ProjectContext';
import { ProjectManager } from '../data/projectManager';

export * from './solar/SolarContextTypes';

const SolarContext = createContext<SolarContextType | null>(null);

export const SolarProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [sceneManager, setSceneManager] = useState<SceneManager | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<any>(null);
  const isDbLoadedRef = useRef<boolean>(false);
  const [selectedBoxId, setSelectedBoxIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem('doblo_selected_box_id') || null;
    } catch {
      return null;
    }
  });
  const [isolatedBoxId, setIsolatedBoxIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem('doblo_isolated_box_id') || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedBoxId) localStorage.setItem('doblo_selected_box_id', selectedBoxId);
      else localStorage.removeItem('doblo_selected_box_id');
    } catch {}
  }, [selectedBoxId]);

  useEffect(() => {
    try {
      if (isolatedBoxId) localStorage.setItem('doblo_isolated_box_id', isolatedBoxId);
      else localStorage.removeItem('doblo_isolated_box_id');
    } catch {}
  }, [isolatedBoxId]);

  // Integração com Projetos
  let projectCtx: ReturnType<typeof useProject> | null = null;
  try {
    projectCtx = useProject();
  } catch {}
  const currentProject = projectCtx?.currentProject ?? null;

  const flashToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  // Appliances & Energy
  const appliancesMgr = useAppliancesManager(sceneManager, flashToast);

  // Cargo & Equipment State & Actions
  const cargoAndEquipMgr = useCargoAndEquipmentActions(
    sceneManager,
    (overrides) => saveConfig(overrides),
    appliancesMgr.updateCalculations,
    flashToast,
    0
  );

  // Structure State & Actions
  const structureMgr = useStructureActions(
    sceneManager,
    (overrides) => saveConfig(overrides),
    appliancesMgr.updateCalculations,
    flashToast,
    cargoAndEquipMgr.cargoBox,
    (val: boolean) => viewMgr.setIsAutoAnimating(val)
  );

  // Presets
  const presetsMgr = usePresetsManager(
    flashToast,
    sceneManager,
    (updates: any) => cargoAndEquipMgr.setCargoBox(updates),
    cargoAndEquipMgr.cargoBox,
    appliancesMgr.updateCalculations,
    cargoAndEquipMgr.setB2BCharger,
    (overrides) => saveConfig(overrides)
  );

  // View, Camera & Inspection Actions
  const viewMgr = useViewAndInspectionActions(
    sceneManager,
    flashToast,
    isDbLoadedRef.current,
    isolatedBoxId,
    (id) => {
      setIsolatedBoxIdState(id);
      if (!id) {
        setSelectedBoxIdState(null);
        sceneManager?.clearBarHover();
      }
    },
    (overrides) => saveConfig(overrides)
  );

  // Internal Boxes & Grid
  const boxesMgr = useInternalBoxesManager(
    isDbLoadedRef.current,
    flashToast,
    sceneManager,
    viewMgr.viewMode,
    viewMgr.setViewModeState,
    viewMgr.isVehicleVisible,
    {
      selectedBoxId,
      setSelectedBoxIdState,
      isolatedBoxId,
      setIsolatedBoxIdState
    }
  );

  // Limpa apenas o hover 3D ao sair do modo internal_boxes (preserva seleção e modo foco)
  useEffect(() => {
    if (viewMgr.viewMode !== 'internal_boxes') {
      sceneManager?.clearBarHover();
    }
  }, [viewMgr.viewMode, sceneManager]);

  const getRestoreHandlers = useCallback(() => ({
    setStackLevelsState: structureMgr.setStackLevelsState,
    setLevel1State: structureMgr.setLevel1State,
    setLevel2State: structureMgr.setLevel2State,
    setLevel3State: structureMgr.setLevel3State,
    setStructureMaterialState: structureMgr.setStructureMaterialState,
    setSteelProfileUnitState: structureMgr.setSteelProfileUnitState,
    setAluminumColorState: structureMgr.setAluminumColorState,
    setMetalonColorState: structureMgr.setMetalonColorState,
    setMetalonWallThicknessState: structureMgr.setMetalonWallThicknessState,
    setMetalonThickness40State: structureMgr.setMetalonThickness40State,
    setMetalonThickness30State: structureMgr.setMetalonThickness30State,
    setPanelSpacingMmState: structureMgr.setPanelSpacingMmState,
    setPanelFrameGapMmState: structureMgr.setPanelFrameGapMmState,
    setSlideRailTypeState: structureMgr.setSlideRailTypeState,
    setRackJointTypeState: structureMgr.setRackJointTypeState,
    setCargoBoxState: cargoAndEquipMgr.setCargoBoxState,
    setCabinCargoItemsState: cargoAndEquipMgr.setCabinCargoItemsState,
    setWaterTankState: cargoAndEquipMgr.setWaterTankState,
    setUnderbodyWaterTankState: cargoAndEquipMgr.setUnderbodyWaterTankState,
    setAwningState: cargoAndEquipMgr.setAwningState,
    setShowerTentState: cargoAndEquipMgr.setShowerTentState,
    setAirConditionerState: cargoAndEquipMgr.setAirConditionerState,
    setStarlinkMiniState: cargoAndEquipMgr.setStarlinkMiniState,
    setTvMonitorState: cargoAndEquipMgr.setTvMonitorState,
    setCabinFansState: cargoAndEquipMgr.setCabinFansState,
    setIsWaterWeightFullState: cargoAndEquipMgr.setIsWaterWeightFullState,
    setIsUnderbodyWaterWeightFullState: cargoAndEquipMgr.setIsUnderbodyWaterWeightFullState,
    setIsCargoBoxWeightFullState: cargoAndEquipMgr.setIsCargoBoxWeightFullState,
    setIsPortaPottiWeightFullState: cargoAndEquipMgr.setIsPortaPottiWeightFullState,
    setIncludeOccupantsInWeightState: cargoAndEquipMgr.setIncludeOccupantsInWeightState,
    setB2BCharger: cargoAndEquipMgr.setB2BCharger,
    setActivePanelPresetIdState: presetsMgr.setActivePanelPresetIdState,
    setActiveCargoPresetIdState: presetsMgr.setActiveCargoPresetIdState,
    setActiveFridgePresetIdState: presetsMgr.setActiveFridgePresetIdState,
    setActivePortaPottiPresetIdState: presetsMgr.setActivePortaPottiPresetIdState,
    setActiveStovePresetIdState: presetsMgr.setActiveStovePresetIdState,
    setActiveBatteryPresetIdState: presetsMgr.setActiveBatteryPresetIdState,
    setActiveMpptPresetIdState: presetsMgr.setActiveMpptPresetIdState,
    setActiveB2bPresetIdState: presetsMgr.setActiveB2bPresetIdState,
    setActiveWaterPumpPresetIdState: presetsMgr.setActiveWaterPumpPresetIdState,
    setActiveInverterPresetIdState: presetsMgr.setActiveInverterPresetIdState,
    setOffsetZState: structureMgr.setOffsetZState,
    setOffsetYState: structureMgr.setOffsetYState,
    setExpansionProgressState: structureMgr.setExpansionProgressState,
    setPanelPresetsState: presetsMgr.setPanelPresetsState,
    setCargoBoxPresetsState: presetsMgr.setCargoBoxPresetsState,
    setInternalGridState: boxesMgr.setInternalGridState,
    setInternalBoxesState: boxesMgr.setInternalBoxesState,
    setPartsFilterState: viewMgr.setPartsFilterState,
    setIsVehicleVisibleState: viewMgr.setIsVehicleVisible,
    setIsPanelsVisibleState: viewMgr.setIsPanelsVisibleState,
    setIsCargoBoxVisibleState: viewMgr.setIsCargoBoxVisibleState,
    setIsWaterTankVisibleState: viewMgr.setIsWaterTankVisibleState,
    setIsUnderbodyWaterTankVisibleState: viewMgr.setIsUnderbodyWaterTankVisibleState,
    setIsBaseRackVisibleState: viewMgr.setIsBaseRackVisibleState,
    setIsTraysVisibleState: viewMgr.setIsTraysVisibleState,
    setIsRailsVisibleState: viewMgr.setIsRailsVisibleState,
    setIsAwningVisibleState: viewMgr.setIsAwningVisibleState,
    setIsAirConditionerVisibleState: viewMgr.setIsAirConditionerVisibleState,
    setIsAirConditionerStructureVisibleState: viewMgr.setIsAirConditionerStructureVisibleState,
    setIsCorkVisibleState: viewMgr.setIsCorkVisibleState,
    setVehicleOpacityState: viewMgr.setVehicleOpacity,
    setIsDimensionsVisibleState: viewMgr.setDimensionsVisible,
    setIsTransparentState: viewMgr.setIsTransparent,
    setIsSoundEnabledState: viewMgr.setIsSoundEnabled,
    setIsTechnicalDrawingState: viewMgr.setTechnicalDrawing,
    setShowWeldBeadsState: structureMgr.setShowWeldBeadsState,
    loadPanelPresets,
    loadCargoBoxPresets,
    sceneManager,
    updateCalculations: appliancesMgr.updateCalculations
  }), [structureMgr, cargoAndEquipMgr, presetsMgr, boxesMgr, viewMgr, sceneManager, appliancesMgr]);

  const loadProjectData = useCallback((data: ProjectData) => {
    SolarPersistence.applyProjectData(data, getRestoreHandlers());
    if (Array.isArray(data.appliances) && sceneManager?.solarSim) {
      sceneManager.solarSim.APPLIANCES = JSON.parse(JSON.stringify(data.appliances));
      appliancesMgr.updateCalculations();
    }
  }, [getRestoreHandlers, sceneManager, appliancesMgr]);

  // Carrega configurações do Banco de Dados ao montar
  useEffect(() => {
    (async () => {
      await SolarPersistence.restoreConfig(getRestoreHandlers(), currentProject?.id);
      isDbLoadedRef.current = true;
    })();
  }, [sceneManager]);

  // Sincroniza quando o projeto ativo mudar
  const prevProjectIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentProject) {
      prevProjectIdRef.current = null;
      return;
    }
    if (prevProjectIdRef.current !== currentProject.id) {
      prevProjectIdRef.current = currentProject.id;
      (async () => {
        const data = await ProjectManager.getProjectData(currentProject.id);
        if (data) {
          loadProjectData(data);
        }
      })();
    }
  }, [currentProject?.id, loadProjectData]);

  // Quando o sceneManager estiver disponível, aplica as configurações restauradas
  useEffect(() => {
    if (!sceneManager) return;

    sceneManager.solarSystem.setCargoBox(cargoAndEquipMgr.cargoBox);
    sceneManager.solarSystem.setWaterTank(cargoAndEquipMgr.waterTank);
    sceneManager.solarSystem.setAwningConfig(cargoAndEquipMgr.awning);
    sceneManager.solarSystem.setShowerTentConfig(cargoAndEquipMgr.showerTent);
    sceneManager.solarSystem.setStarlinkMiniConfig(cargoAndEquipMgr.starlinkMini);
    if (sceneManager.setAirConditionerConfig) {
      sceneManager.setAirConditionerConfig(cargoAndEquipMgr.airConditioner);
    }
    if (sceneManager.setTvMonitorConfig) {
      sceneManager.setTvMonitorConfig(cargoAndEquipMgr.tvMonitor);
    }
    if (sceneManager.setCabinFansConfig) {
      sceneManager.setCabinFansConfig(cargoAndEquipMgr.cabinFans);
    }
    if (sceneManager.setUnderbodyWaterTankConfig) {
      sceneManager.setUnderbodyWaterTankConfig(cargoAndEquipMgr.underbodyWaterTank);
    }
    if (presetsMgr.activePanelPreset) {
      sceneManager.solarSystem.setPanelSpecs({
        width: presetsMgr.activePanelPreset.width,
        length: presetsMgr.activePanelPreset.length,
        thickness: presetsMgr.activePanelPreset.thickness,
        weightKg: presetsMgr.activePanelPreset.weightKg,
        powerWatts: presetsMgr.activePanelPreset.powerWatts,
        voc: presetsMgr.activePanelPreset.voc,
        vmp: presetsMgr.activePanelPreset.vmp,
        isc: presetsMgr.activePanelPreset.isc,
        imp: presetsMgr.activePanelPreset.imp,
        name: presetsMgr.activePanelPreset.name,
        cellCount: presetsMgr.activePanelPreset.cellCount,
        cols: presetsMgr.activePanelPreset.cols,
        rows: presetsMgr.activePanelPreset.rows,
        hasAluminumFrame: presetsMgr.activePanelPreset.hasAluminumFrame,
        frameProfileMm: presetsMgr.activePanelPreset.frameProfileMm,
        frameWidthMm: presetsMgr.activePanelPreset.frameWidthMm,
        frameColor: presetsMgr.activePanelPreset.frameColor
      });
    }

    if (presetsMgr.activeBatteryPreset && sceneManager.solarSim) {
      sceneManager.solarSim.setBatterySpecs(
        presetsMgr.activeBatteryPreset.capacityAh,
        presetsMgr.activeBatteryPreset.voltageNominal
      );
    }
    if (presetsMgr.activeB2bPreset) {
      cargoAndEquipMgr.setB2BCharger((prev: any) => ({
        ...prev,
        chargingAmps: presetsMgr.activeB2bPreset.chargingAmps,
        voltageIn: presetsMgr.activeB2bPreset.voltageIn,
        voltageOut: presetsMgr.activeB2bPreset.voltageOut,
        watts: Math.round(presetsMgr.activeB2bPreset.chargingAmps * presetsMgr.activeB2bPreset.voltageOut)
      }));
    }

    sceneManager.solarSystem.setStackLevels(structureMgr.stackLevels);
    sceneManager.solarSystem.setLevel1Panels(structureMgr.level1.panels);
    sceneManager.solarSystem.setLevel1Direction(structureMgr.level1.direction);
    sceneManager.solarSystem.setLevel1Orientation(structureMgr.level1.orientation);
    if (typeof structureMgr.level1.subLevels === 'boolean') {
      sceneManager.solarSystem.setLevel1SubLevels(structureMgr.level1.subLevels);
    }

    sceneManager.solarSystem.setLevel2Panels(structureMgr.level2.panels);
    sceneManager.solarSystem.setLevel2Direction(structureMgr.level2.direction);
    sceneManager.solarSystem.setLevel2Orientation(structureMgr.level2.orientation);
    if (typeof structureMgr.level2.subLevels === 'boolean') {
      sceneManager.solarSystem.setLevel2SubLevels(structureMgr.level2.subLevels);
    }

    sceneManager.solarSystem.setLevel3Panels(structureMgr.level3.panels);
    sceneManager.solarSystem.setLevel3Direction(structureMgr.level3.direction);
    sceneManager.solarSystem.setLevel3Orientation(structureMgr.level3.orientation);

    sceneManager.solarSystem.setStructureMaterial(structureMgr.structureMaterial);
    sceneManager.solarSystem.setSlideRailType(structureMgr.slideRailType);
    if (sceneManager.solarSystem?.setRackJointType) {
      sceneManager.solarSystem.setRackJointType(structureMgr.rackJointType);
    }
    sceneManager.solarSystem.setSteelProfileUnit(structureMgr.steelProfileUnit);
    sceneManager.solarSystem.setAluminumColor(structureMgr.aluminumColor);
    sceneManager.solarSystem.setMetalonColor(structureMgr.metalonColor);
    sceneManager.solarSystem.setMetalonThickness(structureMgr.metalonThickness40, structureMgr.metalonThickness30);
    sceneManager.solarSystem.setPanelSpacing(structureMgr.panelSpacingMm, structureMgr.panelFrameGapMm);

    if (typeof sceneManager.setDimensionsVisible === 'function') {
      sceneManager.setDimensionsVisible(viewMgr.isDimensionsVisible);
    } else if (sceneManager.solarSystem?.setDimensionsVisible) {
      sceneManager.solarSystem.setDimensionsVisible(viewMgr.isDimensionsVisible);
    }
    if (sceneManager.setVehicleVisible) {
      sceneManager.setVehicleVisible(viewMgr.isVehicleVisible);
    } else if (sceneManager.vehicle?.setVisible && sceneManager.viewMode === 'assembled') {
      sceneManager.vehicle.setVisible(viewMgr.isVehicleVisible);
    }
    if (sceneManager.solarSystem?.setPanelsVisible) {
      sceneManager.solarSystem.setPanelsVisible(viewMgr.isPanelsVisible);
    }
    if (sceneManager.solarSystem?.setCargoBoxVisible) {
      sceneManager.solarSystem.setCargoBoxVisible(viewMgr.isCargoBoxVisible);
    }
    if (sceneManager.solarSystem?.setWaterTankVisible) {
      sceneManager.solarSystem.setWaterTankVisible(viewMgr.isWaterTankVisible);
    }
    if (sceneManager.setUnderbodyWaterTankVisible) {
      sceneManager.setUnderbodyWaterTankVisible(viewMgr.isUnderbodyWaterTankVisible);
    }
    if (sceneManager.solarSystem?.setBaseRackVisible) {
      sceneManager.solarSystem.setBaseRackVisible(viewMgr.isBaseRackVisible);
    }
    if (sceneManager.solarSystem?.setTraysVisible) {
      sceneManager.solarSystem.setTraysVisible(viewMgr.isTraysVisible);
    }
    if (sceneManager.solarSystem?.setRailsVisible) {
      sceneManager.solarSystem.setRailsVisible(viewMgr.isRailsVisible);
    }
    if (sceneManager.solarSystem?.setAwningVisible) {
      sceneManager.solarSystem.setAwningVisible(viewMgr.isAwningVisible);
    }
    if (sceneManager.setAirConditionerVisible) {
      sceneManager.setAirConditionerVisible(viewMgr.isAirConditionerVisible);
    }
    if (sceneManager.setAirConditionerStructureVisible) {
      sceneManager.setAirConditionerStructureVisible(viewMgr.isAirConditionerStructureVisible);
    }
    if (sceneManager.solarSystem?.setCorkVisible) {
      sceneManager.solarSystem.setCorkVisible(viewMgr.isCorkVisible);
    }
    if (sceneManager.setVehicleOpacity) {
      sceneManager.setVehicleOpacity(viewMgr.vehicleOpacity);
    }
    if (sceneManager.setLeftSlidingDoorOpen) {
      sceneManager.setLeftSlidingDoorOpen(viewMgr.isLeftSlidingDoorOpen, true);
    }
    if (sceneManager.setRightSlidingDoorOpen) {
      sceneManager.setRightSlidingDoorOpen(viewMgr.isRightSlidingDoorOpen, true);
    }
    if (sceneManager.setLeftFrontDoorOpen) {
      sceneManager.setLeftFrontDoorOpen(viewMgr.isLeftFrontDoorOpen, true);
    }
    if (sceneManager.setRightFrontDoorOpen) {
      sceneManager.setRightFrontDoorOpen(viewMgr.isRightFrontDoorOpen, true);
    }
    if (sceneManager.setSlidingDoorsVisible) {
      sceneManager.setSlidingDoorsVisible(viewMgr.isSlidingDoorsVisible);
    }
    if (sceneManager.setWindowTint) {
      sceneManager.setWindowTint(viewMgr.windowTintVlt);
    }
    if (sceneManager.setPassengerSeatAngle) {
      sceneManager.setPassengerSeatAngle(viewMgr.passengerSeatAngleDeg, true);
    }
    if (sceneManager.solarSystem?.setUpperTransparency) {
      sceneManager.solarSystem.setUpperTransparency(viewMgr.isTransparent);
    }
    if (sceneManager.audio?.toggleSound) {
      sceneManager.audio.toggleSound(viewMgr.isSoundEnabled);
    }
    if (sceneManager.setTechnicalDrawing) {
      sceneManager.setTechnicalDrawing(viewMgr.isWireframe);
    }
    if (sceneManager.solarSystem?.setWeldBeadsVisible) {
      sceneManager.solarSystem.setWeldBeadsVisible(structureMgr.showWeldBeads);
    }
    sceneManager.solarSystem.setGroupOffsetZ(structureMgr.offsetZ);
    sceneManager.solarSystem.setGroupOffsetY(structureMgr.offsetY);
    sceneManager.setExpansion(structureMgr.expansionProgress);
    if (sceneManager.setCabinCargoItems) {
      sceneManager.setCabinCargoItems(cargoAndEquipMgr.cabinCargoItems || []);
    }
    if (viewMgr.viewMode !== 'assembled') {
      sceneManager.setViewMode(viewMgr.viewMode, viewMgr.isVehicleVisible);
    }

    appliancesMgr.updateCalculations();
  }, [sceneManager]);

  // Mantém os callbacks do SceneManager sempre sincronizados (evita closures obsoletas)
  useEffect(() => {
    if (!sceneManager) return;

    sceneManager.onBarHoverChange = (data, x, y) => {
      viewMgr.setHoveredBar(data);
      viewMgr.setHoverPos({ x, y });
    };

    sceneManager.onSoloBarChange = (data) => {
      viewMgr.setSoloBarState(data);
    };

    sceneManager.onExpansionChange = (prog) => {
      structureMgr.setExpansionProgressState(prog);
      appliancesMgr.updateCalculations();
    };

    sceneManager.onBoxSelect = (boxId: string | null) => {
      if (boxId !== null) {
        boxesMgr.setSelectedBoxId(boxId);
      } else {
        boxesMgr.setSelectedBoxId(null);
        if (boxesMgr.isolatedBoxId) {
          boxesMgr.setIsolatedBoxId(null);
        }
      }
    };

    sceneManager.onBoxDoubleClick = (boxId: string | null) => {
      if (!boxId) {
        boxesMgr.setIsolatedBoxId(null);
      } else {
        boxesMgr.setIsolatedBoxId(boxesMgr.isolatedBoxId === boxId ? null : boxId);
      }
    };

    sceneManager.onRulerStateChange = (state) => {
      boxesMgr.setRulerState(state);
    };
  }, [
    sceneManager,
    viewMgr.viewMode,
    boxesMgr.internalBoxes,
    boxesMgr.selectedBoxId,
    boxesMgr.isolatedBoxId
  ]);

  useEffect(() => {
    if (!sceneManager) return;
    sceneManager.solarSystem.setAwningConfig(cargoAndEquipMgr.awning);
    sceneManager.solarSystem.setShowerTentConfig(cargoAndEquipMgr.showerTent);
    sceneManager.solarSystem.setStarlinkMiniConfig(cargoAndEquipMgr.starlinkMini);
    if (sceneManager.viewMode === 'bars_lineup') {
      sceneManager.buildBarsLineup();
    }
  }, [sceneManager, cargoAndEquipMgr.awning, cargoAndEquipMgr.showerTent, cargoAndEquipMgr.starlinkMini]);

  useEffect(() => {
    if (!sceneManager?.setAirConditionerConfig) return;
    sceneManager.setAirConditionerConfig(cargoAndEquipMgr.airConditioner);
    if (sceneManager.viewMode === 'bars_lineup') {
      sceneManager.buildBarsLineup();
    }
  }, [sceneManager, cargoAndEquipMgr.airConditioner]);

  useEffect(() => {
    if (!sceneManager?.setTvMonitorConfig) return;
    sceneManager.setTvMonitorConfig(cargoAndEquipMgr.tvMonitor);
  }, [sceneManager, cargoAndEquipMgr.tvMonitor]);

  useEffect(() => {
    if (!sceneManager?.setCabinFansConfig) return;
    sceneManager.setCabinFansConfig(cargoAndEquipMgr.cabinFans);
  }, [sceneManager, cargoAndEquipMgr.cabinFans]);

  useEffect(() => {
    if (!sceneManager?.setCabinCargoItems) return;
    sceneManager.setCabinCargoItems(cargoAndEquipMgr.cabinCargoItems || []);
  }, [sceneManager, cargoAndEquipMgr.cabinCargoItems]);

  const prevBoxesCountRef = useRef<number>(boxesMgr.internalBoxes.length);

  useEffect(() => {
    if (!sceneManager) return;
    sceneManager.updateInternalBoxes(
      boxesMgr.internalGrid,
      boxesMgr.internalBoxes,
      boxesMgr.selectedBoxId,
      {
        openCabinets: boxesMgr.isCabinetsOpenPreview,
        openBed: boxesMgr.isBedOpenPreview || boxesMgr.isOpenPreview,
        openDrawers: boxesMgr.isOpenPreview,
        openChests: boxesMgr.isOpenPreview,
        showMattress: boxesMgr.showMattress
      },
      viewMgr.viewMode === 'internal_boxes' ? boxesMgr.isolatedBoxId : null
    );

    if (
      boxesMgr.internalBoxes.length > prevBoxesCountRef.current &&
      viewMgr.viewMode === 'internal_boxes' &&
      boxesMgr.selectedBoxId
    ) {
      sceneManager.focusOnBox(boxesMgr.selectedBoxId);
    }
    prevBoxesCountRef.current = boxesMgr.internalBoxes.length;
  }, [
    sceneManager,
    viewMgr.viewMode,
    boxesMgr.internalGrid,
    boxesMgr.internalBoxes,
    boxesMgr.selectedBoxId,
    boxesMgr.isCabinetsOpenPreview,
    boxesMgr.isBedOpenPreview,
    boxesMgr.showMattress,
    boxesMgr.isOpenPreview,
    boxesMgr.isolatedBoxId
  ]);

  // Sincroniza alterações de caixas internas e grid diretamente no projeto ativo
  useEffect(() => {
    if (!isDbLoadedRef.current || !currentProject?.id) return;
    saveConfig();
  }, [boxesMgr.internalBoxes, boxesMgr.internalGrid, viewMgr.partsFilter]);

  const saveConfig = (overrides?: Partial<SavedConfig>) => {
    if (!isDbLoadedRef.current) {
      console.warn('[SolarContext] Ignorando saveConfig antes da inicialização do banco de dados');
      return;
    }
    const configToSave: SavedConfig = {
      stackLevels: overrides?.stackLevels ?? structureMgr.stackLevels,
      level1: overrides?.level1 ?? structureMgr.level1,
      level2: overrides?.level2 ?? structureMgr.level2,
      level3: overrides?.level3 ?? structureMgr.level3,
      structureMaterial: overrides?.structureMaterial ?? structureMgr.structureMaterial,
      steelProfileUnit: overrides?.steelProfileUnit ?? structureMgr.steelProfileUnit,
      aluminumColor: overrides?.aluminumColor ?? structureMgr.aluminumColor,
      metalonColor: overrides?.metalonColor ?? structureMgr.metalonColor,
      metalonWallThickness: overrides?.metalonWallThickness ?? structureMgr.metalonWallThickness,
      metalonThickness40: overrides?.metalonThickness40 ?? structureMgr.metalonThickness40,
      metalonThickness30: overrides?.metalonThickness30 ?? structureMgr.metalonThickness30,
      panelSpacingMm: overrides?.panelSpacingMm ?? structureMgr.panelSpacingMm,
      panelFrameGapMm: overrides?.panelFrameGapMm ?? structureMgr.panelFrameGapMm,
      slideRailType: overrides?.slideRailType ?? structureMgr.slideRailType,
      rackJointType: overrides?.rackJointType ?? structureMgr.rackJointType,
      showWeldBeads: overrides?.showWeldBeads ?? structureMgr.showWeldBeads,
      cargoBox: overrides?.cargoBox ?? cargoAndEquipMgr.cargoBox,
      cabinCargoItems: overrides?.cabinCargoItems ?? cargoAndEquipMgr.cabinCargoItems,
      waterTank: overrides?.waterTank ?? cargoAndEquipMgr.waterTank,
      underbodyWaterTank: overrides?.underbodyWaterTank ?? cargoAndEquipMgr.underbodyWaterTank,
      awning: overrides?.awning ?? cargoAndEquipMgr.awning,
      showerTent: overrides?.showerTent ?? cargoAndEquipMgr.showerTent,
      airConditioner: overrides?.airConditioner ?? cargoAndEquipMgr.airConditioner,
      starlinkMini: overrides?.starlinkMini ?? cargoAndEquipMgr.starlinkMini,
      tvMonitor: overrides?.tvMonitor ?? cargoAndEquipMgr.tvMonitor,
      cabinFans: overrides?.cabinFans ?? cargoAndEquipMgr.cabinFans,
      offsetZ: overrides?.offsetZ ?? structureMgr.offsetZ,
      offsetY: overrides?.offsetY ?? structureMgr.offsetY,
      expansionProgress: overrides?.expansionProgress ?? structureMgr.expansionProgress,
      b2bEngineHours: overrides?.b2bEngineHours ?? cargoAndEquipMgr.b2bCharger.engineHoursPerDay,
      panelPresetId: overrides?.panelPresetId ?? presetsMgr.activePanelPresetId,
      cargoBoxPresetId: overrides?.cargoBoxPresetId ?? presetsMgr.activeCargoPresetId,
      fridgePresetId: overrides?.fridgePresetId ?? presetsMgr.activeFridgePresetId,
      portaPottiPresetId: overrides?.portaPottiPresetId ?? presetsMgr.activePortaPottiPresetId,
      stovePresetId: overrides?.stovePresetId ?? presetsMgr.activeStovePresetId,
      batteryPresetId: overrides?.batteryPresetId ?? presetsMgr.activeBatteryPresetId,
      mpptPresetId: overrides?.mpptPresetId ?? presetsMgr.activeMpptPresetId,
      b2bPresetId: overrides?.b2bPresetId ?? presetsMgr.activeB2bPresetId,
      waterPumpPresetId: overrides?.waterPumpPresetId ?? presetsMgr.activeWaterPumpPresetId,
      inverterPresetId: overrides?.inverterPresetId ?? presetsMgr.activeInverterPresetId,
      isVehicleVisible: overrides?.isVehicleVisible ?? viewMgr.isVehicleVisible,
      isLeftSlidingDoorOpen: overrides?.isLeftSlidingDoorOpen ?? viewMgr.isLeftSlidingDoorOpen,
      isRightSlidingDoorOpen: overrides?.isRightSlidingDoorOpen ?? viewMgr.isRightSlidingDoorOpen,
      isSlidingDoorsVisible: overrides?.isSlidingDoorsVisible ?? viewMgr.isSlidingDoorsVisible,
      isLeftFrontDoorOpen: overrides?.isLeftFrontDoorOpen ?? viewMgr.isLeftFrontDoorOpen,
      isRightFrontDoorOpen: overrides?.isRightFrontDoorOpen ?? viewMgr.isRightFrontDoorOpen,
      windowTintVlt: overrides?.windowTintVlt ?? viewMgr.windowTintVlt,
      passengerSeatAngleDeg: overrides?.passengerSeatAngleDeg ?? viewMgr.passengerSeatAngleDeg,
      isPanelsVisible: overrides?.isPanelsVisible ?? viewMgr.isPanelsVisible,
      isCargoBoxVisible: overrides?.isCargoBoxVisible ?? viewMgr.isCargoBoxVisible,
      isWaterTankVisible: overrides?.isWaterTankVisible ?? viewMgr.isWaterTankVisible,
      isUnderbodyWaterTankVisible: overrides?.isUnderbodyWaterTankVisible ?? viewMgr.isUnderbodyWaterTankVisible,
      isBaseRackVisible: overrides?.isBaseRackVisible ?? viewMgr.isBaseRackVisible,
      isTraysVisible: overrides?.isTraysVisible ?? viewMgr.isTraysVisible,
      isRailsVisible: overrides?.isRailsVisible ?? viewMgr.isRailsVisible,
      isAwningVisible: overrides?.isAwningVisible ?? viewMgr.isAwningVisible,
      isAirConditionerVisible: overrides?.isAirConditionerVisible ?? viewMgr.isAirConditionerVisible,
      isAirConditionerStructureVisible: overrides?.isAirConditionerStructureVisible ?? viewMgr.isAirConditionerStructureVisible,
      isCorkVisible: overrides?.isCorkVisible ?? viewMgr.isCorkVisible,
      vehicleOpacity: overrides?.vehicleOpacity ?? viewMgr.vehicleOpacity,
      isDimensionsVisible: overrides?.isDimensionsVisible ?? viewMgr.isDimensionsVisible,
      isTransparent: overrides?.isTransparent ?? viewMgr.isTransparent,
      isSoundEnabled: overrides?.isSoundEnabled ?? viewMgr.isSoundEnabled,
      isWireframe: overrides?.isWireframe ?? viewMgr.isWireframe,
      isWaterWeightFull: overrides?.isWaterWeightFull ?? cargoAndEquipMgr.isWaterWeightFull,
      isUnderbodyWaterWeightFull: overrides?.isUnderbodyWaterWeightFull ?? cargoAndEquipMgr.isUnderbodyWaterWeightFull,
      isCargoBoxWeightFull: overrides?.isCargoBoxWeightFull ?? cargoAndEquipMgr.isCargoBoxWeightFull,
      isPortaPottiWeightFull: overrides?.isPortaPottiWeightFull ?? cargoAndEquipMgr.isPortaPottiWeightFull,
      includeOccupantsInWeight: overrides?.includeOccupantsInWeight ?? cargoAndEquipMgr.includeOccupantsInWeight
    };
    SolarPersistence.saveConfig(configToSave, currentProject?.id, {
      internalBoxes: boxesMgr.internalBoxes,
      internalGrid: boxesMgr.internalGrid,
      partsFilter: viewMgr.partsFilter
    });
    flashToast('✅ Configuração Salva no Banco de Dados');
  };

  const enrichedBatteryPerformance = useMemo(() => {
    const base = appliancesMgr.batteryPerformance;
    const mpptMaxAmps = presetsMgr.activeMpptPreset?.maxAmps || 60;
    const batVoltage = presetsMgr.activeBatteryPreset?.voltageNominal || 12.8;
    const mpptMaxWatts = Math.round(mpptMaxAmps * batVoltage);
    const rawSolarWatts = appliancesMgr.energyStats.effectiveWatts || 0;
    const isSolarMpptLimited = rawSolarWatts > mpptMaxWatts;
    const solarWattsLimited = Math.min(rawSolarWatts, mpptMaxWatts);

    const solarDailyWh = isSolarMpptLimited && rawSolarWatts > 0
      ? Math.round(base.dailyWhGenerated * (solarWattsLimited / rawSolarWatts))
      : base.dailyWhGenerated;
    const solarDailyAh = isSolarMpptLimited && rawSolarWatts > 0
      ? Math.round(base.dailyAhInjected * (solarWattsLimited / rawSolarWatts))
      : base.dailyAhInjected;

    const b2bCfg = cargoAndEquipMgr.b2bCharger;
    const b2bAmps = presetsMgr.activeB2bPreset?.chargingAmps || b2bCfg.chargingAmps || 30;
    const b2bVolts = presetsMgr.activeB2bPreset?.voltageOut || b2bCfg.voltageOut || 14.4;
    const b2bHours = (b2bCfg.enabled && b2bCfg.isEngineRunning)
      ? (b2bCfg.engineHoursPerDay > 0 ? b2bCfg.engineHoursPerDay : 1)
      : 0;
    const b2bDailyWh = Math.round(b2bAmps * b2bVolts * b2bHours);
    const b2bDailyAh = Math.round(b2bAmps * b2bHours);

    const usinaCfg = cargoAndEquipMgr.usinaCharger;
    const usinaActive = Boolean(usinaCfg.enabled && usinaCfg.isConnectedAC);
    const usinaHours = usinaActive ? 4 : 0; // Equivalente a 4h/dia conectado na tomada 110/220V
    const usinaAmps = usinaCfg.chargingAmps || usinaCfg.modelRating || 150;
    const usinaVolts = usinaCfg.voltageOut || 14.4;
    const usinaDailyWh = Math.round(usinaAmps * usinaVolts * usinaHours);
    const usinaDailyAh = Math.round(usinaAmps * usinaHours);

    const totalWh = solarDailyWh + b2bDailyWh + usinaDailyWh;
    const totalAh = solarDailyAh + b2bDailyAh + usinaDailyAh;
    const surplusWh = totalWh - base.dailyConsumptionWh;
    const isAutonomous = surplusWh >= 0;
    const percent = Math.min(200, Math.round((totalWh / Math.max(1, base.dailyConsumptionWh)) * 100));

    const externalWh = b2bDailyWh + usinaDailyWh;
    let daysRainAutonomyWithEngine = base.daysRainAutonomy;
    if (externalWh >= base.dailyConsumptionWh) {
      daysRainAutonomyWithEngine = 999;
    } else if (externalWh > 0) {
      daysRainAutonomyWithEngine = +(
        base.batUsableWh / Math.max(1, base.dailyConsumptionWh - externalWh)
      ).toFixed(1);
    }

    return {
      ...base,
      solarDailyWh,
      solarDailyAh,
      mpptMaxWatts,
      solarWattsLimited,
      isSolarMpptLimited,
      b2bDailyWh,
      b2bDailyAh,
      usinaDailyWh,
      usinaDailyAh,
      dailyWhGenerated: totalWh,
      dailyAhInjected: totalAh,
      surplusWh,
      isAutonomous,
      percent,
      daysRainAutonomyWithEngine,
    };
  }, [
    appliancesMgr.batteryPerformance,
    appliancesMgr.energyStats.effectiveWatts,
    cargoAndEquipMgr.b2bCharger,
    cargoAndEquipMgr.usinaCharger,
    presetsMgr.activeB2bPreset,
    presetsMgr.activeMpptPreset,
    presetsMgr.activeBatteryPreset,
  ]);

  return (
    <SolarContext.Provider
      value={{
        sceneManager,
        setSceneManager,
        loadProjectData,
        stackLevels: structureMgr.stackLevels,
        level1: structureMgr.level1,
        level2: structureMgr.level2,
        level3: structureMgr.level3,
        structureMaterial: structureMgr.structureMaterial,
        steelProfileUnit: structureMgr.steelProfileUnit,
        aluminumColor: structureMgr.aluminumColor,
        metalonColor: structureMgr.metalonColor,
        slideRailType: structureMgr.slideRailType,
        setSlideRailType: structureMgr.setSlideRailType,
        rackJointType: structureMgr.rackJointType,
        setRackJointType: structureMgr.setRackJointType,
        showWeldBeads: structureMgr.showWeldBeads,
        setShowWeldBeads: structureMgr.setShowWeldBeads,
        toggleWeldBeads: structureMgr.toggleWeldBeads,
        offsetZ: structureMgr.offsetZ,
        offsetY: structureMgr.offsetY,
        expansionProgress: structureMgr.expansionProgress,
        cargoBox: cargoAndEquipMgr.cargoBox,
        waterTank: cargoAndEquipMgr.waterTank,
        underbodyWaterTank: cargoAndEquipMgr.underbodyWaterTank,
        awning: cargoAndEquipMgr.awning,
        showerTent: cargoAndEquipMgr.showerTent,
        airConditioner: cargoAndEquipMgr.airConditioner,
        starlinkMini: cargoAndEquipMgr.starlinkMini,
        tvMonitor: cargoAndEquipMgr.tvMonitor,
        cabinFans: cargoAndEquipMgr.cabinFans,
        isWaterWeightFull: cargoAndEquipMgr.isWaterWeightFull,
        setIsWaterWeightFull: cargoAndEquipMgr.setIsWaterWeightFull,
        isUnderbodyWaterWeightFull: cargoAndEquipMgr.isUnderbodyWaterWeightFull,
        setIsUnderbodyWaterWeightFull: cargoAndEquipMgr.setIsUnderbodyWaterWeightFull,
        isCargoBoxWeightFull: cargoAndEquipMgr.isCargoBoxWeightFull,
        setIsCargoBoxWeightFull: cargoAndEquipMgr.setIsCargoBoxWeightFull,
        isPortaPottiWeightFull: cargoAndEquipMgr.isPortaPottiWeightFull,
        setIsPortaPottiWeightFull: cargoAndEquipMgr.setIsPortaPottiWeightFull,
        includeOccupantsInWeight: cargoAndEquipMgr.includeOccupantsInWeight,
        setIncludeOccupantsInWeight: cargoAndEquipMgr.setIncludeOccupantsInWeight,
        b2bCharger: cargoAndEquipMgr.b2bCharger,
        usinaCharger: cargoAndEquipMgr.usinaCharger,
        isVehicleVisible: viewMgr.isVehicleVisible,
        isLeftSlidingDoorOpen: viewMgr.isLeftSlidingDoorOpen,
        isRightSlidingDoorOpen: viewMgr.isRightSlidingDoorOpen,
        isSlidingDoorsVisible: viewMgr.isSlidingDoorsVisible,
        isLeftFrontDoorOpen: viewMgr.isLeftFrontDoorOpen,
        isRightFrontDoorOpen: viewMgr.isRightFrontDoorOpen,
        windowTintVlt: viewMgr.windowTintVlt,
        setWindowTintVlt: viewMgr.setWindowTintVlt,
        passengerSeatAngleDeg: viewMgr.passengerSeatAngleDeg,
        setPassengerSeatAngleDeg: viewMgr.setPassengerSeatAngleDeg,
        vehicleOpacity: viewMgr.vehicleOpacity,
        setVehicleOpacity: viewMgr.setVehicleOpacity,
        isDimensionsVisible: viewMgr.isDimensionsVisible,
        isChainVisible: viewMgr.isChainVisible,
        isTransparent: viewMgr.isTransparent,
        isSoundEnabled: viewMgr.isSoundEnabled,
        isAutoAnimating: viewMgr.isAutoAnimating,
        viewMode: viewMgr.viewMode,
        partsFilter: viewMgr.partsFilter,
        activeCameraPreset: viewMgr.activeCameraPreset,
        isQuadView: viewMgr.isQuadView,
        isTechnicalDrawing: viewMgr.isTechnicalDrawing,
        isWireframe: viewMgr.isWireframe,
        rackLayerMask: viewMgr.rackLayerMask,
        sunHour: viewMgr.sunHour,
        hoveredBar: viewMgr.hoveredBar,
        hoverPos: viewMgr.hoverPos,
        setHoverInfo: (data, x, y) => {
          viewMgr.setHoveredBar(data);
          if (x !== undefined && y !== undefined) {
            viewMgr.setHoverPos({ x, y });
          }
        },
        soloBar: viewMgr.soloBar,
        clearSoloBar: viewMgr.clearSoloBar,
        activeModal: viewMgr.activeModal,
        toastMessage,
        humanFigureVisible: viewMgr.humanFigureVisible,
        humanFigureHeightM: viewMgr.humanFigureHeightM,
        humanFigures: viewMgr.humanFigures,
        toggleHumanFigure: viewMgr.toggleHumanFigure,
        setHumanFigureHeight: viewMgr.setHumanFigureHeight,
        addHumanFigure: viewMgr.addHumanFigure,
        removeHumanFigure: viewMgr.removeHumanFigure,
        updateHumanFigure: viewMgr.updateHumanFigure,
        setHumanFigures: viewMgr.setHumanFigures,
        panelPresets: presetsMgr.panelPresets,
        activePanelPreset: presetsMgr.activePanelPreset,
        selectPanelPreset: presetsMgr.selectPanelPreset,
        addPanelPreset: presetsMgr.addPanelPreset,
        updatePanelPreset: presetsMgr.updatePanelPreset,
        removePanelPreset: presetsMgr.removePanelPreset,
        resetPanelPresets: presetsMgr.resetPanelPresets,
        cargoBoxPresets: presetsMgr.cargoBoxPresets,
        activeCargoBoxPreset: presetsMgr.activeCargoBoxPreset,
        selectCargoBoxPreset: presetsMgr.selectCargoBoxPreset,
        addCargoBoxPreset: presetsMgr.addCargoBoxPreset,
        updateCargoBoxPreset: presetsMgr.updateCargoBoxPreset,
        removeCargoBoxPreset: presetsMgr.removeCargoBoxPreset,
        fridgePresets: presetsMgr.fridgePresets,
        activeFridgePresetId: presetsMgr.activeFridgePresetId,
        activeFridgePreset: presetsMgr.activeFridgePreset,
        selectFridgePreset: presetsMgr.selectFridgePreset,
        addFridgePreset: presetsMgr.addFridgePreset,
        updateFridgePreset: presetsMgr.updateFridgePreset,
        removeFridgePreset: presetsMgr.removeFridgePreset,
        resetFridgePresets: presetsMgr.resetFridgePresetsToDefault,
        portaPottiPresets: presetsMgr.portaPottiPresets,
        activePortaPottiPresetId: presetsMgr.activePortaPottiPresetId,
        activePortaPottiPreset: presetsMgr.activePortaPottiPreset,
        selectPortaPottiPreset: presetsMgr.selectPortaPottiPreset,
        addPortaPottiPreset: presetsMgr.addPortaPottiPreset,
        updatePortaPottiPreset: presetsMgr.updatePortaPottiPreset,
        removePortaPottiPreset: presetsMgr.removePortaPottiPreset,
        resetPortaPottiPresets: presetsMgr.resetPortaPottiPresetsToDefault,
        stovePresets: presetsMgr.stovePresets,
        activeStovePresetId: presetsMgr.activeStovePresetId,
        activeStovePreset: presetsMgr.activeStovePreset,
        selectStovePreset: presetsMgr.selectStovePreset,
        addStovePreset: presetsMgr.addStovePreset,
        updateStovePreset: presetsMgr.updateStovePreset,
        removeStovePreset: presetsMgr.removeStovePreset,
        resetStovePresets: presetsMgr.resetStovePresetsToDefault,
        sinkPresets: presetsMgr.sinkPresets,
        activeSinkPresetId: presetsMgr.activeSinkPresetId,
        activeSinkPreset: presetsMgr.activeSinkPreset,
        selectSinkPreset: presetsMgr.selectSinkPreset,
        addSinkPreset: presetsMgr.addSinkPreset,
        updateSinkPreset: presetsMgr.updateSinkPreset,
        removeSinkPreset: presetsMgr.removeSinkPreset,
        resetSinkPresets: presetsMgr.resetSinkPresetsToDefault,
        batteryPresets: presetsMgr.batteryPresets,
        activeBatteryPresetId: presetsMgr.activeBatteryPresetId,
        activeBatteryPreset: presetsMgr.activeBatteryPreset,
        selectBatteryPreset: presetsMgr.selectBatteryPreset,
        addBatteryPreset: presetsMgr.addBatteryPreset,
        updateBatteryPreset: presetsMgr.updateBatteryPreset,
        removeBatteryPreset: presetsMgr.removeBatteryPreset,
        resetBatteryPresets: presetsMgr.resetBatteryPresetsToDefault,
        mpptPresets: presetsMgr.mpptPresets,
        activeMpptPresetId: presetsMgr.activeMpptPresetId,
        activeMpptPreset: presetsMgr.activeMpptPreset,
        selectMpptPreset: presetsMgr.selectMpptPreset,
        addMpptPreset: presetsMgr.addMpptPreset,
        updateMpptPreset: presetsMgr.updateMpptPreset,
        removeMpptPreset: presetsMgr.removeMpptPreset,
        resetMpptPresets: presetsMgr.resetMpptPresetsToDefault,
        b2bPresets: presetsMgr.b2bPresets,
        activeB2bPresetId: presetsMgr.activeB2bPresetId,
        activeB2bPreset: presetsMgr.activeB2bPreset,
        selectB2bPreset: presetsMgr.selectB2bPreset,
        addB2bPreset: presetsMgr.addB2bPreset,
        updateB2bPreset: presetsMgr.updateB2bPreset,
        removeB2bPreset: presetsMgr.removeB2bPreset,
        resetB2bPresets: presetsMgr.resetB2bPresetsToDefault,
        waterPumpPresets: presetsMgr.waterPumpPresets,
        activeWaterPumpPresetId: presetsMgr.activeWaterPumpPresetId,
        activeWaterPumpPreset: presetsMgr.activeWaterPumpPreset,
        selectWaterPumpPreset: presetsMgr.selectWaterPumpPreset,
        addWaterPumpPreset: presetsMgr.addWaterPumpPreset,
        updateWaterPumpPreset: presetsMgr.updateWaterPumpPreset,
        removeWaterPumpPreset: presetsMgr.removeWaterPumpPreset,
        resetWaterPumpPresets: presetsMgr.resetWaterPumpPresetsToDefault,
        inverterPresets: presetsMgr.inverterPresets,
        activeInverterPresetId: presetsMgr.activeInverterPresetId,
        activeInverterPreset: presetsMgr.activeInverterPreset,
        selectInverterPreset: presetsMgr.selectInverterPreset,
        addInverterPreset: presetsMgr.addInverterPreset,
        updateInverterPreset: presetsMgr.updateInverterPreset,
        removeInverterPreset: presetsMgr.removeInverterPreset,
        resetInverterPresets: presetsMgr.resetInverterPresetsToDefault,
        energyStats: appliancesMgr.energyStats,
        batteryPerformance: enrichedBatteryPerformance,
        loadsSummary: appliancesMgr.loadsSummary,
        appliances: appliancesMgr.appliances,
        internalGrid: boxesMgr.internalGrid,
        setInternalGrid: boxesMgr.setInternalGrid,
        setCeiling: boxesMgr.setCeiling,
        toggleCeiling3D: boxesMgr.toggleCeiling3D,
        toggleFloor3D: boxesMgr.toggleFloor3D,
        toggleFloorEnabled: boxesMgr.toggleFloorEnabled,
        internalBoxes: boxesMgr.internalBoxes,
        setInternalBoxes: boxesMgr.setInternalBoxes,
        selectedBoxId: boxesMgr.selectedBoxId,
        setSelectedBoxId: boxesMgr.setSelectedBoxId,
        isolatedBoxId: boxesMgr.isolatedBoxId,
        setIsolatedBoxId: boxesMgr.setIsolatedBoxId,
        isOpenPreview: boxesMgr.isOpenPreview,
        setIsOpenPreview: boxesMgr.setIsOpenPreview,
        isCabinetsOpenPreview: boxesMgr.isCabinetsOpenPreview,
        setIsCabinetsOpenPreview: boxesMgr.setIsCabinetsOpenPreview,
        toggleCabinetsOpenPreview: boxesMgr.toggleCabinetsOpenPreview,
        isBedOpenPreview: boxesMgr.isBedOpenPreview,
        setIsBedOpenPreview: boxesMgr.setIsBedOpenPreview,
        showMattress: boxesMgr.showMattress,
        setShowMattress: boxesMgr.setShowMattress,
        applyInternalBoxesPreset: boxesMgr.applyInternalBoxesPreset,
        addInternalBox: boxesMgr.addInternalBox,
        updateInternalBox: boxesMgr.updateInternalBox,
        removeInternalBox: boxesMgr.removeInternalBox,
        clearInternalBoxes: boxesMgr.clearInternalBoxes,
        rulerState: boxesMgr.rulerState,
        toggleRuler: boxesMgr.toggleRuler,
        setRulerActive: boxesMgr.setRulerActive,
        setRulerAxisLock: boxesMgr.setRulerAxisLock,
        clearRulerMeasurements: boxesMgr.clearRulerMeasurements,
        removeRulerMeasurement: boxesMgr.removeRulerMeasurement,
        setStackLevels: structureMgr.setStackLevels,
        setLevel1Panels: structureMgr.setLevel1Panels,
        setLevel1Direction: structureMgr.setLevel1Direction,
        setLevel1Orientation: structureMgr.setLevel1Orientation,
        setLevel1SubLevels: structureMgr.setLevel1SubLevels,
        setLevel2Panels: structureMgr.setLevel2Panels,
        setLevel2Direction: structureMgr.setLevel2Direction,
        setLevel2Orientation: structureMgr.setLevel2Orientation,
        setLevel2SubLevels: structureMgr.setLevel2SubLevels,
        setLevel3Panels: structureMgr.setLevel3Panels,
        setLevel3Direction: structureMgr.setLevel3Direction,
        setLevel3Orientation: structureMgr.setLevel3Orientation,
        setStructureMaterial: structureMgr.setStructureMaterial,
        setSteelProfileUnit: structureMgr.setSteelProfileUnit,
        setAluminumColor: structureMgr.setAluminumColor,
        setMetalonColor: structureMgr.setMetalonColor,
        metalonWallThickness: structureMgr.metalonWallThickness,
        metalonThickness40: structureMgr.metalonThickness40,
        metalonThickness30: structureMgr.metalonThickness30,
        panelSpacingMm: structureMgr.panelSpacingMm,
        panelFrameGapMm: structureMgr.panelFrameGapMm,
        setPanelSpacing: structureMgr.setPanelSpacing,
        setPanelFrameGap: structureMgr.setPanelFrameGap,
        setMetalonWallThickness: structureMgr.setMetalonWallThickness,
        setMetalonThickness40: structureMgr.setMetalonThickness40,
        setMetalonThickness30: structureMgr.setMetalonThickness30,
        setOffsetZ: structureMgr.setOffsetZ,
        setOffsetY: structureMgr.setOffsetY,
        setExpansion: structureMgr.setExpansion,
        setCargoBox: cargoAndEquipMgr.setCargoBox,
        setCargoBoxEnabled: cargoAndEquipMgr.setCargoBoxEnabled,
        setCargoBoxDimensions: cargoAndEquipMgr.setCargoBoxDimensions,
        setCargoBoxVerticalLift: cargoAndEquipMgr.setCargoBoxVerticalLift,
        setCargoBoxTelescopic: cargoAndEquipMgr.setCargoBoxTelescopic,
        setCargoBoxHingeSide: cargoAndEquipMgr.setCargoBoxHingeSide,
        addCargoBoxItem: cargoAndEquipMgr.addCargoBoxItem,
        updateCargoBoxItem: cargoAndEquipMgr.updateCargoBoxItem,
        removeCargoBoxItem: cargoAndEquipMgr.removeCargoBoxItem,
        clearCargoBoxItems: cargoAndEquipMgr.clearCargoBoxItems,
        cabinCargoItems: cargoAndEquipMgr.cabinCargoItems,
        addCabinCargoItem: cargoAndEquipMgr.addCabinCargoItem,
        updateCabinCargoItem: cargoAndEquipMgr.updateCabinCargoItem,
        removeCabinCargoItem: cargoAndEquipMgr.removeCabinCargoItem,
        clearCabinCargoItems: cargoAndEquipMgr.clearCabinCargoItems,
        cargoItemCategories: cargoAndEquipMgr.cargoItemCategories,
        addCargoItemCategory: cargoAndEquipMgr.addCargoItemCategory,
        updateCargoItemCategory: cargoAndEquipMgr.updateCargoItemCategory,
        removeCargoItemCategory: cargoAndEquipMgr.removeCargoItemCategory,
        setTiltAngle: cargoAndEquipMgr.setTiltAngle,
        setBoxLidAngle: cargoAndEquipMgr.setBoxLidAngle,
        tiltSolarRack: cargoAndEquipMgr.tiltSolarRack,
        closeSolarRack: cargoAndEquipMgr.closeSolarRack,
        openBoxLid: cargoAndEquipMgr.openBoxLid,
        closeBoxLid: cargoAndEquipMgr.closeBoxLid,
        retractAndTilt: cargoAndEquipMgr.retractAndTilt,
        setWaterTank: cargoAndEquipMgr.setWaterTank,
        setWaterTankEnabled: cargoAndEquipMgr.setWaterTankEnabled,
        setWaterTankLength: cargoAndEquipMgr.setWaterTankLength,
        setWaterTankRadius: cargoAndEquipMgr.setWaterTankRadius,
        setWaterTankConnectionPosition: cargoAndEquipMgr.setWaterTankConnectionPosition,
        setWaterTankPipePlacement: cargoAndEquipMgr.setWaterTankPipePlacement,
        setWaterTankInletLocation: cargoAndEquipMgr.setWaterTankInletLocation,
        setWaterTankInletPipe: cargoAndEquipMgr.setWaterTankInletPipe,
        setWaterTankConnectionSide: cargoAndEquipMgr.setWaterTankConnectionSide,
        setWaterTankTeeOffset: cargoAndEquipMgr.setWaterTankTeeOffset,
        setWaterTankLateralTeePosition: cargoAndEquipMgr.setWaterTankLateralTeePosition,
        setWaterTankLateralTeeOffset: cargoAndEquipMgr.setWaterTankLateralTeeOffset,
        setWaterTankOutletFaucetSide: cargoAndEquipMgr.setWaterTankOutletFaucetSide,
        setUnderbodyWaterTank: cargoAndEquipMgr.setUnderbodyWaterTank,
        setUnderbodyWaterTankEnabled: cargoAndEquipMgr.setUnderbodyWaterTankEnabled,
        focusOnUnderbodyWaterTank: cargoAndEquipMgr.focusOnUnderbodyWaterTank,
        setAwning: cargoAndEquipMgr.setAwning,
        toggleAwningOpen: cargoAndEquipMgr.toggleAwningOpen,
        setShowerTent: cargoAndEquipMgr.setShowerTent,
        toggleShowerTentOpen: cargoAndEquipMgr.toggleShowerTentOpen,
        setAirConditioner: cargoAndEquipMgr.setAirConditioner,
        setStarlinkMini: cargoAndEquipMgr.setStarlinkMini,
        setTvMonitor: cargoAndEquipMgr.setTvMonitor,
        setCabinFans: cargoAndEquipMgr.setCabinFans,
        toggleAirConditionerRunning: cargoAndEquipMgr.toggleAirConditionerRunning,
        setB2BEnabled: cargoAndEquipMgr.setB2BEnabled,
        toggleB2BEngine: cargoAndEquipMgr.toggleB2BEngine,
        setB2BEngineHours: cargoAndEquipMgr.setB2BEngineHours,
        toggleUsinaAC: cargoAndEquipMgr.toggleUsinaAC,
        setUsinaAmps: cargoAndEquipMgr.setUsinaAmps,
        setUsinaVoltage: cargoAndEquipMgr.setUsinaVoltage,
        setUsinaModel: cargoAndEquipMgr.setUsinaModel,
        collisionSummary: viewMgr.collisionSummary,
        checkCollisions: viewMgr.checkCollisions,
        clearCollisions: viewMgr.clearCollisions,
        floatingSummary: viewMgr.floatingSummary,
        checkFloating: viewMgr.checkFloating,
        clearFloating: viewMgr.clearFloating,
        toggleVehicle: viewMgr.toggleVehicle,
        toggleLeftSlidingDoor: viewMgr.toggleLeftSlidingDoor,
        toggleRightSlidingDoor: viewMgr.toggleRightSlidingDoor,
        toggleSlidingDoorsVisible: viewMgr.toggleSlidingDoorsVisible,
        toggleLeftFrontDoor: viewMgr.toggleLeftFrontDoor,
        toggleRightFrontDoor: viewMgr.toggleRightFrontDoor,
        isPanelsVisible: viewMgr.isPanelsVisible,
        togglePanels: viewMgr.togglePanels,
        setPanelsVisible: viewMgr.setPanelsVisible,
        isCargoBoxVisible: viewMgr.isCargoBoxVisible,
        toggleCargoBoxVisibility: viewMgr.toggleCargoBoxVisibility,
        setCargoBoxVisible: viewMgr.setCargoBoxVisible,
        isWaterTankVisible: viewMgr.isWaterTankVisible,
        toggleWaterTankVisibility: viewMgr.toggleWaterTankVisibility,
        setWaterTankVisible: viewMgr.setWaterTankVisible,
        isUnderbodyWaterTankVisible: viewMgr.isUnderbodyWaterTankVisible,
        toggleUnderbodyWaterTankVisibility: viewMgr.toggleUnderbodyWaterTankVisibility,
        setUnderbodyWaterTankVisible: viewMgr.setUnderbodyWaterTankVisible,
        isBaseRackVisible: viewMgr.isBaseRackVisible,
        toggleBaseRackVisibility: viewMgr.toggleBaseRackVisibility,
        setBaseRackVisible: viewMgr.setBaseRackVisible,
        isTraysVisible: viewMgr.isTraysVisible,
        toggleTraysVisibility: viewMgr.toggleTraysVisibility,
        setTraysVisible: viewMgr.setTraysVisible,
        isRailsVisible: viewMgr.isRailsVisible,
        toggleRailsVisibility: viewMgr.toggleRailsVisibility,
        setRailsVisible: viewMgr.setRailsVisible,
        isAwningVisible: viewMgr.isAwningVisible,
        toggleAwningVisibility: viewMgr.toggleAwningVisibility,
        setAwningVisible: viewMgr.setAwningVisible,
        isAirConditionerVisible: viewMgr.isAirConditionerVisible,
        toggleAirConditionerVisibility: viewMgr.toggleAirConditionerVisibility,
        setAirConditionerVisible: viewMgr.setAirConditionerVisible,
        isAirConditionerStructureVisible: viewMgr.isAirConditionerStructureVisible,
        toggleAirConditionerStructureVisibility: viewMgr.toggleAirConditionerStructureVisibility,
        setAirConditionerStructureVisible: viewMgr.setAirConditionerStructureVisible,
        isCorkVisible: viewMgr.isCorkVisible,
        toggleCorkVisibility: viewMgr.toggleCorkVisibility,
        setCorkVisible: viewMgr.setCorkVisible,
        toggleDimensions: viewMgr.toggleDimensions,
        setDimensionsVisible: viewMgr.setDimensionsVisible,
        toggleChain: viewMgr.toggleChain,
        toggleTransparency: viewMgr.toggleTransparency,
        toggleSound: viewMgr.toggleSound,
        toggleAutoAnim: viewMgr.toggleAutoAnim,
        setViewMode: viewMgr.setViewMode,
        setPartsFilter: viewMgr.setPartsFilter,
        toggleViewMode: viewMgr.toggleViewMode,
        expand: structureMgr.expand,
        retract: structureMgr.retract,
        rewind: structureMgr.rewind,
        setCameraPreset: viewMgr.setCameraPreset,
        setQuadView: viewMgr.setQuadView,
        toggleTechnicalDrawing: viewMgr.toggleTechnicalDrawing,
        setTechnicalDrawing: viewMgr.setTechnicalDrawing,
        toggleWireframe: viewMgr.toggleWireframe,
        setWireframe: viewMgr.setWireframe,
        setRackLayerMask: viewMgr.setRackLayerMask,
        setSunHour: viewMgr.setSunHour,
        takeScreenshot: viewMgr.takeScreenshot,
        openModal: viewMgr.openModal,
        closeModal: viewMgr.closeModal,
        flashToast,
        addAppliance: appliancesMgr.addAppliance,
        updateAppliance: appliancesMgr.updateAppliance,
        removeAppliance: appliancesMgr.removeAppliance,
        moveAppliance: appliancesMgr.moveAppliance,
        reorderAppliances: appliancesMgr.reorderAppliances,
        resetAppliances: appliancesMgr.resetAppliances
      }}
    >
      {children}
    </SolarContext.Provider>
  );
};

export const useSolar = (): SolarContextType => {
  const context = useContext(SolarContext);
  if (!context) {
    throw new Error('useSolar deve ser usado dentro de um SolarProvider');
  }
  return context;
};
