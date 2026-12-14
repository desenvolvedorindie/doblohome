import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { SlideDirection, PanelOrientation } from '../../types';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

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
    setLevel2SubLevels,
    level3,
    setLevel3Panels,
    setLevel3Direction,
    setLevel3Orientation,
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

  const panelW = activePanelPreset.powerWatts;
  const panelCmW = Math.round(activePanelPreset.width * 100);
  const level3Directions: Array<{ id: 'fixed' | 'longitudinal' | 'front_only' | 'rear_only' | 'lateral'; icon: string; label: string }> = [
    { id: 'fixed', icon: '🔒', label: 'Fixo no Topo' },
    { id: 'longitudinal', icon: '🔄', label: 'Frente / Trás' },
    { id: 'front_only', icon: '⬆️', label: 'Só pra Frente' },
    { id: 'rear_only', icon: '⬇️', label: 'Apenas Trás' },
    { id: 'lateral', icon: '↔️', label: 'Lateral Duplo' },
  ];

  return (
      <CollapsiblePanel
        id="sidebar-solar"
        title={<span>⚡ SISTEMA SOLAR {activePanelPreset.hasAluminumFrame ? 'C/ MOLDURA' : 'FLEXÍVEL'} ({panelW}W)</span>}
        actions={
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
        }
      >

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
              {stackLevels === 1 ? '1 Nível' : stackLevels === 3 ? '3 Níveis (teste)' : '2 Níveis'}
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
            <button
              className={`cfg-btn ${stackLevels === 3 ? 'active' : ''}`}
              onClick={() => setStackLevels(3)}
              title="3 níveis de placas solares (modo de teste, funciona com ou sem baú e caixa d'água)"
            >
              <span>3 Níveis (Teste)</span>
              <small>Modo de teste</small>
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
        {stackLevels >= 2 && (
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

            {/* Opção de 2 Sub-Níveis Escalonados para o Nível 2 */}
            {level2.panels >= 2 && level2.direction !== 'fixed' && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '9px 10px',
                  background: 'rgba(56, 189, 248, 0.08)',
                  borderRadius: '6px',
                  border: '1px solid rgba(56, 189, 248, 0.28)'
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    fontSize: '11.5px',
                    color: 'var(--primary)',
                    fontWeight: 600,
                    userSelect: 'none'
                  }}
                >
                  <input
                    type="checkbox"
                    id="chk-level2-sublevels"
                    checked={Boolean(level2.subLevels)}
                    onChange={(e) => setLevel2SubLevels(e.target.checked)}
                    style={{
                      width: '15px',
                      height: '15px',
                      accentColor: '#38bdf8',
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
                  {level2.subLevels
                    ? '✅ Gavetas escalonadas em 2 alturas: ficam 100% recolhidas dentro do perímetro do rack sem estourar as laterais/pontas.'
                    : '⚠️ No mesmo nível: as duas gavetas dividem o mesmo plano, podendo projetar para fora da largura do rack.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TERCEIRO NO PAINEL: NÍVEL 3 (TOPO / MODO DE TESTE) */}
        {stackLevels === 3 && (
          <div
            className="level-config-card"
            id="card-level-3"
            style={{
              border: '1px solid rgba(251, 191, 36, 0.45)',
              borderRadius: '8px',
              padding: '11px',
              marginBottom: '12px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <strong style={{ color: '#fbbf24', fontSize: '12px', letterSpacing: '0.5px' }}>
                🔺🔺 NÍVEL 3 (TOPO / TESTE)
              </strong>
              <span className="tag" id="tag-level3-summary" style={{ borderColor: '#fbbf24', color: '#fbbf24' }}>
                {level3.panels} Placa{level3.panels > 1 ? 's' : ''} • {level3.panels * panelW}W
              </span>
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
              Quantidade de Placas:
            </div>
            <div className="config-btn-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '8px' }}>
              {[1, 2, 3, 4].map(p => (
                <button
                  key={p}
                  className={`cfg-btn ${level3.panels === p ? 'active' : ''}`}
                  onClick={() => setLevel3Panels(p)}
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
              {level3Directions.map(d => (
                <button
                  key={d.id}
                  className={`cfg-btn ${level3.direction === d.id ? 'active' : ''}`}
                  onClick={() => setLevel3Direction(d.id)}
                  style={{ flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center', gap: '8px', padding: '7px 16px 7px 10px', textAlign: 'left' }}
                >
                  <span style={{ fontSize: '13px' }}>{d.icon}</span>
                  <span style={{ fontWeight: 700, fontSize: '11.5px' }}>{d.label}</span>
                </button>
              ))}
            </div>

            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
              Direção / Orientação das Placas:
            </div>
            <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <button
                className={`cfg-btn ${level3.orientation === 'longitudinal' ? 'active' : ''}`}
                onClick={() => setLevel3Orientation('longitudinal')}
              >
                <span>⬆️ Longitudinal</span>
                <small>No comprimento</small>
              </button>
              <button
                className={`cfg-btn ${level3.orientation === 'transverse' ? 'active' : ''}`}
                onClick={() => setLevel3Orientation('transverse')}
              >
                <span>➡️ Transversal</span>
                <small>Na largura</small>
              </button>
            </div>
          </div>
        )}
      </CollapsiblePanel>

  );
};
