import { PlannerBoxPanelsSection } from './PlannerBoxPanelsSection';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';
import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import {
  InternalBoxItem,
  InternalBoxMaterial,
  InternalBoxType,
  FloorMountType,
  LiftActuatorType,
  ChestHingeDirection,
  BoxSlideDirection,
  getAvailableSlideDirections,
  BoxPanelsConfig,
  calculateMaxVerticalLift,
  calculateVerticalLiftForce,
  CargoBoxItem
} from '../../types';
import { PlannerSlatBedSection } from './PlannerSlatBedSection';
import { PlannerRearTableSection } from './PlannerRearTableSection';
import { PlannerUpperCabinetSection } from './PlannerUpperCabinetSection';
import { PlannerFridgeSection } from './PlannerFridgeSection';
import { PlannerPortaPottiSection } from './PlannerPortaPottiSection';
import { PlannerStoveSection } from './PlannerStoveSection';
import { PlannerSinkSection } from './PlannerSinkSection';
import { PlannerWaterJugSection } from './PlannerWaterJugSection';
import { PlannerSeafloPumpSection } from './PlannerSeafloPumpSection';
import { PlannerInverterSection } from './PlannerInverterSection';
import { PlannerBatterySection } from './PlannerBatterySection';
import { PlannerMpptSection } from './PlannerMpptSection';
import { PlannerB2bSection } from './PlannerB2bSection';
import { PlannerUsinaSection } from './PlannerUsinaSection';
import { PlannerBoxLedSection } from './PlannerBoxLedSection';

interface PlannerBoxInspectorProps {
  cols?: number;
  rows?: number;
}

