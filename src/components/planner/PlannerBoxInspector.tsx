import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';
import { PlannerB2bSection } from './PlannerB2bSection';
import { PlannerBatterySection } from './PlannerBatterySection';
import { PlannerBoxChestSection } from './PlannerBoxChestSection';
import { PlannerBoxDimensionsSection } from './PlannerBoxDimensionsSection';
import { PlannerBoxDrawerAndBedSection } from './PlannerBoxDrawerAndBedSection';
import { PlannerBoxLedSection } from './PlannerBoxLedSection';
import { PlannerBoxPanelsSection } from './PlannerBoxPanelsSection';
import { PlannerBoxVerticalLiftSection } from './PlannerBoxVerticalLiftSection';
import { PlannerFridgeSection } from './PlannerFridgeSection';
import { PlannerInverterSection } from './PlannerInverterSection';
import { PlannerMpptSection } from './PlannerMpptSection';
import { PlannerPortaPottiSection } from './PlannerPortaPottiSection';
import { PlannerRearTableSection } from './PlannerRearTableSection';
import { PlannerSeafloPumpSection } from './PlannerSeafloPumpSection';
import { PlannerSinkSection } from './PlannerSinkSection';
import { PlannerSlatBedSection } from './PlannerSlatBedSection';
import { PlannerStoveSection } from './PlannerStoveSection';
import { PlannerUpperCabinetSection } from './PlannerUpperCabinetSection';
import { PlannerUsinaSection } from './PlannerUsinaSection';
import { PlannerWaterJugSection } from './PlannerWaterJugSection';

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

  const selectedBox = internalBoxes.find((b) => b.id === selectedBoxId);
  if (!selectedBox) return null;

  const baseBoxWMm = Math.round(selectedBox.colSpan * (internalGrid.widthMm / cols));
  const baseBoxLMm = Math.round(selectedBox.rowSpan * (internalGrid.lengthMm / rows));
  const boxWMm = Math.max(50, baseBoxWMm + (selectedBox.extraWidthMm || 0));
  const boxLMm = Math.max(50, baseBoxLMm + (selectedBox.extraLengthMm || 0));

  const embeddedSections = [
    {
      key: 'slat_bed',
      title: '🛏️ Cama / Sofá-Cama',
      installed: selectedBox.type === 'slat_bed' || Boolean(selectedBox.hasBed),
      content: <PlannerSlatBedSection selectedBox={selectedBox} cols={cols} rows={rows} />,
    },
    {
      key: 'battery',
      title: '🔋 Bateria Estacionária / LiFePO4',
      installed: Boolean(selectedBox.hasBattery || selectedBox.electronics?.some((e) => e.id === 'battery')),
      content: <PlannerBatterySection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'mppt',
      title: '☀️ Controlador Solar MPPT',
      installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'mppt')),
      content: <PlannerMpptSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'b2b',
      title: '🔌 Carregador Veicular B2B',
      installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'b2b')),
      content: <PlannerB2bSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'usina',
      title: '⚡ Fonte / Usina Automotiva',
      installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'usina')),
      content: <PlannerUsinaSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'inverter',
      title: '🔄 Inversor Senoidal',
      installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'inverter')),
      content: <PlannerInverterSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'fridge',
      title: '❄️ Geladeira 12V',
      installed: Boolean(selectedBox.hasFridge),
      content: <PlannerFridgeSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'portapotti',
      title: '🚽 Porta Potti / Sanitário',
      installed: Boolean(selectedBox.hasPortaPotti),
      content: <PlannerPortaPottiSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'stove',
      title: '🔥 Fogão / Cooktop',
      installed: Boolean(selectedBox.hasStove),
      content: <PlannerStoveSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'sink',
      title: '🚰 Pia / Cuba',
      installed: Boolean(selectedBox.hasSink),
      content: <PlannerSinkSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'water_jug',
      title: '💧 Galão de Água',
      installed: Boolean(selectedBox.hasWaterJug),
      content: <PlannerWaterJugSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'seaflo_pump',
      title: "🚿 Bomba d'Água Seaflo",
      installed: Boolean(selectedBox.electronics?.some((e) => e.id === 'seaflo_pump')),
      content: <PlannerSeafloPumpSection selectedBox={selectedBox} boxWMm={boxWMm} boxLMm={boxLMm} />,
    },
    {
      key: 'led',
      title: '💡 Perfil LED Embutido',
      installed: Boolean(selectedBox.hasLedCorner || selectedBox.ledCorner?.enabled),
      content: <PlannerBoxLedSection selectedBox={selectedBox} />,
    },
    {
      key: 'rear_table',
      title: '🪵 Mesa Traseira Rebatível',
      installed: Boolean(selectedBox.rearFoldShelf),
      content: <PlannerRearTableSection selectedBox={selectedBox} boxWMm={boxWMm} />,
    },
    {
      key: 'upper_cabinet',
      title: '🗄️ Armário Aéreo',
      installed: Boolean(selectedBox.upperCabinet),
      content: <PlannerUpperCabinetSection selectedBox={selectedBox} />,
    },
  ];

  return (
    <div
      style={{
        background: 'rgba(15, 23, 42, 0.95)',
        borderRadius: '12px',
        border: '1px solid rgba(56, 189, 248, 0.4)',
        padding: '16px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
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
                whiteSpace: 'nowrap',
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
              whiteSpace: 'nowrap',
            }}
            title={isolatedBoxId === selectedBox.id ? 'Voltar para exibir todos os demais baús' : 'Isolar este baú no 3D e tornar os outros transparentes'}
          >
            {isolatedBoxId === selectedBox.id ? '← Voltar' : '🎯 Isolar 3D'}
          </button>
          <button
            onClick={() => removeInternalBox(selectedBox.id)}
            className="btn-compact"
            style={{ fontSize: '10.5px', padding: '4px 8px', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.4)', whiteSpace: 'nowrap' }}
            title="Excluir este módulo"
          >
            🗑️ Excluir
          </button>
          <button
            type="button"
            onClick={() => setSelectedBoxId(null)}
            className="btn-compact"
            style={{ fontSize: '10.5px', padding: '4px 8px', color: '#94a3b8', borderColor: 'rgba(148, 163, 184, 0.3)', whiteSpace: 'nowrap' }}
            title="Desmarcar seleção"
          >
            ✕ Desmarcar
          </button>
        </div>
      </div>

      <PlannerBoxDimensionsSection
        selectedBox={selectedBox}
        baseBoxWMm={baseBoxWMm}
        baseBoxLMm={baseBoxLMm}
        boxWMm={boxWMm}
        boxLMm={boxLMm}
        updateInternalBox={updateInternalBox}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
        {selectedBox.type === 'vertical_lift' && (
          <PlannerBoxVerticalLiftSection
            selectedBox={selectedBox}
            boxWMm={boxWMm}
            boxLMm={boxLMm}
            updateInternalBox={updateInternalBox}
          />
        )}

        <PlannerBoxDrawerAndBedSection
          selectedBox={selectedBox}
          internalBoxes={internalBoxes}
          defaultGridHeightMm={internalGrid.heightMm}
          updateInternalBox={updateInternalBox}
        />

        <PlannerBoxChestSection selectedBox={selectedBox} updateInternalBox={updateInternalBox} />
      </div>

      <PlannerBoxPanelsSection selectedBox={selectedBox} />

      <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid rgba(148, 163, 184, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span style={{ fontSize: '14px' }}>🛠️</span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            Instalação de Módulos &amp; Equipamentos Embarcados
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {embeddedSections.map((inst) => (
            <CollapsiblePanel
              key={`${selectedBox.id}-${inst.key}-${inst.installed ? '1' : '0'}`}
              defaultCollapsed={!inst.installed}
              title={
                <span style={{ fontSize: '11px', fontWeight: 700, color: inst.installed ? '#38bdf8' : 'var(--text-main)' }}>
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
                    color: inst.installed ? '#34d399' : '#94a3b8',
                  }}
                >
                  {inst.installed ? 'Instalado' : 'Opcional'}
                </span>
              }
              style={{
                background: 'rgba(15, 23, 42, 0.4)',
                border: `1px solid ${inst.installed ? 'rgba(56, 189, 248, 0.3)' : 'rgba(148, 163, 184, 0.15)'}`,
                borderRadius: '8px',
                padding: '6px 8px',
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
