import { useState, useEffect, useCallback } from 'react';
import {
  ViewMode,
  PartsGroupFilter,
  CameraPreset,
  RackLayerMask,
  BarMeasurementData,
  HumanFigureGender,
  HumanFigureItem,
  DEFAULT_HUMAN_FIGURES,
  estimateHumanFigureWeightKg,
  SavedConfig
} from '../../types';
import { CollisionSummary } from '../../three/CollisionChecker';
import { FloatingSummary } from '../../three/FloatingChecker';
import { dbSet } from '../../data/db';
import { ActiveModalId } from './SolarContextTypes';
import { getSavedConfigSync } from './SolarPersistence';

export function useViewAndInspectionActions(
  sceneManager: any,
  flashToast: (msg: string) => void,
  isDbLoaded: boolean,
  isolatedBoxId: string | null,
  setIsolatedBoxId: (id: string | null) => void,
  saveConfig?: (overrides?: Partial<SavedConfig>) => void
) {
  const initialCfg = getSavedConfigSync();

  const [isVehicleVisible, setIsVehicleVisible] = useState<boolean>(() => {
    return initialCfg?.isVehicleVisible !== undefined ? initialCfg.isVehicleVisible : true;
  });
  const [isLeftSlidingDoorOpen, setIsLeftSlidingDoorOpen] = useState<boolean>(() => {
    return initialCfg?.isLeftSlidingDoorOpen !== undefined ? initialCfg.isLeftSlidingDoorOpen : false;
  });
  const [isRightSlidingDoorOpen, setIsRightSlidingDoorOpen] = useState<boolean>(() => {
    return initialCfg?.isRightSlidingDoorOpen !== undefined ? initialCfg.isRightSlidingDoorOpen : false;
  });
  const [isSlidingDoorsVisible, setIsSlidingDoorsVisible] = useState<boolean>(() => {
    return initialCfg?.isSlidingDoorsVisible !== undefined ? initialCfg.isSlidingDoorsVisible : true;
  });
  const [isLeftFrontDoorOpen, setIsLeftFrontDoorOpen] = useState<boolean>(() => {
    return initialCfg?.isLeftFrontDoorOpen !== undefined ? initialCfg.isLeftFrontDoorOpen : false;
  });
  const [isRightFrontDoorOpen, setIsRightFrontDoorOpen] = useState<boolean>(() => {
    return initialCfg?.isRightFrontDoorOpen !== undefined ? initialCfg.isRightFrontDoorOpen : false;
  });
  const [windowTintVlt, setWindowTintVltState] = useState<number>(() => {
    return initialCfg?.windowTintVlt !== undefined ? initialCfg.windowTintVlt : 100;
  });
  const [passengerSeatAngleDeg, setPassengerSeatAngleDegState] = useState<number>(() => {
    return initialCfg?.passengerSeatAngleDeg !== undefined ? initialCfg.passengerSeatAngleDeg : 0;
  });
  const [isPanelsVisible, setIsPanelsVisibleState] = useState<boolean>(() => {
    return initialCfg?.isPanelsVisible !== undefined ? initialCfg.isPanelsVisible : true;
  });
  const [isCargoBoxVisible, setIsCargoBoxVisibleState] = useState<boolean>(() => {
    return initialCfg?.isCargoBoxVisible !== undefined ? initialCfg.isCargoBoxVisible : true;
  });
  const [isWaterTankVisible, setIsWaterTankVisibleState] = useState<boolean>(() => {
    return initialCfg?.isWaterTankVisible !== undefined ? initialCfg.isWaterTankVisible : true;
  });
  const [isUnderbodyWaterTankVisible, setIsUnderbodyWaterTankVisibleState] = useState<boolean>(() => {
    return initialCfg?.isUnderbodyWaterTankVisible !== undefined ? initialCfg.isUnderbodyWaterTankVisible : true;
  });
  const [isBaseRackVisible, setIsBaseRackVisibleState] = useState<boolean>(() => {
    return initialCfg?.isBaseRackVisible !== undefined ? initialCfg.isBaseRackVisible : true;
  });
  const [isTraysVisible, setIsTraysVisibleState] = useState<boolean>(() => {
    return initialCfg?.isTraysVisible !== undefined ? initialCfg.isTraysVisible : true;
  });
  const [isRailsVisible, setIsRailsVisibleState] = useState<boolean>(() => {
    return initialCfg?.isRailsVisible !== undefined ? initialCfg.isRailsVisible : true;
  });
  const [isAwningVisible, setIsAwningVisibleState] = useState<boolean>(() => {
    return initialCfg?.isAwningVisible !== undefined ? initialCfg.isAwningVisible : true;
  });
  const [isAirConditionerVisible, setIsAirConditionerVisibleState] = useState<boolean>(() => {
    return initialCfg?.isAirConditionerVisible !== undefined ? initialCfg.isAirConditionerVisible : true;
  });
  const [isAirConditionerStructureVisible, setIsAirConditionerStructureVisibleState] = useState<boolean>(() => {
    return initialCfg?.isAirConditionerStructureVisible !== undefined ? initialCfg.isAirConditionerStructureVisible : true;
  });
  const [isCorkVisible, setIsCorkVisibleState] = useState<boolean>(() => {
    return initialCfg?.isCorkVisible !== undefined ? initialCfg.isCorkVisible : true;
  });
  const [vehicleOpacity, setVehicleOpacityState] = useState<number>(() => {
    return initialCfg?.vehicleOpacity !== undefined ? initialCfg.vehicleOpacity : 1.0;
  });
  const [isDimensionsVisible, setIsDimensionsVisible] = useState<boolean>(() => {
    return initialCfg?.isDimensionsVisible !== undefined ? initialCfg.isDimensionsVisible : false;
  });
  const [isChainVisible, setIsChainVisible] = useState<boolean>(false);
  const [isTransparent, setIsTransparent] = useState<boolean>(() => {
    return initialCfg?.isTransparent !== undefined ? initialCfg.isTransparent : false;
  });
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => {
    return initialCfg?.isSoundEnabled !== undefined ? initialCfg.isSoundEnabled : true;
  });
  const [isAutoAnimating, setIsAutoAnimating] = useState<boolean>(false);
  const [viewMode, setViewModeState] = useState<ViewMode>('assembled');

  // Bonecos de referência humana — visível por padrão como guia de escala (até 3 bonecos)
  const [humanFigureVisible, setHumanFigureVisibleState] = useState<boolean>(true);
  const [humanFigures, setHumanFiguresState] = useState<HumanFigureItem[]>(() => {
    try {
      const saved = localStorage.getItem('doblo_human_figures');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, 3);
        }
      }
    } catch {}
    return [...DEFAULT_HUMAN_FIGURES];
  });
  const [humanFigureHeightM, setHumanFigureHeightMState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('doblo_human_figures');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed[0]?.heightM) {
          return parsed[0].heightM;
        }
      }
    } catch {}
    return 1.75;
  });

  const DEFAULT_HEIGHTS_BY_TYPE: Record<HumanFigureGender, number> = {
    man: 1.75,
    woman: 1.65,
    child: 1.15,
  };

  const DEFAULT_LABELS_BY_TYPE: Record<HumanFigureGender, string> = {
    man: 'Homem',
    woman: 'Mulher',
    child: 'Criança',
  };

  const setHumanFigures = (figures: HumanFigureItem[]) => {
    const list = (figures && figures.length > 0) ? figures.slice(0, 3) : [...DEFAULT_HUMAN_FIGURES];
    setHumanFiguresState(list);
    setHumanFigureHeightMState(list[0]?.heightM ?? 1.75);
    try {
      localStorage.setItem('doblo_human_figures', JSON.stringify(list));
    } catch {}
    if (sceneManager?.humanFigure) {
      sceneManager.humanFigure.setFigures(list);
    }
  };

  const addHumanFigure = (specifiedType?: HumanFigureGender) => {
    if (humanFigures.length >= 3) {
      flashToast('⚠️ Limite atingido: máximo de 3 pessoas de referência');
      return;
    }
    let nextType: HumanFigureGender = specifiedType || 'woman';
    if (!specifiedType) {
      const existingTypes = humanFigures.map(f => f.type);
      if (!existingTypes.includes('woman')) nextType = 'woman';
      else if (!existingTypes.includes('child')) nextType = 'child';
      else nextType = 'man';
    }
    const nextHeight = DEFAULT_HEIGHTS_BY_TYPE[nextType];
    const newFig: HumanFigureItem = {
      id: `fig-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: nextType,
      heightM: nextHeight,
      weightKg: estimateHumanFigureWeightKg({ type: nextType, heightM: nextHeight }),
      label: DEFAULT_LABELS_BY_TYPE[nextType]
    };
    const nextList = [...humanFigures, newFig];
    setHumanFigures(nextList);
    flashToast(`👤 Adicionada pessoa: ${DEFAULT_LABELS_BY_TYPE[nextType]} (${newFig.heightM.toFixed(2)}m)`);
  };

  const removeHumanFigure = (id: string) => {
    if (humanFigures.length <= 1) {
      flashToast('⚠️ Mínimo de 1 pessoa de referência');
      return;
    }
    const nextList = humanFigures.filter(f => f.id !== id);
    setHumanFigures(nextList);
    flashToast('🗑️ Pessoa removida');
  };

  const updateHumanFigure = (id: string, updates: Partial<HumanFigureItem>) => {
    const nextList = humanFigures.map(f => {
      if (f.id !== id) return f;
      const updated = { ...f, ...updates };
      if (updates.type && !updates.heightM && updates.type !== f.type) {
        updated.heightM = DEFAULT_HEIGHTS_BY_TYPE[updates.type];
        const isDefaultLabel =
          !f.label ||
          Object.values(DEFAULT_LABELS_BY_TYPE).includes(f.label);
        if (isDefaultLabel) {
          updated.label = DEFAULT_LABELS_BY_TYPE[updates.type];
        }
        if (updates.weightKg === undefined) {
          updated.weightKg = estimateHumanFigureWeightKg({ type: updates.type, heightM: updated.heightM });
        }
      }
      return updated;
    });
    setHumanFigures(nextList);
  };

  const setHumanFigureHeight = (heightM: number) => {
    setHumanFigureHeightMState(heightM);
    if (humanFigures.length > 0) {
      updateHumanFigure(humanFigures[0].id, { heightM });
    }
  };

  const toggleHumanFigure = () => {
    const next = !humanFigureVisible;
    setHumanFigureVisibleState(next);
    if (sceneManager) {
      if (typeof (sceneManager as any).setHumanFigureVisible === 'function') {
        (sceneManager as any).setHumanFigureVisible(next);
      } else if (sceneManager.humanFigure) {
        sceneManager.humanFigure.setVisible(next);
      }
    }
  };

  // Sincroniza bonecos com a cena 3D sempre que o SceneManager estiver pronto
  useEffect(() => {
    if (sceneManager?.humanFigure) {
      sceneManager.humanFigure.setFigures(humanFigures);
      const shouldBeVisible = humanFigureVisible && viewMode === 'assembled';
      sceneManager.humanFigure.setVisible(shouldBeVisible);
    }
  }, [sceneManager, humanFigures, humanFigureVisible, viewMode]);
  const [partsFilter, setPartsFilterState] = useState<PartsGroupFilter>(() => {
    try {
      const saved = localStorage.getItem('doblo_parts_filter');
      if (saved === 'all' || saved === 'wood' || saved === 'upholstery' || saved === 'metal' || saved === 'pvc') {
        return saved as PartsGroupFilter;
      }
    } catch {}
    return 'all';
  });
  const [activeCameraPreset, setActiveCameraPreset] = useState<CameraPreset>('iso');
  const [isQuadView, setIsQuadViewState] = useState<boolean>(false);
  const [isTechnicalDrawing, setIsTechnicalDrawingState] = useState<boolean>(() => {
    return initialCfg?.isWireframe !== undefined ? initialCfg.isWireframe : false;
  });
  const [rackLayerMask, setRackLayerMaskState] = useState<RackLayerMask>('all');
  const [sunHour, setSunHourState] = useState<number>(12.0);

  const [activeModal, setActiveModal] = useState<ActiveModalId>(null);
  const [hoveredBar, setHoveredBar] = useState<BarMeasurementData | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [soloBar, setSoloBarState] = useState<BarMeasurementData | null>(null);

  const clearSoloBar = useCallback(() => {
    if (sceneManager?.clearSoloBar) {
      sceneManager.clearSoloBar();
    }
    setSoloBarState(null);
  }, [sceneManager]);

  const [collisionSummary, setCollisionSummary] = useState<CollisionSummary | null>(null);
  const [floatingSummary, setFloatingSummary] = useState<FloatingSummary | null>(null);

  const toggleVehicle = () => {
    const next = !isVehicleVisible;
    setIsVehicleVisible(next);
    if (sceneManager?.setVehicleVisible) sceneManager.setVehicleVisible(next);
    else if (sceneManager) sceneManager.vehicle.setVisible(next);
    saveConfig?.({ isVehicleVisible: next });
  };

  const setPassengerSeatAngleDeg = (deg: number) => {
    const clamped = Math.max(0, Math.min(180, Math.round(deg)));
    setPassengerSeatAngleDegState(clamped);
    sceneManager?.setPassengerSeatAngle?.(clamped);
    saveConfig?.({ passengerSeatAngleDeg: clamped });
  };

  const setWindowTintVlt = (vlt: number) => {
    setWindowTintVltState(vlt);
    sceneManager?.setWindowTint?.(vlt);
    saveConfig?.({ windowTintVlt: vlt });
  };

  const toggleLeftSlidingDoor = () => {
    const next = !isLeftSlidingDoorOpen;
    setIsLeftSlidingDoorOpen(next);
    if (!isSlidingDoorsVisible) {
      setIsSlidingDoorsVisible(true);
      sceneManager?.setSlidingDoorsVisible?.(true);
    }
    sceneManager?.setLeftSlidingDoorOpen?.(next);
    saveConfig?.({ isLeftSlidingDoorOpen: next, isSlidingDoorsVisible: true });
  };

  const toggleRightSlidingDoor = () => {
    const next = !isRightSlidingDoorOpen;
    setIsRightSlidingDoorOpen(next);
    if (!isSlidingDoorsVisible) {
      setIsSlidingDoorsVisible(true);
      sceneManager?.setSlidingDoorsVisible?.(true);
    }
    sceneManager?.setRightSlidingDoorOpen?.(next);
    saveConfig?.({ isRightSlidingDoorOpen: next, isSlidingDoorsVisible: true });
  };

  const toggleSlidingDoorsVisible = () => {
    const next = !isSlidingDoorsVisible;
    setIsSlidingDoorsVisible(next);
    sceneManager?.setSlidingDoorsVisible?.(next);
    saveConfig?.({ isSlidingDoorsVisible: next });
  };

  const toggleLeftFrontDoor = () => {
    const next = !isLeftFrontDoorOpen;
    setIsLeftFrontDoorOpen(next);
    sceneManager?.setLeftFrontDoorOpen?.(next);
    saveConfig?.({ isLeftFrontDoorOpen: next });
  };

  const toggleRightFrontDoor = () => {
    const next = !isRightFrontDoorOpen;
    setIsRightFrontDoorOpen(next);
    sceneManager?.setRightFrontDoorOpen?.(next);
    saveConfig?.({ isRightFrontDoorOpen: next });
  };

  const setPanelsVisible = (visible: boolean) => {
    setIsPanelsVisibleState(visible);
    if (sceneManager?.solarSystem?.setPanelsVisible) {
      sceneManager.solarSystem.setPanelsVisible(visible);
    }
    saveConfig?.({ isPanelsVisible: visible });
  };

  const togglePanels = () => {
    const next = !isPanelsVisible;
    setPanelsVisible(next);
    flashToast(next ? '☀️ Placas Solares visíveis' : '👁️ Placas Solares ocultadas (inspeção das bandejas)');
  };

  const setCargoBoxVisible = (visible: boolean) => {
    setIsCargoBoxVisibleState(visible);
    if (sceneManager?.solarSystem?.setCargoBoxVisible) {
      sceneManager.solarSystem.setCargoBoxVisible(visible);
    }
    saveConfig?.({ isCargoBoxVisible: visible });
  };

  const toggleCargoBoxVisibility = () => {
    const next = !isCargoBoxVisible;
    setCargoBoxVisible(next);
    flashToast(next ? '📦 Baú de Teto visível' : '👁️ Baú de Teto ocultado (inspeção interna/teto)');
  };

  const setWaterTankVisible = (visible: boolean) => {
    setIsWaterTankVisibleState(visible);
    if (sceneManager?.solarSystem?.setWaterTankVisible) {
      sceneManager.solarSystem.setWaterTankVisible(visible);
    }
    saveConfig?.({ isWaterTankVisible: visible });
  };

  const toggleWaterTankVisibility = () => {
    const next = !isWaterTankVisible;
    setWaterTankVisible(next);
    flashToast(next ? '💧 Tubulação PVC e Água visíveis' : '👁️ Tubulação PVC e Água ocultadas');
  };

  const setUnderbodyWaterTankVisible = (visible: boolean) => {
    setIsUnderbodyWaterTankVisibleState(visible);
    if (sceneManager?.setUnderbodyWaterTankVisible) {
      sceneManager.setUnderbodyWaterTankVisible(visible);
    }
    saveConfig?.({ isUnderbodyWaterTankVisible: visible });
  };

  const toggleUnderbodyWaterTankVisibility = () => {
    const next = !isUnderbodyWaterTankVisible;
    setUnderbodyWaterTankVisible(next);
    flashToast(next ? '💧 Caixa d\'água do step visível' : '👁️ Caixa d\'água do step ocultada');
  };

  const setBaseRackVisible = (visible: boolean) => {
    setIsBaseRackVisibleState(visible);
    if (sceneManager?.solarSystem?.setBaseRackVisible) {
      sceneManager.solarSystem.setBaseRackVisible(visible);
    }
    saveConfig?.({ isBaseRackVisible: visible });
  };

  const toggleBaseRackVisibility = () => {
    const next = !isBaseRackVisible;
    setBaseRackVisible(next);
    flashToast(next ? '🔩 Rack Base e Subchassi visíveis' : '👁️ Rack Base e Subchassi ocultados');
  };

  const setTraysVisible = (visible: boolean) => {
    setIsTraysVisibleState(visible);
    if (sceneManager?.solarSystem?.setTraysVisible) {
      sceneManager.solarSystem.setTraysVisible(visible);
    }
    saveConfig?.({ isTraysVisible: visible });
  };

  const toggleTraysVisibility = () => {
    const next = !isTraysVisible;
    setTraysVisible(next);
    flashToast(next ? '🗄️ Bandejas Solares visíveis' : '👁️ Bandejas Solares ocultadas');
  };

  const setAwningVisible = (visible: boolean) => {
    setIsAwningVisibleState(visible);
    if (sceneManager?.solarSystem?.setAwningVisible) {
      sceneManager.solarSystem.setAwningVisible(visible);
    }
    saveConfig?.({ isAwningVisible: visible });
  };

  const toggleAwningVisibility = () => {
    const next = !isAwningVisible;
    setAwningVisible(next);
    flashToast(next ? '⛺ Toldo Retrátil visível' : '👁️ Toldo Retrátil ocultado');
  };

  const setAirConditionerVisible = (visible: boolean) => {
    setIsAirConditionerVisibleState(visible);
    if (sceneManager?.setAirConditionerVisible) {
      sceneManager.setAirConditionerVisible(visible);
    }
    saveConfig?.({ isAirConditionerVisible: visible });
  };

  const toggleAirConditionerVisibility = () => {
    const next = !isAirConditionerVisible;
    setAirConditionerVisible(next);
    flashToast(next ? '❄️ Ar Condicionado 12V visível' : '👁️ Ar Condicionado 12V ocultado');
  };

  const setAirConditionerStructureVisible = (visible: boolean) => {
    setIsAirConditionerStructureVisibleState(visible);
    if (sceneManager?.setAirConditionerStructureVisible) {
      sceneManager.setAirConditionerStructureVisible(visible);
    }
    saveConfig?.({ isAirConditionerStructureVisible: visible });
  };

  const toggleAirConditionerStructureVisibility = () => {
    const next = !isAirConditionerStructureVisible;
    setAirConditionerStructureVisible(next);
    flashToast(next ? '🔩 Estrutura do Ar Condicionado visível' : '👁️ Estrutura do Ar Condicionado ocultada');
  };

  const setCorkVisible = (visible: boolean) => {
    setIsCorkVisibleState(visible);
    if (sceneManager?.solarSystem?.setCorkVisible) {
      sceneManager.solarSystem.setCorkVisible(visible);
    }
    saveConfig?.({ isCorkVisible: visible });
  };

  const toggleCorkVisibility = () => {
    const next = !isCorkVisible;
    setCorkVisible(next);
    flashToast(next ? '🪵 Filetes de Cortiça visíveis' : '👁️ Filetes de Cortiça ocultados');
  };

  const setRailsVisible = (visible: boolean) => {
    setIsRailsVisibleState(visible);
    if (sceneManager?.solarSystem?.setRailsVisible) {
      sceneManager.solarSystem.setRailsVisible(visible);
    }
    saveConfig?.({ isRailsVisible: visible });
  };

  const toggleRailsVisibility = () => {
    const next = !isRailsVisible;
    setRailsVisible(next);
    flashToast(next ? '🛤️ Trilhos e Guias visíveis' : '👁️ Trilhos e Guias ocultados');
  };

  const setVehicleOpacity = (op: number) => {
    setVehicleOpacityState(op);
    if (sceneManager) sceneManager.setVehicleOpacity(op);
    saveConfig?.({ vehicleOpacity: op });
  };

  const setDimensionsVisible = (visible: boolean) => {
    setIsDimensionsVisible(visible);
    if (sceneManager) {
      if (typeof sceneManager.setDimensionsVisible === 'function') {
        sceneManager.setDimensionsVisible(visible);
      } else if (sceneManager.solarSystem?.setDimensionsVisible) {
        sceneManager.solarSystem.setDimensionsVisible(visible);
      }
    }
    saveConfig?.({ isDimensionsVisible: visible });
  };

  const toggleDimensions = () => {
    setDimensionsVisible(!isDimensionsVisible);
  };

  const toggleChain = () => {
    const next = !isChainVisible;
    setIsChainVisible(next);
    if (sceneManager) sceneManager.solarSystem.setCableChainVisible(next);
  };

  const toggleTransparency = () => {
    const next = !isTransparent;
    setIsTransparent(next);
    if (sceneManager) sceneManager.solarSystem.setUpperTransparency(next);
    saveConfig?.({ isTransparent: next });
  };

  const toggleSound = () => {
    const next = !isSoundEnabled;
    setIsSoundEnabled(next);
    if (sceneManager) sceneManager.audio.toggleSound(next);
    saveConfig?.({ isSoundEnabled: next });
  };

  const toggleAutoAnim = () => {
    if (sceneManager) {
      const running = sceneManager.toggleAutoAnim();
      setIsAutoAnimating(running);
    }
  };

  const setCameraPreset = (preset: CameraPreset) => {
    setActiveCameraPreset(preset);
    if (sceneManager) sceneManager.setCameraPreset(preset);
  };

  const setQuadView = (enabled: boolean) => {
    setIsQuadViewState(enabled);
    if (sceneManager) sceneManager.setQuadView(enabled);
  };

  const toggleTechnicalDrawing = () => {
    const next = !isTechnicalDrawing;
    setIsTechnicalDrawingState(next);
    if (sceneManager) sceneManager.setTechnicalDrawing(next);
    saveConfig?.({ isWireframe: next });
    flashToast(next ? '📐 Modo Desenho Técnico CAD ativado (arestas das caixas sem diagonais)' : '🎨 Modo Sólido restaurado');
  };

  const setTechnicalDrawing = (enabled: boolean) => {
    setIsTechnicalDrawingState(enabled);
    if (sceneManager) sceneManager.setTechnicalDrawing(enabled);
    saveConfig?.({ isWireframe: enabled });
  };

  const toggleWireframe = toggleTechnicalDrawing;
  const setWireframe = setTechnicalDrawing;
  const isWireframe = isTechnicalDrawing;

  const setRackLayerMask = (mask: RackLayerMask) => {
    setRackLayerMaskState(mask);
    if (sceneManager) sceneManager.setRackLayerMask(mask);
    const label = mask === 'lower'
      ? '⬇️ Camada Inferior (Base do Rack)'
      : mask === 'upper'
        ? '⬆️ Camada Superior (Bandejas Solares)'
        : '🏢 Estrutura Completa (Tudo)';
    flashToast(`Fatiamento: ${label}`);
  };

  const setSunHour = (hour: number) => {
    setSunHourState(hour);
    if (sceneManager) sceneManager.solarSim.updateSunPosition(hour);
  };

  const takeScreenshot = () => {
    if (sceneManager) sceneManager.takeScreenshot();
  };

  const openModal = (modal: ActiveModalId) => {
    setActiveModal(modal);
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  const checkCollisions = () => {
    if (!sceneManager) return;
    const summary = sceneManager.checkStructuralCollisions();
    setCollisionSummary(summary);
    if (summary.errorCount === 0) {
      flashToast(`✅ Nenhuma colisão detectada em ${summary.totalBars} barras!`);
    } else {
      flashToast(`🔴 ${summary.errorCount} colisão(ões) detectada(s)! Barras afetadas: ${summary.collidingBars}`);
    }
  };

  const clearCollisions = () => {
    if (sceneManager) sceneManager.clearStructuralCollisions();
    setCollisionSummary(null);
  };

  const checkFloating = () => {
    if (!sceneManager) return;
    const summary = sceneManager.checkFloatingProfiles();
    setFloatingSummary(summary);
    if (summary.errorCount === 0) {
      flashToast(`✅ Todas as ${summary.checkedBars} peças sustentadas no subchassi! Nenhuma peça flutuando.`);
    } else {
      flashToast(`⚠️ ${summary.errorCount} peça(s) flutuando sem sustentação inferior!`);
    }
  };

  const clearFloating = () => {
    if (sceneManager) sceneManager.clearFloatingHighlights();
    setFloatingSummary(null);
  };

  const setViewMode = (mode: ViewMode) => {
    setViewModeState(mode);
    if (mode !== 'internal_boxes' && isolatedBoxId) {
      setIsolatedBoxId(null);
    }
    if (sceneManager) {
      sceneManager.setViewMode(mode, isVehicleVisible);
      if (mode === 'internal_boxes') {
        flashToast('📦 Modo 1: Caixas Internas (Grid & Armazenadores Camper)');
      } else if (mode === 'assembled') {
        flashToast('🚐 Modo 2: Doblò + Estrutura Solar Completa');
      } else if (mode === 'bars_lineup') {
        const total = sceneManager.barsLineupGroup.userData.totalBars || 0;
        flashToast(`📏 Modo 3: Bancada de Peças (${total} peças alinhadas)`);
      } else if (mode === 'technical_drawing') {
        flashToast('📐 Modo 4: Prancha de Desenho Técnico Mecânico 2D (Folha ABNT)');
      } else if (mode === 'electrical_planar') {
        flashToast('⚡ Modo 5: Planejamento Elétrico Planar (2D)');
      } else if (mode === 'module_wiring') {
        flashToast('🔩 Modo 6: Montagem Elétrica nas Paredes (Editor 2D/3D)');
      } else if (mode === 'consumption') {
        flashToast('🔌 Modo 7: Calculadora & Consumo Diário de Cargas');
      } else if (mode === 'hydraulic_planar') {
        flashToast('💧 Modo 8: Planejamento Hidráulico Planar (2D)');
      } else if (mode === 'weights') {
        flashToast('⚖️ Modo 9: Balanço de Peso Total e Distribuição de Carga');
      } else if (mode === 'execution_plan') {
        flashToast('📋 Modo 11: Plano de Execução — Passo a Passo da Obra do Motorhome');
      } else {
        flashToast('🚐 Modo 2: Doblò + Estrutura Solar Completa');
      }
    }
  };

  const setPartsFilter = (filter: PartsGroupFilter) => {
    setPartsFilterState(filter);
    try {
      localStorage.setItem('doblo_parts_filter', filter);
    } catch {}
    if (isDbLoaded) {
      dbSet('doblo_parts_filter', filter);
    }
    if (sceneManager) {
      sceneManager.setBarsLineupFilter(filter);
      if (viewMode === 'bars_lineup') {
        const total = sceneManager.barsLineupGroup.userData.totalBars || 0;
        const label =
          filter === 'upholstery'
            ? '🛏️ Colchão / Estofaria'
            : filter === 'metal'
              ? '🔩 Rack'
              : filter === 'wood'
                ? '🪵 Madeira'
                : filter === 'pvc'
                  ? '💧 Tubos PVC'
                  : filter === 'awning'
                    ? '⛺ Ferragem do Toldo'
                    : '📦 Todas as Peças';
        flashToast(`${label}: ${total} peças alinhadas`);
      }
    }
  };

  const toggleViewMode = () => {
    setViewMode(viewMode === 'assembled' ? 'bars_lineup' : 'assembled');
  };

  return {
    isVehicleVisible,
    setIsVehicleVisible,
    isLeftSlidingDoorOpen,
    setIsLeftSlidingDoorOpen,
    isRightSlidingDoorOpen,
    setIsRightSlidingDoorOpen,
    isSlidingDoorsVisible,
    setIsSlidingDoorsVisible,
    isLeftFrontDoorOpen,
    setIsLeftFrontDoorOpen,
    isRightFrontDoorOpen,
    setIsRightFrontDoorOpen,
    windowTintVlt,
    setWindowTintVlt,
    passengerSeatAngleDeg,
    setPassengerSeatAngleDeg,
    isPanelsVisible,
    setIsPanelsVisibleState,
    setPanelsVisible,
    togglePanels,
    isCargoBoxVisible,
    setIsCargoBoxVisibleState,
    setCargoBoxVisible,
    toggleCargoBoxVisibility,
    isWaterTankVisible,
    setIsWaterTankVisibleState,
    setWaterTankVisible,
    toggleWaterTankVisibility,
    isUnderbodyWaterTankVisible,
    setIsUnderbodyWaterTankVisibleState,
    setUnderbodyWaterTankVisible,
    toggleUnderbodyWaterTankVisibility,
    isBaseRackVisible,
    setIsBaseRackVisibleState,
    setBaseRackVisible,
    toggleBaseRackVisibility,
    isTraysVisible,
    setIsTraysVisibleState,
    setTraysVisible,
    toggleTraysVisibility,
    isRailsVisible,
    setIsRailsVisibleState,
    setRailsVisible,
    toggleRailsVisibility,
    isAwningVisible,
    setIsAwningVisibleState,
    setAwningVisible,
    toggleAwningVisibility,
    isAirConditionerVisible,
    setIsAirConditionerVisibleState,
    setAirConditionerVisible,
    toggleAirConditionerVisibility,
    isAirConditionerStructureVisible,
    setIsAirConditionerStructureVisibleState,
    setAirConditionerStructureVisible,
    toggleAirConditionerStructureVisibility,
    isCorkVisible,
    setIsCorkVisibleState,
    setCorkVisible,
    toggleCorkVisibility,
    vehicleOpacity,
    setVehicleOpacity,
    isDimensionsVisible,
    setIsDimensionsVisible,
    isChainVisible,
    setIsChainVisible,
    isTransparent,
    setIsTransparent,
    isSoundEnabled,
    setIsSoundEnabled,
    isAutoAnimating,
    setIsAutoAnimating,
    viewMode,
    setViewModeState,
    partsFilter,
    setPartsFilterState,
    activeCameraPreset,
    setActiveCameraPreset,
    isQuadView,
    setQuadView,
    isTechnicalDrawing,
    toggleTechnicalDrawing,
    setTechnicalDrawing,
    isWireframe,
    toggleWireframe,
    setWireframe,
    rackLayerMask,
    setRackLayerMask,
    sunHour,
    setSunHourState,
    activeModal,
    setActiveModal,
    hoveredBar,
    setHoveredBar,
    hoverPos,
    setHoverPos,
    soloBar,
    setSoloBarState,
    clearSoloBar,
    collisionSummary,
    setCollisionSummary,
    floatingSummary,
    setFloatingSummary,
    toggleVehicle,
    toggleLeftSlidingDoor,
    toggleRightSlidingDoor,
    toggleSlidingDoorsVisible,
    toggleLeftFrontDoor,
    toggleRightFrontDoor,
    toggleDimensions,
    setDimensionsVisible,
    toggleChain,
    toggleTransparency,
    toggleSound,
    toggleAutoAnim,
    setCameraPreset,
    setSunHour,
    takeScreenshot,
    openModal,
    closeModal,
    checkCollisions,
    clearCollisions,
    checkFloating,
    clearFloating,
    setViewMode,
    setPartsFilter,
    toggleViewMode,
    humanFigureVisible,
    humanFigureHeightM,
    humanFigures,
    toggleHumanFigure,
    setHumanFigureHeight,
    addHumanFigure,
    removeHumanFigure,
    updateHumanFigure,
    setHumanFigures,
  };
}
