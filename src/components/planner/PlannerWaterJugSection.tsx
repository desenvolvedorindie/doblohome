import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { InternalBoxItem, WaterJugPlacement } from '../../types';
import { DEFAULT_WATER_JUG_PRESETS, getWaterJugPresetById } from '../../data/waterJugPresets';
import { saveApplianceMemory, getApplianceMemory } from '../../utils/componentPositionMemory';

interface PlannerWaterJugSectionProps {
  selectedBox: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
}

export const PlannerWaterJugSection: React.FC<PlannerWaterJugSectionProps> = ({
  selectedBox,
  boxWMm,
  boxLMm
}) => {
  const { updateInternalBox } = useSolar();

  const isWaterJugActive = !!selectedBox.hasWaterJug;
  const jugMem = getApplianceMemory('waterJug');

  const currentPresetId = selectedBox.waterJugPresetId || jugMem?.presetId || DEFAULT_WATER_JUG_PRESETS[0].id;
  const selectedPreset = getWaterJugPresetById(currentPresetId);

  const placement: WaterJugPlacement = (selectedBox.waterJugPlacement ?? jugMem?.placement ?? 'inside') as WaterJugPlacement;
  const alignX: 'center' | 'left' | 'right' = (selectedBox.waterJugAlignX ?? jugMem?.alignX ?? 'center') as 'center' | 'left' | 'right';
  const rawAlignZ = selectedBox.waterJugAlignZ ?? jugMem?.alignZ ?? 'center';
  const alignZ: 'front' | 'center' | 'back' = rawAlignZ === 'rear' ? 'back' : (rawAlignZ as 'front' | 'center' | 'back');
  const offsetX = selectedBox.waterJugOffsetX ?? jugMem?.offsetX ?? 0;
  const offsetZ = selectedBox.waterJugOffsetZ ?? jugMem?.offsetZ ?? 0;
  const fillPercent = selectedBox.waterJugFillPercent ?? jugMem?.fillPercent ?? 100;
  const hasCap = selectedBox.waterJugHasCap ?? jugMem?.hasCap ?? true;

  // Cálculo de espaço útil interno (descontando paredes quando instalado no interior)
  const defaultT = selectedBox.thicknessMm || 15;
  const tLeft = (selectedBox.panels?.left ?? true) ? (selectedBox.panelThickness?.left ?? defaultT) : 0;
  const tRight = (selectedBox.panels?.right ?? true) ? (selectedBox.panelThickness?.right ?? defaultT) : 0;
  const tFront = (selectedBox.panels?.front ?? true) ? (selectedBox.panelThickness?.front ?? defaultT) : 0;
  const tRear = (selectedBox.panels?.rear ?? true) ? (selectedBox.panelThickness?.rear ?? defaultT) : 0;
  const tTop = (selectedBox.panels?.top ?? (selectedBox.type === 'chest')) ? (selectedBox.panelThickness?.top ?? defaultT) : 0;
  const tBottom = selectedBox.panels?.bottom ? (selectedBox.panelThickness?.bottom ?? defaultT) : 0;

  const availW = placement === 'top' ? boxWMm : Math.max(0, boxWMm - tLeft - tRight);
  const availD = placement === 'top' ? boxLMm : Math.max(0, boxLMm - tFront - tRear);
  const availH = Math.max(0, selectedBox.heightMm - tTop - tBottom);

  const reqD = selectedPreset.diameterMm;
  const reqH = selectedPreset.heightMm;

  const clearanceW = availW - reqD;
  const clearanceD = availD - reqD;
  const clearanceH = availH - reqH;

  const fitsW = clearanceW >= 0;
  const fitsD = clearanceD >= 0;
  const fitsH = placement === 'top' ? true : clearanceH >= 0;
  const fitsAll = fitsW && fitsD && fitsH;

  const currentWaterLiters = +((selectedPreset.capacityLiters * fillPercent) / 100).toFixed(1);
  const currentWeightKg = +(selectedPreset.weightEmptyKg + currentWaterLiters).toFixed(2);

  const handleToggleInstall = () => {
    if (isWaterJugActive) {
      saveApplianceMemory('waterJug', {
        presetId: selectedPreset.id,
        placement,
        alignX,
        alignZ,
        offsetX,
        offsetZ,
        fillPercent,
        hasCap
      });
      updateInternalBox(selectedBox.id, {
        hasWaterJug: false,
        waterJugPresetId: undefined
      });
    } else {
      saveApplianceMemory('waterJug', {
        presetId: selectedPreset.id,
        placement,
        alignX,
        alignZ,
        offsetX,
        offsetZ,
        fillPercent,
        hasCap
      });
      updateInternalBox(selectedBox.id, {
        hasWaterJug: true,
        waterJugPresetId: selectedPreset.id,
        waterJugPlacement: placement,
        waterJugAlignX: alignX,
        waterJugAlignZ: alignZ,
        waterJugOffsetX: offsetX,
        waterJugOffsetZ: offsetZ,
        waterJugFillPercent: fillPercent,
        waterJugHasCap: hasCap
      });
    }
  };

  return (
    <div
      style={{
        padding: '12px',
        background: isWaterJugActive
          ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.16), rgba(56, 189, 248, 0.08))'
          : 'rgba(30, 41, 59, 0.45)',
        border: isWaterJugActive
          ? '1px solid rgba(14, 165, 233, 0.55)'
          : '1px solid rgba(148, 163, 184, 0.2)',
        borderRadius: '8px',
        transition: 'all 0.2s ease'
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          marginBottom: isWaterJugActive ? '10px' : '0',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: isWaterJugActive ? '#38bdf8' : '#e2e8f0' }}>
              💧 Garrafão de Água (10L / 20L)
            </span>
            <span
              style={{
                fontSize: '8.5px',
                fontWeight: 800,
                color: isWaterJugActive ? '#38bdf8' : '#94a3b8',
                background: isWaterJugActive ? 'rgba(56, 189, 248, 0.22)' : 'rgba(148, 163, 184, 0.15)',
                border: isWaterJugActive ? '1px solid #38bdf8' : 'none',
                padding: '1px 6px',
                borderRadius: '4px'
              }}
            >
              {isWaterJugActive ? `INSTALADO (${selectedPreset.capacityLiters}L)` : 'SEM GARRAFÃO'}
            </span>
          </div>
          <div style={{ fontSize: '9.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            {isWaterJugActive
              ? `Garrafão ${selectedPreset.capacityLiters}L ativo neste módulo (${placement === 'top' ? 'Sobre o Tampo' : 'Interior'}). Ajuste capacidade, nível de água e posição.`
              : 'Instale um modelo 3D realista de garrafão de água mineral (10L ou 20L) no interior ou sobre o tampo deste módulo.'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleInstall}
          className="btn-compact"
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '5px 12px',
            background: isWaterJugActive ? '#0284c7' : 'rgba(56, 189, 248, 0.2)',
            color: isWaterJugActive ? '#ffffff' : '#38bdf8',
            border: '1px solid #38bdf8',
            borderRadius: '6px'
          }}
        >
          {isWaterJugActive ? '✓ Desinstalar' : '+ Instalar Garrafão'}
        </button>
      </div>

      {isWaterJugActive && (
        <div
          style={{
            marginTop: '10px',
            paddingTop: '10px',
            borderTop: '1px solid rgba(56, 189, 248, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Seletor de Capacidade: 10L vs 20L */}
          <div>
            <label style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Capacidade do Garrafão:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {DEFAULT_WATER_JUG_PRESETS.map((preset) => {
                const isCur = selectedPreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`btn-compact ${isCur ? 'active' : ''}`}
                    onClick={() => {
                      saveApplianceMemory('waterJug', { presetId: preset.id });
                      updateInternalBox(selectedBox.id, { waterJugPresetId: preset.id });
                    }}
                    style={{
                      padding: '7px 6px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px',
                      background: isCur
                        ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.32), rgba(2, 132, 199, 0.4))'
                        : 'rgba(30, 41, 59, 0.6)',
                      borderColor: isCur ? '#38bdf8' : '#334155',
                      color: isCur ? '#f8fafc' : '#cbd5e1'
                    }}
                  >
                    <span style={{ fontSize: '11.5px', fontWeight: 800 }}>
                      💧 {preset.capacityLiters} Litros
                    </span>
                    <span style={{ fontSize: '9px', opacity: 0.85 }}>
                      {preset.heightMm / 10} cm A × Ø{preset.diameterMm / 10} cm · Boca Ø{preset.mouthDiameterMm / 10} cm
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Local de Instalação: Interior vs Sobre o Tampo */}
          <div>
            <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Local de Instalação:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {[
                { id: 'inside' as const, label: '📦 Interior do Módulo' },
                { id: 'top' as const, label: '⬆️ Sobre o Tampo / Bancada' }
              ].map((opt) => {
                const isCur = placement === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn-compact ${isCur ? 'active' : ''}`}
                    onClick={() => {
                      saveApplianceMemory('waterJug', { placement: opt.id });
                      updateInternalBox(selectedBox.id, { waterJugPlacement: opt.id });
                    }}
                    style={{
                      padding: '5px 6px',
                      fontSize: '10px',
                      fontWeight: 700,
                      background: isCur ? 'rgba(56, 189, 248, 0.28)' : 'rgba(30, 41, 59, 0.6)',
                      borderColor: isCur ? '#38bdf8' : '#334155',
                      color: isCur ? '#38bdf8' : '#cbd5e1'
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nível de Água & Tampa */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.65)',
              border: '1px solid rgba(56, 189, 248, 0.22)',
              borderRadius: '6px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px' }}>
              <span style={{ color: '#94a3b8', fontWeight: 700 }}>🌊 Nível de Água no Garrafão:</span>
              <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {fillPercent}% ({currentWaterLiters} L · {currentWeightKg} kg)
              </strong>
            </div>
            <input
              type="range"
              className="custom-slider"
              min={0}
              max={100}
              step={5}
              value={fillPercent}
              onChange={(e) => {
                const val = Number(e.target.value);
                saveApplianceMemory('waterJug', { fillPercent: val });
                updateInternalBox(selectedBox.id, { waterJugFillPercent: val });
              }}
              style={{ width: '100%', accentColor: '#38bdf8' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
              {[
                { label: 'Vazio (0%)', val: 0 },
                { label: 'Meio (50%)', val: 50 },
                { label: 'Cheio (100%)', val: 100 }
              ].map((lv) => (
                <button
                  key={lv.val}
                  type="button"
                  className="btn-compact"
                  onClick={() => {
                    saveApplianceMemory('waterJug', { fillPercent: lv.val });
                    updateInternalBox(selectedBox.id, { waterJugFillPercent: lv.val });
                  }}
                  style={{
                    fontSize: '9px',
                    padding: '3px 2px',
                    background: fillPercent === lv.val ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                    borderColor: fillPercent === lv.val ? '#38bdf8' : '#334155',
                    color: fillPercent === lv.val ? '#38bdf8' : '#94a3b8'
                  }}
                >
                  {lv.label}
                </button>
              ))}
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '10px',
                color: '#cbd5e1',
                cursor: 'pointer',
                marginTop: '2px'
              }}
            >
              <input
                type="checkbox"
                checked={hasCap}
                onChange={(e) => {
                  saveApplianceMemory('waterJug', { hasCap: e.target.checked });
                  updateInternalBox(selectedBox.id, { waterJugHasCap: e.target.checked });
                }}
                style={{ accentColor: '#38bdf8', cursor: 'pointer' }}
              />
              <span>🔵 Exibir Tampa e Lacre na Boca (Ø{selectedPreset.mouthDiameterMm} mm)</span>
            </label>
          </div>

          {/* Posicionamento e Deslocamento Fino */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '6px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.4px' }}>
              📐 POSIÇÃO NO MÓDULO
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Alinhamento Lateral (X):
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px' }}>
                  {[
                    { label: 'Esq', val: 'left' },
                    { label: 'Centro', val: 'center' },
                    { label: 'Dir', val: 'right' }
                  ].map((a) => {
                    const isCur = alignX === a.val;
                    return (
                      <button
                        key={a.val}
                        type="button"
                        className={`btn-compact ${isCur ? 'active' : ''}`}
                        onClick={() => {
                          saveApplianceMemory('waterJug', { alignX: a.val as any });
                          updateInternalBox(selectedBox.id, { waterJugAlignX: a.val as any });
                        }}
                        style={{
                          padding: '4px 2px',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          background: isCur ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                          borderColor: isCur ? '#38bdf8' : '#334155',
                          color: isCur ? '#38bdf8' : '#cbd5e1'
                        }}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  Alinhamento Profundidade (Z):
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px' }}>
                  {[
                    { label: 'Frente', val: 'front' },
                    { label: 'Centro', val: 'center' },
                    { label: 'Fundo', val: 'back' }
                  ].map((a) => {
                    const isCur = alignZ === a.val;
                    return (
                      <button
                        key={a.val}
                        type="button"
                        className={`btn-compact ${isCur ? 'active' : ''}`}
                        onClick={() => {
                          saveApplianceMemory('waterJug', { alignZ: a.val as any });
                          updateInternalBox(selectedBox.id, { waterJugAlignZ: a.val as any });
                        }}
                        style={{
                          padding: '4px 2px',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          background: isCur ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                          borderColor: isCur ? '#38bdf8' : '#334155',
                          color: isCur ? '#38bdf8' : '#cbd5e1'
                        }}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                marginTop: '4px',
                paddingTop: '6px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8', marginBottom: '2px' }}>
                  <span>Offset Lateral (X):</span>
                  <strong style={{ color: '#38bdf8' }}>{offsetX > 0 ? `+${offsetX}` : offsetX} mm</strong>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min={-200}
                  max={200}
                  step={5}
                  value={offsetX}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    saveApplianceMemory('waterJug', { offsetX: val });
                    updateInternalBox(selectedBox.id, { waterJugOffsetX: val });
                  }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8', marginBottom: '2px' }}>
                  <span>Offset Profundidade (Z):</span>
                  <strong style={{ color: '#38bdf8' }}>{offsetZ > 0 ? `+${offsetZ}` : offsetZ} mm</strong>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min={-200}
                  max={200}
                  step={5}
                  value={offsetZ}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    saveApplianceMemory('waterJug', { offsetZ: val });
                    updateInternalBox(selectedBox.id, { waterJugOffsetZ: val });
                  }}
                />
              </div>
            </div>

            {(offsetX !== 0 || offsetZ !== 0) && (
              <button
                type="button"
                className="btn-compact"
                onClick={() => {
                  saveApplianceMemory('waterJug', { offsetX: 0, offsetZ: 0 });
                  updateInternalBox(selectedBox.id, { waterJugOffsetX: 0, waterJugOffsetZ: 0 });
                }}
                style={{
                  width: '100%',
                  fontSize: '9.5px',
                  padding: '3px 8px',
                  color: '#94a3b8',
                  background: 'rgba(30, 41, 59, 0.5)',
                  borderColor: 'rgba(148, 163, 184, 0.3)'
                }}
              >
                ↺ Resetar Ajuste Fino para Centro (0, 0 mm)
              </button>
            )}
          </div>

          {/* Ficha Técnica do Garrafão */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '6px',
              padding: '8px 10px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
              gap: '6px',
              fontSize: '10.5px'
            }}
          >
            <div>
              <span style={{ color: '#94a3b8' }}>Altura: </span>
              <strong style={{ color: '#38bdf8' }}>{selectedPreset.heightMm / 10} cm ({selectedPreset.heightMm} mm)</strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>Diâmetro: </span>
              <strong style={{ color: '#38bdf8' }}>Ø{selectedPreset.diameterMm / 10} cm ({selectedPreset.diameterMm} mm)</strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>Diâmetro Boca: </span>
              <strong style={{ color: '#7dd3fc' }}>Ø{selectedPreset.mouthDiameterMm / 10} cm ({selectedPreset.mouthDiameterMm} mm)</strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>Peso Vazio / Atual: </span>
              <strong style={{ color: '#fbbf24' }}>{selectedPreset.weightEmptyKg} kg / {currentWeightKg} kg</strong>
            </div>
          </div>

          {/* Validação Dimensional & Folgas */}
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '6px',
              background: fitsAll ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.15)',
              border: `1px solid ${fitsAll ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.5)'}`
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: fitsAll ? '#34d399' : '#f87171' }}>
                {fitsAll ? '✅ Encaixe Confirmado no Módulo' : '⚠️ Alerta de Dimensões Insuficientes'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', fontSize: '10px', marginTop: '4px' }}>
              <div style={{ color: fitsW ? '#94a3b8' : '#f87171' }}>
                Largura útil: <strong>{availW}mm</strong> (Ø{reqD}mm) {clearanceW >= 0 ? `(+${clearanceW}mm)` : `(${clearanceW}mm)`}
              </div>
              <div style={{ color: fitsD ? '#94a3b8' : '#f87171' }}>
                Prof. útil: <strong>{availD}mm</strong> (Ø{reqD}mm) {clearanceD >= 0 ? `(+${clearanceD}mm)` : `(${clearanceD}mm)`}
              </div>
              <div style={{ color: fitsH ? '#94a3b8' : '#f87171' }}>
                {placement === 'top'
                  ? `Altura: Livre (Sobre o tampo)`
                  : <>Altura útil: <strong>{availH}mm</strong> (Nec. {reqH}mm) {clearanceH >= 0 ? `(+${clearanceH}mm)` : `(${clearanceH}mm)`}</>}
              </div>
            </div>

            {!fitsAll && (
              <div style={{ fontSize: '9px', color: '#fca5a5', marginTop: '6px', lineHeight: 1.3 }}>
                {!fitsH
                  ? `A altura interna útil (${availH} mm) é menor que a altura do garrafão de ${selectedPreset.capacityLiters}L (${reqH} mm). Aumente a altura do módulo ou selecione o garrafão de 10L (360 mm).`
                  : `Aumente a largura/comprimento do módulo para comportar o diâmetro de Ø${reqD} mm do garrafão com folga.`}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