export const PlannerBoxInspector: React.FC<PlannerBoxInspectorProps> = ({ cols: propCols, rows: propRows }) => {
  const {
    internalGrid,
    internalBoxes,
    selectedBoxId,
    setSelectedBoxId,
    isolatedBoxId,
    setIsolatedBoxId,
    updateInternalBox,
    removeInternalBox,
  } = useSolar();

  const cols = propCols ?? Math.max(1, internalGrid.colsX);
  const rows = propRows ?? Math.max(1, internalGrid.rowsZ);

  const [chestItemName, setChestItemName] = useState('');
  const [chestItemWeight, setChestItemWeight] = useState('2.5');

  const selectedBox = internalBoxes.find((b) => b.id === selectedBoxId);
  if (!selectedBox) return null;

  const baseBoxWMm = Math.round(selectedBox.colSpan * (internalGrid.widthMm / cols));
  const baseBoxLMm = Math.round(selectedBox.rowSpan * (internalGrid.lengthMm / rows));
  const extraWMm = selectedBox.extraWidthMm || 0;
  const extraLMm = selectedBox.extraLengthMm || 0;
  const offsetXMm = selectedBox.offsetXMm || 0;
  const offsetZMm = selectedBox.offsetZMm || 0;
  const boxWMm = Math.max(50, baseBoxWMm + extraWMm);
  const boxLMm = Math.max(50, baseBoxLMm + extraLMm);

  return (
    <div
      style={{
        background: 'rgba(15, 23, 42, 0.95)',
        borderRadius: '12px',
        border: '1px solid rgba(56, 189, 248, 0.4)',
        padding: '16px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#38bdf8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {selectedBox.name}
          </div>
          {isolatedBoxId === selectedBox.id && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 800,
                background: 'rgba(2, 132, 199, 0.4)',
                border: '1px solid #38bdf8',
                color: '#7dd3fc',
                padding: '2px 8px',
                borderRadius: '12px',
                whiteSpace: 'nowrap'
              }}
            >
              🎯 MODO FOCO ATIVO
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setIsolatedBoxId(isolatedBoxId === selectedBox.id ? null : selectedBox.id)}
            className="btn-compact"
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              padding: '4px 8px',
              background: isolatedBoxId === selectedBox.id ? '#0284c7' : 'rgba(56, 189, 248, 0.15)',
              color: isolatedBoxId === selectedBox.id ? '#ffffff' : '#38bdf8',
              border: '1px solid #38bdf8',
              whiteSpace: 'nowrap'
            }}
            title={isolatedBoxId === selectedBox.id ? 'Voltar para exibir todos os demais baús' : 'Isolar este baú no 3D e tornar os outros transparentes'}
          >
            {isolatedBoxId === selectedBox.id ? '← Voltar' : '🎯 Isolar 3D'}
          </button>
          <button
            onClick={() => removeInternalBox(selectedBox.id)}
            className="btn-compact"
            style={{
              fontSize: '10.5px',
              padding: '4px 8px',
              color: '#f87171',
              borderColor: 'rgba(239, 68, 68, 0.4)',
              whiteSpace: 'nowrap'
            }}
            title="Excluir este módulo"
          >
            🗑️ Excluir
          </button>
          <button
            type="button"
            onClick={() => setSelectedBoxId(null)}
            className="btn-compact"
            style={{
              fontSize: '10.5px',
              padding: '4px 8px',
              color: '#94a3b8',
              borderColor: 'rgba(148, 163, 184, 0.3)',
              whiteSpace: 'nowrap'
            }}
            title="Desmarcar seleção"
          >
            ✕ Desmarcar
          </button>
        </div>
      </div>

      {/* ─── 1. PRIMEIRAS OPÇÕES: ALTURA & AJUSTE NO GRID ─── */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.75), rgba(15, 23, 42, 0.9))',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        {/* Altura da Caixa */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span>📏</span>
              <span>1. Altura do Módulo:</span>
            </span>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
              {selectedBox.heightMm} mm <span style={{ color: '#94a3b8', fontSize: '10.5px', fontWeight: 600 }}>({(selectedBox.heightMm / 10).toFixed(0)} cm)</span>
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
                  ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {})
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
                    ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {})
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
                textAlign: 'center'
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
                      ...(selectedBox.liftHeightMm && selectedBox.liftHeightMm > maxAllowedLift ? { liftHeightMm: maxAllowedLift } : {})
                    })
                  }
                  className="btn-compact"
                  style={{
                    fontSize: '10px',
                    padding: '4px 2px',
                    fontWeight: selectedBox.heightMm === hVal ? 800 : 600,
                    background: selectedBox.heightMm === hVal ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                    borderColor: selectedBox.heightMm === hVal ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)',
                    color: selectedBox.heightMm === hVal ? '#38bdf8' : '#94a3b8'
                  }}
                >
                  {hVal}
                </button>
              );
            })}
          </div>
        </div>

        {/* Acréscimo / Ajuste Fino de Dimensões e Deslocamento além das Colunas Iguais do Grid */}
        <div
          style={{
            borderTop: '1px solid rgba(148, 163, 184, 0.18)',
            paddingTop: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span>➕</span>
              <span>2. Acréscimo Fino & Deslocamento (Fora da Divisão Igual):</span>
            </span>
            {(extraWMm !== 0 || extraLMm !== 0 || offsetXMm !== 0 || offsetZMm !== 0) && (
              <button
                type="button"
                className="btn-compact"
                onClick={() =>
                  updateInternalBox(selectedBox.id, {
                    extraWidthMm: 0,
                    extraLengthMm: 0,
                    offsetXMm: 0,
                    offsetZMm: 0
                  })
                }
                style={{ fontSize: '9.5px', padding: '2px 7px', color: '#94a3b8' }}
                title="Zerar acréscimos e deslocamentos deste módulo"
              >
                ↺ Zerar Ajustes
              </button>
            )}
          </div>
          <div style={{ fontSize: '9.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            Como o grid divide em colunas iguais ({baseBoxWMm} × {baseBoxLMm} mm), use os controles abaixo para dar <strong>acréscimo ou redução em milímetros</strong> na largura/comprimento ou deslocar o módulo:
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {/* Acréscimo de Largura (X) */}
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '7px 8px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: 700 }}>↔ Acréscimo Largura:</span>
                <strong style={{ color: extraWMm !== 0 ? '#fbbf24' : '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                  {extraWMm >= 0 ? `+${extraWMm}` : extraWMm} mm ({boxWMm} mm)
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="range"
                  min={-250}
                  max={400}
                  step={1}
                  value={extraWMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { extraWidthMm: Number(e.target.value) })}
                  style={{ flex: 1, accentColor: '#f59e0b' }}
                />
                <input
                  type="number"
                  min={-400}
                  max={600}
                  step={1}
                  value={extraWMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { extraWidthMm: Number(e.target.value) || 0 })}
                  style={{
                    width: '52px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '4px',
                    padding: '2px 4px',
                    color: '#fff',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textAlign: 'center'
                  }}
                />
              </div>
            </div>

            {/* Acréscimo de Comprimento (Z) */}
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '7px 8px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: 700 }}>↕ Acréscimo Compr.:</span>
                <strong style={{ color: extraLMm !== 0 ? '#fbbf24' : '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                  {extraLMm >= 0 ? `+${extraLMm}` : extraLMm} mm ({boxLMm} mm)
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="range"
                  min={-250}
                  max={400}
                  step={1}
                  value={extraLMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { extraLengthMm: Number(e.target.value) })}
                  style={{ flex: 1, accentColor: '#f59e0b' }}
                />
                <input
                  type="number"
                  min={-400}
                  max={600}
                  step={1}
                  value={extraLMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { extraLengthMm: Number(e.target.value) || 0 })}
                  style={{
                    width: '52px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    borderRadius: '4px',
                    padding: '2px 4px',
                    color: '#fff',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textAlign: 'center'
                  }}
                />
              </div>
            </div>

            {/* Deslocamento Lateral (Offset X) */}
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '7px 8px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: 700 }}>⇄ Deslocar Esq/Dir (X):</span>
                <strong style={{ color: offsetXMm !== 0 ? '#38bdf8' : '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  {offsetXMm >= 0 ? `+${offsetXMm}` : offsetXMm} mm
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="range"
                  min={-250}
                  max={250}
                  step={1}
                  value={offsetXMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { offsetXMm: Number(e.target.value) })}
                  style={{ flex: 1, accentColor: '#38bdf8' }}
                />
                <input
                  type="number"
                  min={-400}
                  max={400}
                  step={1}
                  value={offsetXMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { offsetXMm: Number(e.target.value) || 0 })}
                  style={{
                    width: '52px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '4px',
                    padding: '2px 4px',
                    color: '#fff',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textAlign: 'center'
                  }}
                />
              </div>
            </div>

            {/* Deslocamento Longitudinal (Offset Z) */}
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '7px 8px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                <span style={{ color: '#cbd5e1', fontWeight: 700 }}>⇅ Deslocar Frente/Trás (Z):</span>
                <strong style={{ color: offsetZMm !== 0 ? '#38bdf8' : '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  {offsetZMm >= 0 ? `+${offsetZMm}` : offsetZMm} mm
                </strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <input
                  type="range"
                  min={-250}
                  max={250}
                  step={1}
                  value={offsetZMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { offsetZMm: Number(e.target.value) })}
                  style={{ flex: 1, accentColor: '#38bdf8' }}
                />
                <input
                  type="number"
                  min={-400}
                  max={400}
                  step={1}
                  value={offsetZMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { offsetZMm: Number(e.target.value) || 0 })}
                  style={{
                    width: '52px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '4px',
                    padding: '2px 4px',
                    color: '#fff',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    textAlign: 'center'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Nome */}
        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
            Nome do Módulo:
          </label>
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
              fontSize: '12px'
            }}
          />
        </div>

        {/* Tipo de Abertura */}
        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
            Tipo de Abertura / Mecanismo:
          </label>
          <select
            value={selectedBox.type === 'drawer' && selectedBox.drawerMode === 'slide_tray' ? 'slide_tray' : selectedBox.type}
            onChange={(e) => {
              const newType = e.target.value as InternalBoxType;
              updateInternalBox(selectedBox.id, {
                type: newType,
                drawerMode: newType === 'slide_tray' ? 'slide_tray' : newType === 'drawer' ? 'drawer' : undefined
              });
            }}
            style={{
              width: '100%',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              color: '#ffffff',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '12px'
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

        {/* Forma de Fixação no Piso (Grampos Toggle Clamp vs Cantoneira L) */}
        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
            Fixação do Módulo no Piso (Parte de Baixo):
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {(
              [
                { value: 'clamps', label: '🗜️ Grampos (Toggle Clamp)' },
                { value: 'corner_bracket', label: '📐 Cantoneira L 90°' }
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
                    color: active ? '#f8fafc' : '#94a3b8'
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Configuração do Módulo Elevatório Vertical (Extensível para Cima c/ Barras de Ferro) */}
        {selectedBox.type === 'vertical_lift' && (
          <div
            style={{
              gridColumn: '1 / -1',
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.75), rgba(30, 41, 59, 0.6))',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            {/* Cabeçalho com botão de elevação */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>🏗️</span>
                <span>Mecanismo Elevatório c/ Barras de Ferro:</span>
              </span>
              <button
                type="button"
                className="btn-compact"
                onClick={() => updateInternalBox(selectedBox.id, { isOpen: !selectedBox.isOpen })}
                style={{
                  fontSize: '10.5px',
                  padding: '4px 10px',
                  fontWeight: 800,
                  background: selectedBox.isOpen
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                  borderColor: selectedBox.isOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                title="Elevar ou recolher o tampo no modelo 3D"
              >
                <span>{selectedBox.isOpen ? '⬇️' : '⬆️'}</span>
                <span>{selectedBox.isOpen ? 'Elevado (Baixar)' : 'Elevar Módulo'}</span>
              </button>
            </div>

            {/* Ajuste de Altura de Elevação (+Y em mm) - Limitado estritamente à regra do cilindro do pistão e altura do móvel */}
            {(() => {
              const maxLiftMm = calculateMaxVerticalLift(selectedBox.heightMm);
              const currentLiftMm = Math.min(maxLiftMm, selectedBox.liftHeightMm ?? Math.min(250, maxLiftMm));
              const presetHeights = Array.from(
                new Set([
                  Math.round(maxLiftMm * 0.25),
                  Math.round(maxLiftMm * 0.5),
                  Math.round(maxLiftMm * 0.75),
                  maxLiftMm
                ])
              ).filter((v) => v >= 30).sort((a, b) => a - b);

              return (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>
                      📏 Curso de Elevação (Máx: {maxLiftMm} mm):
                    </span>
                    <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                      +{currentLiftMm} mm
                      <span style={{ color: '#94a3b8', fontSize: '10px', fontWeight: 600, marginLeft: '4px' }}>
                        (Total: {selectedBox.heightMm + (selectedBox.isOpen ? currentLiftMm : 0)} mm)
                      </span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="range"
                      min={30}
                      max={maxLiftMm}
                      step={5}
                      value={currentLiftMm}
                      onChange={(e) => updateInternalBox(selectedBox.id, { liftHeightMm: Math.min(maxLiftMm, Number(e.target.value)) })}
                      style={{ flex: 1, accentColor: '#38bdf8' }}
                    />
                    <input
                      type="number"
                      min={30}
                      max={maxLiftMm}
                      step={5}
                      value={currentLiftMm}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!isNaN(v) && v >= 30) updateInternalBox(selectedBox.id, { liftHeightMm: Math.min(maxLiftMm, v) });
                      }}
                      style={{
                        width: '58px',
                        background: 'rgba(15, 23, 42, 0.9)',
                        border: '1px solid rgba(56, 189, 248, 0.4)',
                        borderRadius: '4px',
                        padding: '2px 4px',
                        color: '#fff',
                        fontSize: '11px',
                        fontWeight: 700,
                        textAlign: 'center'
                      }}
                    />
                  </div>

                  {/* Botões rápidos de altura parametrizados pela capacidade física do pistão */}
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${presetHeights.length}, 1fr)`, gap: '4px', marginTop: '6px' }}>
                    {presetHeights.map((hVal) => {
                      const isMax = hVal === maxLiftMm;
                      const label = isMax ? `Máx (${hVal})` : `+${hVal}mm`;
                      return (
                        <button
                          key={hVal}
                          type="button"
                          onClick={() => updateInternalBox(selectedBox.id, { liftHeightMm: hVal })}
                          className="btn-compact"
                          style={{
                            fontSize: '9px',
                            padding: '3px 0',
                            textAlign: 'center',
                            background: currentLiftMm === hVal ? 'rgba(56, 189, 248, 0.3)' : 'rgba(30, 41, 59, 0.6)',
                            borderColor: currentLiftMm === hVal ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)',
                            color: currentLiftMm === hVal ? '#38bdf8' : '#94a3b8'
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: '9px', color: '#64748b', marginTop: '4px' }}>
                    💡 Pela regra técnica do pistão (DIN 71805), o curso de elevação é limitado a {maxLiftMm}mm para que a haste nunca ultrapasse o curso alojado dentro do cilindro.
                  </div>
                </div>
              );
            })()}

            {/* Tipo de Mecanismo de Barras de Ferro */}
            <div>
              <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                🔩 Sistema de Sustentação &amp; Elevação:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                {[
                  { id: 'pantograph', label: 'Tesoura X', desc: 'Braços em X + 1 Central', icon: '✂️' },
                  { id: 'telescopic', label: '2 Pistões + 2 Guias', desc: 'Diagonais Cruzadas', icon: '🚀' }
                ].map((mech) => {
                  const currentMech = selectedBox.liftMechanism === 'telescopic' ? 'telescopic' : 'pantograph';
                  const isCurrent = currentMech === mech.id;
                  return (
                    <button
                      key={mech.id}
                      type="button"
                      className={`btn-compact ${isCurrent ? 'active' : ''}`}
                      onClick={() => updateInternalBox(selectedBox.id, { liftMechanism: mech.id as any })}
                      style={{
                        padding: '7px 6px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '2px',
                        fontSize: '11px',
                        fontWeight: 700
                      }}
                    >
                      <span>{mech.icon} {mech.label}</span>
                      <span style={{ fontSize: '9px', opacity: 0.8, fontWeight: 500 }}>{mech.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tipo de Acionamento Central Único (1× Pistão a Gás vs 1× Atuador Linear Elétrico 12V) */}
            {(() => {
              const currentActuator: LiftActuatorType =
                selectedBox.liftActuatorType === 'linear_actuator'
                  ? 'linear_actuator'
                  : 'gas_strut';
              const payloadKg = selectedBox.liftPayloadKg ?? 5;
              const forceSpec = calculateVerticalLiftForce(selectedBox, boxWMm, boxLMm);

              const isDiagonalMode = selectedBox.liftMechanism === 'telescopic';
              const qtyLabel = isDiagonalMode ? '2×' : '1×';
              const eachSuffix = isDiagonalMode ? ' cada' : '';

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      🚀 {isDiagonalMode ? 'Acionamento em Diagonal (2 unidades):' : 'Acionamento Vertical Central (1 unidade):'}
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      {[
                        {
                          id: 'gas_strut' as const,
                          icon: '🚀',
                          label: `${qtyLabel} Pistão a Gás`,
                          desc: `${forceSpec.gasStrut.recommendedN}N${eachSuffix} (~${forceSpec.gasStrut.recommendedKgf} kgf)`
                        },
                        {
                          id: 'linear_actuator' as const,
                          icon: '⚡',
                          label: `${qtyLabel} Atuador Linear`,
                          desc: `12V · ${forceSpec.linearActuator.recommendedN}N${eachSuffix} (~${forceSpec.linearActuator.recommendedKgf} kgf)`
                        }
                      ].map((opt) => {
                        const isActive = currentActuator === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`btn-compact ${isActive ? 'active' : ''}`}
                            onClick={() => updateInternalBox(selectedBox.id, { liftActuatorType: opt.id })}
                            style={{
                              padding: '7px 6px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '2px',
                              fontSize: '11px',
                              fontWeight: 700
                            }}
                          >
                            <span>{opt.icon} {opt.label}</span>
                            <span style={{ fontSize: '9.5px', opacity: 0.85, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Carga útil estimada sobre o tampo elevatório */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                      <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>
                        ⚖️ Carga Útil sobre a Bancada (panelas, notebook, utensílios):
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                        {payloadKg} kg
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        step={1}
                        value={payloadKg}
                        onChange={(e) =>
                          updateInternalBox(selectedBox.id, {
                            liftPayloadKg: Math.max(0, Number(e.target.value) || 0)
                          })
                        }
                        style={{ flex: 1, accentColor: '#fbbf24' }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={120}
                        step={1}
                        value={payloadKg}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!isNaN(v) && v >= 0) {
                            updateInternalBox(selectedBox.id, { liftPayloadKg: Math.min(120, v) });
                          }
                        }}
                        style={{
                          width: '54px',
                          background: 'rgba(15, 23, 42, 0.9)',
                          border: '1px solid rgba(251, 191, 36, 0.4)',
                          borderRadius: '4px',
                          padding: '2px 4px',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 700,
                          textAlign: 'center'
                        }}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginTop: '4px' }}>
                      {[0, 5, 10, 20].map((kg) => (
                        <button
                          key={kg}
                          type="button"
                          onClick={() => updateInternalBox(selectedBox.id, { liftPayloadKg: kg })}
                          className="btn-compact"
                          style={{
                            fontSize: '9px',
                            padding: '2px 0',
                            textAlign: 'center',
                            background: payloadKg === kg ? 'rgba(251, 191, 36, 0.25)' : 'rgba(30, 41, 59, 0.6)',
                            borderColor: payloadKg === kg ? '#fbbf24' : 'rgba(148, 163, 184, 0.25)',
                            color: payloadKg === kg ? '#fde68a' : '#94a3b8'
                          }}
                        >
                          {kg === 0 ? 'Sem carga' : `+${kg} kg`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Painel comparativo do cálculo em Newtons para AMBOS os acionamentos */}
                  <div
                    style={{
                      background: 'rgba(2, 6, 23, 0.58)',
                      border: '1px solid rgba(56, 189, 248, 0.28)',
                      borderRadius: '7px',
                      padding: '8px 9px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>
                        📐 Cálculo de Força Necessária (Newtons)
                      </span>
                      <span style={{ fontSize: '9.5px', fontFamily: 'var(--font-mono)', color: '#cbd5e1', fontWeight: 700 }}>
                        {forceSpec.totalMovingMassKg} kg · {forceSpec.gravityForceN} N
                      </span>
                    </div>

                    <div style={{ fontSize: '9px', color: '#94a3b8', lineHeight: 1.35 }}>
                      Tampo: <strong style={{ color: '#e2e8f0' }}>{forceSpec.lidWoodKg} kg</strong>
                      {' • '}Ferragem móvel: <strong style={{ color: '#e2e8f0' }}>{forceSpec.movingHardwareKg} kg</strong>
                      {forceSpec.topAppliancesKg > 0 && (
                        <>
                          {' • '}Equip. tampo: <strong style={{ color: '#e2e8f0' }}>{forceSpec.topAppliancesKg} kg</strong>
                        </>
                      )}
                      {' • '}Carga útil: <strong style={{ color: '#fbbf24' }}>{forceSpec.payloadKg} kg</strong>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div
                        style={{
                          padding: '6px 7px',
                          borderRadius: '6px',
                          background:
                            currentActuator === 'gas_strut'
                              ? 'rgba(16, 185, 129, 0.14)'
                              : 'rgba(15, 23, 42, 0.7)',
                          border:
                            currentActuator === 'gas_strut'
                              ? '1.5px solid rgba(52, 211, 153, 0.65)'
                              : '1px solid rgba(148, 163, 184, 0.2)'
                        }}
                      >
                        <div style={{ fontSize: '9.5px', fontWeight: 800, color: currentActuator === 'gas_strut' ? '#6ee7b7' : '#cbd5e1' }}>
                          🚀 {qtyLabel} Pistão a Gás{isDiagonalMode ? ' (Diagonal)' : ''}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'var(--font-mono)', color: '#f8fafc', marginTop: '2px' }}>
                          {forceSpec.gasStrut.recommendedN} N{eachSuffix}
                          <span style={{ fontSize: '9.5px', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>
                            (~{forceSpec.gasStrut.recommendedKgf} kgf)
                          </span>
                        </div>
                        <div style={{ fontSize: '8.5px', color: '#94a3b8', marginTop: '2px' }}>
                          Mín. c/ +20%: {forceSpec.gasStrut.requiredN}N{eachSuffix} · Curso {forceSpec.strokeMm}mm
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '6px 7px',
                          borderRadius: '6px',
                          background:
                            currentActuator === 'linear_actuator'
                              ? 'rgba(56, 189, 248, 0.16)'
                              : 'rgba(15, 23, 42, 0.7)',
                          border:
                            currentActuator === 'linear_actuator'
                              ? '1.5px solid rgba(56, 189, 248, 0.65)'
                              : '1px solid rgba(148, 163, 184, 0.2)'
                        }}
                      >
                        <div style={{ fontSize: '9.5px', fontWeight: 800, color: currentActuator === 'linear_actuator' ? '#7dd3fc' : '#cbd5e1' }}>
                          ⚡ {qtyLabel} Atuador Linear 12V{isDiagonalMode ? ' (Diagonal)' : ''}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'var(--font-mono)', color: '#f8fafc', marginTop: '2px' }}>
                          {forceSpec.linearActuator.recommendedN} N{eachSuffix}
                          <span style={{ fontSize: '9.5px', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>
                            (~{forceSpec.linearActuator.recommendedKgf} kgf)
                          </span>
                        </div>
                        <div style={{ fontSize: '8.5px', color: '#94a3b8', marginTop: '2px' }}>
                          Mín. c/ +50%: {forceSpec.linearActuator.requiredN}N{eachSuffix} · ~{forceSpec.linearActuator.estimatedAmps12V}A 12V
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Dica explicativa */}
            <div style={{ fontSize: '9px', color: '#64748b', lineHeight: 1.3 }}>
              {selectedBox.liftMechanism === 'telescopic'
                ? `💡 2 ${selectedBox.liftActuatorType === 'linear_actuator' ? 'atuadores lineares 12V' : 'pistões a gás'} em diagonal elevam o tampo, enquanto 2 barras telescópicas de ferro (tubo 25×25mm encaixado sobre barra 18×18mm) na diagonal oposta garantem sustentação rígida sem jogo lateral, mantendo o centro livre.`
                : `💡 Braços pantográficos em X guiam o tampo móvel sem folga lateral, enquanto 1 único ${selectedBox.liftActuatorType === 'linear_actuator' ? 'atuador linear elétrico 12V central eleva e trava automaticamente na altura desejada' : 'pistão a gás central auxilia a elevação suave para servir de bancada alta, mesa de trabalho ou refeição'}.`}
            </div>
          </div>
        )}

        {/* Configuração de Prateleiras do Nicho com Beradinha */}
        {selectedBox.type === 'open' && (
          <div style={{ gridColumn: '1 / -1', background: 'rgba(15, 23, 42, 0.4)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8' }}>
                📚 Prateleiras do Nicho c/ Beradinha:
              </span>
              <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
                {selectedBox.openShelves || 0} {(selectedBox.openShelves || 0) === 1 ? 'Prateleira' : 'Prateleiras'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
              {[0, 1, 2, 3].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`btn-compact ${(selectedBox.openShelves || 0) === num ? 'active' : ''}`}
                  onClick={() => updateInternalBox(selectedBox.id, { openShelves: num })}
                  style={{
                    fontSize: '11px',
                    padding: '6px 4px',
                    fontWeight: 700
                  }}
                >
                  {num === 0 ? 'Vão Livre' : `${num} ${num === 1 ? 'Prat.' : 'Prats.'}`}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '9px', color: '#64748b', marginTop: '4px' }}>
              💡 Toda prateleira do nicho inclui automaticamente uma beradinha anti-queda (25mm) para impedir a queda de objetos durante as viagens.
            </div>
          </div>
        )}

        {/* Alternância direta entre Gavetão Alto e Bandeja Corrediça Rasa */}
        {(selectedBox.type === 'drawer' || selectedBox.type === 'slide_tray') && (
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              🛝 Tipo de Móvel na Corrediça:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${selectedBox.type === 'slide_tray' || selectedBox.drawerMode === 'slide_tray' ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { type: 'slide_tray', drawerMode: 'slide_tray' })}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  background: (selectedBox.type === 'slide_tray' || selectedBox.drawerMode === 'slide_tray')
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                🛝 Bandeja Rasa (Geladeira/Fogão)
              </button>
              <button
                type="button"
                className={`btn-compact ${selectedBox.type === 'drawer' && selectedBox.drawerMode !== 'slide_tray' ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { type: 'drawer', drawerMode: 'drawer' })}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  background: (selectedBox.type === 'drawer' && selectedBox.drawerMode !== 'slide_tray')
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                📦 Gavetão Fechado Alto
              </button>
            </div>
            <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '4px' }}>
              {selectedBox.type === 'slide_tray' || selectedBox.drawerMode === 'slide_tray'
                ? `• Bandeja rasa com abas de contenção (${selectedBox.slideTrayHeightMm ?? 45}mm) em compensado naval e corrediças telescópicas pesadas.`
                : '• Gavetão fechado tradicional com laterais altas e frente total em compensado naval 15mm.'}
            </div>
            {(selectedBox.type === 'slide_tray' || selectedBox.drawerMode === 'slide_tray') && (() => {
              const boxHMm = selectedBox.heightMm ?? internalGrid.heightMm ?? 400;
              const maxTrayHMm = Math.max(80, boxHMm - 30);
              const trayHMm = Math.max(20, Math.min(maxTrayHMm, selectedBox.slideTrayHeightMm ?? 45));
              return (
                <div style={{ marginTop: '8px', padding: '7px 8px', background: 'rgba(15, 23, 42, 0.45)', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', marginBottom: '3px' }}>
                    <span style={{ fontWeight: 700, color: '#e2e8f0' }}>Altura das Abas da Bandeja Rasa:</span>
                    <span style={{ fontWeight: 800, color: '#38bdf8' }}>{trayHMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max={maxTrayHMm}
                    step="5"
                    value={trayHMm}
                    onChange={(e) => updateInternalBox(selectedBox.id, { slideTrayHeightMm: parseInt(e.target.value, 10) })}
                    style={{ width: '100%' }}
                  />

                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#e2e8f0' }}>
                        🪜 Tampo c/ Dobradiça (Abrir p/ Cima):
                      </span>
                      <button
                        type="button"
                        className={`btn-compact ${selectedBox.slideTrayTopHinged ? 'active' : ''}`}
                        onClick={() => {
                          const nextHinged = !selectedBox.slideTrayTopHinged;
                          updateInternalBox(selectedBox.id, {
                            slideTrayTopHinged: nextHinged,
                            slideTrayHingeDirection: selectedBox.slideTrayHingeDirection || 'rear',
                            isSlideTrayLidOpen: nextHinged ? Boolean(selectedBox.isSlideTrayLidOpen) : false,
                            ...(nextHinged && selectedBox.panels?.top === false
                              ? { panels: { ...selectedBox.panels, top: true } }
                              : {})
                          });
                        }}
                        style={{ fontSize: '10px', padding: '3px 8px', fontWeight: 700 }}
                      >
                        {selectedBox.slideTrayTopHinged ? '✓ Dobradiça Ativa' : 'Ativar Dobradiça'}
                      </button>
                    </div>

                    {selectedBox.slideTrayTopHinged && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px', alignItems: 'center' }}>
                        <select
                          value={selectedBox.slideTrayHingeDirection || 'rear'}
                          onChange={(e) => updateInternalBox(selectedBox.id, { slideTrayHingeDirection: e.target.value as any })}
                          style={{
                            background: 'rgba(30, 41, 59, 0.9)',
                            border: '1px solid rgba(56, 189, 248, 0.45)',
                            color: '#ffffff',
                            padding: '4px 6px',
                            borderRadius: '5px',
                            fontSize: '10.5px',
                            fontWeight: 600
                          }}
                        >
                          <option value="rear">▼ Dobradiça Traseira</option>
                          <option value="front">▲ Dobradiça Dianteira</option>
                          <option value="left">◄ Dobradiça Esquerda</option>
                          <option value="right">► Dobradiça Direita</option>
                        </select>
                        <button
                          type="button"
                          className={`btn-compact ${selectedBox.isSlideTrayLidOpen ? 'active accent-amber' : ''}`}
                          onClick={() => updateInternalBox(selectedBox.id, { isSlideTrayLidOpen: !selectedBox.isSlideTrayLidOpen })}
                          style={{ fontSize: '10px', padding: '4px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}
                        >
                          {selectedBox.isSlideTrayLidOpen ? '⬇️ Fechar Tampo' : '⬆️ Abrir Tampo'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Atalho de colocar em corrediça quando o móvel for nicho aberto */}
        {selectedBox.type === 'open' && (
          <div style={{ gridColumn: '1 / -1', marginTop: '-2px' }}>
            <button
              type="button"
              className="btn-compact"
              onClick={() => updateInternalBox(selectedBox.id, { type: 'slide_tray', drawerMode: 'slide_tray' })}
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#38bdf8',
                borderColor: 'rgba(56, 189, 248, 0.4)',
                background: 'rgba(15, 23, 42, 0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
              title="Transformar este nicho em uma bandeja com corrediças telescópicas"
            >
              <span>🛝</span>
              <span>Colocar em Corrediça Telescópica (Bandeja Deslizante)</span>
            </button>
          </div>
        )}

        {/* Alternância entre Cama com Ripas e Cama com Dobradiça */}
        {selectedBox.type === 'slat_bed' && (
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Modo Construtivo da Cama:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${(selectedBox.bedMode || 'slat') === 'slat' ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { bedMode: 'slat' })}
                style={{
                  fontSize: '11px',
                  padding: '8px 6px',
                  fontWeight: 700,
                  background: (selectedBox.bedMode || 'slat') === 'slat'
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                🛏️ Retrátil c/ Ripas
              </button>
              <button
                type="button"
                className={`btn-compact ${selectedBox.bedMode === 'hinged' ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { bedMode: 'hinged' })}
                style={{
                  fontSize: '11px',
                  padding: '8px 6px',
                  fontWeight: 700,
                  background: selectedBox.bedMode === 'hinged'
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                🚪 Articulada c/ Dobradiça
              </button>
            </div>
            <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '4px' }}>
              {selectedBox.bedMode === 'hinged'
                ? '• Folha dobrável em compensado com dobradiças contínuas que rebate 180° e pés articulados de apoio.'
                : '• Estrado de ripamento retrátil intercalado em formato de pente com quadro móvel em L invertido.'}
            </div>

            <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ fontSize: '11px', color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : (selectedBox.drawerHandle ?? true)}
                  onChange={(e) => updateInternalBox(selectedBox.id, { bedHandle: e.target.checked, drawerHandle: e.target.checked })}
                  style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                />
                <span>🚪 Puxador para Puxar a Cama (Longarina Móvel)</span>
              </label>
              <span style={{ fontSize: '9.5px', color: (selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : (selectedBox.drawerHandle ?? true)) ? '#38bdf8' : '#94a3b8', fontWeight: 700 }}>
                {(selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : (selectedBox.drawerHandle ?? true)) ? 'Com Puxador' : 'Sem Puxador'}
              </span>
            </div>
          </div>
        )}

        {/* Direção da Corrediça (Abertura para Direções Vazias) */}
        {(selectedBox.type === 'drawer' || selectedBox.type === 'slide_tray') && (() => {
          const slideDirs = getAvailableSlideDirections(selectedBox, internalBoxes);
          const currentDir = selectedBox.slideDirection || (slideDirs.find(d => d.isAvailable)?.direction || 'rear');
          return (
            <div style={{ gridColumn: '1 / -1', background: 'rgba(15, 23, 42, 0.45)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '10.5px', color: '#38bdf8', fontWeight: 700, margin: 0 }}>
                  🛝 Direção de Abertura da Corrediça:
                </label>
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => updateInternalBox(selectedBox.id, { isOpen: !selectedBox.isOpen })}
                  style={{
                    fontSize: '10.5px',
                    padding: '4px 10px',
                    fontWeight: 700,
                    background: selectedBox.isOpen
                      ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                      : 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                    borderColor: selectedBox.isOpen ? '#34d399' : '#38bdf8',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                  title="Testar deslizamento da corrediça no modelo 3D (leva a geladeira/fogareiro junto)"
                >
                  <span>{selectedBox.isOpen ? '📥' : '🛝'}</span>
                  <span>{selectedBox.isOpen ? 'Recolher Corrediça (Fechar)' : 'Puxar Corrediça (Abrir)'}</span>
                </button>
              </div>

              <select
                value={currentDir}
                onChange={(e) => {
                  const newDir = e.target.value as BoxSlideDirection;
                  updateInternalBox(selectedBox.id, { slideDirection: newDir });
                }}
                style={{
                  width: '100%',
                  background: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  color: '#ffffff',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600
                }}
              >
                {slideDirs.map((d) => (
                  <option
                    key={d.direction}
                    value={d.direction}
                    disabled={!d.isAvailable}
                    style={{ color: d.isAvailable ? '#ffffff' : '#94a3b8' }}
                  >
                    {d.icon} {d.label} {d.isAvailable ? '• [LIVRE]' : `• [BLOQUEADA por ${d.blockedBy}]`}
                  </option>
                ))}
              </select>

              <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '5px' }}>
                💡 Apenas direções desobstruídas (vazias) podem ser selecionadas. A geladeira ou fogão acompanha a corrediça na abertura.
              </div>

              {/* Opção de Maçaneta / Puxador da Gaveta / Bandeja */}
              <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '11px', color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={selectedBox.drawerHandle ?? true}
                    onChange={(e) => updateInternalBox(selectedBox.id, { drawerHandle: e.target.checked })}
                    style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <span>🚪 Puxador Náutico Frontal</span>
                </label>
                <span style={{ fontSize: '9.5px', color: (selectedBox.drawerHandle ?? true) ? '#38bdf8' : '#94a3b8', fontWeight: 700 }}>
                  {(selectedBox.drawerHandle ?? true) ? 'Com Puxador Metálico' : 'Sem Puxador (Toque / Cava)'}
                </span>
              </div>
            </div>
          );
        })()}

        {/* Direção da Dobradiça (Exclusivo para Baú) */}
        {selectedBox.type === 'chest' && (
          <div style={{ gridColumn: '1 / -1', background: 'rgba(15, 23, 42, 0.45)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '10.5px', color: '#f59e0b', fontWeight: 700, margin: 0 }}>
                🧰 Direção de Abertura do Baú:
              </label>
              <button
                type="button"
                className="btn-compact"
                onClick={() => updateInternalBox(selectedBox.id, { isOpen: !selectedBox.isOpen })}
                style={{
                  fontSize: '10.5px',
                  padding: '4px 10px',
                  fontWeight: 700,
                  background: selectedBox.isOpen
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                  borderColor: selectedBox.isOpen ? '#34d399' : '#fbbf24',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                title="Abrir ou fechar apenas a tampa deste baú no modelo 3D"
              >
                <span>{selectedBox.isOpen ? '🔓' : '🧰'}</span>
                <span>{selectedBox.isOpen ? 'Tampa Aberta (Fechar)' : 'Abrir Tampa do Baú'}</span>
              </button>
            </div>
            <select
              value={selectedBox.chestHingeDirection || 'front'}
              onChange={(e) => {
                const newDir = e.target.value as ChestHingeDirection;
                updateInternalBox(selectedBox.id, { chestHingeDirection: newDir, isOpen: true });
              }}
              style={{
                width: '100%',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid rgba(245, 158, 11, 0.5)',
                color: '#ffffff',
                padding: '6px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600
              }}
            >
              <option value="front">▲ Frente (Dobradiça na Frente / Bancos)</option>
              <option value="rear">▼ Trás (Dobradiça no Porta-Malas)</option>
              <option value="left">◀ Esquerda (Dobradiça Lado Motorista)</option>
              <option value="right">▶ Direita (Dobradiça Lado Passageiro)</option>
            </select>

            {/* Cadastro de Itens & Carga Guardada no Baú Interno */}
            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed rgba(245, 158, 11, 0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '10.5px', color: '#fbbf24', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>📦</span>
                  <span>Itens Guardados no Baú:</span>
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                  Total: {((selectedBox.chestItems || []).filter((it) => it.enabled !== false).reduce((s, it) => s + (it.weightKg * (it.quantity || 1)), 0)).toFixed(1)} kg
                </span>
              </div>

              {/* Formulário rápido */}
              <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                <input
                  type="text"
                  placeholder="Nome do item (ex: Cobertores)"
                  value={chestItemName}
                  onChange={(e) => setChestItemName(e.target.value)}
                  style={{
                    flex: 2,
                    padding: '4px 8px',
                    borderRadius: '4px',
                    background: 'rgba(30, 41, 59, 0.9)',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    color: '#ffffff',
                    fontSize: '11px'
                  }}
                />
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="kg"
                  value={chestItemWeight}
                  onChange={(e) => setChestItemWeight(e.target.value)}
                  style={{
                    width: '65px',
                    padding: '4px 6px',
                    borderRadius: '4px',
                    background: 'rgba(30, 41, 59, 0.9)',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    color: '#ffffff',
                    fontSize: '11px'
                  }}
                />
                <button
                  type="button"
                  className="btn-compact primary"
                  onClick={() => {
                    if (!chestItemName.trim()) return;
                    const parsedWeight = parseFloat(chestItemWeight) || 1.0;
                    const newItem: CargoBoxItem = {
                      id: `citem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                      name: chestItemName.trim(),
                      weightKg: parsedWeight,
                      quantity: 1,
                      category: 'Interior'
                    };
                    const nextItems = [...(selectedBox.chestItems || []), newItem];
                    updateInternalBox(selectedBox.id, { chestItems: nextItems });
                    setChestItemName('');
                    setChestItemWeight('2.5');
                  }}
                  style={{ padding: '4px 8px', fontSize: '10.5px', fontWeight: 700 }}
                  title="Adicionar item guardado neste baú"
                >
                  ➕
                </button>
              </div>

              {/* Lista de itens */}
              {(selectedBox.chestItems || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '110px', overflowY: 'auto' }}>
                  {(selectedBox.chestItems || []).map((it) => {
                    const isEnabled = it.enabled !== false;
                    return (
                    <div
                      key={it.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '3px 6px',
                        borderRadius: '4px',
                        background: 'rgba(30, 41, 59, 0.7)',
                        fontSize: '10px',
                        opacity: isEnabled ? 1 : 0.48,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={() => {
                            const nextItems = (selectedBox.chestItems || []).map((x) =>
                              x.id === it.id ? { ...x, enabled: !isEnabled } : x
                            );
                            updateInternalBox(selectedBox.id, { chestItems: nextItems });
                          }}
                          title={isEnabled ? 'Desativar item do cálculo de peso' : 'Ativar item no cálculo de peso'}
                          style={{ margin: 0, cursor: 'pointer', accentColor: '#f59e0b' }}
                        />
                        <span style={{ color: '#f1f5f9', textDecoration: isEnabled ? 'none' : 'line-through', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {it.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <span style={{ color: isEnabled ? '#38bdf8' : '#64748b', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                          {isEnabled ? `${(it.weightKg * (it.quantity || 1)).toFixed(1)} kg` : '0.0 kg'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextItems = (selectedBox.chestItems || []).filter((x) => x.id !== it.id);
                            updateInternalBox(selectedBox.id, { chestItems: nextItems });
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#f87171',
                            cursor: 'pointer',
                            padding: '0 2px',
                            fontSize: '10px'
                          }}
                          title="Remover item"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Material / Acabamento */}
        <div>
          <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
            Material / Textura 3D:
          </label>
          <select
            value={selectedBox.material}
            onChange={(e) => updateInternalBox(selectedBox.id, { material: e.target.value as InternalBoxMaterial })}
            style={{
              width: '100%',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              color: '#ffffff',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '12px'
            }}
          >
            <option value="plywood">🪵 Compensado Naval Claro (Padrão Camper)</option>
            <option value="dark_wood">🪵 Madeira Nobre / Escura</option>
            <option value="white_mdf">⚪ MDF Branco Acetinado</option>
            <option value="aluminum_box">⚙️ Gabinete Alumínio Estrutural</option>
          </select>
        </div>
      </div>

      {/* 2. ESPESSURAS E TAMPONAMENTO DAS FACES DO MÓDULO */}
      <PlannerBoxPanelsSection selectedBox={selectedBox} />

      {/* 3. MÓDULOS EMBARCADOS, INSTALÁVEIS & ACESSÓRIOS (CADA INSTALAÇÃO COLAPSÁVEL) */}
      <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid rgba(148, 163, 184, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span style={{ fontSize: '14px' }}>🛠️</span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            Instalação de Módulos &amp; Equipamentos Embarcados
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            {
              key: 'slat_bed',
              title: '🛏️ Cama / Sofá-Cama',
              installed: selectedBox.type === 'slat_bed' || Boolean(selectedBox.hasBed),
              content: <PlannerSlatBedSection selectedBox={selectedBox} cols={cols} rows={rows} />
            },
            {
              key: 'battery',
              title: '🔋 Bateria Estacionária / LiFePO4',
              installed: Boolean(selectedBox.hasBattery || selectedBox.electronics?.some((e) => e.id === 'battery')),
              content: <PlannerBatterySection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'mppt',
              title: '☀️ Controlador Solar MPPT',
              installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'mppt')),
              content: <PlannerMpptSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'b2b',
              title: '🔌 Carregador Veicular B2B',
              installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'b2b')),
              content: <PlannerB2bSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'usina',
              title: '⚡ Fonte / Usina Automotiva',
              installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'usina')),
              content: <PlannerUsinaSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'inverter',
              title: '🔄 Inversor Senoidal',
              installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'inverter')),
              content: <PlannerInverterSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'fridge',
              title: '❄️ Geladeira 12V',
              installed: Boolean(selectedBox.hasFridge),
              content: <PlannerFridgeSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'portapotti',
              title: '🚽 Porta Potti / Sanitário',
              installed: Boolean(selectedBox.hasPortaPotti),
              content: <PlannerPortaPottiSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'stove',
              title: '🔥 Fogão / Cooktop',
              installed: Boolean(selectedBox.hasStove),
              content: <PlannerStoveSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'sink',
              title: '🚰 Pia / Cuba',
              installed: Boolean(selectedBox.hasSink),
              content: <PlannerSinkSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'water_jug',
              title: '💧 Galão de Água',
              installed: Boolean(selectedBox.hasWaterJug),
              content: <PlannerWaterJugSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'seaflo_pump',
              title: '🚿 Bomba d\'Água Seaflo',
              installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'seaflo_pump')),
              content: <PlannerSeafloPumpSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />
            },
            {
              key: 'led',
              title: '💡 Perfil LED Embutido',
              installed: Boolean(selectedBox.hasLedCorner || selectedBox.ledCorner?.enabled),
              content: <PlannerBoxLedSection selectedBox={selectedBox} />
            },
            {
              key: 'rear_table',
              title: '🪵 Mesa Traseira Rebatível',
              installed: Boolean(selectedBox.rearFoldShelf),
              content: <PlannerRearTableSection selectedBox={selectedBox} boxWMm={boxWMm} />
            },
            {
              key: 'upper_cabinet',
              title: '🗄️ Armário Aéreo',
              installed: Boolean(selectedBox.upperCabinet),
              content: <PlannerUpperCabinetSection selectedBox={selectedBox} />
            }
          ].map((inst) => (
            <CollapsiblePanel
              key={inst.key}
              id={`planner-inst-${inst.key}`}
              defaultCollapsed={!inst.installed}
              title={
                <span style={{ fontSize: '11px', fontWeight: 700, color: inst.installed ? '#38bdf8' : '#cbd5e1' }}>
                  {inst.title}
                </span>
              }
              actions={
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '10px',
                    background: inst.installed ? 'rgba(16, 185, 129, 0.18)' : 'rgba(100, 116, 139, 0.18)',
                    color: inst.installed ? '#34d399' : '#94a3b8'
                  }}
                >
                  {inst.installed ? 'Instalado' : 'Opcional'}
                </span>
              }
              style={{
                background: 'rgba(15, 23, 42, 0.4)',
                border: `1px solid ${inst.installed ? 'rgba(56, 189, 248, 0.3)' : 'rgba(148, 163, 184, 0.15)'}`,
                borderRadius: '8px',
                padding: '6px 8px'
              }}
              headerStyle={{ marginBottom: '6px', padding: '2px 0' }}
            >
              {inst.content}
            </CollapsiblePanel>
          ))}
        </div>
      </div>
    </div>
  );
};
