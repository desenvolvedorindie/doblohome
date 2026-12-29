import React, { useState, useMemo, useEffect } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet, dbSet } from '../../data/db';
import { SidebarResizer } from '../layout/SidebarResizer';
import { CuttingPlanSidePanelHeader } from './CuttingPlanSidePanelHeader';
import { CuttingPlanSidePanelTabs } from './CuttingPlanSidePanelTabs';
import { CuttingPlanSidePanelContent } from './CuttingPlanSidePanelContent';
import { CuttingMaterialGroupsNav } from './CuttingMaterialGroupsNav';
import { buildMaterialGroups, resolveSheetDimensions } from './cuttingPlanHelpers';
import { optimizeCuttingPlan, CuttingResult } from '../../utils/cuttingOptimizer';
import { printCuttingPlan, LinearBarPrintGroup } from '../../utils/printCuttingPlan';
import { extractCorkStats } from '../../utils/corkUtils';
import { extractAirConditionerCutStats } from '../../utils/airConditionerCuttingUtils';
import { extractMotoTrailerCutStats } from '../../utils/motoTrailerCuttingUtils';
import { isPopMotorcycleItem, isQuadricicloItem } from '../../three/CabinCargoVisualizer';
import {
  extractWoodCutGroups,
  extractBarStats,
  groupWoodCutPieces,
  extractUpholsteryStats,
  optimizeLinearBarCuts,
  LinearBarCutSegment
} from '../../utils/woodUtils';
import { calculateWeldedJoints } from '../../utils/weldedJointsUtils';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export type CuttingTabId =
  | 'cutting_plan'
  | 'wood_pieces'
  | 'upholstery_pieces'
  | 'metal_bars'
  | 'pvc_pipes'
  | 'awning_hardware'
  | 'shower_tent'
  | 'air_conditioner'
  | 'trailer_pieces'
  | 'cork_pieces';

interface CuttingPlanSidePanelProps {
  docked?: boolean;
  activeTab?: CuttingTabId;
  onTabChange?: (tab: CuttingTabId) => void;
}

