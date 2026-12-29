import React from 'react';
import { SheetStandard, MaterialGroup } from './types';
import { API_URL } from '../../sync/config';
import { useIsLightTheme } from '../../hooks/useAppTheme';
export { CuttingElementLegend, CUTTING_ELEMENT_ITEMS } from './CuttingElementLegend';
export type { CuttingElementCategory } from './CuttingElementLegend';

interface CuttingToolbarProps {
  sheetStandard: SheetStandard;
  onSheetStandardChange: (std: SheetStandard) => void;
  customSheetW: number;
  customSheetH: number;
  onCustomSheetWChange?: (w: number) => void;
  onCustomSheetHChange?: (h: number) => void;
  kerfMm?: number;
  onKerfChange?: (v: number) => void;
  marginMm?: number;
  onMarginChange?: (v: number) => void;
  allowRotation?: boolean;
  onAllowRotationChange?: (v: boolean) => void;
  showMachining?: boolean;
  onShowMachiningChange?: (v: boolean) => void;
  showCutLines?: boolean;
  onShowCutLinesChange?: (v: boolean) => void;
  onAddBlankSheet?: () => void;
  onReoptimize: () => void;
  onPrintPlan?: () => void;
  materialGroups: MaterialGroup[];
  activeGroupKey: string;
  onSelectGroupKey: (key: string) => void;
  hideMaterialGroups?: boolean;
}

