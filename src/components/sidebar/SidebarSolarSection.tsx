import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { SlideDirection, PanelOrientation } from '../../types';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';

export const SidebarSolarSection: React.FC = () => {
  const {
    stackLevels,
    setStackLevels,
    level1,
    setLevel1Panels,
    setLevel1Direction,
    setLevel1Orientation,
    setLevel1SubLevels,
    level2,
    setLevel2Panels,
    setLevel2Direction,
    setLevel2Orientation,
    openModal,
    panelPresets,
    activePanelPreset,
    selectPanelPreset,
    panelSpacingMm,
    setPanelSpacing,
    panelFrameGapMm,
    setPanelFrameGap,
    isPanelsVisible,
    togglePanels,
    isCorkVisible,
    toggleCorkVisibility,
  } = useSolar();

  const { rackWidthStats } = useRackWeightAndHeight();

  const panelW = activePanelPreset.powerWatts;
  const panelCmW = Math.round(activePanelPreset.width * 100);
  const panelCmL = Math.round(activePanelPreset.length * 100);
  const totalPanelsCount = level1.panels + (stackLevels === 2 ? level2.panels : 0);
  const totalNominalWatts = totalPanelsCount * panelW;
  const mpptLimitWatts = 720;
  const mpptPeakLimitWatts = 864;
  const isSolarOverLimit = totalNominalWatts > mpptLimitWatts;
  const isSolarOverPeak = totalNominalWatts > mpptPeakLimitWatts;
  const mpptUsageNominalPct = Math.round((totalNominalWatts / mpptLimitWatts) * 100);
  const mpptOverNominalPct = Math.max(0, Math.round(((totalNominalWatts - mpptLimitWatts) / mpptLimitWatts) * 100));
  const mpptRemainingNominalPct = Math.max(0, Math.round(((mpptLimitWatts - totalNominalWatts) / mpptLimitWatts) * 100));
  const mpptRemainingWatts = Math.max(0, mpptLimitWatts - totalNominalWatts);
  const mpptOverPeakPct = Math.max(0, Math.round(((totalNominalWatts - mpptPeakLimitWatts) / mpptPeakLimitWatts) * 100));

  return (
      <div className="panel-section">
        <div className="section-label">
          <span>⚡ SISTEMA SOLAR {activePanelPreset.hasAluminumFrame ? 'C/ MOLDURA' : 'FLEXÍVEL'} ({panelW}W)</span>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className={`btn-compact ${isPanelsVisible ? 'secondary' : 'warning'}`}
              onClick={togglePanels}
              style={{ fontSize: '10px', padding: '3px 8px' }}
              title={isPanelsVisible ? "Ocultar placas solares para inspecionar bandejas" : "Exibir placas solares"}
            >
              {isPanelsVisible ? '☀️ Ocultar' : '☀️ Exibir'}
            </button>
            <button
              className="btn-compact primary"
              onClick={() => openModal('panel-presets')}
              style={{ fontSize: '10px', padding: '3px 8px' }}
              title="Gerenciar presets de placas solares"
            >
              ☀️ Presets
            </button>
          </div>
        </div>

        {/* Seletor Rápido de Presets de Placas */}
        <div style={{ marginBottom: '8px' }}>
          <select
            value={activePanelPreset.id}
            onChange={(e) => selectPanelPreset(e.target.value)}
            className="panel-preset-select"
          >
            {panelPresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.hasAluminumFrame ? '🔲 ' : '🍃 '}
                {p.name} ({p.powerWatts}W • {Math.round(p.width * 1000)}×{Math.round(p.length * 1000)}mm{p.hasAluminumFrame ? ` • Perfil ${p.frameProfileMm || 30}mm` : ''})
              </option>
            ))}
          </select>
        </div>

        {/* Ficha Técnica do Painel Selecionado */}
        <div className="panel-spec-badge">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{activePanelPreset.name}</strong>
            <span style={{ color: '#10b981', fontWeight: 800, fontSize: '11px' }}>
              {activePanelPreset.powerWatts}W / {activePanelPreset.weightKg}kg
            </span>
          </div>
          <div className="panel-spec-grid">
            <span>📐 {panelCmW} cm × {(activePanelPreset.length).toFixed(2)} m ({Math.round(activePanelPreset.thickness * 1000)}mm)</span>
            <span>⚡ Voc: {activePanelPreset.voc}V | Vmp: {activePanelPreset.vmp}V</span>
            <span>🔩 {activePanelPreset.hasAluminumFrame ? `Estrutura Alumínio ${activePanelPreset.frameProfileMm || 30}mm (${activePanelPreset.frameColor === 'black' ? 'Preto' : 'Prata'})` : activePanelPreset.cellType}</span>
            <span>⛓️ Eficiência: {activePanelPreset.efficiencyPercent}%</span>
          </div>
        </div>

        {/* Espaçamento e Juntas de Cortiça Ajustáveis */}
        <div style={{ marginBottom: '12px', padding: '10px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-main)' }}>
              🪵 Juntas &amp; Espaçamentos (Filetes de Cortiça)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${isCorkVisible ? 'secondary' : 'warning'}`}
                onClick={toggleCorkVisibility}
                style={{ fontSize: '9px', padding: '2px 6px' }}
                title={isCorkVisible ? "Ocultar filetes de cortiça da cena 3D" : "Exibir filetes de cortiça na cena 3D"}
              >
                {isCorkVisible ? '👁️ Ocultar' : '👁️ Exibir'}
              </button>
              <span style={{ fontSize: '10px', color: '#fbbf24', fontWeight: 700 }}>
                Anti-vibração 3D
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px', color: 'var(--text-muted)' }}>
                <span>Entre Placas:</span>
                <strong style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>{panelSpacingMm} mm</strong>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={panelSpacingMm}
                onChange={(e) => setPanelSpacing(parseFloat(e.target.value))}
                className="custom-slider"
                title="Espaçamento entre placas adjacentes (com filete de cortiça amortecedora)"
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px', color: 'var(--text-muted)' }}>
                <span>Placa-Estrutura:</span>
                <strong style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>{panelFrameGapMm} mm</strong>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={panelFrameGapMm}
                onChange={(e) => setPanelFrameGap(parseFloat(e.target.value))}
                className="custom-slider"
                title="Folga perimetral entre as bordas das placas e o perfil da estrutura"
              />
            </div>
          </div>
          <div style={{ fontSize: '9.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Filete de cortiça de {panelSpacingMm}mm entre placas e {panelFrameGapMm}mm perimetral contra atrito e dilatação térmica.
          </div>
        </div>

        {/* Configuração 1: Quantidade de Níveis (Stack) */}
        <div className="config-group">
          <div className="config-group-header">
            <span>1. NÍVEIS EMPILHADOS (STACK)</span>
            <span className="tag" id="tag-stack-levels">
              {stackLevels === 1 ? '1 Nível' : '2 Níveis'}
            </span>
          </div>
          <div className="config-btn-grid">
            <button
              className={`cfg-btn ${stackLevels === 1 ? 'active' : ''}`}
              onClick={() => setStackLevels(1)}
            >
              <span>1 Nível (Fixo)</span>
              <small>Apenas Topo</small>
            </button>
            <button
              className={`cfg-btn ${stackLevels === 2 ? 'active' : ''}`}
              onClick={() => setStackLevels(2)}
            >
              <span>2 Níveis (Duplo)</span>
              <small>Topo + Gavetas</small>
            </button>
          </div>
        </div>

        {/* PRIMEIRO NO PAINEL: NÍVEL 1 (EM BAIXO / INFERIOR) */}
        <div
          className="level-config-card"
          id="card-level-1"
          style={{
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '8px',
            padding: '11px',
            marginBottom: '12px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ color: '#10b981', fontSize: '12px', letterSpacing: '0.5px' }}>
              🔻 NÍVEL 1 (EM BAIXO / INFERIOR)
            </strong>
            <span
              className="tag"
              id="tag-level1-summary"
              style={{ borderColor: '#10b981', color: '#10b981' }}
            >
              {level1.panels} Placa{level1.panels > 1 ? 's' : ''} • {level1.panels * panelW}W
            </span>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
            Quantidade de Placas:
          </div>
          <div className="config-btn-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '8px' }}>
            {[1, 2, 3, 4].map(p => (
              <button
                key={p}
                className={`cfg-btn ${level1.panels === p ? 'active' : ''}`}
                onClick={() => setLevel1Panels(p)}
              >
                <span>{p}</span>
                <small>{p * panelW}W</small>
              </button>
            ))}
          </div>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
            Direção de Abertura / Movimento:
          </div>
          <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr', gap: '5px', marginBottom: '8px' }}>
            <button
              className={`cfg-btn ${level1.direction === 'longitudinal' ? 'active' : ''}`}
              onClick={() => setLevel1Direction('longitudinal')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>🔄</span>
                <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Frente / Trás</span>
              </div>
              <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Bipartido simétrico</small>
            </button>
            <button
              className={`cfg-btn ${level1.direction === 'front_only' ? 'active' : ''}`}
              onClick={() => setLevel1Direction('front_only')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>⬆️</span>
                <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Só pra Frente</span>
              </div>
              <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Desliza para dianteira</small>
            </button>
            <button
              className={`cfg-btn ${level1.direction === 'rear_only' ? 'active' : ''}`}
              onClick={() => setLevel1Direction('rear_only')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>⬇️</span>
                <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Apenas Trás</span>
              </div>
              <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Desliza para traseira</small>
            </button>
            <button
              className={`cfg-btn ${level1.direction === 'lateral' ? 'active' : ''}`}
              onClick={() => setLevel1Direction('lateral')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>↔️</span>
                <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Lateral Duplo</span>
              </div>
              <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Asas para os lados</small>
            </button>
            <button
              className={`cfg-btn ${level1.direction === 'fixed' ? 'active' : ''}`}
              onClick={() => setLevel1Direction('fixed')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px' }}>🔒</span>
                <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Fixo</span>
              </div>
              <small style={{ opacity: 0.75, fontSize: '9.5px' }}>No centro do rack</small>
            </button>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
            Direção / Orientação das Placas:
          </div>
          <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button
              className={`cfg-btn ${level1.orientation === 'longitudinal' ? 'active' : ''}`}
              onClick={() => setLevel1Orientation('longitudinal')}
            >
              <span>⬆️ Longitudinal</span>
              <small>No comprimento</small>
            </button>
            <button
              className={`cfg-btn ${level1.orientation === 'transverse' ? 'active' : ''}`}
              onClick={() => setLevel1Orientation('transverse')}
            >
              <span>➡️ Transversal</span>
              <small>Na largura</small>
            </button>
          </div>

          {/* Opção de 2 Sub-Níveis Escalonados para acomodar as corrediças dentro dos limites do rack */}
          {level1.panels >= 2 && level1.direction !== 'fixed' && (
            <div
              style={{
                marginTop: '10px',
                padding: '9px 10px',
                background: 'rgba(16, 185, 129, 0.08)',
                borderRadius: '6px',
                border: '1px solid rgba(16, 185, 129, 0.25)'
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  fontSize: '11.5px',
                  color: '#10b981',
                  fontWeight: 600,
                  userSelect: 'none'
                }}
              >
                <input
                  type="checkbox"
                  id="chk-level1-sublevels"
                  checked={Boolean(level1.subLevels)}
                  onChange={(e) => setLevel1SubLevels(e.target.checked)}
                  style={{
                    width: '15px',
                    height: '15px',
                    accentColor: '#10b981',
                    cursor: 'pointer'
                  }}
                />
                <span>2 Sub-Níveis Escalonados (Sobrepostos)</span>
              </label>
              <div
                style={{
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  marginTop: '4px',
                  lineHeight: '1.35',
                  paddingLeft: '23px'
                }}
              >
                {level1.subLevels
                  ? '✅ Gavetas escalonadas em 2 alturas: corrediças e bandejas ficam 100% recolhidas dentro do perímetro das barras do rack sem estourar as laterais/pontas.'
                  : '⚠️ No mesmo nível: as duas gavetas dividem o mesmo plano, o que pode projetar as corrediças para fora das barras do rack.'}
              </div>
            </div>
          )}
        </div>

        {/* SEGUNDO NO PAINEL: NÍVEL 2 (EM CIMA / SUPERIOR) */}
        {stackLevels === 2 && (
          <div
            className="level-config-card"
            id="card-level-2"
            style={{
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '8px',
              padding: '11px',
              marginBottom: '12px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <strong style={{ color: 'var(--primary)', fontSize: '12px', letterSpacing: '0.5px' }}>
                🔺 NÍVEL 2 (EM CIMA / SUPERIOR)
              </strong>
              <span
                className="tag"
                id="tag-level2-summary"
                style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
              >
                {level2.panels} Placa{level2.panels > 1 ? 's' : ''} • {level2.panels * panelW}W
              </span>
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
              Quantidade de Placas:
            </div>
            <div className="config-btn-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '8px' }}>
              {[1, 2, 3, 4].map(p => (
                <button
                  key={p}
                  className={`cfg-btn ${level2.panels === p ? 'active' : ''}`}
                  onClick={() => setLevel2Panels(p)}
                >
                  <span>{p}</span>
                  <small>{p * panelW}W</small>
                </button>
              ))}
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
              Direção de Abertura / Movimento:
            </div>
            <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr', gap: '5px', marginBottom: '8px' }}>
              <button
                className={`cfg-btn ${level2.direction === 'fixed' ? 'active' : ''}`}
                onClick={() => setLevel2Direction('fixed')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px' }}>🔒</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Fixo no Topo</span>
                </div>
                <small style={{ opacity: 0.75, fontSize: '9.5px' }}>No centro elevado</small>
              </button>
              <button
                className={`cfg-btn ${level2.direction === 'longitudinal' ? 'active' : ''}`}
                onClick={() => setLevel2Direction('longitudinal')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px' }}>🔄</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Frente / Trás</span>
                </div>
                <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Bipartido simétrico</small>
              </button>
              <button
                className={`cfg-btn ${level2.direction === 'front_only' ? 'active' : ''}`}
                onClick={() => setLevel2Direction('front_only')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px' }}>⬆️</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Só pra Frente</span>
                </div>
                <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Desliza para dianteira</small>
              </button>
              <button
                className={`cfg-btn ${level2.direction === 'rear_only' ? 'active' : ''}`}
                onClick={() => setLevel2Direction('rear_only')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px' }}>⬇️</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Apenas Trás</span>
                </div>
                <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Desliza para traseira</small>
              </button>
              <button
                className={`cfg-btn ${level2.direction === 'lateral' ? 'active' : ''}`}
                onClick={() => setLevel2Direction('lateral')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '7px 16px 7px 10px', textAlign: 'left' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px' }}>↔️</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>Lateral Duplo</span>
                </div>
                <small style={{ opacity: 0.75, fontSize: '9.5px' }}>Asas para os lados</small>
              </button>
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
              Direção / Orientação das Placas:
            </div>
            <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <button
                className={`cfg-btn ${level2.orientation === 'longitudinal' ? 'active' : ''}`}
                onClick={() => setLevel2Orientation('longitudinal')}
              >
                <span>⬆️ Longitudinal</span>
                <small>No comprimento</small>
              </button>
              <button
                className={`cfg-btn ${level2.orientation === 'transverse' ? 'active' : ''}`}
                onClick={() => setLevel2Orientation('transverse')}
              >
                <span>➡️ Transversal</span>
                <small>Na largura</small>
              </button>
            </div>
          </div>
        )}

        {/* Limite de Largura do Carro (Doblò) vs Largura das Placas e Bagageiro */}
        <div
          id="sidebar-vehicle-width-check"
          className="vehicle-width-check-card"
          style={{
            borderRadius: '8px',
            padding: '9px 10px',
            fontSize: '11px',
            lineHeight: 1.4,
            background: rackWidthStats.isAboveLimit
              ? 'rgba(239, 68, 68, 0.12)'
              : rackWidthStats.pctOfLimit > 90
                ? 'rgba(245, 158, 11, 0.12)'
                : 'rgba(56, 189, 248, 0.08)',
            border: `1px solid ${
              rackWidthStats.isAboveLimit
                ? 'rgba(239, 68, 68, 0.45)'
                : rackWidthStats.pctOfLimit > 90
                  ? 'rgba(245, 158, 11, 0.4)'
                  : 'rgba(56, 189, 248, 0.25)'
            }`,
            marginBottom: '10px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <span
              style={{
                fontWeight: 700,
                color: rackWidthStats.isAboveLimit
                  ? '#f87171'
                  : rackWidthStats.pctOfLimit > 90
                    ? '#fbbf24'
                    : '#38bdf8'
              }}
            >
              {rackWidthStats.isAboveLimit
                ? `🚨 Limite Largura Excedido (+${rackWidthStats.pctAbove}%)`
                : `📏 Limite de Largura da Doblò (${rackWidthStats.pctOfLimit}%)`}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                fontSize: '11px',
                color: rackWidthStats.isAboveLimit
                  ? '#fca5a5'
                  : rackWidthStats.pctOfLimit > 90
                    ? '#fbbf24'
                    : '#34d399'
              }}
            >
              {(rackWidthStats.effectiveWidthMm / 1000).toFixed(2)}m / 1,72m ({rackWidthStats.pctOfLimit}%)
            </span>
          </div>

          {/* Barrinha de porcentagem da largura máxima do carro */}
          <div
            style={{
              height: '7px',
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '4px',
              overflow: 'hidden',
              margin: '6px 0 5px 0'
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, rackWidthStats.pctOfLimit)}%`,
                background: rackWidthStats.isAboveLimit
                  ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                  : rackWidthStats.pctOfLimit > 90
                    ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                    : 'linear-gradient(90deg, #10b981, #06b6d4)',
                borderRadius: '4px',
                transition: 'width 0.3s ease'
              }}
            />
          </div>

          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {rackWidthStats.isAboveLimit ? (
              <span style={{ color: '#fca5a5' }}>
                O conjunto de placas/bagageiro excede em <strong>+{rackWidthStats.diffCm} cm</strong> a largura máxima da carroceria da Fiat Doblò (1,72m - CONTRAN Res. 349/2010).
              </span>
            ) : (
              <span>
                Largura no teto: <strong>{rackWidthStats.effectiveWidthCm} cm</strong>. Margem livre lateral:{' '}
                <strong style={{ color: '#34d399' }}>{rackWidthStats.marginSideCm} cm de cada lado</strong> até a linha da lataria (CONTRAN máx 1,72m).
              </span>
            )}
          </div>
        </div>

        {/* Resumo de Potência Total Instalada vs Limite do Controlador/Inversor MPPT 60A */}
        <div
          id="sidebar-mppt-power-check"
          className={`mppt-power-check-card ${isSolarOverLimit ? 'over-limit' : 'normal'}`}
          style={{
            borderRadius: '8px',
            padding: '9px 10px',
            fontSize: '11px',
            lineHeight: 1.4
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <span className="mppt-check-title" style={{ fontWeight: 700 }}>
              {isSolarOverLimit
                ? `🚨 Limite MPPT Excedido (+${mpptOverNominalPct}%)`
                : `✅ MPPT: ${mpptRemainingNominalPct}% livre (${mpptUsageNominalPct}% em uso)`}
            </span>
            <span
              className="mppt-check-badge"
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                fontSize: '11px'
              }}
            >
              {totalNominalWatts}W / {mpptLimitWatts}W ({mpptUsageNominalPct}%)
            </span>
          </div>
          {isSolarOverLimit ? (
            <div className="mppt-check-desc" style={{ fontSize: '10.5px' }}>
              As <strong>{totalPanelsCount} placas de {panelW}W</strong> somam <strong>{totalNominalWatts}W</strong>, ficando{' '}
              <strong>+{mpptOverNominalPct}% acima</strong> (<strong>+{totalNominalWatts - mpptLimitWatts}W</strong>) da capacidade nominal do MPPT Kingbo 60A em 12V (720W nom. / 864W pico @ 14.4V).
              {isSolarOverPeak
                ? ` Ultrapassa também em +${mpptOverPeakPct}% (+${totalNominalWatts - mpptPeakLimitWatts}W) o teto absoluto de 864W — haverá corte de corrente (clipping em 60A) ou exigirá 2º MPPT!`
                : ` No teto de absorção (864W @ 14.4V), ainda restam ${Math.max(0, Math.round(((mpptPeakLimitWatts - totalNominalWatts) / mpptPeakLimitWatts) * 100))}% (${mpptPeakLimitWatts - totalNominalWatts}W) de margem.`}
            </div>
          ) : (
            <div className="mppt-check-desc" style={{ fontSize: '10.5px' }}>
              Em uso: <strong>{mpptUsageNominalPct}%</strong> ({totalNominalWatts}W) • Capacidade livre disponível:{' '}
              <strong>{mpptRemainingNominalPct}% ({mpptRemainingWatts}W)</strong> do total nominal de {mpptLimitWatts}W.
            </div>
          )}
        </div>
      </div>

  );
};
