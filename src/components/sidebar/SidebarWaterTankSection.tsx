import React, { useMemo } from 'react';
import { useSolar } from '../../context/SolarContext';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { SidebarUnderbodyWaterTankBlock } from './SidebarUnderbodyWaterTankBlock';

export const SidebarWaterTankSection: React.FC = () => {
  const {
    waterTank,
    setWaterTankEnabled,
    setWaterTankLength,
    setWaterTankRadius,
    setWaterTankConnectionPosition,
    setWaterTankPipePlacement,
    setWaterTankConnectionSide,
    setWaterTankTeeOffset,
    setWaterTankInletLocation,
    setWaterTankInletPipe,
    setWaterTankLateralTeePosition,
    setWaterTankLateralTeeOffset,
    setWaterTankOutletFaucetSide,
    isWaterTankVisible,
    toggleWaterTankVisibility,
  } = useSolar();

  const baseMaxLengthMm = 2200;
  const pipeRadiusMm = Math.round(waterTank.diameterMm / 2);
  const pipeDiameterMm = waterTank.diameterMm;
  const pipeRadiusDm = pipeRadiusMm / 100;
  const pipeRadiusM = pipeRadiusMm / 1000;
  const pipePlacement = waterTank.pipePlacement || 'inside';
  const isOutsidePlacement = pipePlacement === 'outside';
  const pipeOffsetX = isOutsidePlacement
    ? (1.14 / 2 + 0.008 + pipeRadiusM)
    : (0.70 - pipeRadiusM);
  const bendR = Math.max(0.06, pipeRadiusM * 1.35);
  const frontPipeSpanM = Math.max(0.20, (pipeOffsetX - bendR) * 2);
  const frontCircuitAddonM = frontPipeSpanM + Math.PI * bendR;
  const singlePipeLiters = +(Math.PI * pipeRadiusDm * pipeRadiusDm * (waterTank.lengthMm / 100)).toFixed(1);
  const frontCircuitLiters = +(Math.PI * pipeRadiusDm * pipeRadiusDm * (frontCircuitAddonM * 10)).toFixed(1);
  const totalWaterLiters = +(singlePipeLiters * 2 + frontCircuitLiters).toFixed(1);
  const baseLengthOccupationPct = Math.round((waterTank.lengthMm / baseMaxLengthMm) * 100);

  const teeRunLengthM = Math.min(0.24, pipeRadiusM * 2.2);
  const teeSocketDepthM = Math.max(0.035, pipeRadiusM * 0.35);
  const teeHalfEffectiveM = teeRunLengthM / 2 - teeSocketDepthM;
  const minStubM = 0.04;
  const maxOffsetM = Math.max(0, (pipeOffsetX - bendR) - teeHalfEffectiveM - minStubM);
  const maxOffsetMm = Math.round(maxOffsetM * 1000);

  const currentSide = waterTank.connectionSide || 'center';
  const inletLocation = waterTank.inletLocation || 'transverse';
  const isLateralInlet = inletLocation === 'lateral';
  const activePipe: 'left' | 'transverse' | 'right' = isLateralInlet
    ? (currentSide === 'left' ? 'left' : 'right')
    : 'transverse';
  const lateralTeePos = waterTank.lateralTeePosition || 'middle';
  const lateralTeeOffsetMm = typeof waterTank.lateralTeeOffsetMm === 'number' ? waterTank.lateralTeeOffsetMm : 0;
  const outletFaucetSide = waterTank.outletFaucetSide || 'right';
  const capPositionLabel = waterTank.connectionPosition === 'rear' ? 'CAP Dianteiro' : 'CAP Traseiro';

  const pvcStats = useMemo(() => {
    return extractPvcCutStats(waterTank);
  }, [waterTank]);

  const lateralLengthMm = pvcStats.lateralPipeLengthMm || (waterTank.lengthMm - Math.round(bendR * 1000));
  const maxLateralOffsetMm = Math.max(50, Math.round(lateralLengthMm * 0.35));

  const effectiveOffsetMm = typeof waterTank.teeOffsetMm === 'number' && waterTank.teeOffsetMm !== 0
    ? waterTank.teeOffsetMm
    : (currentSide === 'left' ? -maxOffsetMm : currentSide === 'right' ? maxOffsetMm : 0);

  return (
    <>
      <div className="panel-section">
        <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>💧 CAIXA D'ÁGUA EM U (2× Joelhos 90° · Ø{pipeDiameterMm}mm)</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {waterTank.enabled && (
              <button
                className={`btn-compact ${isWaterTankVisible ? 'secondary' : 'warning'}`}
                onClick={toggleWaterTankVisibility}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                title={isWaterTankVisible ? "Ocultar tubulação de água (inspeção do rack)" : "Exibir tubulação de água"}
              >
                {isWaterTankVisible ? '👁️ Ocultar' : '👁️ Exibir'}
              </button>
            )}
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 800,
                color: waterTank.enabled ? '#38bdf8' : 'var(--text-muted)'
              }}
            >
              {waterTank.enabled ? `${totalWaterLiters.toFixed(1)} L` : 'Desativada'}
            </span>
          </div>
        </div>

        {/* Checkbox principal para incluir/remover a caixa d'água em U */}
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            padding: '9px 10px',
            borderRadius: '8px',
            cursor: 'pointer',
            background: waterTank.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
            border: `1px solid ${waterTank.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
            marginBottom: waterTank.enabled ? '10px' : '0',
            transition: 'all 0.2s ease'
          }}
        >
          <input
            type="checkbox"
            checked={waterTank.enabled}
            onChange={(e) => setWaterTankEnabled(e.target.checked)}
            style={{
              width: '16px',
              height: '16px',
              accentColor: '#0ea5e9',
              cursor: 'pointer',
              flexShrink: 0
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: waterTank.enabled ? '#f8fafc' : '#94a3b8' }}>
              Caixa d'Água em U ({isOutsidePlacement ? 'Por Fora da Estrutura' : '100% Dentro do Ferro'} · Ø{pipeDiameterMm}mm)
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              {isOutsidePlacement
                ? '2 canos laterais + 1 transversal por fora do subchassi • estrutura reduzida ao mínimo ao redor do baú'
                : '2 canos laterais + 1 frontal + 2 joelhos de 90° em volta do baú • 100% embutida no subchassi'}
            </span>
          </div>
        </label>

        {waterTank.enabled && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* 0. Posição dos Canos em relação à Estrutura (Por Dentro vs Por Fora) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Posição na Estrutura:</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                  {isOutsidePlacement ? 'Por Fora (Mínimo no Baú)' : 'Por Dentro (Embutido)'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <button
                  type="button"
                  className={`btn-compact ${!isOutsidePlacement ? 'active' : ''}`}
                  onClick={() => setWaterTankPipePlacement?.('inside')}
                  style={{
                    fontSize: '10.5px',
                    padding: '7px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                  title="Canos embutidos dentro do subchassi (a estrutura se expande para acomodar os canos)"
                >
                  <span>📦</span>
                  <strong>Por Dentro</strong>
                </button>
                <button
                  type="button"
                  className={`btn-compact ${isOutsidePlacement ? 'active' : ''}`}
                  onClick={() => setWaterTankPipePlacement?.('outside')}
                  style={{
                    fontSize: '10.5px',
                    padding: '7px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                  title="Canos por fora do subchassi (a estrutura diminui ao mínimo para ficar em volta do baú)"
                >
                  <span>🔲</span>
                  <strong>Por Fora</strong>
                </button>
              </div>
              {isOutsidePlacement && (
                <div style={{ fontSize: '9.5px', color: '#7dd3fc', marginTop: '4px', lineHeight: 1.35 }}>
                  Estrutura reduzida ao mínimo ao redor do baú; canos fixados pelo lado externo do ferro.
                </div>
              )}
            </div>

            {/* 1. Seleção do Raio Fixo do Cano */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Raio do Cano:</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                  Raio {pipeRadiusMm} mm (Ø{pipeDiameterMm} mm)
                </span>
              </div>

              {/* Botões de Raio Fixo */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '5px' }}>
                {[50, 75, 100, 125, 150].map((rMm) => (
                  <button
                    key={rMm}
                    type="button"
                    className={`btn-compact ${pipeRadiusMm === rMm ? 'active' : ''}`}
                    onClick={() => setWaterTankRadius(rMm)}
                    style={{
                      fontSize: '10px',
                      padding: '6px 2px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                    title={`Raio ${rMm}mm (Diâmetro Ø${rMm * 2}mm)`}
                  >
                    <strong>R{rMm}</strong>
                    <span style={{ fontSize: '8.5px', opacity: 0.8 }}>Ø{rMm * 2}mm</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Controle de Comprimento dos Canos (até o limite de 2200mm da base) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Comprimento dos Canos:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="number"
                    min={400}
                    max={baseMaxLengthMm}
                    step={50}
                    value={waterTank.lengthMm}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) setWaterTankLength(val);
                    }}
                    style={{
                      width: '68px',
                      padding: '2px 5px',
                      fontSize: '11px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      color: '#38bdf8',
                      background: 'rgba(15, 23, 42, 0.85)',
                      border: '1px solid rgba(56, 189, 248, 0.45)',
                      borderRadius: '4px',
                      textAlign: 'right'
                    }}
                  />
                  <span style={{ fontSize: '10.5px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                    / {baseMaxLengthMm} mm
                  </span>
                </div>
              </div>

              <input
                type="range"
                className="custom-slider"
                min="400"
                max={baseMaxLengthMm}
                step="50"
                value={waterTank.lengthMm}
                onChange={(e) => setWaterTankLength(parseFloat(e.target.value))}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#64748b', marginTop: '2px' }}>
                <span>Mín: 400 mm (0.40m)</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>
                  {(waterTank.lengthMm / 1000).toFixed(2)} m ({baseLengthOccupationPct}% da base)
                </span>
                <span>Máx Base: {baseMaxLengthMm} mm (2.20m)</span>
              </div>

              {/* Atalhos rápidos de medida */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginTop: '6px' }}>
                {[1000, 1500, 1800, 2200].map((presetMm) => (
                  <button
                    key={presetMm}
                    type="button"
                    className={`btn-compact ${waterTank.lengthMm === presetMm ? 'active' : ''}`}
                    onClick={() => setWaterTankLength(presetMm)}
                    style={{ fontSize: '10px', padding: '4px 2px' }}
                  >
                    {presetMm === 2200 ? '2200 (Máx)' : `${presetMm}mm`}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Formato do Circuito em U (Onde fica a curva / cano transversal) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Posição do Cano Transversal (Curva do U):</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                  {waterTank.connectionPosition === 'rear' ? 'Traseira (Porta-malas)' : 'Dianteira (Frente)'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <button
                  type="button"
                  className={`btn-compact ${waterTank.connectionPosition !== 'rear' ? 'active' : ''}`}
                  onClick={() => setWaterTankConnectionPosition?.('front')}
                  style={{
                    fontSize: '10.5px',
                    padding: '7px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                  title="Cano transversal posicionado na dianteira do rack"
                >
                  <span>🚗</span>
                  <strong>Cano na Frente</strong>
                </button>
                <button
                  type="button"
                  className={`btn-compact ${waterTank.connectionPosition === 'rear' ? 'active' : ''}`}
                  onClick={() => setWaterTankConnectionPosition?.('rear')}
                  style={{
                    fontSize: '10.5px',
                    padding: '7px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                  title="Cano transversal posicionado na traseira do rack"
                >
                  <span>🚪</span>
                  <strong>Cano Atrás</strong>
                </button>
              </div>
            </div>

            {/* 4. Escolha de qual cano (pedaço) recebe a entrada de água */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>Em qual cano (pedaço) fica a entrada (Cano T)?</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                  {isLateralInlet
                    ? (currentSide === 'left' ? 'Cano da Esquerda' : 'Cano da Direita')
                    : (waterTank.connectionPosition === 'rear' ? 'Cano de Trás' : 'Cano da Frente')}
                </span>
              </div>
              <div style={{ fontSize: '9.5px', color: '#64748b', marginBottom: '6px' }}>
                Selecione em qual dos 3 tubos do circuito em U o Tê 90° e bocal serão instalados:
              </div>

              {/* 3 Botões diretos para os 3 pedaços de cano */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  className={`btn-compact ${activePipe === 'left' ? 'active' : ''}`}
                  onClick={() => setWaterTankInletPipe?.('left')}
                  style={{
                    fontSize: '10px',
                    padding: '8px 3px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '3px'
                  }}
                  title="Instala o Cano T no tubo longitudinal esquerdo (lado do motorista)"
                >
                  <span style={{ fontSize: '14px' }}>🚙</span>
                  <strong>Cano da Esquerda</strong>
                  <span style={{ fontSize: '8px', opacity: 0.8 }}>Motorista</span>
                </button>

                <button
                  type="button"
                  className={`btn-compact ${activePipe === 'transverse' ? 'active' : ''}`}
                  onClick={() => setWaterTankInletPipe?.('transverse')}
                  style={{
                    fontSize: '10px',
                    padding: '8px 3px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '3px'
                  }}
                  title="Instala o Cano T no tubo transversal (frente ou trás)"
                >
                  <span style={{ fontSize: '14px' }}>🔄</span>
                  <strong>{waterTank.connectionPosition === 'rear' ? 'Cano de Trás' : 'Cano da Frente'}</strong>
                  <span style={{ fontSize: '8px', opacity: 0.8 }}>Transversal</span>
                </button>

                <button
                  type="button"
                  className={`btn-compact ${activePipe === 'right' ? 'active' : ''}`}
                  onClick={() => setWaterTankInletPipe?.('right')}
                  style={{
                    fontSize: '10px',
                    padding: '8px 3px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '3px'
                  }}
                  title="Instala o Cano T no tubo longitudinal direito (lado do passageiro / calçada)"
                >
                  <span style={{ fontSize: '14px' }}>🚶</span>
                  <strong>Cano da Direita</strong>
                  <span style={{ fontSize: '8px', opacity: 0.8 }}>Passageiro</span>
                </button>
              </div>
            </div>

            {/* 5A. Ajuste de posição quando a entrada está no CANO DA FRENTE / DE TRÁS */}
            {!isLateralInlet && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                    Posição no {waterTank.connectionPosition === 'rear' ? 'Cano de Trás' : 'Cano da Frente'}:
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                    {currentSide === 'left' ? 'Esquerda' : currentSide === 'right' ? 'Direita' : 'Centro'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${currentSide === 'left' ? 'active' : ''}`}
                    onClick={() => setWaterTankConnectionSide?.('left')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🚗 Esquerda
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${currentSide === 'center' ? 'active' : ''}`}
                    onClick={() => setWaterTankConnectionSide?.('center')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🎯 Centro
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${currentSide === 'right' ? 'active' : ''}`}
                    onClick={() => setWaterTankConnectionSide?.('right')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🚶 Direita
                  </button>
                </div>

                <div style={{ marginTop: '8px', padding: '6px 8px', background: 'rgba(15, 23, 42, 0.45)', borderRadius: '6px', border: '1px solid rgba(100, 116, 139, 0.2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', marginBottom: '4px' }}>
                    <span style={{ color: '#94a3b8' }}>Ajuste fino no cano:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                      {effectiveOffsetMm > 0 ? `+${effectiveOffsetMm} mm (Dir)` : effectiveOffsetMm < 0 ? `${effectiveOffsetMm} mm (Esq)` : '0 mm (Centro)'}
                    </span>
                  </div>

                  <input
                    type="range"
                    className="custom-slider"
                    min={-maxOffsetMm}
                    max={maxOffsetMm}
                    step="10"
                    value={effectiveOffsetMm}
                    onChange={(e) => {
                      const offsetVal = parseInt(e.target.value, 10);
                      setWaterTankTeeOffset?.(offsetVal);
                      if (offsetVal > 30) {
                        setWaterTankConnectionSide?.('right');
                      } else if (offsetVal < -30) {
                        setWaterTankConnectionSide?.('left');
                      } else {
                        setWaterTankConnectionSide?.('center');
                      }
                    }}
                    style={{ width: '100%' }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8.5px', color: '#64748b', marginTop: '2px' }}>
                    <span>Esq (-{maxOffsetMm}mm)</span>
                    <span>0 Centro</span>
                    <span>Dir (+{maxOffsetMm}mm)</span>
                  </div>
                </div>
              </div>
            )}

            {/* 5B. Ajuste de posição quando a entrada está no CANO DA ESQUERDA OU DA DIREITA */}
            {isLateralInlet && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                    Posição no {currentSide === 'left' ? 'Cano da Esquerda' : 'Cano da Direita'}:
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                    {lateralTeePos === 'front' ? 'Dianteira' : lateralTeePos === 'rear' ? 'Traseira' : 'Meio'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${lateralTeePos === 'front' ? 'active' : ''}`}
                    onClick={() => setWaterTankLateralTeePosition?.('front')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🚗 Dianteira
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${lateralTeePos === 'middle' ? 'active' : ''}`}
                    onClick={() => setWaterTankLateralTeePosition?.('middle')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🎯 Meio
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${lateralTeePos === 'rear' ? 'active' : ''}`}
                    onClick={() => setWaterTankLateralTeePosition?.('rear')}
                    style={{ fontSize: '10px', padding: '6px 2px' }}
                  >
                    🚪 Traseira
                  </button>
                </div>

                <div style={{ marginTop: '8px', padding: '6px 8px', background: 'rgba(15, 23, 42, 0.45)', borderRadius: '6px', border: '1px solid rgba(100, 116, 139, 0.2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', marginBottom: '4px' }}>
                    <span style={{ color: '#94a3b8' }}>Ajuste fino no cano:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                      {lateralTeeOffsetMm > 0 ? `+${lateralTeeOffsetMm} mm (Frente)` : lateralTeeOffsetMm < 0 ? `${lateralTeeOffsetMm} mm (Trás)` : '0 mm'}
                    </span>
                  </div>

                  <input
                    type="range"
                    className="custom-slider"
                    min={-maxLateralOffsetMm}
                    max={maxLateralOffsetMm}
                    step="10"
                    value={lateralTeeOffsetMm}
                    onChange={(e) => {
                      const offsetVal = parseInt(e.target.value, 10);
                      setWaterTankLateralTeeOffset?.(offsetVal);
                    }}
                    style={{ width: '100%' }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8.5px', color: '#64748b', marginTop: '2px' }}>
                    <span>Trás (-{maxLateralOffsetMm}mm)</span>
                    <span>0</span>
                    <span>Frente (+{maxLateralOffsetMm}mm)</span>
                  </div>
                </div>
              </div>
            )}

            {/* 6. Torneira de Saída de Água no CAP de Extremidade */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>🚰 Saída de Água (Torneira no CAP):</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                  {outletFaucetSide === 'left'
                    ? `${capPositionLabel} Esq.`
                    : outletFaucetSide === 'right'
                      ? `${capPositionLabel} Dir.`
                      : outletFaucetSide === 'both'
                        ? 'Ambos os CAPs (2×)'
                        : 'Sem torneira'}
                </span>
              </div>
              <div style={{ fontSize: '9.5px', color: '#64748b', marginBottom: '6px' }}>
                Escolha em qual lado instalar a torneira de esfera 1/2&quot; na ponta ({capPositionLabel.toLowerCase()}):
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                {[
                  { id: 'left' as const, icon: '🚙', label: 'Esquerda', sub: 'Motorista' },
                  { id: 'right' as const, icon: '🚶', label: 'Direita', sub: 'Passageiro' },
                  { id: 'both' as const, icon: '↔️', label: 'Ambos', sub: '2× CAPs' },
                  { id: 'none' as const, icon: '🚫', label: 'Sem', sub: 'Fechado' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn-compact ${outletFaucetSide === opt.id ? 'active' : ''}`}
                    onClick={() => setWaterTankOutletFaucetSide?.(opt.id)}
                    style={{
                      fontSize: '9.5px',
                      padding: '6px 2px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                    title={`Torneira de saída d'água: ${opt.label} (${opt.sub})`}
                  >
                    <span style={{ fontSize: '12px' }}>{opt.icon}</span>
                    <strong>{opt.label}</strong>
                    <span style={{ fontSize: '7.5px', opacity: 0.8 }}>{opt.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Especificação do conjunto Tê + CAP + Tampinha */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                padding: '7px 9px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                fontSize: '9.5px'
              }}
            >
              <div style={{ color: '#38bdf8', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>🔧</span> Montagem: Tê 90° + Niple + CAP + Tampinha Hermética
              </div>
              <div style={{ color: '#94a3b8', lineHeight: 1.4 }}>
                {isLateralInlet ? (
                  <>
                    • Entrada instalada no <strong>{currentSide === 'left' ? 'Cano da Esquerda (Motorista)' : 'Cano da Direita (Passageiro)'}</strong> ({lateralTeePos === 'front' ? 'dianteira' : lateralTeePos === 'rear' ? 'traseira' : 'meio'}).<br />
                    • <strong>Segmento dianteiro:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.lateralSegFrontMm ?? '-'} mm</strong> | <strong>Segmento traseiro:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.lateralSegRearMm ?? '-'} mm</strong>.<br />
                    • <strong>Cano lateral oposto:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.lateralPipeLengthMm} mm</strong> (inteiriço) | <strong>Cano transversal:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.transversePieceLengthMm} mm</strong> (inteiriço).<br />
                    • <strong>Niple vertical</strong> de {(pvcStats.verticalNippleLengthMm)}mm + <strong>CAP superior</strong> Ø{pipeDiameterMm}mm com <strong>tampinha hermética</strong> rosqueável.
                  </>
                ) : (
                  <>
                    • Entrada instalada no <strong>{waterTank.connectionPosition === 'rear' ? 'Cano de Trás' : 'Cano da Frente'}</strong> ({currentSide === 'left' ? 'esquerda' : currentSide === 'right' ? 'direita' : 'centro'}).<br />
                    • <strong>Cano transv. esquerdo:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.transverseLeftPieceLengthMm} mm</strong> | <strong>Cano transv. direito:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.transverseRightPieceLengthMm} mm</strong>.<br />
                    • <strong>2× Canos laterais:</strong> <strong style={{ color: '#38bdf8' }}>{pvcStats.lateralPipeLengthMm} mm</strong> (inteiriços).<br />
                    • <strong>Niple vertical</strong> de {(pvcStats.verticalNippleLengthMm)}mm + <strong>CAP superior</strong> Ø{pipeDiameterMm}mm com <strong>tampinha hermética</strong> rosqueável.
                  </>
                )}
              </div>
            </div>

            {/* Card de Cálculo Automático de Capacidade de Água */}
            <div
              style={{
                background: 'rgba(14, 165, 233, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '8px',
                padding: '9px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10.5px', color: '#bae6fd', fontWeight: 700 }}>
                  💧 Capacidade Total de Água (Circuito em U):
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '14px',
                    fontWeight: 800,
                    color: '#38bdf8'
                  }}
                >
                  {totalWaterLiters.toFixed(1)} Litros
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '6px',
                  paddingTop: '6px',
                  borderTop: '1px solid rgba(56, 189, 248, 0.2)',
                  fontSize: '10px'
                }}
              >
                <div style={{ color: '#94a3b8' }}>
                  2× Laterais (Ø{pipeDiameterMm}):{' '}
                  <strong style={{ color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                    {(singlePipeLiters * 2).toFixed(1)} L
                  </strong>
                </div>
                <div style={{ color: '#94a3b8', textAlign: 'right' }}>
                  Peso da água cheio:{' '}
                  <strong style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                    ~{totalWaterLiters.toFixed(1)} kg
                  </strong>
                </div>
                <div style={{ color: '#94a3b8' }}>
                  Frontal + 2 Joelhos 90°:{' '}
                  <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                    +{frontCircuitLiters.toFixed(1)} L
                  </strong>
                </div>
                <div style={{ color: '#94a3b8', textAlign: 'right' }}>
                  Montagem:{' '}
                  <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
                    100% interna ao ferro
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <SidebarUnderbodyWaterTankBlock />
    </>
  );
};