export const CuttingToolbar: React.FC<CuttingToolbarProps> = ({
  sheetStandard,
  onSheetStandardChange,
  customSheetW,
  customSheetH,
  onCustomSheetWChange,
  onCustomSheetHChange,
  kerfMm = 3,
  onKerfChange,
  marginMm = 10,
  onMarginChange,
  allowRotation = true,
  onAllowRotationChange,
  showMachining = true,
  onShowMachiningChange,
  showCutLines = true,
  onShowCutLinesChange,
  onAddBlankSheet,
  onReoptimize,
  onPrintPlan,
  materialGroups,
  activeGroupKey,
  onSelectGroupKey,
  hideMaterialGroups = false
}) => {
  const isLight = useIsLightTheme();
  const activeGroup = materialGroups.find((g) => g.key === activeGroupKey) || materialGroups[0];
  const isFabricGroup = Boolean(
    activeGroup?.woodMaterial?.includes('Tecido') ||
    activeGroup?.pieces.some((p) => p.partType === 'awning_fabric')
  );
  const isFoamGroup = Boolean(
    !isFabricGroup &&
    (activeGroup?.isUpholstery || activeGroup?.woodMaterial?.includes('Espuma'))
  );
  const isSolidWoodGroup = Boolean(!isFabricGroup && !isFoamGroup && activeGroup?.isSolidWood);

  return (
    <>
      {/* Barra de Título & Tipo de Chapa */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '10px',
          paddingBottom: '8px',
          borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 800,
              color: isLight ? '#b45309' : '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <span>⚡</span>
            <span>PLANO DE CORTE CNC</span>
          </span>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: '4px',
              background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.18)',
              border: isLight ? '1px solid #f59e0b' : '1px solid rgba(245, 158, 11, 0.4)',
              color: isLight ? '#b45309' : '#fbbf24'
            }}
          >
            Corte Cloud Nesting
          </span>
        </div>

        {/* Seletor de Chapa / Barrote e Botão Otimizar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '10px', color: isLight ? '#475569' : '#94a3b8', fontWeight: 600 }}>
            {activeGroup?.isMetalBar ? 'Barra:' : isSolidWoodGroup ? 'Barrote:' : 'Chapa:'}
          </span>
          <select
            value={sheetStandard}
            onChange={(e) => onSheetStandardChange(e.target.value as SheetStandard)}
            style={{
              background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.9)',
              color: isLight ? '#0369a1' : '#38bdf8',
              border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '6px',
              padding: '4px 8px',
              fontSize: '10.5px',
              fontWeight: 700
            }}
          >
            {isFabricGroup ? (
              <option value="fabric_roll">Rolo Contínuo Tecido Acrílico (Larg. 2200 mm)</option>
            ) : isFoamGroup ? (
              <>
                <option value="foam_1900">Bloco Espuma 1900 × 1400 mm (D33)</option>
                <option value="foam_2000">Bloco Espuma 2000 × 1400 mm (D33 Grande)</option>
              </>
            ) : isSolidWoodGroup ? (
              <>
                {activeGroup?.isMetalBar && (
                  <option value="barrote_6000">
                    Barra 6,00 m ({activeGroup?.barWidthMm || 30}×{activeGroup?.thicknessMm || 30} mm)
                  </option>
                )}
                <option value="barrote_3000">
                  {activeGroup?.isMetalBar ? 'Barra' : 'Barrote'} 3,00 m ({activeGroup?.barWidthMm || 45}×{activeGroup?.thicknessMm || 15} mm)
                </option>
                <option value="barrote_2500">
                  {activeGroup?.isMetalBar ? 'Barra' : 'Barrote'} 2,50 m ({activeGroup?.barWidthMm || 45}×{activeGroup?.thicknessMm || 15} mm)
                </option>
                <option value="barrote_2000">
                  {activeGroup?.isMetalBar ? 'Barra' : 'Barrote'} 2,00 m ({activeGroup?.barWidthMm || 45}×{activeGroup?.thicknessMm || 15} mm)
                </option>
              </>
            ) : (
              <>
                <option value="plywood_2440">Compensado 2440 × 1220 mm (Padrão)</option>
                <option value="plywood_2200_1600">Compensado 2200 × 1600 mm (Nacional)</option>
                <option value="plywood_2200_1100">Compensado 2200 × 1100 mm</option>
                <option value="plywood_2500_1250">Compensado 2500 × 1250 mm</option>
                <option value="plywood_1600_1100">Compensado 1600 × 1100 mm (Meia Chapa)</option>
                <option value="plywood_1220_1220">Compensado 1220 × 1220 mm (Meia Chapa)</option>
                <option value="mdf_2750">MDF 2750 × 1830 mm</option>
              </>
            )}
            {!isSolidWoodGroup && (
              <option value="custom">Personalizado ({customSheetW}×{customSheetH})</option>
            )}
          </select>

          {!isSolidWoodGroup && sheetStandard === 'custom' && onCustomSheetWChange && onCustomSheetHChange && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px' }}>
              <input
                type="number"
                value={customSheetW}
                min={300}
                max={6000}
                onChange={(e) => onCustomSheetWChange(Number(e.target.value) || 2440)}
                style={{ width: 64, padding: '3px 5px', borderRadius: 4, border: '1px solid rgba(148,163,184,0.35)', background: isLight ? '#fff' : '#0f172a', color: 'inherit' }}
                title="Largura da chapa (mm)"
              />
              <span>×</span>
              <input
                type="number"
                value={customSheetH}
                min={300}
                max={4000}
                onChange={(e) => onCustomSheetHChange(Number(e.target.value) || 1220)}
                style={{ width: 64, padding: '3px 5px', borderRadius: 4, border: '1px solid rgba(148,163,184,0.35)', background: isLight ? '#fff' : '#0f172a', color: 'inherit' }}
                title="Altura da chapa (mm)"
              />
            </div>
          )}

          {onKerfChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px' }} title="Espessura da serra (kerf)">
              <span>Serra:</span>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={kerfMm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0) onKerfChange(v);
                }}
                style={{ width: 48, padding: '3px 5px', borderRadius: 4, border: '1px solid rgba(148,163,184,0.35)', background: isLight ? '#fff' : '#0f172a', color: 'inherit' }}
              />
              <span>mm</span>
            </label>
          )}

          {!isSolidWoodGroup && onMarginChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px' }} title="Margem de refilo da chapa">
              <span>Refilo:</span>
              <input
                type="number"
                min={0}
                max={50}
                value={marginMm}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0) onMarginChange(v);
                }}
                style={{ width: 46, padding: '3px 5px', borderRadius: 4, border: '1px solid rgba(148,163,184,0.35)', background: isLight ? '#fff' : '#0f172a', color: 'inherit' }}
              />
              <span>mm</span>
            </label>
          )}

          {!isSolidWoodGroup && onAllowRotationChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={allowRotation}
                onChange={(e) => onAllowRotationChange(e.target.checked)}
              />
              <span>Rotacionar 90°</span>
            </label>
          )}

          {!isSolidWoodGroup && onShowMachiningChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showMachining}
                onChange={(e) => onShowMachiningChange(e.target.checked)}
              />
              <span>Furos & Usinagem</span>
            </label>
          )}

          {!isSolidWoodGroup && onShowCutLinesChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showCutLines}
                onChange={(e) => onShowCutLinesChange(e.target.checked)}
              />
              <span>Linhas de Corte</span>
            </label>
          )}

          {!isSolidWoodGroup && onAddBlankSheet && (
            <button
              type="button"
              onClick={onAddBlankSheet}
              className="btn-compact"
              title="Adicionar chapa em branco para redistribuição manual"
              style={{
                padding: '4px 8px',
                fontSize: '10.5px',
                fontWeight: 700,
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              + Chapa
            </button>
          )}

          <button
            onClick={onReoptimize}
            className="btn-compact primary"
            title="Recalcular plano de corte automático ótimo"
            style={{
              padding: '4px 9px',
              fontSize: '10.5px',
              fontWeight: 800,
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: '1px solid #10b981',
              color: '#ffffff',
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span>⚡ Otimizar</span>
          </button>

          {onPrintPlan && (
            <button
              onClick={onPrintPlan}
              className="btn-compact"
              title="Visualizar e Imprimir Chapas em PDF no Navegador"
              style={{
                padding: '4px 9px',
                fontSize: '10.5px',
                fontWeight: 800,
                background: isLight ? '#e0f2fe' : 'rgba(2, 132, 199, 0.25)',
                border: isLight ? '1px solid #0284c7' : '1px solid #0284c7',
                color: isLight ? '#0369a1' : '#38bdf8',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>🖨️ Imprimir</span>
            </button>
          )}

          <a
            href={`${API_URL}/cutting/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-compact"
            title="Abrir PDF Técnico Completo em nova aba (14 Páginas: Marcenaria, Espuma D33, Perfis do Rack, PVC e Toldo)"
            style={{
              padding: '4px 9px',
              fontSize: '10.5px',
              fontWeight: 800,
              background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.25)',
              border: isLight ? '1px solid #d97706' : '1px solid #f59e0b',
              color: isLight ? '#b45309' : '#fbbf24',
              borderRadius: '6px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span>📄 PDF Completo</span>
          </a>
        </div>
      </div>

      {/* Abas / Grupos de Materiais de Madeira — Empilhados um abaixo do outro */}
      {!hideMaterialGroups && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            marginBottom: '10px'
          }}
        >
        {materialGroups.map((g) => {
          const isSelected = g.key === activeGroupKey;
          const isFoam = Boolean(g.isUpholstery || g.woodMaterial.includes('Espuma'));
          const activeBg = isLight
            ? (isFoam ? '#e0f2fe' : '#fef3c7')
            : (isFoam
              ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.35), rgba(14, 165, 233, 0.2))'
              : 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.35))');
          const activeBorder = isLight ? (isFoam ? '#0284c7' : '#d97706') : (isFoam ? '#38bdf8' : '#f59e0b');
          const activeText = isLight ? (isFoam ? '#0369a1' : '#92400e') : (isFoam ? '#7dd3fc' : '#fef08a');

  return (
            <button
              key={g.key}
              onClick={() => onSelectGroupKey(g.key)}
              type="button"
              style={{
                width: '100%',
                padding: '7px 12px',
                borderRadius: '6px',
                border: isSelected ? `1.5px solid ${activeBorder}` : (isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)'),
                background: isSelected ? activeBg : (isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.65)'),
                color: isSelected ? activeText : (isLight ? '#334155' : '#94a3b8'),
                fontSize: '11px',
                fontWeight: isSelected ? 800 : 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>{isFoam ? '🛏️' : '🪵'}</span>
                <span style={{ color: isSelected ? activeText : (isLight ? '#0f172a' : '#f8fafc'), fontWeight: 700 }}>
                  {g.isSolidWood ? `Barrote ${g.woodMaterial}` : g.woodMaterial}
                </span>
                {g.isSolidWood && g.barWidthMm ? (
                  <span style={{ fontSize: '10px', color: isLight ? '#475569' : '#cbd5e1' }}>
                    {g.barWidthMm}×{g.thicknessMm}mm · {(g.totalLinearM || 0).toFixed(2)}m
                  </span>
                ) : null}
                <span
                  style={{
                    background: isSelected
                      ? (isFoam ? '#0284c7' : '#d97706')
                      : (isLight ? '#e2e8f0' : 'rgba(148, 163, 184, 0.2)'),
                    color: isSelected ? '#ffffff' : (isLight ? '#334155' : '#cbd5e1'),
                    borderRadius: '4px',
                    padding: '1px 6px',
                    fontSize: '10px',
                    fontWeight: 800
                  }}
                >
                  {g.thicknessMm}mm
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    color: isSelected ? (isLight ? '#b45309' : '#fbbf24') : (isLight ? '#475569' : '#94a3b8')
                  }}
                >
                  {g.totalPieces} {g.totalPieces === 1 ? 'peça' : 'peças'}
                </span>
                {isSelected && (
                  <span
                    style={{
                      fontSize: '9.5px',
                      color: isLight ? '#92400e' : '#f59e0b',
                      fontWeight: 800,
                      background: isLight ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.2)',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      border: isLight ? '1px solid #d97706' : '1px solid rgba(245, 158, 11, 0.4)'
                    }}
                  >
                    ✓ Ativo
                  </span>
                )}
              </div>
            </button>
          );
        })}
        </div>
      )}
    </>
  );
};
