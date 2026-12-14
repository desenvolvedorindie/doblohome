import React, { useState, useMemo } from 'react';
import { useSolar } from '../../context/SolarContext';
import { METALON_COLOR_PRESETS, getMetalonGauge } from '../../types';
import { calculateWeldedJoints } from '../../utils/weldedJointsUtils';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

export const SidebarStructureSection: React.FC = () => {
  const {
    structureMaterial,
    setStructureMaterial,
    steelProfileUnit,
    setSteelProfileUnit,
    aluminumColor,
    setAluminumColor,
    metalonColor,
    setMetalonColor,
    metalonWallThickness,
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    setSlideRailType,
    rackJointType,
    setRackJointType,
    showWeldBeads,
    toggleWeldBeads,
    sceneManager,
    setMetalonWallThickness,
    setMetalonThickness40,
    setMetalonThickness30,
  } = useSolar();

  const [showCustomThicknessSizes, setShowCustomThicknessSizes] = useState<boolean>(false);

  const jointsReport = useMemo(() => {
    return calculateWeldedJoints(sceneManager, 35.0, rackJointType);
  }, [sceneManager, rackJointType, structureMaterial, slideRailType]);

  return (
      <CollapsiblePanel
        id="sidebar-structure"
        title={<span>⚙️ MATERIAL DA ESTRUTURA</span>}
        actions={
          <span
            id="structure-weight-badge"
            style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}
          >
            {structureMaterial === 'aluminum_tube' ? '12.0 kg (Metalon Alumínio)' : structureMaterial === 'aluminum' ? '18.5 kg (Alumínio T-Slot)' : '42.0 kg (Ferro)'}
          </span>
        }
      >
        <div className="material-toggle-container">
          <button
            className={`mat-toggle-btn ${structureMaterial === 'aluminum_tube' ? 'active' : ''}`}
            id="btn-mat-aluminum-tube"
            onClick={() => setStructureMaterial('aluminum_tube')}
          >
            <span>🔲 Alumínio Tubular Retangular {steelProfileUnit === 'inch' ? '(1 ¼" / 1 ½" / 1 ½"×3")' : '(30×30 / 40×40 / 40×80 mm)'}</span>
            <small>Ultraleve (~12.0 kg / -30kg vs Aço), perfil tubular oco {metalonThickness40.toFixed(1)}mm / {metalonThickness30.toFixed(1)}mm</small>
          </button>

          <button
            className={`mat-toggle-btn ${structureMaterial === 'aluminum' ? 'active' : ''}`}
            id="btn-mat-aluminum"
            onClick={() => setStructureMaterial('aluminum')}
          >
            <span>🔘 Alumínio Extrusão (T-Slot 40x40)</span>
            <small>Leve (~18.5 kg), 100% anti-corrosão, ranhuras T e porcas T-Nut modulares</small>
          </button>

          {/* Seletor de Acabamento / Cor e Unidade do Alumínio (Aplica a T-Slot e Metalon Alumínio) */}
          {(structureMaterial === 'aluminum' || structureMaterial === 'aluminum_tube') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '2px 4px 4px 4px' }}>
              <div id="aluminum-color-subbar" style={{ display: 'flex', gap: '6px' }}>
                <button
                  className={`btn-compact ${aluminumColor === 'silver' ? 'active' : ''}`}
                  id="btn-color-silver"
                  onClick={() => setAluminumColor('silver')}
                  style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                >
                  ⚪ Alumínio Natural (Prata)
                </button>
                <button
                  className={`btn-compact ${aluminumColor === 'black' ? 'active' : ''}`}
                  id="btn-color-black"
                  onClick={() => setAluminumColor('black')}
                  style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                >
                  ⚫ Anodizado Preto
                </button>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '3px', fontWeight: 600 }}>
                  Unidade de Medida dos Perfis de Alumínio:
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${steelProfileUnit === 'mm' ? 'active' : ''}`}
                    id="btn-alu-unit-mm"
                    onClick={() => setSteelProfileUnit('mm')}
                    style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                  >
                    📏 Milímetros (mm)
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${steelProfileUnit === 'inch' ? 'active' : ''}`}
                    id="btn-alu-unit-inch"
                    onClick={() => setSteelProfileUnit('inch')}
                    style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                  >
                    📐 Polegadas (")
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            className={`mat-toggle-btn ${structureMaterial === 'steel' ? 'active' : ''}`}
            id="btn-mat-steel"
            onClick={() => setStructureMaterial('steel')}
          >
            <span>⚙️ Ferro Soldado {steelProfileUnit === 'inch' ? '(Metalon 1 ¼" / 1 ½")' : '(Metalon 30x30 / 40x40 mm)'}</span>
            <small>Mais pesado (~42.0 kg / +30kg no teto vs Alumínio Tubular), solda fixa</small>
          </button>

          {/* Seletor de Unidade e Cor do Perfil de Ferro (Metalon) */}
          {structureMaterial === 'steel' && (
            <div id="steel-unit-subbar" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '6px 4px 4px 4px' }}>
              <div>
                <div style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '3px', fontWeight: 600 }}>
                  Unidade de Medida dos Perfis:
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${steelProfileUnit === 'mm' ? 'active' : ''}`}
                    id="btn-steel-unit-mm"
                    onClick={() => setSteelProfileUnit('mm')}
                    style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                  >
                    📏 Milímetros (mm)
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${steelProfileUnit === 'inch' ? 'active' : ''}`}
                    id="btn-steel-unit-inch"
                    onClick={() => setSteelProfileUnit('inch')}
                    style={{ flex: 1, fontSize: '11px', padding: '5px 8px', borderRadius: '4px' }}
                  >
                    📐 Polegadas (")
                  </button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>
                  🎨 Cor / Pintura do Metalon:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                  {METALON_COLOR_PRESETS.map((preset) => {
                    const isSelected = (metalonColor || '#333b47').toLowerCase() === preset.color.toLowerCase();
                    return (
                      <button
                        key={preset.color}
                        type="button"
                        className={`btn-compact ${isSelected ? 'active' : ''}`}
                        onClick={() => setMetalonColor(preset.color)}
                        style={{
                          fontSize: '10px',
                          padding: '6px 2px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                        title={preset.name}
                      >
                        <span
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: preset.color,
                            border: '1.5px solid rgba(255, 255, 255, 0.4)',
                            display: 'inline-block'
                          }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Seletor de Espessura de Parede do Tubo Metalon (Alumínio ou Ferro) */}
          {(structureMaterial === 'aluminum_tube' || structureMaterial === 'steel') && (
            <div
              id="metalon-thickness-subbar"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '8px 6px',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                marginTop: '4px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 700 }}>
                  📐 Espessura da Parede do Tubo:
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    color: '#38bdf8',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    background: 'rgba(56, 189, 248, 0.1)',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    border: '1px solid rgba(56, 189, 248, 0.3)'
                  }}
                >
                  {metalonWallThickness.toFixed(1)} mm {structureMaterial === 'steel' ? `(${getMetalonGauge(metalonWallThickness)})` : ''}
                </span>
              </div>

              {/* Botões Rápidos de Bitola Comercial */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                {[1.2, 1.5, 2.0, 3.0].map((t) => {
                  const isAct = Math.abs(metalonWallThickness - t) < 0.05 && (!showCustomThicknessSizes || Math.abs(metalonThickness40 - t) < 0.05);
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`btn-compact ${isAct ? 'active' : ''}`}
                      onClick={() => setMetalonWallThickness(t)}
                      style={{
                        fontSize: '10px',
                        padding: '4px 2px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '1px'
                      }}
                      title={`${t.toFixed(1)} mm (${getMetalonGauge(t)})`}
                    >
                      <span style={{ fontWeight: 800 }}>{t.toFixed(1)} mm</span>
                      <small style={{ fontSize: '8px', opacity: 0.8 }}>
                        {t === 1.2 ? '#18 Leve' : t === 1.5 ? '#16 Padrão' : t === 2.0 ? '#14 Reforço' : '#1/8" Pesado'}
                      </small>
                    </button>
                  );
                })}
              </div>

              {/* Slider de Ajuste Contínuo + Campo Numérico */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="range"
                  min="0.8"
                  max="4.0"
                  step="0.1"
                  value={metalonWallThickness}
                  onChange={(e) => setMetalonWallThickness(parseFloat(e.target.value))}
                  style={{ flex: 1, accentColor: 'var(--primary)', cursor: 'pointer' }}
                  title="Ajuste fino da espessura da parede do tubo"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <input
                    type="number"
                    min="0.5"
                    max="6.0"
                    step="0.1"
                    value={metalonWallThickness}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val) && val >= 0.5 && val <= 6.0) {
                        setMetalonWallThickness(val);
                      }
                    }}
                    style={{
                      width: '46px',
                      background: 'rgba(15, 23, 42, 0.85)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      borderRadius: '4px',
                      padding: '3px 4px',
                      color: '#f8fafc',
                      fontSize: '11px',
                      fontWeight: 700,
                      textAlign: 'center'
                    }}
                  />
                  <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>mm</span>
                </div>
              </div>

              {/* Botão de Expansão para Configurar 40x40 e 30x30 separadamente */}
              <button
                type="button"
                className="btn-compact"
                onClick={() => setShowCustomThicknessSizes(!showCustomThicknessSizes)}
                style={{
                  fontSize: '9.5px',
                  padding: '3px 6px',
                  background: showCustomThicknessSizes ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  border: '1px dashed rgba(56, 189, 248, 0.35)',
                  borderRadius: '4px',
                  color: '#94a3b8',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span>⚙️ Ajustar 40x40 e 30x30 separadamente</span>
                <span>{showCustomThicknessSizes ? '▲ Fechar' : '▼ Expandir'}</span>
              </button>

              {showCustomThicknessSizes && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    padding: '6px 8px',
                    background: 'rgba(2, 6, 23, 0.5)',
                    borderRadius: '4px',
                    borderLeft: '2px solid var(--primary)'
                  }}
                >
                  {/* Espessura 40x40 (Rack Base e Subchassi) */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', marginBottom: '2px' }}>
                      <span style={{ color: '#cbd5e1' }}>Base & Torres (40x40):</span>
                      <strong style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                        {metalonThickness40.toFixed(1)} mm
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="range"
                        min="0.8"
                        max="4.0"
                        step="0.1"
                        value={metalonThickness40}
                        onChange={(e) => setMetalonThickness40(parseFloat(e.target.value))}
                        style={{ flex: 1, accentColor: 'var(--primary)', height: '4px' }}
                      />
                      <input
                        type="number"
                        min="0.5"
                        max="6.0"
                        step="0.1"
                        value={metalonThickness40}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val) && val >= 0.5 && val <= 6.0) setMetalonThickness40(val);
                        }}
                        style={{
                          width: '40px',
                          background: 'rgba(15, 23, 42, 0.85)',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          borderRadius: '3px',
                          padding: '1px 3px',
                          color: '#fff',
                          fontSize: '10px',
                          textAlign: 'center'
                        }}
                      />
                    </div>
                  </div>

                  {/* Espessura 30x30 (Bandejas e Pilares) */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', marginBottom: '2px' }}>
                      <span style={{ color: '#cbd5e1' }}>Bandejas & Pilares (30x30):</span>
                      <strong style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                        {metalonThickness30.toFixed(1)} mm
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="range"
                        min="0.8"
                        max="4.0"
                        step="0.1"
                        value={metalonThickness30}
                        onChange={(e) => setMetalonThickness30(parseFloat(e.target.value))}
                        style={{ flex: 1, accentColor: 'var(--primary)', height: '4px' }}
                      />
                      <input
                        type="number"
                        min="0.5"
                        max="6.0"
                        step="0.1"
                        value={metalonThickness30}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val) && val >= 0.5 && val <= 6.0) setMetalonThickness30(val);
                        }}
                        style={{
                          width: '40px',
                          background: 'rgba(15, 23, 42, 0.85)',
                          border: '1px solid rgba(56, 189, 248, 0.3)',
                          borderRadius: '3px',
                          padding: '1px 3px',
                          color: '#fff',
                          fontSize: '10px',
                          textAlign: 'center'
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Seletor de Tipo de Corrediça / Sistema Deslizante */}
        <div style={{ marginTop: '16px' }}>
          <div className="section-label">
            <span>🛤️ TIPO DE CORREDIÇA / GUIA</span>
            <span
              id="slide-rail-weight-badge"
              style={{
                color: slideRailType === 'heavy_duty' ? '#38bdf8' : slideRailType === 'three_bolts' ? '#fbbf24' : '#34d399',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px'
              }}
            >
              {slideRailType === 'heavy_duty' ? '+7.5 kg (Aço 150kg)' : slideRailType === 'three_bolts' ? '+1.2 kg (3 Parafusos Guia)' : '+0.8 kg (Janela Alumínio)'}
            </span>
          </div>

          <div className="material-toggle-container" style={{ marginTop: '6px' }}>
            <button
              type="button"
              className={`mat-toggle-btn ${slideRailType === 'window_profile' ? 'active' : ''}`}
              id="btn-slide-window-profile"
              onClick={() => setSlideRailType('window_profile')}
            >
              <span>🪟 Perfil de Janela (Alumínio + Roldana Nylon Inox)</span>
              <small>Ultraleve (+0.8 kg), imune a poeira, lama e chuva, roletes de nylon com rolamento blindado inox sem travar com areia</small>
            </button>

            <button
              type="button"
              className={`mat-toggle-btn ${slideRailType === 'three_bolts' ? 'active' : ''}`}
              id="btn-slide-three-bolts"
              onClick={() => setSlideRailType('three_bolts')}
            >
              <span>🔩 3 Parafusos Guia (Tubo Retangular c/ Fenda Usinada)</span>
              <small>Ultraleve (+1.5 kg), tubo retangular de alumínio 40×20mm cavado de ponta a ponta para 3 parafusos M8 guia (2 anti-tombamento + 1 de trava)</small>
            </button>

            <button
              type="button"
              className={`mat-toggle-btn ${slideRailType === 'heavy_duty' ? 'active' : ''}`}
              id="btn-slide-heavy-duty"
              onClick={() => setSlideRailType('heavy_duty')}
            >
              <span>🗄️ Corrediça Telescópica Heavy Duty (Aço Zincado)</span>
              <small>Industrial (+7.5 kg), 3 estágios telescópicos, rolamento linear com esferas inox de precisão, trava Lock-In / Lock-Out (150kg)</small>
            </button>
          </div>
        </div>

        {/* Seletor de Tipo de Junção do Rack (Solda vs Cantoneira de Alumínio) */}
        <div style={{ marginTop: '16px' }}>
          <div className="section-label">
            <span>🔗 TIPO DE JUNÇÃO DO RACK & BANDEJAS</span>
            <span
              id="rack-joint-type-badge"
              style={{
                color: rackJointType === 'aluminum_corner_bracket' ? '#38bdf8' : '#f59e0b',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 700
              }}
            >
              {rackJointType === 'aluminum_corner_bracket'
                ? `${jointsReport.cornerBrackets.totalBrackets} Cantoneiras (${jointsReport.cornerBrackets.brackets40x40.total} de 40x40 · ${jointsReport.cornerBrackets.brackets30x30.total} de 30x30)`
                : `${jointsReport.totalJoints} Quinas Soldadas`}
            </span>
          </div>

          <div className="material-toggle-container" style={{ marginTop: '6px' }}>
            <button
              type="button"
              className={`mat-toggle-btn ${rackJointType === 'welded' ? 'active' : ''}`}
              id="btn-joint-welded"
              onClick={() => setRackJointType('welded')}
            >
              <span>👨‍🏭 Solda MIG / TIG (Quinas 45° e Juntas em T)</span>
              <small>Solda contínua nas 4 faces, esquadro magnético, penetração total e faceamento com disco flap ({jointsReport.totalJoints} quinas)</small>
            </button>

            <button
              type="button"
              className={`mat-toggle-btn ${rackJointType === 'aluminum_corner_bracket' ? 'active' : ''}`}
              id="btn-joint-corner-bracket"
              onClick={() => setRackJointType('aluminum_corner_bracket')}
            >
              <span>📐 Cantoneira de Alumínio (Fixação Parafusada / Rebitada)</span>
              <small>Montagem modular sem solda: {jointsReport.cornerBrackets.brackets40x40.total} cantoneiras 40×40 + {jointsReport.cornerBrackets.brackets30x30.total} cantoneiras 30×30 ({jointsReport.cornerBrackets.totalScrews} parafusos inox)</small>
            </button>
          </div>

          {/* Botão para Exibir / Ocultar Cordões de Solda 3D */}
          {rackJointType === 'welded' && (
            <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                id="btn-toggle-weld-beads"
                onClick={toggleWeldBeads}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  background: showWeldBeads ? 'rgba(245, 158, 11, 0.15)' : 'rgba(30, 41, 59, 0.8)',
                  color: showWeldBeads ? '#fbbf24' : '#94a3b8',
                  transition: 'all 0.2s ease'
                }}
                title={showWeldBeads ? "Ocultar cordões de solda 3D" : "Exibir cordões de solda 3D"}
              >
                <span>{showWeldBeads ? '👁️ Cordões de Solda: Visíveis' : '👁️‍🗨️ Cordões de Solda: Ocultos'}</span>
              </button>
            </div>
          )}

          {/* Card Detalhado com Quantitativo Calculado de 30x30 e 40x40 */}
          {rackJointType === 'aluminum_corner_bracket' && (
            <div
              id="corner-brackets-summary-card"
              style={{
                marginTop: '8px',
                padding: '10px',
                background: 'rgba(15, 23, 42, 0.75)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '6px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                  📦 Cálculo Automático de Cantoneiras de Alumínio:
                </span>
                <span style={{ fontSize: '10.5px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  Total: <strong style={{ color: '#fff' }}>{jointsReport.cornerBrackets.totalBrackets} un</strong>
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                <div style={{ background: 'rgba(30, 41, 59, 0.6)', padding: '6px 8px', borderRadius: '4px', borderLeft: '3px solid #38bdf8' }}>
                  <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>Cantoneiras 40×40 mm:</div>
                  <strong style={{ fontSize: '14px', color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                    {jointsReport.cornerBrackets.brackets40x40.total} unidades
                  </strong>
                  <div style={{ fontSize: '9px', color: '#cbd5e1', marginTop: '2px', lineHeight: 1.3 }}>
                    • Rack Base: {jointsReport.cornerBrackets.brackets40x40.rackBaseCorners} quinas + {jointsReport.cornerBrackets.brackets40x40.rackBaseTee} em T
                    {jointsReport.cornerBrackets.brackets40x40.cargoSubchassisCorners > 0 ? <br /> : null}
                    {jointsReport.cornerBrackets.brackets40x40.cargoSubchassisCorners > 0 ? `• Baú: ${jointsReport.cornerBrackets.brackets40x40.cargoSubchassisCorners + jointsReport.cornerBrackets.brackets40x40.cargoSubchassisTee} un` : null}
                  </div>
                </div>

                <div style={{ background: 'rgba(30, 41, 59, 0.6)', padding: '6px 8px', borderRadius: '4px', borderLeft: '3px solid #fbbf24' }}>
                  <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>Cantoneiras 30×30 mm:</div>
                  <strong style={{ fontSize: '14px', color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                    {jointsReport.cornerBrackets.brackets30x30.total} unidades
                  </strong>
                  <div style={{ fontSize: '9px', color: '#cbd5e1', marginTop: '2px', lineHeight: 1.3 }}>
                    {jointsReport.cornerBrackets.brackets30x30.total === 0 ? (
                      <span style={{ color: '#34d399' }}>Placa autoportante (dispensa quadro 30x30)</span>
                    ) : (
                      `• Bandejas: ${jointsReport.cornerBrackets.brackets30x30.solarTraysCorners} quinas + ${jointsReport.cornerBrackets.brackets30x30.solarTraysTee} em T`
                    )}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '9.5px', color: '#94a3b8', background: 'rgba(2, 6, 23, 0.5)', padding: '6px 8px', borderRadius: '4px', lineHeight: 1.4 }}>
                🔩 Fixação: <strong>{jointsReport.cornerBrackets.totalScrews} parafusos</strong> autobrocantes inox M5/M6 (4 por cantoneira).
                <div style={{ color: '#34d399', marginTop: '2px', fontWeight: 600 }}>
                  ⚡ Vantagem: Cortes retos a 90° no metalon (dispensa cortes em esquadria 45°) e sem empenamento térmico de solda.
                </div>
              </div>
            </div>
          )}
        </div>
      </CollapsiblePanel>

  );
};
