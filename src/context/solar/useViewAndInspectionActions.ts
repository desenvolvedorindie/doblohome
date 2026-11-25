import { useState, useEffect, useCallback } from 'react';
import {
  ViewMode,
  PartsGroupFilter,
  CameraPreset,
  RackLayerMask,
  BarMeasurementData,
  HumanFigureGender,
  HumanFigureItem,
  DEFAULT_HUMAN_FIGURES
} from '../../types';
import { CollisionSummary } from '../../three/CollisionChecker';
import { FloatingSummary } from '../../three/FloatingChecker';
import { dbSet } from '../../data/db';

export function useViewAndInspectionActions(
  sceneManager: any,
  flashToast: (msg: string) => void,
  isDbLoaded: boolean,
  isolatedBoxId: string | null,
  setIsolatedBoxId: (id: string | null) => void
) {
  const [isVehicleVisible, setIsVehicleVisible] = useState<boolean>(true);
  const [vehicleOpacity, setVehicleOpacityState] = useState<number>(1.0);
  const [isDimensionsVisible, setIsDimensionsVisible] = useState<boolean>(true);
  const [isChainVisible, setIsChainVisible] = useState<boolean>(false);
  const [isTransparent, setIsTransparent] = useState<boolean>(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(true);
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
      flashToast('⚠️ Limite atingido: máximo de 3 bonecos de referência');
      return;
    }
    let nextType: HumanFigureGender = specifiedType || 'woman';
    if (!specifiedType) {
      const existingTypes = humanFigures.map(f => f.type);
      if (!existingTypes.includes('woman')) nextType = 'woman';
      else if (!existingTypes.includes('child')) nextType = 'child';
      else nextType = 'man';
    }
    const newFig: HumanFigureItem = {
      id: `fig-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: nextType,
      heightM: DEFAULT_HEIGHTS_BY_TYPE[nextType],
      label: DEFAULT_LABELS_BY_TYPE[nextType]
    };
    const nextList = [...humanFigures, newFig];
    setHumanFigures(nextList);
    flashToast(`👤 Adicionado boneco: ${DEFAULT_LABELS_BY_TYPE[nextType]} (${newFig.heightM.toFixed(2)}m)`);
  };

  const removeHumanFigure = (id: string) => {
    if (humanFigures.length <= 1) {
      flashToast('⚠️ Mínimo de 1 boneco de referência');
      return;
    }
    const nextList = humanFigures.filter(f => f.id !== id);
    setHumanFigures(nextList);
    flashToast('🗑️ Boneco de referência removido');
  };

  const updateHumanFigure = (id: string, updates: Partial<HumanFigureItem>) => {
    const nextList = humanFigures.map(f => {
      if (f.id !== id) return f;
      const updated = { ...f, ...updates };
      if (updates.type && !updates.heightM && updates.type !== f.type) {
        updated.heightM = DEFAULT_HEIGHTS_BY_TYPE[updates.type];
        updated.label = DEFAULT_LABELS_BY_TYPE[updates.type];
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
    if (sceneManager?.humanFigure) sceneManager.humanFigure.setVisible(next);
  };

  // Sincroniza bonecos com a cena 3D sempre que o SceneManager estiver pronto
  useEffect(() => {
    if (sceneManager?.humanFigure) {
      sceneManager.humanFigure.setFigures(humanFigures);
      sceneManager.humanFigure.setVisible(humanFigureVisible);
    }
  }, [sceneManager, humanFigures, humanFigureVisible]);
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
  const [isTechnicalDrawing, setIsTechnicalDrawingState] = useState<boolean>(false);
  const [rackLayerMask, setRackLayerMaskState] = useState<RackLayerMask>('all');
  const [sunHour, setSunHourState] = useState<number>(12.0);

  const [activeModal, setActiveModal] = useState<'loads' | 'battery' | 'mppt' | 'bom' | 'b2b' | 'usina' | 'panel-presets' | 'cargo-presets' | 'fridge-presets' | 'portapotti-presets' | 'stove-presets' | 'battery-presets' | 'mppt-presets' | 'b2b-presets' | 'help' | 'about' | null>(null);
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
    if (sceneManager) sceneManager.vehicle.setVisible(next);
  };

  const setVehicleOpacity = (op: number) => {
    setVehicleOpacityState(op);
    if (sceneManager) sceneManager.setVehicleOpacity(op);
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
  };

  const toggleSound = () => {
    const next = !isSoundEnabled;
    setIsSoundEnabled(next);
    if (sceneManager) sceneManager.audio.toggleSound(next);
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
    flashToast(next ? '📐 Modo Desenho Técnico CAD ativado (arestas das caixas sem diagonais)' : '🎨 Modo Sólido restaurado');
  };

  const setTechnicalDrawing = (enabled: boolean) => {
    setIsTechnicalDrawingState(enabled);
    if (sceneManager) sceneManager.setTechnicalDrawing(enabled);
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

  const openModal = (modal: 'loads' | 'battery' | 'mppt' | 'bom' | 'b2b' | 'usina' | 'panel-presets' | 'cargo-presets' | 'fridge-presets' | 'portapotti-presets' | 'stove-presets' | 'battery-presets' | 'mppt-presets' | 'b2b-presets' | 'help' | 'about' | null) => {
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
      } else if (mode === 'bars_lineup') {
        const total = sceneManager.barsLineupGroup.userData.totalBars || 0;
        flashToast(`📏 Modo 3: Bancada de Peças (${total} peças alinhadas)`);
      } else if (mode === 'electrical_planar') {
        flashToast('⚡ Modo 4: Planejamento Elétrico Planar (2D)');
      } else if (mode === 'hydraulic_planar') {
        flashToast('💧 Modo 5: Planejamento Hidráulico Planar (2D)');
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
