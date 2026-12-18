import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { InternalBoxItem, SinkShape, SinkFinish, FaucetPosition } from '../../types';
import { saveApplianceMemory, getApplianceMemory } from '../../utils/componentPositionMemory';

interface PlannerSinkSectionProps {
  selectedBox: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
}

export const PlannerSinkSection: React.FC<PlannerSinkSectionProps> = ({
  selectedBox,
  boxWMm,
  boxLMm
}) => {
  const {
    internalBoxes,
    updateInternalBox,
    setInternalBoxes,
    setSelectedBoxId,
    sinkPresets,
    activeSinkPresetId
  } = useSolar();

  const isSinkActive = !!selectedBox.hasSink;

  // Encontra qual módulo possui a cuba atualmente (caso não seja este)
  const boxWithSink = internalBoxes.find(b => b.hasSink);

  const currentPresetId = selectedBox.sinkPresetId || boxWithSink?.sinkPresetId || activeSinkPresetId || sinkPresets[0]?.id;
  const selectedPreset = sinkPresets.find(p => p.id === currentPresetId) || sinkPresets[0];

  const sinkMem = getApplianceMemory('sink');
  const shape: SinkShape = selectedBox.sinkShape || (boxWithSink?.sinkShape as SinkShape) || (sinkMem?.shape as SinkShape) || selectedPreset.shape || 'round';
  const isRound = shape === 'round';

  const rawW = selectedBox.sinkWidthMm || selectedPreset.width || (isRound ? 300 : 340);
  const rawL = isRound ? rawW : (selectedBox.sinkLengthMm || selectedPreset.length || 300);
  const rawD = selectedBox.sinkDepthMm || selectedPreset.depth || 135;
  const flangeMm = selectedBox.sinkFlangeMm || selectedPreset.flangeWidthMm || 18;
  const drainMm = selectedBox.sinkDrainMm || selectedPreset.drainDiameterMm || 90;

  const finish: SinkFinish = selectedBox.sinkFinish || selectedPreset.finish || 'inox';
  const hasFaucet = selectedBox.hasFaucet ?? sinkMem?.hasFaucet ?? true;
  const faucetPosition: FaucetPosition = selectedBox.faucetPosition || 'back';
  const faucetOffsetX = selectedBox.faucetOffsetX ?? boxWithSink?.faucetOffsetX ?? sinkMem?.faucetOffsetX ?? 0;
  const faucetOffsetZ = selectedBox.faucetOffsetZ ?? boxWithSink?.faucetOffsetZ ?? sinkMem?.faucetOffsetZ ?? 0;
  const hasCuttingBoard = selectedBox.hasCuttingBoard ?? boxWithSink?.hasCuttingBoard ?? sinkMem?.hasCuttingBoard ?? false;

  const rotation: 0 | 90 | 180 | 270 = (selectedBox.sinkRotation ?? boxWithSink?.sinkRotation ?? sinkMem?.rotation ?? 0) as 0 | 90 | 180 | 270;
  const isRotated = rotation === 90 || rotation === 270;
  const alignX = (selectedBox.sinkAlignX ?? boxWithSink?.sinkAlignX ?? sinkMem?.alignX ?? 'center') as 'center' | 'left' | 'right';
  const rawAlignZ = selectedBox.sinkAlignZ ?? boxWithSink?.sinkAlignZ ?? sinkMem?.alignZ ?? 'center';
  const alignZ = (rawAlignZ === 'rear' ? 'back' : rawAlignZ) as 'center' | 'front' | 'back';
  const offsetX = selectedBox.sinkOffsetX ?? boxWithSink?.sinkOffsetX ?? sinkMem?.offsetX ?? 0;
  const offsetZ = selectedBox.sinkOffsetZ ?? boxWithSink?.sinkOffsetZ ?? sinkMem?.offsetZ ?? 0;

  // Verificação dimensional
  const reqW = isRotated ? rawL : rawW;
  const reqL = isRotated ? rawW : rawL;
  const reqD = rawD;

  const clearanceW = boxWMm - reqW;
  const clearanceL = boxLMm - reqL;
  const clearanceH = selectedBox.heightMm - reqD;

  const fitsW = clearanceW >= 0;
  const fitsL = clearanceL >= 0;
  const fitsH = clearanceH >= 0;
  const fitsAll = fitsW && fitsL && fitsH;

  // Gabarito de corte no tampo
  const cutoutW = isRound ? Math.max(150, rawW - 2 * flangeMm + 4) : Math.max(150, rawW - 2 * flangeMm + 4);
  const cutoutL = isRound ? cutoutW : Math.max(150, rawL - 2 * flangeMm + 4);

  // Capacidade aproximada em litros
  const volumeLiters = isRound
    ? Math.round((Math.PI * Math.pow(Math.max(0.1, (rawW - 2 * flangeMm) / 200), 2) * (rawD / 10)) / 10) / 10
    : Math.round(((rawW - 2 * flangeMm) * (rawL - 2 * flangeMm) * rawD) / 1000000 * 10) / 10;

  // Função para mover a cuba de um módulo para outro
  const handleMoveSinkToBox = (targetBoxId: string) => {
    saveApplianceMemory('sink', {
      shape,
      placement: 'top',
      rotation,
      alignX,
      alignZ,
      offsetX,
      offsetZ,
      hasFaucet,
      faucetPosition,
      faucetOffsetX,
      faucetOffsetZ,
      hasCuttingBoard
    });
    setInternalBoxes((prev: InternalBoxItem[]) =>
      prev.map(b => {
        if (b.id === targetBoxId) {
          return {
            ...b,
            hasSink: true,
            sinkPresetId: currentPresetId,
            sinkShape: shape,
            sinkWidthMm: rawW,
            sinkLengthMm: rawL,
            sinkDepthMm: rawD,
            sinkFlangeMm: flangeMm,
            sinkDrainMm: drainMm,
            sinkFinish: finish,
            sinkPlacement: 'top',
            sinkRotation: rotation,
            sinkAlignX: alignX,
            sinkAlignZ: alignZ,
            sinkOffsetX: offsetX,
            sinkOffsetZ: offsetZ,
            hasFaucet,
            faucetPosition,
            faucetOffsetX,
            faucetOffsetZ,
            hasCuttingBoard
          };
        }
        if (b.hasSink) {
          const {
            hasSink: _,
            sinkPresetId: __,
            sinkShape: ___,
            sinkWidthMm: ____,
            sinkLengthMm: _____,
            sinkDepthMm: ______,
            sinkFlangeMm: _______,
            sinkDrainMm: ________,
            sinkFinish: _________,
            sinkPlacement: __________,
            sinkRotation: ___________,
            sinkAlignX: ____________,
            sinkAlignZ: _____________,
            sinkOffsetX: ______________,
            sinkOffsetZ: _______________,
            hasFaucet: ________________,
            faucetPosition: _________________,
            faucetOffsetX: __________________,
            faucetOffsetZ: ___________________,
            hasCuttingBoard: ____________________,
            cuttingBoardWood: _____________________,
            ...rest
          } = b;
          return rest as InternalBoxItem;
        }
        return b;
      })
    );
  };

  return (
    <div
      style={{
        background: isSinkActive
          ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.16) 0%, rgba(15, 23, 42, 0.75) 100%)'
          : 'rgba(15, 23, 42, 0.4)',
        border: isSinkActive ? '1px solid rgba(14, 165, 233, 0.55)' : '1px solid rgba(148, 163, 184, 0.18)',
        borderRadius: '8px',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      {/* ─── CABEÇALHO COM TOGGLE E BOTÃO MOVER ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '15px' }}>🚰</span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: isSinkActive ? '#38bdf8' : '#e2e8f0' }}>
            Cuba de Pia (Cozinha Campervan):
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (isSinkActive) {
              updateInternalBox(selectedBox.id, {
                hasSink: false,
                sinkPresetId: undefined
              });
            } else {
              handleMoveSinkToBox(selectedBox.id);
            }
          }}
          className="btn-compact"
          style={{
            fontSize: '10px',
            padding: '3px 8px',
            fontWeight: 700,
            background: isSinkActive
              ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'
              : 'rgba(30, 41, 59, 0.8)',
            borderColor: isSinkActive ? '#38bdf8' : 'rgba(148, 163, 184, 0.3)',
            color: '#fff'
          }}
        >
          {isSinkActive ? '✓ Instalada Neste Módulo' : '+ Instalar Cuba'}
        </button>
      </div>

      {/* AVISO SE JÁ HOUVER CUBA EM OUTRO MÓDULO */}
      {!isSinkActive && boxWithSink && (
        <div
          style={{
            background: 'rgba(56, 189, 248, 0.1)',
            border: '1px dashed rgba(56, 189, 248, 0.4)',
            borderRadius: '6px',
            padding: '8px 10px',
            fontSize: '10px',
            color: '#cbd5e1',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span>
            💡 Cuba instalada no módulo <strong>{boxWithSink.name}</strong>.
          </span>
          <button
            type="button"
            className="btn-compact"
            onClick={() => handleMoveSinkToBox(selectedBox.id)}
            style={{ fontSize: '9.5px', padding: '2px 6px', color: '#38bdf8', borderColor: '#38bdf8' }}
          >
            Mover para Cá ➔
          </button>
        </div>
      )}

      {/* ─── CONTEÚDO PRINCIPAL (QUANDO ATIVA) ─── */}
      {isSinkActive && (
        <>
          {/* 1. SELETOR DE FORMATO DA CUBA: REDONDA OU RETANGULAR */}
          <div>
            <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Formato Geométrico da Cuba:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${isRound ? 'active' : ''}`}
                onClick={() => {
                  const defaultRound = sinkPresets.find(p => p.shape === 'round') || sinkPresets[0];
                  updateInternalBox(selectedBox.id, {
                    sinkShape: 'round',
                    sinkPresetId: defaultRound.id,
                    sinkWidthMm: defaultRound.width,
                    sinkLengthMm: defaultRound.length,
                    sinkDepthMm: defaultRound.depth,
                    sinkFlangeMm: defaultRound.flangeWidthMm,
                    sinkDrainMm: defaultRound.drainDiameterMm
                  });
                }}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  background: isRound
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                <span>🔴</span>
                <span>Cuba Redonda</span>
              </button>
              <button
                type="button"
                className={`btn-compact ${!isRound ? 'active' : ''}`}
                onClick={() => {
                  const defaultRect = sinkPresets.find(p => p.shape === 'rectangular') || sinkPresets[4];
                  updateInternalBox(selectedBox.id, {
                    sinkShape: 'rectangular',
                    sinkPresetId: defaultRect.id,
                    sinkWidthMm: defaultRect.width,
                    sinkLengthMm: defaultRect.length,
                    sinkDepthMm: defaultRect.depth,
                    sinkFlangeMm: defaultRect.flangeWidthMm,
                    sinkDrainMm: defaultRect.drainDiameterMm
                  });
                }}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  background: !isRound
                    ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                    : undefined
                }}
              >
                <span>🟦</span>
                <span>Cuba Retangular</span>
              </button>
            </div>
          </div>

          {/* 2. PRESETS COMERCIAIS OU MEDIDAS SOB ENCOMENDA */}
          <div>
            <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Modelo Comercial / Preset de Desenho Técnico:
            </label>
            <select
              value={currentPresetId}
              onChange={(e) => {
                const newId = e.target.value;
                const p = sinkPresets.find(x => x.id === newId);
                if (p) {
                  updateInternalBox(selectedBox.id, {
                    sinkPresetId: p.id,
                    sinkShape: p.shape,
                    sinkWidthMm: p.width,
                    sinkLengthMm: p.length,
                    sinkDepthMm: p.depth,
                    sinkFlangeMm: p.flangeWidthMm,
                    sinkDrainMm: p.drainDiameterMm,
                    sinkFinish: p.finish
                  });
                }
              }}
              style={{
                width: '100%',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                borderRadius: '6px',
                padding: '6px 8px',
                color: '#fff',
                fontSize: '11.5px',
                fontWeight: 600
              }}
            >
              {sinkPresets.map(p => (
                <option key={p.id} value={p.id}>
                  {p.shape === 'round' ? '🔴' : '🟦'} {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. PARÂMETROS DIMENSIONAIS FINOS (TAMANHO DA CUBA) */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.55)',
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>
                📏 Dimensões Técnicas ({isRound ? 'Diâmetro & Altura' : 'Largura × Comprimento × Altura'}):
              </span>
              <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
                Capacidade: ~{volumeLiters} L
              </span>
            </div>

            {/* Largura ou Diâmetro */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#cbd5e1', marginBottom: '2px' }}>
                <span>{isRound ? 'Diâmetro Externo (Ø em mm):' : 'Largura Externa (X em mm):'}</span>
                <span style={{ fontWeight: 700, color: '#38bdf8' }}>{rawW} mm</span>
              </div>
              <input
                type="range"
                min={200}
                max={550}
                step={5}
                value={rawW}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateInternalBox(selectedBox.id, {
                    sinkWidthMm: val,
                    sinkLengthMm: isRound ? val : rawL,
                    sinkPresetId: 'sink-custom'
                  });
                }}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>

            {/* Comprimento (Apenas para Retangular) */}
            {!isRound && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#cbd5e1', marginBottom: '2px' }}>
                  <span>Comprimento Externo (Z em mm):</span>
                  <span style={{ fontWeight: 700, color: '#38bdf8' }}>{rawL} mm</span>
                </div>
                <input
                  type="range"
                  min={180}
                  max={500}
                  step={5}
                  value={rawL}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateInternalBox(selectedBox.id, {
                      sinkLengthMm: val,
                      sinkPresetId: 'sink-custom'
                    });
                  }}
                  style={{ width: '100%', accentColor: '#38bdf8' }}
                />
              </div>
            )}

            {/* Profundidade Útil do Bojo */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#cbd5e1', marginBottom: '2px' }}>
                <span>Profundidade / Altura do Bojo (mm):</span>
                <span style={{ fontWeight: 700, color: '#38bdf8' }}>{rawD} mm</span>
              </div>
              <input
                type="range"
                min={80}
                max={220}
                step={5}
                value={rawD}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateInternalBox(selectedBox.id, {
                    sinkDepthMm: val,
                    sinkPresetId: 'sink-custom'
                  });
                }}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>

            {/* Aba de apoio e Válvula */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '2px' }}>
              <div>
                <label style={{ fontSize: '9px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                  Aba de Apoio Flange:
                </label>
                <select
                  value={flangeMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { sinkFlangeMm: Number(e.target.value), sinkPresetId: 'sink-custom' })}
                  style={{ width: '100%', background: 'rgba(30, 41, 59, 0.9)', border: '1px solid rgba(148, 163, 184, 0.3)', color: '#fff', fontSize: '10.5px', padding: '3px 4px', borderRadius: '4px' }}
                >
                  <option value={15}>15 mm (Compacta)</option>
                  <option value={18}>18 mm (Padrão)</option>
                  <option value={20}>20 mm (Reforçada)</option>
                  <option value={25}>25 mm (Larga)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '9px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                  Válvula de Escoamento:
                </label>
                <select
                  value={drainMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { sinkDrainMm: Number(e.target.value), sinkPresetId: 'sink-custom' })}
                  style={{ width: '100%', background: 'rgba(30, 41, 59, 0.9)', border: '1px solid rgba(148, 163, 184, 0.3)', color: '#fff', fontSize: '10.5px', padding: '3px 4px', borderRadius: '4px' }}
                >
                  <option value={90}>3 1/2" (Ø90 mm) c/ Cesto</option>
                  <option value={70}>2" (Ø70 mm) Compacta</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4. ACABAMENTO / PVD DA CUBA */}
          <div>
            <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              Acabamento Metálico / Revestimento:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {[
                { id: 'inox', label: 'Inox 304', icon: '✨', desc: 'Escovado' },
                { id: 'black', label: 'Black Matte', icon: '🖤', desc: 'Nano PVD' },
                { id: 'gold', label: 'Dourado', icon: '👑', desc: 'Gold PVD' }
              ].map(item => (
                <button
                  key={item.id}
                  type="button"
                  className={`btn-compact ${finish === item.id ? 'active' : ''}`}
                  onClick={() => updateInternalBox(selectedBox.id, { sinkFinish: item.id as SinkFinish })}
                  style={{
                    fontSize: '10.5px',
                    padding: '5px 4px',
                    fontWeight: 700,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    background: finish === item.id
                      ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))'
                      : undefined
                  }}
                >
                  <span>{item.icon} {item.label}</span>
                  <span style={{ fontSize: '8.5px', opacity: 0.8, fontWeight: 500 }}>{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 5. TORNEIRA MONOCOMANDO DOBRÁVEL DE CAMPING */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.45)',
              padding: '8px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '10.5px', color: '#e2e8f0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', margin: 0, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={hasFaucet}
                  onChange={(e) => updateInternalBox(selectedBox.id, { hasFaucet: e.target.checked })}
                  style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                />
                <span>🚰 Incluir Torneira Monocomando Dobrável</span>
              </label>
              <span style={{ fontSize: '9px', color: hasFaucet ? '#38bdf8' : '#94a3b8', fontWeight: 700 }}>
                {hasFaucet ? 'Rebatível 90°' : 'Sem Torneira'}
              </span>
            </div>

            {hasFaucet && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Posição Base:</span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', flex: 1 }}>
                    {[
                      { id: 'back', label: 'Trás' },
                      { id: 'left', label: 'Esq.' },
                      { id: 'right', label: 'Dir.' },
                      { id: 'front', label: 'Frente' }
                    ].map(pos => (
                      <button
                        key={pos.id}
                        type="button"
                        className={`btn-compact ${faucetPosition === pos.id ? 'active' : ''}`}
                        onClick={() => updateInternalBox(selectedBox.id, { faucetPosition: pos.id as FaucetPosition })}
                        style={{ fontSize: '9.5px', padding: '3px 2px', textAlign: 'center' }}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sliders de Ajuste Fino de Offset da Torneira */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: 'rgba(0, 0, 0, 0.22)', padding: '6px 8px', borderRadius: '4px', border: '1px solid rgba(56, 189, 248, 0.15)' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#cbd5e1' }}>
                      <span>Offset X (Lateral):</span>
                      <span style={{ fontWeight: 700, color: '#38bdf8' }}>{faucetOffsetX > 0 ? `+${faucetOffsetX}` : faucetOffsetX} mm</span>
                    </div>
                    <input
                      type="range"
                      min={-150}
                      max={150}
                      step={5}
                      value={faucetOffsetX}
                      onChange={(e) => updateInternalBox(selectedBox.id, { faucetOffsetX: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#38bdf8' }}
                      title="Deslocamento fino lateral da torneira e do furo CNC"
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#cbd5e1' }}>
                      <span>Offset Z (Profund.):</span>
                      <span style={{ fontWeight: 700, color: '#38bdf8' }}>{faucetOffsetZ > 0 ? `+${faucetOffsetZ}` : faucetOffsetZ} mm</span>
                    </div>
                    <input
                      type="range"
                      min={-150}
                      max={150}
                      step={5}
                      value={faucetOffsetZ}
                      onChange={(e) => updateInternalBox(selectedBox.id, { faucetOffsetZ: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#38bdf8' }}
                      title="Deslocamento fino longitudinal da torneira e do furo CNC"
                    />
                  </div>
                </div>

                {(faucetOffsetX !== 0 || faucetOffsetZ !== 0) && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-2px' }}>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => updateInternalBox(selectedBox.id, { faucetOffsetX: 0, faucetOffsetZ: 0 })}
                      style={{ fontSize: '8.5px', color: '#94a3b8', padding: '1px 6px' }}
                      title="Restaurar posição padrão da torneira junto à cuba"
                    >
                      ↺ Centralizar / Resetar Offset Torneira
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 6. TÁBUA DE CORTE ENCAIXÁVEL NA CUBA (MADEIRA NOBRE TECA) */}
          <div
            style={{
              background: hasCuttingBoard ? 'rgba(180, 83, 9, 0.14)' : 'rgba(15, 23, 42, 0.45)',
              padding: '8px 10px',
              borderRadius: '6px',
              border: hasCuttingBoard ? '1px solid rgba(245, 158, 11, 0.45)' : '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '10.5px', color: '#e2e8f0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', margin: 0, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={hasCuttingBoard}
                  onChange={(e) => updateInternalBox(selectedBox.id, { hasCuttingBoard: e.target.checked })}
                  style={{ accentColor: '#f59e0b', width: '15px', height: '15px', cursor: 'pointer' }}
                />
                <span>🪵 Tábua de Corte Embutida + Cesto Coador Inox</span>
              </label>
              <span
                style={{
                  fontSize: '9px',
                  color: hasCuttingBoard ? '#fbbf24' : '#94a3b8',
                  fontWeight: 700,
                  background: hasCuttingBoard ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}
              >
                {hasCuttingBoard ? `Rente ao Tampo • ${isRound ? 'Redonda' : 'c/ Cesto Inox'}` : 'Sem Tábua'}
              </span>
            </div>

            {hasCuttingBoard && (
              <div
                style={{
                  fontSize: '9.5px',
                  lineHeight: 1.45,
                  color: '#cbd5e1',
                  background: 'rgba(0, 0, 0, 0.25)',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  border: '1px solid rgba(245, 158, 11, 0.2)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', fontWeight: 700, color: '#fbbf24' }}>
                  <span>
                    ✓ Formato da Pia: {isRound ? `Ø${Math.max(80, rawW - 2 * flangeMm - 4)} mm (Embutida)` : `${Math.max(80, rawW - 2 * flangeMm - 4)} × ${Math.max(80, rawL - 2 * flangeMm - 4)} mm`}
                  </span>
                  <span>Espessura: 18 mm</span>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '9px' }}>
                  • <strong>Instalação embutida dentro da cuba:</strong> A tábua assenta sobre o batente interno da cuba e sua face superior fica 100% rente (flush) com a madeira do tampo da bancada.
                  <br />
                  • <strong>Cesto coador em aço inox incluso:</strong> Para cubas retangulares, inclui recorte oval na tábua com cesto escorredor em inox (ref. Tramontina 32,5 × 17,5 × 6,87 cm) para lavar e escorrer alimentos diretamente sobre a cuba.
                  <br />
                  • <strong>Dimensões adaptadas com folga:</strong> Perímetro ligeiramente menor que o vão interno (-2 mm por lado) para encaixe e retirada suave sem emperrar.
                  <br />
                  • <strong>Puxador náutico e canaleta:</strong> Furo passante usinado Ø24 mm para saque rápido com um dedo e canaleta coletora de sucos/líquidos.
                  <br />
                  • <strong>Madeira maciça nobre:</strong> Teca tratada com óleo mineral atóxico puro e cera de abelha alimentícia.
                </div>
              </div>
            )}
          </div>

          {/* 7. POSICIONAMENTO E ALINHAMENTO NA BANCADA */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.45)',
              padding: '8px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8' }}>
                📐 Posição na Bancada:
              </span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {[0, 90, 180, 270].map(deg => (
                  <button
                    key={deg}
                    type="button"
                    className={`btn-compact ${rotation === deg ? 'active' : ''}`}
                    onClick={() => updateInternalBox(selectedBox.id, { sinkRotation: deg as 0 | 90 | 180 | 270 })}
                    style={{ fontSize: '9px', padding: '2px 5px' }}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            {/* Alinhamentos */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <div>
                <label style={{ fontSize: '9px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                  Alinhamento Lateral (X):
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px' }}>
                  {(['left', 'center', 'right'] as const).map(a => (
                    <button
                      key={a}
                      type="button"
                      className={`btn-compact ${alignX === a ? 'active' : ''}`}
                      onClick={() => updateInternalBox(selectedBox.id, { sinkAlignX: a })}
                      style={{ fontSize: '9px', padding: '3px 2px', textAlign: 'center' }}
                    >
                      {a === 'left' ? 'Esq.' : a === 'center' ? 'Centro' : 'Dir.'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '9px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                  Alinhamento Frente/Trás (Z):
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3px' }}>
                  {(['back', 'center', 'front'] as const).map(a => (
                    <button
                      key={a}
                      type="button"
                      className={`btn-compact ${alignZ === a ? 'active' : ''}`}
                      onClick={() => updateInternalBox(selectedBox.id, { sinkAlignZ: a })}
                      style={{ fontSize: '9px', padding: '3px 2px', textAlign: 'center' }}
                    >
                      {a === 'back' ? 'Trás' : a === 'center' ? 'Centro' : 'Frente'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sliders de Offset fino */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '2px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#cbd5e1' }}>
                  <span>Offset X:</span>
                  <span style={{ fontWeight: 700, color: '#38bdf8' }}>{offsetX} mm</span>
                </div>
                <input
                  type="range"
                  min={-150}
                  max={150}
                  step={5}
                  value={offsetX}
                  onChange={(e) => updateInternalBox(selectedBox.id, { sinkOffsetX: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#38bdf8' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#cbd5e1' }}>
                  <span>Offset Z:</span>
                  <span style={{ fontWeight: 700, color: '#38bdf8' }}>{offsetZ} mm</span>
                </div>
                <input
                  type="range"
                  min={-150}
                  max={150}
                  step={5}
                  value={offsetZ}
                  onChange={(e) => updateInternalBox(selectedBox.id, { sinkOffsetZ: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#38bdf8' }}
                />
              </div>
            </div>
          </div>

          {/* 7. DESENHO TÉCNICO & GABARITO DE RECORTE DO TAMPO CNC */}
          <div
            style={{
              background: fitsAll ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.1)',
              border: fitsAll ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '6px',
              padding: '8px 10px',
              fontSize: '10px',
              color: '#cbd5e1'
            }}
          >
            <div style={{ fontWeight: 800, color: fitsAll ? '#34d399' : '#f87171', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span>{fitsAll ? '✅' : '⚠️'}</span>
              <span>
                {fitsAll
                  ? 'Compatível com o Tampo da Bancada'
                  : 'Dimensões da cuba excedem o tamanho do módulo'}
              </span>
            </div>

            <div style={{ fontSize: '9.5px', lineHeight: 1.4, color: '#94a3b8' }}>
              • <strong>Gabarito de corte CNC no tampo:</strong>{' '}
              <span style={{ color: '#38bdf8', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                {isRound ? `Ø${cutoutW} mm (Círculo Passante)` : `${cutoutW} mm × ${cutoutL} mm (R15)`}
              </span>
              <br />
              • <strong>Folga perimetral da bancada:</strong>{' '}
              Largura: {clearanceW >= 0 ? `+${clearanceW} mm` : `${clearanceW} mm`} • Comprimento: {clearanceL >= 0 ? `+${clearanceL} mm` : `${clearanceL} mm`}
              <br />
              • <strong>Profundidade interna livre:</strong> +{clearanceH} mm até o assoalho do móvel
            </div>
          </div>
        </>
      )}
    </div>
  );
};