export const CuttingPlanSidePanel: React.FC<CuttingPlanSidePanelProps> = ({
  docked = false,
  activeTab: controlledTab,
  onTabChange,
}) => {
  const isLight = useIsLightTheme();
  const {
    sceneManager,
    partsFilter,
    setPartsFilter,
    viewMode,
    setViewMode,
    internalBoxes,
    internalGrid,
    structureMaterial,
    steelProfileUnit,
    stackLevels,
    level1,
    level2,
    cargoBox,
    activePanelPreset,
    rackJointType,
    waterTank,
    setWaterTankEnabled,
    awning,
    showerTent,
    setShowerTent,
    airConditioner,
    cabinCargoItems,
    setAirConditioner,
    isCorkVisible,
    toggleCorkVisibility,
    flashToast
  } = useSolar();

  // Abas internas do painel com persistência
  const [internalActiveTab, setActiveTabState] = useState<CuttingTabId>(() => {
    try {
      const v = localStorage.getItem('doblo_cutting_active_tab');
      if (v === 'cutting_plan' || v === 'wood_pieces' || v === 'upholstery_pieces' || v === 'metal_bars' || v === 'pvc_pipes' || v === 'awning_hardware' || v === 'shower_tent' || v === 'air_conditioner' || v === 'trailer_pieces' || v === 'cork_pieces') return v;
    } catch { }
    return 'cutting_plan';
  });

  const activeTab = controlledTab ?? internalActiveTab;

  const setActiveTab = (tab: CuttingTabId) => {
    setActiveTabState(tab);
    onTabChange?.(tab);
    dbSet('doblo_cutting_active_tab', tab);
    try { localStorage.setItem('doblo_cutting_active_tab', tab); } catch { }
  };

  const [pvcBarStandard, setPvcBarStandard] = useState<'6m' | '3m'>('6m');
  const [navWidth, setNavWidth] = useState<number>(280);

  useEffect(() => {
    dbGet<number>('doblo_cutting_nav_width').then((saved) => {
      if (typeof saved === 'number' && saved >= 220 && saved <= 480) {
        setNavWidth(saved);
      }
    });
  }, []);

  const handleSetNavWidth = (next: number) => {
    setNavWidth(next);
    void dbSet('doblo_cutting_nav_width', next);
  };

  // Peça e grupo ativos para sincronização entre lista e canvas 2D (com persistência)
  const [selectedPieceKey, setSelectedPieceKey] = useState<string | null>(null);
  const [activeGroupKey, setActiveGroupKeyState] = useState<string>(() => {
    try {
      return localStorage.getItem('doblo_cutting_active_group_key') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    dbGet<string>('doblo_cutting_active_group_key').then((saved) => {
      if (typeof saved === 'string' && saved.length > 0) {
        setActiveGroupKeyState((prev) => prev || saved);
      }
    });
  }, []);

  const setActiveGroupKey = (key: string) => {
    setActiveGroupKeyState(key);
    void dbSet('doblo_cutting_active_group_key', key);
    try {
      localStorage.setItem('doblo_cutting_active_group_key', key);
    } catch { }
  };

  // Modos de visualização do painel: normal (640px), largo (920px), colapsado (botão flutuante)
  const [isWide, setIsWideState] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('doblo_cutting_is_wide');
      if (v !== null) return JSON.parse(v);
    } catch { }
    return false;
  });

  const setIsWide = (valOrFn: boolean | ((prev: boolean) => boolean)) => {
    setIsWideState((prev) => {
      const next = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      dbSet('doblo_cutting_is_wide', next);
      try { localStorage.setItem('doblo_cutting_is_wide', JSON.stringify(next)); } catch { }
      return next;
    });
  };

  const [isCollapsed, setIsCollapsedState] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('doblo_cutting_is_collapsed');
      if (v !== null) return JSON.parse(v);
    } catch { }
    return false;
  });

  const setIsCollapsed = (valOrFn: boolean | ((prev: boolean) => boolean)) => {
    setIsCollapsedState((prev) => {
      const next = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      dbSet('doblo_cutting_is_collapsed', next);
      try { localStorage.setItem('doblo_cutting_is_collapsed', JSON.stringify(next)); } catch { }
      return next;
    });
  };

  const [dockPosition, setDockPositionState] = useState<'left' | 'right'>(() => {
    try {
      const v = localStorage.getItem('doblo_cutting_dock_position');
      if (v === 'left' || v === 'right') return v;
    } catch { }
    return 'right';
  });

  const setDockPosition = (valOrFn: ('left' | 'right') | ((prev: 'left' | 'right') => 'left' | 'right')) => {
    setDockPositionState((prev) => {
      const next = typeof valOrFn === 'function' ? valOrFn(prev) : valOrFn;
      dbSet('doblo_cutting_dock_position', next);
      try { localStorage.setItem('doblo_cutting_dock_position', next); } catch { }
      return next;
    });
  };

  // Carrega configurações assíncronas do IndexedDB
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedWide = await dbGet<boolean>('doblo_cutting_is_wide');
        if (mounted && savedWide !== undefined && savedWide !== null) setIsWideState(savedWide);

        const savedDock = await dbGet<'left' | 'right'>('doblo_cutting_dock_position');
        if (mounted && savedDock && (savedDock === 'left' || savedDock === 'right')) setDockPositionState(savedDock);

        const savedCollapsed = await dbGet<boolean>('doblo_cutting_is_collapsed');
        if (mounted && savedCollapsed !== undefined && savedCollapsed !== null) setIsCollapsedState(savedCollapsed);

        const savedTab = await dbGet<CuttingTabId>('doblo_cutting_active_tab');
        if (mounted && savedTab && ['cutting_plan', 'wood_pieces', 'upholstery_pieces', 'metal_bars', 'pvc_pipes', 'awning_hardware', 'shower_tent', 'air_conditioner', 'trailer_pieces', 'cork_pieces'].includes(savedTab)) {
          setActiveTabState(savedTab);
        }
      } catch { }
    })();
    return () => { mounted = false; };
  }, []);

  // Extração de estatísticas de marcenaria (Madeira/MDF/Compensado) e estofaria
  const woodStats = useMemo(() => {
    return extractWoodCutGroups(sceneManager);
  }, [sceneManager, internalBoxes, internalGrid]);

  const woodCategories = useMemo(() => {
    return groupWoodCutPieces(woodStats.cutGroups);
  }, [woodStats.cutGroups]);

  // Estatísticas e categorias filtradas exclusivamente para Marcenaria (Madeira/Compensado)
  const woodOnlyStats = useMemo(() => {
    const cutGroups = woodStats.cutGroups.filter((g) => !g.isUpholstery);
    const totalPieces = cutGroups.reduce((acc, g) => acc + g.qty, 0);
    const totalAreaM2 = cutGroups.reduce((acc, g) => acc + g.totalAreaM2, 0);
    const standardSheets = Math.max(cutGroups.length > 0 ? 1 : 0, Math.ceil((totalAreaM2 * 1.10) / 2.977));
    return { totalPieces, totalAreaM2, standardSheets, cutGroups };
  }, [woodStats]);

  const woodOnlyCategories = useMemo(() => {
    return woodCategories.filter((c) => !c.pieces.some((p) => p.isUpholstery) && !c.woodMaterial.includes('Espuma'));
  }, [woodCategories]);

  // Estatísticas e categorias filtradas para Estofaria / Espuma D33 (Colchão)
  const upholsteryStats = useMemo(() => {
    return extractUpholsteryStats(woodStats.cutGroups);
  }, [woodStats.cutGroups]);

  const upholsteryCategories = useMemo(() => {
    return woodCategories.filter((c) => c.pieces.some((p) => p.isUpholstery) || c.woodMaterial.includes('Espuma'));
  }, [woodCategories]);

  // Extração de estatísticas metalúrgicas (Perfis de Alumínio / Metalon)
  const barStats = useMemo(() => {
    return extractBarStats(sceneManager);
  }, [sceneManager, structureMaterial, steelProfileUnit, stackLevels, level1, level2, cargoBox, activePanelPreset]);

  // Relatório de Juntas e Soldagem das Quinas (Nós Estruturais)
  const weldedJointsReport = useMemo(() => {
    return calculateWeldedJoints(sceneManager, 35.0, rackJointType);
  }, [sceneManager, structureMaterial, steelProfileUnit, stackLevels, level1, level2, cargoBox, activePanelPreset, rackJointType]);

  // Extração de estatísticas hidráulicas dos tubos e conexões PVC da caixa d'água em U
  const pvcStats = useMemo(() => {
    return extractPvcCutStats(waterTank);
  }, [waterTank.enabled, waterTank.lengthMm, waterTank.diameterMm, waterTank.connectionPosition, waterTank.connectionSide, waterTank.teeOffsetMm, waterTank.inletLocation, waterTank.lateralTeePosition, waterTank.lateralTeeOffsetMm]);

  // Extração de estatísticas e plano de corte separado da ferragem do toldo overland
  const awningStats = useMemo(() => {
    return extractAwningHardwareStats(awning);
  }, [awning.enabled, awning.type, awning.side, awning.lengthMm, awning.extensionMm, awning.fabricPattern]);

  const showerTentStats = useMemo(() => {
    return extractShowerTentHardwareStats(showerTent, awning.side);
  }, [showerTent.enabled, showerTent.widthMm, showerTent.extensionMm, awning.side]);

  const awningFabricPiecesCount = awning.enabled
    ? (awningStats.fabricCut.patternType === 'batwing_sectors' ? 5 : 1)
    : 0;

  // Extração de estatísticas e plano de corte da caixa de alumínio 10×10 + ACM 4mm do Ar Condicionado
  const acCutStats = useMemo(() => {
    return extractAirConditionerCutStats(airConditioner);
  }, [airConditioner.enabled, airConditioner.frameProfileSizeMm, airConditioner.frameBoxDepthMm, airConditioner.frameBoxSidePanels]);

  // Extração de estatísticas dos filetes e fitas de cortiça emborrachada 1mm
  const corkStats = useMemo(() => {
    return extractCorkStats(sceneManager, {
      panelLengthMm: Math.round((activePanelPreset.length || 1.27) * 1000),
      panelWidthMm: Math.round((activePanelPreset.width || 0.676) * 1000),
      hasAluminumFrame: activePanelPreset.hasAluminumFrame ?? true,
      level1Panels: level1.panels || 2,
      level2Panels: stackLevels === 2 ? (level2.panels || 2) : 0,
    });
  }, [sceneManager, activePanelPreset, level1, level2, stackLevels]);

  // Extração de estatísticas da estrutura do reboque misto (moto / quadriciclo)
  const trailerEnabled = useMemo(() => {
    return (cabinCargoItems || []).some(
      (it) => it.enabled !== false && (isPopMotorcycleItem(it) || isQuadricicloItem(it))
    );
  }, [cabinCargoItems]);

  const trailerStats = useMemo(() => {
    return extractMotoTrailerCutStats(trailerEnabled);
  }, [trailerEnabled]);

  useEffect(() => {
    if (
      (activeTab === 'pvc_pipes' && !waterTank.enabled) ||
      (activeTab === 'awning_hardware' && !awning.enabled) ||
      (activeTab === 'shower_tent' && !showerTent.enabled) ||
      (activeTab === 'air_conditioner' && !airConditioner.enabled) ||
      (activeTab === 'trailer_pieces' && !trailerEnabled)
    ) {
      setActiveTab('cutting_plan');
    }
  }, [activeTab, waterTank.enabled, awning.enabled, showerTent.enabled, airConditioner.enabled, trailerEnabled]);

  const totalAllPieces =
    woodStats.totalPieces +
    barStats.totalPieces +
    corkStats.totalPieces +
    (waterTank.enabled ? pvcStats.totalPieces : 0) +
    (awning.enabled ? awningStats.totalProfilePieces + awningFabricPiecesCount : 0) +
    (airConditioner.enabled ? acCutStats.totalAllCutPieces : 0) +
    (trailerEnabled ? trailerStats.totalAllPieces : 0);

  // Inclui as peças de corte de tecido/lona no otimizador de plano de corte 2D
  const allCutGroups = useMemo(() => {
    const groups = [...woodStats.cutGroups];
    if (awning.enabled) {
      const fc = awningStats.fabricCut;
      const isBatwing = fc.patternType === 'batwing_sectors';
      const isContinuous = fc.patternType === 'continuous';
      const panelsCount = isBatwing ? 5 : 1;
      const lenM = fc.cutLengthMm / 1000;
      const widM = fc.cutWidthMm / 1000;
      const aM2 = +(lenM * widM).toFixed(3);
      groups.push({
        key: 'awning_fabric_cut',
        label: isContinuous
          ? 'Toldo Contínuo Monobloco 270° (Peça Única)'
          : isBatwing
            ? 'Gomo Radial 270°'
            : 'Lona Retangular do Toldo',
        moduleName: isContinuous
          ? '⛺ Toldo Asa de Morcego (Peça Única 270°)'
          : isBatwing
            ? '⛺ Toldo Asa de Morcego (5 Gomos)'
            : '⛺ Toldo Reto Dobrável',
        lengthMm: fc.cutLengthMm,
        widthMm: fc.cutWidthMm,
        thicknessMm: 1,
        lengthM: lenM,
        widthM: widM,
        areaM2: aM2,
        qty: panelsCount,
        totalAreaM2: +(aM2 * panelsCount).toFixed(3),
        material: fc.fabricType,
        woodMaterial: '🎪 Tecido Acrílico (Toldo)',
        isPerforated: false,
        isUpholstery: false,
        partType: 'awning_fabric'
      });
    }
    if (airConditioner.enabled) {
      acCutStats.acmItems.forEach((acm) => {
        groups.push({
          key: acm.id,
          label: acm.label,
          moduleName: '❄️ Ar Condicionado (Porta Direita)',
          lengthMm: acm.lengthMm,
          widthMm: acm.widthMm,
          thicknessMm: acm.thicknessMm,
          lengthM: acm.lengthMm / 1000,
          widthM: acm.widthMm / 1000,
          areaM2: acm.areaM2,
          qty: acm.qty,
          totalAreaM2: acm.totalAreaM2,
          material: 'Chapa ACM 6mm Preto/Grafite (Dupla Face Alumínio)',
          woodMaterial: '🛡️ Chapa ACM 6mm (Ar Condicionado)',
          isPerforated: false,
          isUpholstery: false,
          partType: 'acm'
        });
      });
    }
    if (barStats.cutGroups.length > 0) {
      barStats.cutGroups.forEach((bg) => {
        if (bg.profileSpec.includes('Presilha em U') || bg.label.includes('Presilha em U')) return;
        const dimMatch = bg.profileSpec.match(/(\d+)\s*[x×]\s*(\d+)/i);
        const sectionW = dimMatch ? Number(dimMatch[1]) : 30;
        const sectionH = dimMatch ? Number(dimMatch[2]) : 30;
        groups.push({
          key: `metal_bar__${bg.key}`,
          label: bg.label,
          moduleName: '🔩 Rack Solar (Perfis Metálicos)',
          lengthMm: bg.lengthMm,
          widthMm: sectionW,
          thicknessMm: sectionH,
          lengthM: bg.lengthM,
          widthM: sectionW / 1000,
          areaM2: 0,
          qty: bg.qty,
          totalAreaM2: 0,
          material: bg.profileSpec,
          woodMaterial: bg.profileSpec,
          isPerforated: false,
          isUpholstery: false,
          partType: 'metal_bar'
        });
      });
    }
    return groups;
  }, [woodStats.cutGroups, awning.enabled, awningStats.fabricCut, airConditioner.enabled, acCutStats.acmItems, barStats.cutGroups]);

  const materialGroups = useMemo(() => buildMaterialGroups(allCutGroups), [allCutGroups]);
  const effectiveGroupKey =
    activeGroupKey && materialGroups.some((g) => g.key === activeGroupKey)
      ? activeGroupKey
      : (materialGroups[0]?.key ?? '');

  // Efeito para ajustar o filtro no SceneManager somente quando estiver no modo 3D (bars_lineup)
  useEffect(() => {
    if (!sceneManager || viewMode !== 'bars_lineup') return;
    if (activeTab === 'wood_pieces') {
      if (partsFilter !== 'wood') setPartsFilter('wood');
    } else if (activeTab === 'upholstery_pieces') {
      if (partsFilter !== 'upholstery') setPartsFilter('upholstery');
    } else if (activeTab === 'metal_bars') {
      if (partsFilter !== 'metal') setPartsFilter('metal');
    } else if (activeTab === 'pvc_pipes') {
      if (partsFilter !== 'pvc') setPartsFilter('pvc');
    } else if (activeTab === 'awning_hardware') {
      if (partsFilter !== 'awning') setPartsFilter('awning');
    } else if (activeTab === 'shower_tent') {
      if (partsFilter !== 'shower_tent') setPartsFilter('shower_tent');
    } else if (activeTab === 'air_conditioner') {
      if (partsFilter !== 'air_conditioner') setPartsFilter('air_conditioner');
    } else if (activeTab === 'trailer_pieces') {
      if (partsFilter !== 'trailer') setPartsFilter('trailer');
    } else if (activeTab === 'cork_pieces') {
      if (partsFilter !== 'cork') setPartsFilter('cork');
    } else if (activeTab === 'cutting_plan') {
      if (partsFilter !== 'all') setPartsFilter('all');
    }
  }, [activeTab, activeGroupKey, viewMode]);

  // Botão flutuante minimalista quando colapsado (somente modo não-docked)
  if (!docked && isCollapsed) {
    const isDockLeft = dockPosition === 'left';
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        style={{
          position: 'fixed',
          top: '72px',
          left: isDockLeft ? '16px' : undefined,
          right: !isDockLeft ? '16px' : undefined,
          zIndex: 998,
          background: 'linear-gradient(135deg, #0284c7, #0369a1)',
          color: '#ffffff',
          border: '1px solid rgba(56, 189, 248, 0.5)',
          borderRadius: '30px',
          padding: '10px 16px',
          fontSize: '12px',
          fontWeight: 700,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          backdropFilter: 'blur(8px)'
        }}
        title="Expandir Painel Lateral de Corte e Otimização"
      >
        <span>📐</span>
        <span>Plano de Corte ({totalAllPieces} peças)</span>
        <span style={{ fontSize: '10px', background: 'rgba(255, 255, 255, 0.2)', padding: '2px 6px', borderRadius: '10px' }}>
          {woodStats.standardSheets} chapas
        </span>
      </button>
    );
  }

  const isDockLeft = dockPosition === 'left';
  const panelWidth = isWide ? '920px' : '640px';

  return (
    <aside
      className="cutting-side-panel"
      style={
        docked
          ? {
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            background: 'transparent',
          }
          : {
            position: 'fixed',
            top: '64px',
            bottom: '16px',
            left: isDockLeft ? '16px' : undefined,
            right: !isDockLeft ? '16px' : undefined,
            width: panelWidth,
            maxWidth: 'calc(100vw - 32px)',
            zIndex: 995,
            background: 'rgba(10, 15, 26, 0.96)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            borderRadius: '12px',
            boxShadow: isDockLeft ? '12px 0 32px rgba(0, 0, 0, 0.6)' : '-12px 0 32px rgba(0, 0, 0, 0.6)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: 'width 0.22s ease-in-out',
            padding: '12px',
            gap: '10px',
          }
      }
    >
      <div style={docked ? { padding: '10px 14px', borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid var(--border-color)' } : undefined}>
        <CuttingPlanSidePanelHeader
          activeTab={activeTab}
          isLight={isLight}
          docked={docked}
          isDockLeft={isDockLeft}
          isWide={isWide}
          onPrintCompletePlan={() => {
            const sheetPlans: CuttingResult[] = [];
            const linearGroups: LinearBarPrintGroup[] = [];
            let savedMap: Record<string, any> = {};
            try {
              const raw = localStorage.getItem('doblo_cutting_settings_v1');
              if (raw) savedMap = JSON.parse(raw) || {};
            } catch { }
            for (const group of materialGroups) {
              const saved = savedMap[group.key];
              const isFabric = Boolean(group.woodMaterial?.includes('Tecido') || group.pieces.some((p) => p.partType === 'awning_fabric'));
              const isFoam = Boolean(group.isUpholstery || group.woodMaterial?.includes('Espuma'));
              const isMetal = Boolean(group.isMetalBar);
              const isSolid = Boolean(group.isSolidWood);
              const std = saved?.sheetStandard ?? (isFabric ? 'fabric_roll' : isFoam ? 'foam_1900' : isMetal ? 'barrote_6000' : isSolid ? 'barrote_3000' : 'plywood_2440');
              const gKerf = saved?.kerfMm ?? (isFabric ? 1 : isFoam || isMetal ? 2 : 3);
              const dims = resolveSheetDimensions(std, saved?.customSheetW ?? 2440, saved?.customSheetH ?? 1220);
              if (isSolid || isMetal) {
                const segments: LinearBarCutSegment[] = group.pieces.map((p) => ({
                  id: p.id,
                  pieceId: p.pieceId || p.id,
                  label: p.label,
                  moduleName: p.moduleName,
                  lengthMm: Math.max(p.lengthMm, p.widthMm),
                  widthMm: Math.min(p.lengthMm, p.widthMm),
                }));
                const barLen = Math.max(1000, dims.sheetWidthMm);
                const bars = optimizeLinearBarCuts(segments, barLen, gKerf);
                const totalUsed = bars.reduce((a, b) => a + b.usedMm, 0);
                const totalCap = bars.length * barLen;
                linearGroups.push({
                  title: `${group.woodMaterial} ${group.thicknessMm}mm`,
                  material: `${group.woodMaterial} (${group.thicknessMm}mm)`,
                  barLengthMm: barLen,
                  kerfMm: gKerf,
                  efficiencyPct: totalCap > 0 ? +(totalUsed / totalCap * 100).toFixed(1) : 0,
                  bars,
                });
              } else {
                const plan = optimizeCuttingPlan(group.pieces, group.key, group.woodMaterial, group.thicknessMm, {
                  sheetWidthMm: dims.sheetWidthMm,
                  sheetHeightMm: dims.sheetHeightMm,
                  kerfMm: gKerf,
                  marginMm: saved?.marginMm ?? 10,
                  allowRotation: saved?.allowRotation ?? true,
                });
                if (plan.sheets.length > 0) sheetPlans.push(plan);
              }
            }
            printCuttingPlan(sheetPlans[0] ?? null, sheetPlans, linearGroups);
          }}
          onToggleDock={() => setDockPosition((prev) => (prev === 'left' ? 'right' : 'left'))}
          onToggleWide={() => setIsWide((prev) => !prev)}
          onCollapse={() => setIsCollapsed(true)}
        />
      </div>

      {/* ─── LAYOUT DIVIDIDO: NAVEGAÇÃO À ESQUERDA + PLANO DE CORTE À DIREITA ─── */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'row',
          overflow: 'hidden',
        }}
      >
        <aside
          style={{
            position: 'relative',
            width: navWidth,
            flexShrink: 0,
            borderRight: isLight ? '1px solid #cbd5e1' : '1px solid var(--border-color)',
            background: isLight ? '#f8fafc' : 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <SidebarResizer
            side="left"
            width={navWidth}
            setWidth={handleSetNavWidth}
            minWidth={220}
            maxWidth={480}
          />
          <div style={{ padding: '10px 12px', borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Navegação de Corte
            </div>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <CuttingPlanSidePanelTabs
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              isLight={isLight}
              woodCount={woodOnlyStats.totalPieces}
              upholsteryCount={upholsteryStats.totalPieces}
              barCount={barStats.totalPieces}
              waterTankEnabled={waterTank.enabled}
              pvcCount={pvcStats.totalPieces}
              awningEnabled={awning.enabled}
              awningCount={awningStats.totalProfilePieces + awningFabricPiecesCount}
              showerTentEnabled={showerTent.enabled}
              showerTentCount={
                showerTentStats.totalProfilePieces +
                showerTentStats.fabricItems.reduce((a, b) => a + b.qty, 0)
              }
              airConditionerEnabled={airConditioner.enabled}
              acCount={acCutStats.totalAllCutPieces}
              trailerEnabled={trailerEnabled}
              trailerCount={trailerStats.totalAllPieces}
              trailerRailLengthMm={trailerStats.railLengthMm}
              corkCount={corkStats.totalPieces}
            />

            {activeTab === 'cutting_plan' && (
              <CuttingMaterialGroupsNav
                materialGroups={materialGroups}
                activeGroupKey={effectiveGroupKey}
                onSelectGroupKey={setActiveGroupKey}
                isLight={isLight}
              />
            )}

            {viewMode !== 'bars_lineup' && (
              <button
                className="btn-compact primary"
                onClick={() => {
                  if (activeTab === 'upholstery_pieces') setPartsFilter('upholstery');
                  else if (activeTab === 'wood_pieces') setPartsFilter('wood');
                  else if (activeTab === 'metal_bars') setPartsFilter('metal');
                  else if (activeTab === 'pvc_pipes') setPartsFilter('pvc');
                  else if (activeTab === 'awning_hardware') setPartsFilter('awning');
                  else if (activeTab === 'shower_tent') setPartsFilter('shower_tent');
                  else if (activeTab === 'air_conditioner') setPartsFilter('air_conditioner');
                  else if (activeTab === 'trailer_pieces') setPartsFilter('trailer');
                  else if (activeTab === 'cork_pieces') setPartsFilter('cork');
                  else {
                    const isFoam = effectiveGroupKey.includes('Espuma') || (woodStats.cutGroups.find((g) => g.key === effectiveGroupKey)?.isUpholstery ?? false);
                    setPartsFilter(isFoam ? 'upholstery' : 'wood');
                  }
                  setViewMode('bars_lineup');
                }}
                style={{ width: '100%', fontSize: '11px', padding: '7px 10px', fontWeight: 700, justifyContent: 'center' }}
              >
                📏 Ver Peças 3D (Bancada)
              </button>
            )}
          </div>
        </aside>

        <div
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            padding: docked ? '12px 14px' : '0',
            gap: '10px',
          }}
        >
          <CuttingPlanSidePanelContent
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            allCutGroups={allCutGroups}
            selectedPieceKey={selectedPieceKey}
            setSelectedPieceKey={setSelectedPieceKey}
            activeGroupKey={effectiveGroupKey}
            setActiveGroupKey={setActiveGroupKey}
            woodOnlyStats={woodOnlyStats}
            woodOnlyCategories={woodOnlyCategories}
            internalBoxes={internalBoxes}
            upholsteryStats={upholsteryStats}
            upholsteryCategories={upholsteryCategories}
            barStats={barStats}
            weldedJointsReport={weldedJointsReport}
            cargoBox={cargoBox}
            waterTank={waterTank}
            setWaterTankEnabled={setWaterTankEnabled}
            pvcStats={pvcStats}
            pvcBarStandard={pvcBarStandard}
            setPvcBarStandard={setPvcBarStandard}
            awning={awning}
            showerTent={showerTent}
            setShowerTentEnabled={(enabled) => setShowerTent({ enabled })}
            acCutStats={acCutStats}
            setAirConditionerEnabled={(enabled) => setAirConditioner({ enabled })}
            trailerStats={trailerStats}
            corkStats={corkStats}
            isCorkVisible={isCorkVisible}
            toggleCorkVisibility={toggleCorkVisibility}
            flashToast={flashToast}
            setPartsFilter={setPartsFilter}
            setViewMode={setViewMode}
          />
        </div>
      </div>
    </aside>
  );
};
