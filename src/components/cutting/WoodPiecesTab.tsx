import React, { useState, useMemo } from 'react';
import { useSolar } from '../../context/SolarContext';
import { WoodGroupByCategory, WoodCutGroup, extractModuleSummaries, ModulePiecesSummary } from '../../utils/woodUtils';
import { InternalBoxItem } from '../../types';
import { useIsLightTheme } from '../../hooks/useAppTheme';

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
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.85)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.6)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const purpleAccent = isLight ? '#7c3aed' : '#c084fc';
  const greenAccent = isLight ? '#059669' : '#34d399';
  const theadBg = isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.6)';
  // Modo de visualização: 'module' (Por Módulo com ferragens/conectores) vs 'category' (Por Espessura/Material clássico)
  const [viewMode, setViewMode] = useState<'module' | 'category'>(() => {
    try {
      const saved = localStorage.getItem('doblo_wood_view_mode');
      if (saved === 'category' || saved === 'module') return saved;
    } catch { }
    return 'module';
  });

  const handleSetViewMode = (mode: 'module' | 'category') => {
    setViewMode(mode);
    try {
      localStorage.setItem('doblo_wood_view_mode', mode);
    } catch { }
    sceneManager?.setWoodLineupGroupMode?.(mode);
  };

  // Extrai as peças consolidadas
  const effectiveCutGroups = useMemo(() => {
    if (woodCutGroups && woodCutGroups.length > 0) return woodCutGroups;
    if (woodStats.cutGroups && woodStats.cutGroups.length > 0) return woodStats.cutGroups;
    return woodCategories.flatMap((c) => c.pieces);
  }, [woodCutGroups, woodStats.cutGroups, woodCategories]);

  // Resumo modular estruturado
  const moduleData = useMemo(() => {
    return extractModuleSummaries(effectiveCutGroups, internalBoxes, internalGrid);
  }, [effectiveCutGroups, internalBoxes, internalGrid]);

  // Controle de colapso de módulos individuais (todos abertos por padrão)
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const toggleCollapse = (id: string) => {
    setCollapsedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      {/* ─── 1. BARRA DE SELEÇÃO DE MODO DE AGRUPAMENTO ─── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: cardBg,
          padding: '6px 8px',
          borderRadius: '8px',
          border: cardBorder,
          gap: '8px'
        }}
      >
        <span style={{ fontSize: '11px', fontWeight: 600, color: textMuted }}>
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
              background: viewMode === 'module' ? '#0284c7' : (isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.7)'),
              color: viewMode === 'module' ? '#ffffff' : textSecondary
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
              background: viewMode === 'category' ? '#0284c7' : (isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.7)'),
              color: viewMode === 'category' ? '#ffffff' : textSecondary
            }}
            title="Agrupar por material e espessura de chapa para plano de corte"
          >
            🏷️ Por Espessura
          </button>
        </div>
      </div>

      {/* ─── 2. BARRA DE ESTATÍSTICAS GERAIS ─── */}
      {viewMode === 'module' ? (
        <div
          style={{
            padding: '8px 10px',
            background: isLight ? '#f0f9ff' : 'linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(245, 158, 11, 0.12))',
            borderRadius: '6px',
            border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.35)',
            fontSize: '11px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ color: cyanAccent, fontWeight: 600 }}>
              📦 {moduleData.modules.length} Módulos Construtivos
            </span>
            <span style={{ color: amberAccent, fontWeight: 600 }}>
              🪵 {moduleData.totalAllWoodPieces} Peças Cortadas ({moduleData.totalAllWoodAreaM2.toFixed(2)} m²)
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '10.5px', color: textSecondary }}>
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
            color: amberAccent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>🪵 Total: {woodStats.totalPieces} peças de marcenaria ({woodStats.totalAreaM2.toFixed(2)} m²)</span>
          <span style={{ fontSize: '10px', color: textSecondary }}>~{woodStats.standardSheets} chapas padrão 2.44×1.22m</span>
        </div>
      )}

      {/* ─── 3. CONTEÚDO MODO POR MÓDULO ─── */}
      {viewMode === 'module' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {moduleData.modules.map((m) => {
            const isCollapsed = Boolean(collapsedModules[m.moduleId]);

            return (
              <div
                key={m.moduleId}
                style={{
                  background: cardBg,
                  border: cardBorder,
                  borderRadius: '8px',
                  padding: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                {/* Cabeçalho do Módulo */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '6px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                  onClick={() => toggleCollapse(m.moduleId)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', color: textPrimary }}>{isCollapsed ? '▶' : '▼'}</span>
                    <div>
                      <strong style={{ fontSize: '12.5px', color: cyanAccent }}>
                        {m.moduleName}
                      </strong>
                      <span
                        style={{
                          fontSize: '10px',
                          background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.15)',
                          color: isLight ? '#0369a1' : '#7dd3fc',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          marginLeft: '8px',
                          border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)'
                        }}
                      >
                        {m.moduleType}
                      </span>
                      {m.dimensions && (
                        <span style={{ fontSize: '10px', color: textMuted, marginLeft: '6px' }}>
                          ({m.dimensions.widthMm} × {m.dimensions.lengthMm} × {m.dimensions.heightMm} mm)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Badges de Quantitativo */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px' }}>
                    <span style={{ background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.15)', color: amberAccent, padding: '2px 6px', borderRadius: '4px', border: isLight ? '1px solid #fde68a' : '1px solid rgba(245, 158, 11, 0.3)' }}>
                      🪵 {m.totalWoodPieces} peças ({m.totalWoodAreaM2.toFixed(2)} m²)
                    </span>
                    {m.totalConnectors > 0 && (
                      <span style={{ background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.15)', color: cyanAccent, padding: '2px 6px', borderRadius: '4px', border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)' }}>
                        📐 {m.totalConnectors} cantoneiras L
                      </span>
                    )}
                    {m.totalHardware > 0 && (
                      <span style={{ background: isLight ? '#f3e8ff' : 'rgba(168, 85, 247, 0.15)', color: purpleAccent, padding: '2px 6px', borderRadius: '4px', border: isLight ? '1px solid #e9d5ff' : '1px solid rgba(168, 85, 247, 0.3)' }}>
                        🔩 {m.totalHardware} ferragens
                      </span>
                    )}
                  </div>
                </div>

                {!isCollapsed && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
                    {/* ── Sub-Seção 1: Peças de Madeira Cortadas ── */}
                    {m.woodPieces.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: amberAccent, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>🪵 Peças de Madeira Cortadas ({m.woodPieces.length} tipos • {m.totalWoodPieces} un)</span>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
                            <thead>
                              <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                                <th style={{ padding: '4px 6px' }}>Peça</th>
                                <th style={{ padding: '4px 6px' }}>Medidas (mm)</th>
                                <th style={{ padding: '4px 6px' }}>Qtd</th>
                                <th style={{ padding: '4px 6px' }}>Material</th>
                                <th style={{ padding: '4px 6px', textAlign: 'center' }}>Ação</th>
                              </tr>
                            </thead>
                            <tbody>
                              {m.woodPieces.map((p) => {
                                const isSelected = selectedPieceKey === p.key;
                                const displayPieceName = p.label.includes('•')
                                  ? p.label.split('•').slice(1).join('•').trim().replace(/\s*\(\d+.*?\)$/, '')
                                  : p.label.replace(/\s*\(\d+.*?\)$/, '');

                                const catKey = `${p.woodMaterial || 'Compensado Naval'}__${p.thicknessMm || 15}`;

                                return (
                                  <tr
                                    key={p.key}
                                    style={{
                                      borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.15)',
                                      background: isSelected ? (isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.18)') : 'transparent'
                                    }}
                                  >
                                    <td
                                      style={{ padding: '4px 6px', fontWeight: 600, color: isSelected ? cyanAccent : textPrimary }}
                                      title={p.label}
                                    >
                                      {displayPieceName}
                                      {p.isPerforated && (
                                        <span style={{ fontSize: '9px', color: greenAccent, marginLeft: '4px' }}>
                                          🕳️ Furos CNC
                                        </span>
                                      )}
                                      {p.isRearShelf && (
                                        <span style={{ fontSize: '9px', color: amberAccent, marginLeft: '4px' }}>
                                          🪑 Tampo Rebatível
                                        </span>
                                      )}
                                    </td>
                                    <td style={{ padding: '4px 6px', fontFamily: 'var(--font-mono)', color: textPrimary }}>
                                      {p.lengthMm} × {p.widthMm} × {p.thicknessMm}
                                    </td>
                                    <td style={{ padding: '4px 6px', fontWeight: 700, color: amberAccent }}>
                                      {p.qty}
                                    </td>
                                    <td style={{ padding: '4px 6px', color: textSecondary }}>
                                      {p.woodMaterial} {p.thicknessMm}mm
                                    </td>
                                    <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                                      <button
                                        className="btn-compact"
                                        onClick={() => {
                                          setSelectedPieceKey(p.key);
                                          setActiveGroupKey(catKey);
                                          setActiveTab('cutting_plan');
                                        }}
                                        style={{ fontSize: '9.5px', padding: '2px 6px' }}
                                        title="Destacar no plano de corte 2D"
                                      >
                                        🔍 Ver
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* ── Sub-Seção 2: Conectores & Cantoneiras Inox (foto do usuário) ── */}
                    {m.connectors.length > 0 && (
                      <div
                        style={{
                          background: 'rgba(2, 132, 199, 0.08)',
                          border: '1px solid rgba(56, 189, 248, 0.25)',
                          borderRadius: '6px',
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: cyanAccent, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>📐 Conectores Metálicos de União 90° (Cantoneiras Inox)</span>
                          </span>
                          <span style={{ fontSize: '10px', color: textMuted }}>
                            Estampa com reforço central anti-flexão e 4 furos escareados
                          </span>
                        </div>
                        {m.connectors.map((c) => (
                          <div
                            key={c.key}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: cardAltBg,
                              padding: '6px 8px',
                              borderRadius: '4px',
                              border: cardBorder,
                              fontSize: '10.5px'
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <strong style={{ color: textPrimary }}>
                                {c.icon || '📐'} {c.label}
                              </strong>
                              <span style={{ fontSize: '10px', color: textMuted }}>
                                {c.spec}
                              </span>
                              <span style={{ fontSize: '9.5px', color: cyanAccent }}>
                                🔩 Fixação: {c.screwsQty}× {c.screwSpec} (4 por cantoneira)
                              </span>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '13px', fontWeight: 800, color: cyanAccent }}>
                                {c.qty} un
                              </div>
                              <span style={{ fontSize: '9px', color: textSecondary }}>
                                ({c.screwsQty} parafusos)
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ── Sub-Seção 3: Ferragens Mecânicas, Pistão a Gás e Mesa Dobrável ── */}
                    {m.hardware.length > 0 && (
                      <div
                        style={{
                          background: isLight ? '#faf5ff' : 'rgba(147, 51, 234, 0.08)',
                          border: isLight ? '1px solid #e9d5ff' : '1px solid rgba(168, 85, 247, 0.25)',
                          borderRadius: '6px',
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: purpleAccent, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>🔩 Ferragens Mecânicas, Pistão a Gás & Articulações</span>
                          </span>
                          <span style={{ fontSize: '10px', color: textMuted }}>
                            {m.hardware.length} {m.hardware.length === 1 ? 'item' : 'itens'} • {m.totalHardware} un
                          </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {m.hardware.map((h) => (
                            <div
                              key={h.key}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: cardAltBg,
                                padding: '6px 8px',
                                borderRadius: '4px',
                                border: cardBorder,
                                fontSize: '10.5px'
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, paddingRight: '8px' }}>
                                <strong style={{ color: textPrimary }}>
                                  {h.icon || '🔩'} {h.label}
                                </strong>
                                {h.spec && (
                                  <span style={{ fontSize: '10px', color: textSecondary }}>
                                    {h.spec}
                                  </span>
                                )}
                                {h.purpose && (
                                  <span style={{ fontSize: '9.5px', color: purpleAccent }}>
                                    🎯 {h.purpose}
                                  </span>
                                )}
                                {h.notes && (
                                  <span style={{ fontSize: '9.5px', color: amberAccent }}>
                                    ℹ️ {h.notes}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '13px', fontWeight: 800, color: purpleAccent, whiteSpace: 'nowrap' }}>
                                {h.qty} {h.qty === 1 ? 'un' : 'un'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 4. CONTEÚDO MODO POR ESPESSURA / MATERIAL (CLÁSSICO) ─── */}
      {viewMode === 'category' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {woodCategories.map((cat) => (
            <div
              key={cat.key}
              style={{
                background: cardBg,
                border: cardBorder,
                borderRadius: '8px',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <div>
                  <strong style={{ fontSize: '12px', color: cyanAccent }}>
                    {cat.isSolidWood
                      ? `Barrote ${cat.woodMaterial} ${cat.barWidthMm || 45}×${cat.thicknessMm}mm`
                      : `${cat.woodMaterial} ${cat.thicknessMm}mm`}
                  </strong>
                  <span style={{ fontSize: '10.5px', color: textMuted, marginLeft: '6px' }}>
                    {cat.isSolidWood
                      ? `(${cat.totalPieces} ${cat.totalPieces === 1 ? 'peça' : 'peças'} • ${(cat.totalLinearM || 0).toFixed(2)} m · ~${cat.estimatedBars || 1} ${(cat.estimatedBars || 1) === 1 ? 'barrote' : 'barrotes'} de 3m)`
                      : `(${cat.totalPieces} ${cat.totalPieces === 1 ? 'peça' : 'peças'} • ${cat.totalAreaM2.toFixed(2)} m²)`}
                  </span>
                </div>
                <button
                  className="btn-compact primary"
                  onClick={() => {
                    setActiveGroupKey(cat.key);
                    setActiveTab('cutting_plan');
                  }}
                  style={{ fontSize: '10px', padding: '3px 8px' }}
                >
                  📐 Ver no Plano de Corte
                </button>
              </div>

              {/* Tabela de Peças */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
                  <thead>
                    <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                      <th style={{ padding: '4px 6px' }}>Peça</th>
                      <th style={{ padding: '4px 6px' }}>Medidas (mm)</th>
                      <th style={{ padding: '4px 6px' }}>Qtd</th>
                      <th style={{ padding: '4px 6px' }}>Módulo</th>
                      <th style={{ padding: '4px 6px', textAlign: 'center' }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cat.pieces.map((p) => {
                      const isSelected = selectedPieceKey === p.key;
                      const displayPieceName = p.label.includes('•')
                        ? p.label.split('•').slice(1).join('•').trim().replace(/\s*\(\d+.*?\)$/, '')
                        : p.label.replace(/\s*\(\d+.*?\)$/, '');
                      return (
                        <tr
                          key={p.key}
                          style={{
                            borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.15)',
                            background: isSelected ? (isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.18)') : 'transparent'
                          }}
                        >
                          <td
                            style={{ padding: '4px 6px', fontWeight: 600, color: isSelected ? cyanAccent : textPrimary }}
                            title={p.label}
                          >
                            {displayPieceName}
                            {p.isPerforated && (
                              <span style={{ fontSize: '9px', color: greenAccent, marginLeft: '4px' }}>
                                🕳️ Furos CNC
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '4px 6px', fontFamily: 'var(--font-mono)', color: textPrimary }}>
                            {p.lengthMm} × {p.widthMm} × {p.thicknessMm}
                          </td>
                          <td style={{ padding: '4px 6px', fontWeight: 700, color: amberAccent }}>
                            {p.qty}
                          </td>
                          <td style={{ padding: '4px 6px', color: textSecondary }}>
                            {p.moduleName || '-'}
                          </td>
                          <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                            <button
                              className="btn-compact"
                              onClick={() => {
                                setSelectedPieceKey(p.key);
                                setActiveGroupKey(cat.key);
                                setActiveTab('cutting_plan');
                              }}
                              style={{ fontSize: '9.5px', padding: '2px 6px' }}
                              title="Destacar no plano de corte 2D"
                            >
                              🔍 Ver
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
