import React, { useState, useMemo } from 'react';
import { useSolar } from '../../context/SolarContext';
import { WoodGroupByCategory, WoodCutGroup, extractModuleSummaries } from '../../utils/woodUtils';
import { InternalBoxItem } from '../../types';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { WoodModulePiecesList, WoodTabThemeColors } from './WoodModulePiecesList';
import { WoodCategoryPiecesList } from './WoodCategoryPiecesList';

export interface WoodPiecesTabProps {
  woodStats: {
    totalPieces: number;
    totalAreaM2: number;
    standardSheets: number;
    cutGroups?: WoodCutGroup[];
  };
  woodCategories: WoodGroupByCategory[];
  internalBoxes?: InternalBoxItem[];
  woodCutGroups?: WoodCutGroup[];
  selectedPieceKey: string | null;
  setSelectedPieceKey: (key: string | null) => void;
  setActiveGroupKey: (key: string) => void;
  setActiveTab: (tab: any) => void;
}

export const WoodPiecesTab: React.FC<WoodPiecesTabProps> = ({
  woodStats,
  woodCategories,
  internalBoxes = [],
  woodCutGroups,
  selectedPieceKey,
  setSelectedPieceKey,
  setActiveGroupKey,
  setActiveTab
}) => {
  const isLight = useIsLightTheme();
  const { sceneManager, internalGrid } = useSolar();
  const theme: WoodTabThemeColors = {
    isLight,
    cardBg: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.85)',
    cardAltBg: isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.6)',
    cardBorder: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)',
    textPrimary: isLight ? '#0f172a' : '#f8fafc',
    textSecondary: isLight ? '#334155' : '#cbd5e1',
    textMuted: isLight ? '#475569' : '#94a3b8',
    cyanAccent: isLight ? '#0284c7' : '#38bdf8',
    amberAccent: isLight ? '#b45309' : '#fbbf24',
    purpleAccent: isLight ? '#7c3aed' : '#c084fc',
    greenAccent: isLight ? '#059669' : '#34d399',
    theadBg: isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.6)'
  };

  const [viewMode, setViewMode] = useState<'module' | 'category'>(() => {
    try {
      const saved = localStorage.getItem('doblo_wood_view_mode');
      if (saved === 'category' || saved === 'module') return saved;
    } catch {}
    return 'module';
  });

  const handleSetViewMode = (mode: 'module' | 'category') => {
    setViewMode(mode);
    try {
      localStorage.setItem('doblo_wood_view_mode', mode);
    } catch {}
    sceneManager?.setWoodLineupGroupMode?.(mode);
  };

  const effectiveCutGroups = useMemo(() => {
    if (woodCutGroups && woodCutGroups.length > 0) return woodCutGroups;
    if (woodStats.cutGroups && woodStats.cutGroups.length > 0) return woodStats.cutGroups;
    return woodCategories.flatMap((c) => c.pieces);
  }, [woodCutGroups, woodStats.cutGroups, woodCategories]);

  const moduleData = useMemo(
    () => extractModuleSummaries(effectiveCutGroups, internalBoxes, internalGrid),
    [effectiveCutGroups, internalBoxes, internalGrid]
  );

  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const toggleCollapse = (id: string) => {
    setCollapsedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectPiece = (pieceKey: string, catKey: string) => {
    setSelectedPieceKey(pieceKey);
    setActiveGroupKey(catKey);
    setActiveTab('cutting_plan');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: theme.cardBg,
          padding: '6px 8px',
          borderRadius: '8px',
          border: theme.cardBorder,
          gap: '8px'
        }}
      >
        <span style={{ fontSize: '11px', fontWeight: 600, color: theme.textMuted }}>
          Agrupar lista de peças por:
        </span>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            className={`btn-compact ${viewMode === 'module' ? 'primary' : ''}`}
            onClick={() => handleSetViewMode('module')}
            style={{
              fontSize: '10.5px',
              padding: '4px 10px',
              fontWeight: viewMode === 'module' ? 700 : 500,
              background: viewMode === 'module' ? '#0284c7' : isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.7)',
              color: viewMode === 'module' ? '#ffffff' : theme.textSecondary
            }}
            title="Agrupar todas as peças, conectores, ferragens e pistões por módulo campervan"
          >
            📦 Por Módulo
          </button>
          <button
            className={`btn-compact ${viewMode === 'category' ? 'primary' : ''}`}
            onClick={() => handleSetViewMode('category')}
            style={{
              fontSize: '10.5px',
              padding: '4px 10px',
              fontWeight: viewMode === 'category' ? 700 : 500,
              background: viewMode === 'category' ? '#0284c7' : isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.7)',
              color: viewMode === 'category' ? '#ffffff' : theme.textSecondary
            }}
            title="Agrupar por material e espessura de chapa para plano de corte"
          >
            🏷️ Por Espessura
          </button>
        </div>
      </div>

      {viewMode === 'module' ? (
        <div
          style={{
            padding: '8px 10px',
            background: isLight
              ? '#f0f9ff'
              : 'linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(245, 158, 11, 0.12))',
            borderRadius: '6px',
            border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.35)',
            fontSize: '11px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ color: theme.cyanAccent, fontWeight: 600 }}>
              📦 {moduleData.modules.length} Módulos Construtivos
            </span>
            <span style={{ color: theme.amberAccent, fontWeight: 600 }}>
              🪵 {moduleData.totalAllWoodPieces} Peças Cortadas ({moduleData.totalAllWoodAreaM2.toFixed(2)} m²)
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '6px',
              fontSize: '10.5px',
              color: theme.textSecondary
            }}
          >
            <span>
              📐 <strong>{moduleData.totalAllConnectors}</strong> Cantoneiras L Inox 90° (+{moduleData.totalAllScrews} parafusos inox)
            </span>
            <span>
              🔩 <strong>{moduleData.totalAllHardware}</strong> Ferragens Mecânicas & Pistões
            </span>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '8px 10px',
            background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.12)',
            borderRadius: '6px',
            border: isLight ? '1px solid #f59e0b' : '1px solid rgba(245, 158, 11, 0.3)',
            fontSize: '11px',
            color: theme.amberAccent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>
            🪵 Total: {woodStats.totalPieces} peças de marcenaria ({woodStats.totalAreaM2.toFixed(2)} m²)
          </span>
          <span style={{ fontSize: '10px', color: theme.textSecondary }}>
            ~{woodStats.standardSheets} chapas padrão 2.44×1.22m
          </span>
        </div>
      )}

      {viewMode === 'module' ? (
        <WoodModulePiecesList
          modules={moduleData.modules}
          collapsedModules={collapsedModules}
          selectedPieceKey={selectedPieceKey}
          theme={theme}
          onToggleCollapse={toggleCollapse}
          onSelectPiece={handleSelectPiece}
        />
      ) : (
        <WoodCategoryPiecesList
          woodCategories={woodCategories}
          selectedPieceKey={selectedPieceKey}
          theme={theme}
          onOpenGroup={(catKey) => {
            setActiveGroupKey(catKey);
            setActiveTab('cutting_plan');
          }}
          onSelectPiece={handleSelectPiece}
        />
      )}
    </div>
  );
};
