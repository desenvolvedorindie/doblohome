import React from 'react';
import {
  calculateMaxVerticalLift,
  FloorMountType,
  InternalBoxItem,
  InternalBoxType,
} from '../../types';

interface PlannerBoxDimensionsSectionProps {
  selectedBox: InternalBoxItem;
  baseBoxWMm: number;
  baseBoxLMm: number;
  boxWMm: number;
  boxLMm: number;
  updateInternalBox: (id: string, patch: Partial<InternalBoxItem>) => void;
}

export const PlannerBoxDimensionsSection: React.FC<PlannerBoxDimensionsSectionProps> = ({
  selectedBox,
  baseBoxWMm,
  baseBoxLMm,
  boxWMm,
  boxLMm,
  updateInternalBox,
}) => {
  const extraWMm = selectedBox.extraWidthMm || 0;
  const extraLMm = selectedBox.extraLengthMm || 0;
  const offsetXMm = selectedBox.offsetXMm || 0;
  const offsetZMm = selectedBox.offsetZMm || 0;

  return (
    <>
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.75), rgba(15, 23, 42, 0.9))',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {/* Altura da Caixa */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span>📏</span>
              <span>1. Altura do Módulo:</span>
            </span>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
              {selectedBox.heightMm} mm{' '}
              <span style={{ color: '#94a3b8', fontSize: '10.5px', fontWeight: 600 }}>({(selectedBox.heightMm / 10).toFixed(0)} cm)</span>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="range"
              min={200}
              max={700}
              step={1}
              value={selectedBox.heightMm}
              onChange={(e) => {
                const newH = Number(e.target.value);
                const maxAllowedLift = calculateMaxVerticalLift(newH);
                updateInternalBox(selectedBox.id, {
                  heightMm: newH,
                  ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {}),
                });
              }}
              style={{ flex: 1, accentColor: '#38bdf8' }}
            />
            <input
              type="number"
              min={100}
              max={1200}
              step={1}
              value={selectedBox.heightMm}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!isNaN(v) && v >= 50) {
                  const maxAllowedLift = calculateMaxVerticalLift(v);
                  updateInternalBox(selectedBox.id, {
                    heightMm: v,
                    ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {}),
                  });
                }
              }}
              style={{
                width: '56px',
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                borderRadius: '4px',
                padding: '2px 4px',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 700,
                textAlign: 'center',
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px', marginTop: '6px' }}>
            {[300, 350, 400, 450, 500].map((hVal) => {
              const maxAllowedLift = calculateMaxVerticalLift(hVal);
              return (
                <button
                  key={hVal}
                  type="button"
                  onClick={() =>
                    updateInternalBox(selectedBox.id, {
                      heightMm: hVal,
                      ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {}),
                    })
                  }
                  className="btn-compact"
                  style={{
                    fontSize: '10px',
                    padding: '4px 2px',
                    fontWeight: selectedBox.heightMm === hVal ? 800 : 600,
                    background: selectedBox.heightMm === hVal ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                    borderColor: selectedBox.heightMm === hVal ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)',
                    color: selectedBox.heightMm === hVal ? '#38bdf8' : '#94a3b8',
                  }}
                >
                  {hVal}
                </button>
              );
            })}
          </div>
        </div>

        {/* Acréscimo Fino & Deslocamento */}
        <div
          style={{
            borderTop: '1px solid rgba(148, 163, 184, 0.18)',
            paddingTop: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span>➕</span>
              <span>2. Acréscimo Fino &amp; Deslocamento (Fora da Divisão Igual):</span>
            </span>
            {(extraWMm !== 0 || extraLMm !== 0 || offsetXMm !== 0 || offsetZMm !== 0) && (
              <button
                type="button"
                className="btn-compact"
                onClick={() => updateInternalBox(selectedBox.id, { extraWidthMm: 0, extraLengthMm: 0, offsetXMm: 0, offsetZMm: 0 })}
                style={{ fontSize: '9.5px', padding: '2px 7px', color: '#94a3b8' }}
                title="Zerar acréscimos e deslocamentos deste módulo"
              >
                ↺ Zerar Ajustes
              </button>
            )}
          </div>
          <div style={{ fontSize: '9.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            Como o grid divide em colunas iguais ({baseBoxWMm} × {baseBoxLMm} mm), use os controles abaixo para dar{' '}
            <strong>acréscimo ou redução em milímetros</strong> na largura/comprimento ou deslocar o módulo:
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {[
              {
                label: '↔ Acréscimo Largura:',
                value: extraWMm,
                min: -250,
                max: 400,
                numMin: -400,
                numMax: 600,
                display: `${extraWMm >= 0 ? `+${extraWMm}` : extraWMm} mm (${boxWMm} mm)`,
                accent: '#f59e0b',
                activeColor: extraWMm !== 0 ? '#fbbf24' : '#38bdf8',
                border: 'rgba(56, 189, 248, 0.2)',
                numBorder: 'rgba(245, 158, 11, 0.4)',
                onChange: (v: number) => updateInternalBox(selectedBox.id, { extraWidthMm: v }),
              },
              {
                label: '↕ Acréscimo Compr.:',
                value: extraLMm,
                min: -250,
                max: 400,
                numMin: -400,
                numMax: 600,
                display: `${extraLMm >= 0 ? `+${extraLMm}` : extraLMm} mm (${boxLMm} mm)`,
                accent: '#f59e0b',
                activeColor: extraLMm !== 0 ? '#fbbf24' : '#38bdf8',
                border: 'rgba(56, 189, 248, 0.2)',
                numBorder: 'rgba(245, 158, 11, 0.4)',
                onChange: (v: number) => updateInternalBox(selectedBox.id, { extraLengthMm: v }),
              },
              {
                label: '⇄ Deslocar Esq/Dir (X):',
                value: offsetXMm,
                min: -250,
                max: 250,
                numMin: -400,
                numMax: 400,
                display: `${offsetXMm >= 0 ? `+${offsetXMm}` : offsetXMm} mm`,
                accent: '#38bdf8',
                activeColor: offsetXMm !== 0 ? '#38bdf8' : '#94a3b8',
                border: 'rgba(148, 163, 184, 0.2)',
                numBorder: 'rgba(56, 189, 248, 0.35)',
                onChange: (v: number) => updateInternalBox(selectedBox.id, { offsetXMm: v }),
              },
              {
                label: '⇅ Deslocar Frente/Trás (Z):',
                value: offsetZMm,
                min: -250,
                max: 250,
                numMin: -400,
                numMax: 400,
                display: `${offsetZMm >= 0 ? `+${offsetZMm}` : offsetZMm} mm`,
                accent: '#38bdf8',
                activeColor: offsetZMm !== 0 ? '#38bdf8' : '#94a3b8',
                border: 'rgba(148, 163, 184, 0.2)',
                numBorder: 'rgba(56, 189, 248, 0.35)',
                onChange: (v: number) => updateInternalBox(selectedBox.id, { offsetZMm: v }),
              },
            ].map((fld) => (
              <div key={fld.label} style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '7px 8px', borderRadius: '6px', border: `1px solid ${fld.border}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                  <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>{fld.label}</span>
                  <strong style={{ color: fld.activeColor, fontFamily: 'var(--font-mono)' }}>{fld.display}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <input
                    type="range"
                    min={fld.min}
                    max={fld.max}
                    step={1}
                    value={fld.value}
                    onChange={(e) => fld.onChange(Number(e.target.value))}
                    style={{ flex: 1, accentColor: fld.accent }}
                  />
                  <input
                    type="number"
                    min={fld.numMin}
                    max={fld.numMax}
                    step={1}
                    value={fld.value}
                    onChange={(e) => fld.onChange(Number(e.target.value) || 0)}
                    style={{
                      width: '52px',
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: `1px solid ${fld.numBorder}`,
                      borderRadius: '4px',
                      padding: '2px 4px',
                      color: '#fff',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      textAlign: 'center',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Nome do Módulo:</label>
          <input
            type="text"
            value={selectedBox.name}
            onChange={(e) => updateInternalBox(selectedBox.id, { name: e.target.value })}
            style={{
              width: '100%',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              color: '#ffffff',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '12px',
            }}
          />
        </div>

        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Tipo de Abertura / Mecanismo:</label>
          <select
            value={selectedBox.type === 'drawer' && selectedBox.drawerMode === 'slide_tray' ? 'slide_tray' : selectedBox.type}
            onChange={(e) => {
              const newType = e.target.value as InternalBoxType;
              updateInternalBox(selectedBox.id, {
                type: newType,
                drawerMode: newType === 'slide_tray' ? 'slide_tray' : newType === 'drawer' ? 'drawer' : undefined,
              });
            }}
            style={{
              width: '100%',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              color: '#ffffff',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '12px',
            }}
          >
            <option value="chest">🧰 Baú com Tampa Basculante Superior</option>
            <option value="vertical_lift">🏗️ Extensível para Cima (Módulo Elevatório)</option>
            <option value="drawer">📦 Gavetão Deslizante Traseiro</option>
            <option value="slide_tray">🛝 Bandeja Corrediça Rasa (Geladeira / Fogão)</option>
            <option value="slat_bed">🛏️ Cama (Sofá-Cama)</option>
            <option value="open">🚪 Nicho / Compartimento Aberto</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
            Fixação do Módulo no Piso (Parte de Baixo):
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {(
              [
                { value: 'clamps', label: '🗜️ Grampos (Toggle Clamp)' },
                { value: 'corner_bracket', label: '📐 Cantoneira L 90°' },
              ] as Array<{ value: FloorMountType; label: string }>
            ).map((opt) => {
              const active = (selectedBox.floorMountType || 'clamps') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateInternalBox(selectedBox.id, { floorMountType: opt.value })}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: active ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                    background: active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(30, 41, 59, 0.6)',
                    color: active ? 'var(--text-main)' : 'var(--text-muted)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {(selectedBox.floorMountType || 'clamps') === 'clamps' && (
            <div
              style={{
                marginTop: '8px',
                padding: '8px',
                borderRadius: '6px',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(56, 189, 248, 0.22)',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#94a3b8' }}>
                Grampos por Lado (Por Dentro / Por Fora / Ambos / Sem):
              </div>
              {(
                [
                  { key: 'left', label: '⬅️ Lat. Esquerda' },
                  { key: 'right', label: '➡️ Lat. Direita' },
                  { key: 'front', label: '🔼 Frente' },
                  { key: 'rear', label: '🔽 Traseira' },
                ] as const
              ).map((side) => {
                const currentMode = selectedBox.toggleClampSides?.[side.key] ?? 'inside';
                return (
                  <div
                    key={side.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                    }}
                  >
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-main)' }}>
                      {side.label}
                    </span>
                    <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {(
                        [
                          { id: 'inside', label: 'Dentro' },
                          { id: 'outside', label: 'Fora' },
                          { id: 'both', label: 'Ambos' },
                          { id: 'none', label: 'Sem' },
                        ] as const
                      ).map((opt) => {
                        const isActive = currentMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateInternalBox(selectedBox.id, {
                                toggleClampSides: {
                                  ...(selectedBox.toggleClampSides || {}),
                                  [side.key]: opt.id,
                                },
                              })
                            }
                            style={{
                              padding: '3px 7px',
                              borderRadius: '4px',
                              fontSize: '9.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: isActive
                                ? opt.id === 'none'
                                  ? '1px solid #f87171'
                                  : '1px solid #38bdf8'
                                : '1px solid rgba(148, 163, 184, 0.25)',
                              background: isActive
                                ? opt.id === 'none'
                                  ? 'rgba(248, 113, 113, 0.18)'
                                  : 'rgba(56, 189, 248, 0.22)'
                                : 'rgba(30, 41, 59, 0.65)',
                              color: isActive
                                ? opt.id === 'none'
                                  ? '#fca5a5'
                                  : '#38bdf8'
                                : '#94a3b8',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
