import React, { useState, useMemo, useEffect } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet, dbSet } from '../../data/db';
import { CuttingPlanPanel } from './CuttingPlanPanel';
import { WoodPiecesTab } from './WoodPiecesTab';
import { UpholsteryPiecesTab } from './UpholsteryPiecesTab';
import { MetalBarsTab } from './MetalBarsTab';
import { PvcPipesTab } from './PvcPipesTab';
import { AwningHardwareTab } from './AwningHardwareTab';
import { ShowerTentTab } from './ShowerTentTab';
import { CorkPiecesTab } from './CorkPiecesTab';
import { AirConditionerCutTab } from './AirConditionerCutTab';
import { MotoTrailerCutTab } from './MotoTrailerCutTab';
import { extractCorkStats } from '../../utils/corkUtils';
import { extractAirConditionerCutStats } from '../../utils/airConditionerCuttingUtils';
import { extractMotoTrailerCutStats } from '../../utils/motoTrailerCuttingUtils';
import { isPopMotorcycleItem, isQuadricicloItem } from '../../three/CabinCargoVisualizer';
import {
  extractWoodCutGroups,
  extractBarStats,
  groupWoodCutPieces,
  extractUpholsteryStats
} from '../../utils/woodUtils';
import { calculateWeldedJoints } from '../../utils/weldedJointsUtils';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { API_URL } from '../../sync/config';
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

  // Peça e grupo ativos para sincronização entre lista e canvas 2D
  const [selectedPieceKey, setSelectedPieceKey] = useState<string | null>(null);
  const [activeGroupKey, setActiveGroupKey] = useState<string>('');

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
    return groups;
  }, [woodStats.cutGroups, awning.enabled, awningStats.fabricCut, airConditioner.enabled, acCutStats.acmItems]);

  // Efeito para ajustar o filtro no SceneManager quando o usuário alterna entre as abas do painel
  useEffect(() => {
    if (!sceneManager) return;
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
  }, [activeTab, activeGroupKey]);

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
            padding: '10px 12px',
            gap: '10px',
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
      {/* ─── 1. CABEÇALHO DO PAINEL LATERAL ─── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
          paddingBottom: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>
            {activeTab === 'upholstery_pieces'
              ? '🛏️'
              : activeTab === 'wood_pieces'
                ? '🪵'
                : activeTab === 'metal_bars'
                  ? '🔩'
                  : activeTab === 'pvc_pipes'
                    ? '💧'
                    : activeTab === 'awning_hardware'
                      ? '⛺'
                      : activeTab === 'shower_tent'
                        ? '🚿'
                        : activeTab === 'cork_pieces'
                        ? '🪵'
                        : '📐'}
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: isLight ? '#0f172a' : '#f8fafc', letterSpacing: '-0.01em' }}>
              {activeTab === 'upholstery_pieces'
                ? 'Plano de Corte & Estofaria (Espuma D33)'
                : activeTab === 'wood_pieces'
                  ? 'Lista de Peças de Madeira & Marcenaria'
                  : activeTab === 'metal_bars'
                    ? 'Lista de Corte & Perfis do Rack'
                    : activeTab === 'pvc_pipes'
                      ? "Lista de Corte & Tubulação PVC (Caixa d'Água)"
                      : activeTab === 'awning_hardware'
                        ? 'Plano de Corte Separado da Ferragem do Toldo'
                        : activeTab === 'shower_tent'
                          ? 'Banheiro Dobrável Overland (Lado Oposto ao Toldo)'
                          : activeTab === 'cork_pieces'
                          ? 'Lista de Peças & Filetes de Cortiça Emborrachada'
                          : 'Plano de Corte & Otimização 2D'}
            </h3>
            <span style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#94a3b8' }}>
              {activeTab === 'upholstery_pieces'
                ? 'Bloco de Espuma D33 • Faca de Estofador • Cama Campervan'
                : activeTab === 'wood_pieces'
                  ? 'Compensado Naval • MDF Branco Ultra • Madeira Nobre Maciça'
                  : activeTab === 'metal_bars'
                    ? 'Perfis Metálicos Tubulares do Rack • Alumínio & Aço Carbono'
                    : activeTab === 'pvc_pipes'
                      ? 'Tubos Soldáveis PVC U • Joelhos 90° • Joelhos & Tampões'
                      : activeTab === 'awning_hardware'
                        ? 'Perfis de Alumínio • Braços Radiais • Postes Telescópicos • Mancal 270°'
                        : activeTab === 'shower_tent'
                          ? '2 Braços Dobráveis 90° • Cortina c/ Alças 150mm • Bolsa PVC 1000D'
                          : activeTab === 'cork_pieces'
                          ? 'Cortiça Emborrachada 1mm • Assentamento de Placas • Isolamento Galvânico & Anti-Atrito'
                          : 'Guillotine 2D • CorteCloud • Perfis do Rack • Canos PVC U • Toldo • Cortiça'}
            </span>
          </div>
        </div>

        {/* Botões de Ação do Painel (PDF, Dock, Largura, Colapsar) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <a
            href={`${API_URL}/cutting/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-compact"
            title="Abrir Plano de Corte Completo em PDF em nova aba (14 Páginas c/ Desenho dos Cortes, Espuma, Perfis do Rack, PVC e Toldo)"
            style={{
              fontSize: '11px',
              padding: '4px 8px',
              textDecoration: 'none',
              background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.22)',
              border: isLight ? '1px solid #d97706' : '1px solid #f59e0b',
              color: isLight ? '#b45309' : '#fbbf24',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              fontWeight: 700
            }}
          >
            <span>📄 PDF</span>
          </a>

          {!docked && (
            <>
              <button
                className="btn-compact"
                onClick={() => setDockPosition((prev) => (prev === 'left' ? 'right' : 'left'))}
                style={{ fontSize: '11px', padding: '4px 8px' }}
                title={isDockLeft ? 'Mover painel para a Direita' : 'Mover painel para a Esquerda'}
              >
                {isDockLeft ? '➡️ Dock Dir.' : '⬅️ Dock Esq.'}
              </button>

              <button
                className="btn-compact"
                onClick={() => setIsWide((prev) => !prev)}
                style={{ fontSize: '11px', padding: '4px 8px' }}
                title={isWide ? 'Modo Normal (640px)' : 'Modo Expandido Panorâmico (920px)'}
              >
                {isWide ? '🗗 640px' : '🗖 920px'}
              </button>

              <button
                className="btn-compact"
                onClick={() => setIsCollapsed(true)}
                style={{ fontSize: '12px', padding: '4px 8px', color: '#f87171' }}
                title="Minimizar painel lateral"
              >
                ✕
              </button>
            </>
          )}
        </div>
      </div>

      {/* ─── 2. ABAS PRINCIPAIS (Empilhadas Verticalmente: um abaixo do outro) ─── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)',
          border: isLight ? '1px solid #cbd5e1' : 'none',
          padding: '5px',
          borderRadius: '8px'
        }}
      >
        <button
          className={`btn-compact ${activeTab === 'cutting_plan' ? 'active primary' : ''}`}
          onClick={() => setActiveTab('cutting_plan')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🧩</span>
            <span>Otimizador 2D</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.85, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Plano de Chapas
          </span>
        </button>

        <button
          className={`btn-compact ${activeTab === 'wood_pieces' ? 'active primary' : ''}`}
          onClick={() => setActiveTab('wood_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🪵</span>
            <span>Madeira ({woodOnlyStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Módulos / Móveis
          </span>
        </button>

        <button
          className={`btn-compact ${activeTab === 'upholstery_pieces' ? 'active primary' : ''}`}
          onClick={() => setActiveTab('upholstery_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🛏️</span>
            <span>Colchão ({upholsteryStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Espumas D33
          </span>
        </button>

        <button
          className={`btn-compact ${activeTab === 'metal_bars' ? 'active primary' : ''}`}
          onClick={() => setActiveTab('metal_bars')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🔩</span>
            <span>Rack ({barStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Perfis Metálicos
          </span>
        </button>

        {waterTank.enabled && (
          <button
            className={`btn-compact ${activeTab === 'pvc_pipes' ? 'active primary' : ''}`}
            onClick={() => setActiveTab('pvc_pipes')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              padding: '6px 10px',
              fontWeight: 700,
              borderRadius: '6px'
            }}
            title="Lista de corte dos tubos PVC e conexões hidráulicas da caixa d'água em U"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>💧</span>
              <span>Canos PVC ({pvcStats.totalPieces})</span>
            </span>
            <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
              Caixa d'Água U
            </span>
          </button>
        )}

        {awning.enabled && (
          <button
            className={`btn-compact ${activeTab === 'awning_hardware' ? 'active accent-amber' : ''}`}
            onClick={() => setActiveTab('awning_hardware')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              padding: '6px 10px',
              fontWeight: 700,
              borderRadius: '6px',
              borderColor: activeTab === 'awning_hardware' ? '#f59e0b' : undefined,
              color: activeTab === 'awning_hardware' ? '#fbbf24' : undefined
            }}
            title="Plano de corte e cálculo separado da ferragem do toldo retrátil overland"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>⛺</span>
              <span>Toldo ({awningStats.totalProfilePieces + awningFabricPiecesCount})</span>
            </span>
            <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
              Overland 270°
            </span>
          </button>
        )}

        {showerTent.enabled && (
          <button
            className={`btn-compact ${activeTab === 'shower_tent' ? 'active primary' : ''}`}
            onClick={() => setActiveTab('shower_tent')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              padding: '6px 10px',
              fontWeight: 700,
              borderRadius: '6px',
              borderColor: activeTab === 'shower_tent' ? '#38bdf8' : undefined,
              color: activeTab === 'shower_tent' ? '#7dd3fc' : undefined
            }}
            title="Peças, perfis, cortina e bolsa do banheiro dobrável (lado oposto ao toldo)"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>🚿</span>
              <span>Banheiro ({showerTentStats.totalProfilePieces + showerTentStats.fabricItems.reduce((a, b) => a + b.qty, 0)})</span>
            </span>
            <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
              Lado Oposto
            </span>
          </button>
        )}

        {airConditioner.enabled && (
          <button
            className={`btn-compact ${activeTab === 'air_conditioner' ? 'active primary' : ''}`}
            onClick={() => setActiveTab('air_conditioner')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              padding: '6px 10px',
              fontWeight: 700,
              borderRadius: '6px'
            }}
            title="Plano de corte da caixa em Metalon Alumínio 10×10 mm e chapas de ACM 6 mm do Ar Condicionado"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>❄️</span>
              <span>Ar Condicionado ({acCutStats.totalAllCutPieces})</span>
            </span>
            <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
              Alum. 10×10 + ACM
            </span>
          </button>
        )}

        {trailerEnabled && (
          <button
            className={`btn-compact ${activeTab === 'trailer_pieces' ? 'active primary' : ''}`}
            onClick={() => setActiveTab('trailer_pieces')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              padding: '6px 10px',
              fontWeight: 700,
              borderRadius: '6px'
            }}
            title="Lista de corte e peças da estrutura do reboque misto (quadriciclo + moto no centro)"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>🏍️</span>
              <span>Reboque Misto ({trailerStats.totalAllPieces})</span>
            </span>
            <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
              Calha {trailerStats.railLengthMm}mm
            </span>
          </button>
        )}

        <button
          className={`btn-compact ${activeTab === 'cork_pieces' ? 'active accent-amber' : ''}`}
          onClick={() => setActiveTab('cork_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px',
            borderColor: activeTab === 'cork_pieces' ? '#f59e0b' : undefined,
            color: activeTab === 'cork_pieces' ? '#fbbf24' : undefined
          }}
          title="Lista executiva de fitas e filetes de cortiça emborrachada 1mm para assentamento e vedação"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🪵</span>
            <span>Cortiça ({corkStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Filetes 1mm
          </span>
        </button>
      </div>

      {/* ─── 3. BARRA DE MODO 3D E BANCADA NO SOLO ─── */}
      {viewMode !== 'bars_lineup' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.5)',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '11px',
            border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.15)'
          }}
        >
          <span style={{ color: isLight ? '#334155' : '#cbd5e1' }}>
            🛠️ Deseja inspecionar as peças lado a lado na bancada 3D no solo?
          </span>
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
                const isFoam = activeGroupKey.includes('Espuma') || (woodStats.cutGroups.find((g) => g.key === activeGroupKey)?.isUpholstery ?? false);
                setPartsFilter(isFoam ? 'upholstery' : 'wood');
              }
              setViewMode('bars_lineup');
            }}
            style={{ fontSize: '10.5px', padding: '4px 10px', fontWeight: 700 }}
          >
            📏 Ver Bancada 3D
          </button>
        </div>
      )}

      {/* ─── 4. CONTEÚDO PRINCIPAL ─── */}
      {activeTab === 'cutting_plan' && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <CuttingPlanPanel
            woodCutGroups={allCutGroups}
            selectedPieceKey={selectedPieceKey}
            onSelectPiece={setSelectedPieceKey}
            activeGroupKey={activeGroupKey}
            onSelectGroupKey={setActiveGroupKey}
          />
        </div>
      )}

      {activeTab === 'wood_pieces' && (
        <WoodPiecesTab
          woodStats={woodOnlyStats}
          woodCategories={woodOnlyCategories}
          internalBoxes={internalBoxes}
          woodCutGroups={woodOnlyStats.cutGroups}
          selectedPieceKey={selectedPieceKey}
          setSelectedPieceKey={setSelectedPieceKey}
          setActiveGroupKey={setActiveGroupKey}
          setActiveTab={setActiveTab}
        />
      )}

      {activeTab === 'upholstery_pieces' && (
        <UpholsteryPiecesTab
          upholsteryStats={upholsteryStats}
          upholsteryCategories={upholsteryCategories}
          selectedPieceKey={selectedPieceKey}
          setSelectedPieceKey={setSelectedPieceKey}
          setActiveGroupKey={setActiveGroupKey}
          setActiveTab={setActiveTab}
        />
      )}

      {activeTab === 'metal_bars' && (
        <MetalBarsTab
          barStats={barStats}
          weldedJointsReport={weldedJointsReport}
          cargoBox={cargoBox}
        />
      )}

      {activeTab === 'pvc_pipes' && (
        <PvcPipesTab
          waterTankEnabled={waterTank.enabled}
          setWaterTankEnabled={setWaterTankEnabled}
          pvcStats={pvcStats}
          pvcBarStandard={pvcBarStandard}
          setPvcBarStandard={setPvcBarStandard}
          flashToast={flashToast}
          setPartsFilter={setPartsFilter}
          setViewMode={setViewMode}
        />
      )}

      {activeTab === 'awning_hardware' && (
        <AwningHardwareTab
          awning={awning}
          flashToast={flashToast}
          setPartsFilter={setPartsFilter}
          setViewMode={setViewMode}
        />
      )}

      {activeTab === 'shower_tent' && (
        <ShowerTentTab
          showerTent={showerTent}
          awningSide={awning.side}
          setShowerTentEnabled={(enabled) => setShowerTent({ enabled })}
          setPartsFilter={setPartsFilter}
          setViewMode={setViewMode}
        />
      )}

      {activeTab === 'air_conditioner' && (
        <AirConditionerCutTab
          acStats={acCutStats}
          setAirConditionerEnabled={(enabled) => setAirConditioner({ enabled })}
          flashToast={flashToast}
          setPartsFilter={setPartsFilter}
          setViewMode={setViewMode}
          onOpen2DOptimizer={() => {
            setActiveGroupKey('🛡️ Chapa ACM 6mm (Ar Condicionado) • 6mm');
            setActiveTab('cutting_plan');
          }}
        />
      )}

      {activeTab === 'trailer_pieces' && (
        <MotoTrailerCutTab
          trailerStats={trailerStats}
          flashToast={flashToast}
          setPartsFilter={setPartsFilter}
          setViewMode={setViewMode}
        />
      )}

      {activeTab === 'cork_pieces' && (
        <CorkPiecesTab
          corkStats={corkStats}
          isCorkVisible={isCorkVisible}
          toggleCorkVisibility={toggleCorkVisibility}
          setViewMode={setViewMode}
          setPartsFilter={setPartsFilter}
        />
      )}
    </aside>
  );
};
