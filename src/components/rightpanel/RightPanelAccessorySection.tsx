import React from 'react';
import { useSolar } from '../../context/SolarContext';

export const RightPanelAccessorySection: React.FC = () => {
  const {
    cargoBox,
    activeCargoBoxPreset,
    setCargoBoxEnabled,
    setCargoBoxVerticalLift,
    setTiltAngle,
    setBoxLidAngle,
    tiltSolarRack,
    closeSolarRack,
    openBoxLid,
    closeBoxLid,
    retractAndTilt,
    openModal,
    expansionProgress,
    retract,
    airConditioner,
    setAirConditioner,
    isLeftSlidingDoorOpen,
    isRightSlidingDoorOpen,
    isSlidingDoorsVisible,
    toggleLeftSlidingDoor,
    toggleRightSlidingDoor,
    toggleSlidingDoorsVisible,
    isLeftFrontDoorOpen,
    isRightFrontDoorOpen,
    toggleLeftFrontDoor,
    toggleRightFrontDoor,
    passengerSeatAngleDeg,
    setPassengerSeatAngleDeg,
  } = useSolar();



  const expansionPct = Math.round(expansionProgress * 100);
  const cargoItems = cargoBox.items || [];
  const totalCargoItemsWeight = cargoItems.reduce((sum, it) => sum + (it.weightKg * (it.quantity || 1)), 0);
  const maxCargoLoadKg = activeCargoBoxPreset?.maxLoadKg ?? 50;
  const isCargoOverloaded = totalCargoItemsWeight > maxCargoLoadKg;

  return (
    <>
          {/* 🧰 CONTROLE DE ACESSO AO BAÚ MOTOBUL & BASCULAMENTO SOLAR */}
          {cargoBox.enabled ? (
            <div
              className="cargo-box-panel"
              style={{
                background: 'rgba(15, 23, 42, 0.75)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                borderRadius: '8px',
                padding: '11px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)'
              }}
            >
              <div className="expansion-widget-header" style={{ marginBottom: '2px' }}>
                <span style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  🧰 BAÚ MOTOBUL & BASCULAMENTO
                </span>
                <span
                  className="status-badge"
                  style={{
                    background: cargoBox.tiltAngle > 0 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(100, 116, 139, 0.25)',
                    color: cargoBox.tiltAngle > 0 ? 'var(--accent-solar)' : 'var(--text-muted)',
                    border: cargoBox.tiltAngle > 0 ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(100, 116, 139, 0.3)',
                    fontSize: '10px'
                  }}
                >
                  {cargoBox.tiltAngle > 0 ? `Basculado ${Math.round(cargoBox.tiltAngle)}°` : 'Travado (0°)'}
                </span>
              </div>

              {/* Carga & Itens Cadastrados no Baú */}
              <div
                style={{
                  padding: '8px 10px',
                  background: isCargoOverloaded ? 'rgba(239, 68, 68, 0.15)' : 'rgba(15, 23, 42, 0.7)',
                  border: `1px solid ${isCargoOverloaded ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.3)'}`,
                  borderRadius: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: isCargoOverloaded ? '#f87171' : '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span>🎒</span>
                    <span>Carga Cadastrada no Baú:</span>
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 900, color: isCargoOverloaded ? '#f87171' : 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
                    {totalCargoItemsWeight.toFixed(1)} kg <small style={{ color: 'var(--text-muted)', fontSize: '9.5px' }}>/ {maxCargoLoadKg} kg</small>
                  </span>
                </div>

                {/* Barra de Carga */}
                <div style={{ width: '100%', height: '6px', background: 'rgba(30, 41, 59, 0.8)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, (totalCargoItemsWeight / (maxCargoLoadKg || 50)) * 100)}%`,
                      background: isCargoOverloaded ? '#ef4444' : totalCargoItemsWeight / (maxCargoLoadKg || 50) > 0.8 ? '#f59e0b' : '#10b981',
                      borderRadius: '3px',
                      transition: 'width 0.3s ease'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    {cargoItems.length} {cargoItems.length === 1 ? 'item cadastrado' : 'itens cadastrados'}
                  </span>
                  <button
                    type="button"
                    className="btn-compact primary"
                    onClick={() => openModal('cargo-items')}
                    style={{ fontSize: '10px', padding: '3px 8px', fontWeight: 700 }}
                  >
                    🎒 Gerenciar Itens &rarr;
                  </button>
                </div>
              </div>

              {/* Aviso de sobretorque: SÓ aparece se o rack estiver de fato basculado COM gavetas abertas */}
              {cargoBox.enabled && cargoBox.tiltAngle > 0 && expansionPct > 0 && (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.18)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    borderRadius: '6px',
                    padding: '8px',
                    fontSize: '11px',
                    color: '#fca5a5',
                    lineHeight: 1.35
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '3px' }}>
                    ⚠️ Risco de Sobretorque nos Pistões!
                  </div>
                  Rack basculado com gavetas abertas ({expansionPct}%). Recolha as gavetas para evitar torção mecânica.
                  <button
                    className="btn-compact"
                    onClick={retract}
                    style={{
                      width: '100%',
                      marginTop: '6px',
                      background: '#ef4444',
                      borderColor: '#f87171',
                      color: '#fff',
                      fontWeight: 700,
                      padding: '6px 8px'
                    }}
                  >
                    🔒 Recolher Gavetas Agora
                  </button>
                </div>
              )}

              {/* 1. Bascular Superestrutura Solar (Pistões a Gás de 0° a 65°) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Bascular Painéis Solares:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#f59e0b', fontWeight: 800 }}>
                    {Math.round(cargoBox.tiltAngle)}° / 65°
                  </span>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min="0"
                  max="65"
                  step="1"
                  value={cargoBox.tiltAngle}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (val > 0 && expansionPct > 0) {
                      retractAndTilt();
                    } else {
                      setTiltAngle(val);
                    }
                  }}
                />
                <div className="slider-actions">
                  <button
                    className={`btn-compact ${cargoBox.tiltAngle === 0 ? 'active' : ''}`}
                    onClick={closeSolarRack}
                  >
                    🔒 Fechar Rack (0°)
                  </button>
                  <button
                    className={`btn-compact ${cargoBox.tiltAngle >= 65 ? 'active accent-amber' : ''}`}
                    onClick={tiltSolarRack}
                  >
                    {expansionPct > 0 ? '⚡ Recolher & Bascular' : '🚀 Bascular (65°)'}
                  </button>
                </div>
              </div>

              {/* 2. Abrir Tampa do Baú Motobul (0° a 38°) */}
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Tampa do Baú Motobul:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 800 }}>
                    {Math.round(cargoBox.lidAngle)}° / 38°
                  </span>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min="0"
                  max="38"
                  step="1"
                  value={cargoBox.lidAngle}
                  onChange={(e) => setBoxLidAngle(parseFloat(e.target.value))}
                />
                <div className="slider-actions">
                  <button
                    className={`btn-compact ${cargoBox.lidAngle === 0 ? 'active' : ''}`}
                    onClick={closeBoxLid}
                  >
                    📦 Fechar Tampa
                  </button>
                  <button
                    className={`btn-compact ${cargoBox.lidAngle >= 35 ? 'active' : ''}`}
                    onClick={openBoxLid}
                  >
                    🔓 Abrir Tampa (38°)
                  </button>
                </div>
              </div>

              {/* 3. Abertura Vertical (exibido apenas quando Torres Telescópicas estiverem ativadas no Painel Esquerdo) */}
              {cargoBox.isTelescopic !== false && (() => {
                const maxLiftMm = Math.max(60, Math.floor(((cargoBox.height || 330) - 100) / 10) * 10);
                const curLiftMm = Math.min(maxLiftMm, cargoBox.verticalLiftMm || 0);
                return (
                  <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '2px' }}>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>↕ Abertura Vertical (Altura Vão):</span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 800 }}>
                        +{curLiftMm} / {maxLiftMm} mm
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8', marginBottom: '4px' }}>
                      <span>Barra 30×30 ({cargoBox.height + 20}mm, engaste mín. 90mm)</span>
                      <span style={{ color: '#4ade80', fontWeight: 700 }}>
                        Vão: {cargoBox.height + curLiftMm + 8} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      className="custom-slider"
                      min="0"
                      max={maxLiftMm}
                      step="10"
                      value={curLiftMm}
                      onChange={(e) => setCargoBoxVerticalLift(parseFloat(e.target.value))}
                    />
                    <div className="slider-actions">
                      <button
                        className={`btn-compact ${curLiftMm === 0 ? 'active' : ''}`}
                        onClick={() => setCargoBoxVerticalLift(0)}
                      >
                        ⬇ Baixar (0 mm)
                      </button>
                      <button
                        className={`btn-compact ${curLiftMm >= maxLiftMm ? 'active' : ''}`}
                        onClick={() => setCargoBoxVerticalLift(maxLiftMm)}
                      >
                        ⬆ Curso Máx. (+{maxLiftMm} mm)
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.4)',
                border: '1px dashed rgba(245, 158, 11, 0.3)',
                borderRadius: '6px',
                padding: '8px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Baú de teto desativado</span>
              <button
                className="btn-compact primary"
                onClick={() => setCargoBoxEnabled(true)}
                style={{ fontSize: '10px', padding: '4px 8px', color: '#f59e0b', borderColor: '#f59e0b' }}
              >
                + Ativar Baú Motobul
              </button>
            </div>
          )}


      <div
        style={{
          marginTop: '10px',
          background:
            (airConditioner.doorOpenAngleDeg || 0) > 0 || (airConditioner.leftDoorOpenAngleDeg || 0) > 0
              ? 'rgba(245, 158, 11, 0.12)'
              : 'rgba(15, 23, 42, 0.75)',
          border: `1px solid ${
            (airConditioner.doorOpenAngleDeg || 0) > 0 || (airConditioner.leftDoorOpenAngleDeg || 0) > 0
              ? 'rgba(245, 158, 11, 0.45)'
              : 'rgba(56, 189, 248, 0.35)'
          }`,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#38bdf8', fontSize: '11px', fontWeight: 800 }}>
            🚪 PORTAS TRASEIRAS (AR COND. &amp; ESTEPE)
          </span>
        </div>

          <div
            style={{
              background: (airConditioner.doorOpenAngleDeg || 0) > 0 ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
              border: `1px solid ${(airConditioner.doorOpenAngleDeg || 0) > 0 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.28)'}`,
              borderRadius: '7px',
              padding: '8px 9px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
              <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
                🚪 Porta Direita Traseira
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                  color: (airConditioner.doorOpenAngleDeg || 0) > 0 ? 'var(--accent-solar)' : 'var(--text-muted)',
                }}
              >
                {Math.round(airConditioner.doorOpenAngleDeg || 0)}°
                {(airConditioner.doorOpenAngleDeg || 0) === 0
                  ? ' (Fechada)'
                  : (airConditioner.doorOpenAngleDeg || 0) === 90
                    ? ' (De Lado)'
                    : ' (Aberta)'}
              </span>
            </div>

            <input
              type="range"
              className="custom-slider"
              min="0"
              max="90"
              step="5"
              value={Math.min(90, airConditioner.doorOpenAngleDeg || 0)}
              onChange={(e) => setAirConditioner({ doorOpenAngleDeg: parseInt(e.target.value, 10) })}
              title="Girar a porta direita traseira até 90°"
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              <button
                type="button"
                className={`btn-compact ${(airConditioner.doorOpenAngleDeg || 0) === 0 ? 'active' : ''}`}
                onClick={() => setAirConditioner({ doorOpenAngleDeg: 0 })}
                style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
              >
                🔒 Fechada (0°)
              </button>
              <button
                type="button"
                className={`btn-compact ${(airConditioner.doorOpenAngleDeg || 0) >= 90 ? 'active accent-amber' : ''}`}
                onClick={() => setAirConditioner({ doorOpenAngleDeg: 90 })}
                style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
                title="Abre a porta direita em 90° deixando o porta-malas livre"
              >
                🚪 De Lado (90°)
              </button>
            </div>
          </div>

        <div
          style={{
            background: (airConditioner.leftDoorOpenAngleDeg || 0) > 0 ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            border: `1px solid ${(airConditioner.leftDoorOpenAngleDeg || 0) > 0 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(148, 163, 184, 0.28)'}`,
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
              🛞 Porta Esquerda (60%) &amp; Estepe
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: (airConditioner.leftDoorOpenAngleDeg || 0) > 0 ? 'var(--accent-solar)' : 'var(--text-muted)',
              }}
            >
              {Math.round(airConditioner.leftDoorOpenAngleDeg || 0)}°
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: 'var(--text-main)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={airConditioner.spareTireEnabled !== false}
                onChange={(e) => setAirConditioner({ spareTireEnabled: e.target.checked })}
                style={{ accentColor: '#38bdf8' }}
              />
              <span>Estepe ({airConditioner.spareTireWeightKg || 18.5} kg)</span>
            </label>
            {airConditioner.spareTireEnabled !== false && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: 'var(--text-main)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(airConditioner.spareTireHasCover)}
                  onChange={(e) => setAirConditioner({ spareTireHasCover: e.target.checked })}
                  style={{ accentColor: '#f59e0b' }}
                />
                <span>Capa Adventure</span>
              </label>
            )}
          </div>

          {airConditioner.leftDoorEnabled !== false && (
            <>
              <input
                type="range"
                className="custom-slider"
                min="0"
                max="90"
                step="5"
                value={Math.min(90, airConditioner.leftDoorOpenAngleDeg || 0)}
                onChange={(e) => setAirConditioner({ leftDoorOpenAngleDeg: parseInt(e.target.value, 10) })}
                title="Girar a porta esquerda traseira até 90° com o estepe"
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <button
                  type="button"
                  className={`btn-compact ${(airConditioner.leftDoorOpenAngleDeg || 0) === 0 ? 'active' : ''}`}
                  onClick={() => setAirConditioner({ leftDoorOpenAngleDeg: 0 })}
                  style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
                >
                  🔒 Fechada (0°)
                </button>
                <button
                  type="button"
                  className={`btn-compact ${(airConditioner.leftDoorOpenAngleDeg || 0) >= 90 ? 'active accent-amber' : ''}`}
                  onClick={() => setAirConditioner({ leftDoorOpenAngleDeg: 90 })}
                  style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
                >
                  🚪 De Lado (90°)
                </button>
              </div>
            </>
          )}

          {(airConditioner.enabled || airConditioner.leftDoorEnabled !== false) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginTop: '2px' }}>
              <button
                type="button"
                className={`btn-compact ${(airConditioner.doorOpenAngleDeg || 0) === 0 && (airConditioner.leftDoorOpenAngleDeg || 0) === 0 ? 'active' : ''}`}
                onClick={() => setAirConditioner({ doorOpenAngleDeg: 0, leftDoorOpenAngleDeg: 0 })}
                style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
              >
                🔒 Fechar Ambas
              </button>
              <button
                type="button"
                className={`btn-compact ${(airConditioner.doorOpenAngleDeg || 0) >= 90 && (airConditioner.leftDoorOpenAngleDeg || 0) >= 90 ? 'active accent-amber' : 'primary'}`}
                onClick={() => setAirConditioner({ doorOpenAngleDeg: 90, leftDoorOpenAngleDeg: 90 })}
                style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
              >
                🔓 Abrir Ambas (90°)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 🚪 CONTROLE DAS PORTAS LATERAIS CORREDIÇAS */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: `1px solid ${(isLeftSlidingDoorOpen || isRightSlidingDoorOpen) && isSlidingDoorsVisible ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.3)'}`,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#38bdf8', fontSize: '11px', fontWeight: 800 }}>
            🚪 PORTAS LATERAIS CORREDIÇAS
          </span>
          <button
            type="button"
            className={`btn-compact ${!isSlidingDoorsVisible ? 'active' : ''}`}
            onClick={toggleSlidingDoorsVisible}
            style={{ fontSize: '9.5px', padding: '3px 7px', fontWeight: 700 }}
            title="Exibir ou ocultar as portas laterais corrediças"
          >
            {isSlidingDoorsVisible ? '👁️ Ocultar' : '👁️ Mostrar'}
          </button>
        </div>

        <div
          style={{
            background: isSlidingDoorsVisible && isLeftSlidingDoorOpen ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            border: `1px solid ${isSlidingDoorsVisible && isLeftSlidingDoorOpen ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.28)'}`,
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
              🚪 Porta Lateral Esquerda (Motorista)
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: !isSlidingDoorsVisible ? 'var(--text-muted)' : isLeftSlidingDoorOpen ? 'var(--accent-solar)' : 'var(--text-muted)',
              }}
            >
              {!isSlidingDoorsVisible ? 'Oculta' : isLeftSlidingDoorOpen ? 'Aberta' : 'Fechada'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            <button
              type="button"
              className={`btn-compact ${isSlidingDoorsVisible && !isLeftSlidingDoorOpen ? 'active' : ''}`}
              onClick={() => { if (isLeftSlidingDoorOpen || !isSlidingDoorsVisible) { if (isLeftSlidingDoorOpen) toggleLeftSlidingDoor(); else toggleSlidingDoorsVisible(); } }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🔒 Fechada
            </button>
            <button
              type="button"
              className={`btn-compact ${isSlidingDoorsVisible && isLeftSlidingDoorOpen ? 'active accent-amber' : ''}`}
              onClick={() => { if (!isLeftSlidingDoorOpen || !isSlidingDoorsVisible) toggleLeftSlidingDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🚪 Aberta
            </button>
          </div>
        </div>

        <div
          style={{
            background: isSlidingDoorsVisible && isRightSlidingDoorOpen ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            border: `1px solid ${isSlidingDoorsVisible && isRightSlidingDoorOpen ? 'rgba(245, 158, 11, 0.45)' : 'rgba(148, 163, 184, 0.28)'}`,
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
              🚪 Porta Lateral Direita (Passageiro)
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: !isSlidingDoorsVisible ? 'var(--text-muted)' : isRightSlidingDoorOpen ? 'var(--accent-solar)' : 'var(--text-muted)',
              }}
            >
              {!isSlidingDoorsVisible ? 'Oculta' : isRightSlidingDoorOpen ? 'Aberta' : 'Fechada'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            <button
              type="button"
              className={`btn-compact ${isSlidingDoorsVisible && !isRightSlidingDoorOpen ? 'active' : ''}`}
              onClick={() => { if (isRightSlidingDoorOpen || !isSlidingDoorsVisible) { if (isRightSlidingDoorOpen) toggleRightSlidingDoor(); else toggleSlidingDoorsVisible(); } }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🔒 Fechada
            </button>
            <button
              type="button"
              className={`btn-compact ${isSlidingDoorsVisible && isRightSlidingDoorOpen ? 'active accent-amber' : ''}`}
              onClick={() => { if (!isRightSlidingDoorOpen || !isSlidingDoorsVisible) toggleRightSlidingDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🚪 Aberta
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
          <button
            type="button"
            className={`btn-compact ${isSlidingDoorsVisible && !isLeftSlidingDoorOpen && !isRightSlidingDoorOpen ? 'active' : ''}`}
            onClick={() => {
              if (!isSlidingDoorsVisible) toggleSlidingDoorsVisible();
              if (isLeftSlidingDoorOpen) toggleLeftSlidingDoor();
              if (isRightSlidingDoorOpen) toggleRightSlidingDoor();
            }}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            🔒 Fechar Ambas
          </button>
          <button
            type="button"
            className={`btn-compact ${isSlidingDoorsVisible && isLeftSlidingDoorOpen && isRightSlidingDoorOpen ? 'active accent-amber' : 'primary'}`}
            onClick={() => {
              if (!isLeftSlidingDoorOpen) toggleLeftSlidingDoor();
              if (!isRightSlidingDoorOpen) toggleRightSlidingDoor();
              if (!isSlidingDoorsVisible) toggleSlidingDoorsVisible();
            }}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            🔓 Abrir Ambas
          </button>
        </div>
      </div>

      {/* 🚘 PORTAS DIANTEIRAS (CABINE) */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: `1px solid ${isLeftFrontDoorOpen || isRightFrontDoorOpen ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.3)'}`,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#38bdf8', fontSize: '11px', fontWeight: 800 }}>
            🚘 PORTAS DIANTEIRAS (CABINE)
          </span>
        </div>

        <div
          style={{
            background: isLeftFrontDoorOpen ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            border: `1px solid ${isLeftFrontDoorOpen ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.28)'}`,
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
              🚪 Porta Dianteira Esquerda (Motorista)
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: isLeftFrontDoorOpen ? 'var(--accent-solar)' : 'var(--text-muted)',
              }}
            >
              {isLeftFrontDoorOpen ? 'Aberta' : 'Fechada'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            <button
              type="button"
              className={`btn-compact ${!isLeftFrontDoorOpen ? 'active' : ''}`}
              onClick={() => { if (isLeftFrontDoorOpen) toggleLeftFrontDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🔒 Fechada
            </button>
            <button
              type="button"
              className={`btn-compact ${isLeftFrontDoorOpen ? 'active accent-amber' : ''}`}
              onClick={() => { if (!isLeftFrontDoorOpen) toggleLeftFrontDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🚪 Aberta
            </button>
          </div>
        </div>

        <div
          style={{
            background: isRightFrontDoorOpen ? 'rgba(245, 158, 11, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            border: `1px solid ${isRightFrontDoorOpen ? 'rgba(245, 158, 11, 0.45)' : 'rgba(148, 163, 184, 0.28)'}`,
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
              🚪 Porta Dianteira Direita (Passageiro)
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: isRightFrontDoorOpen ? 'var(--accent-solar)' : 'var(--text-muted)',
              }}
            >
              {isRightFrontDoorOpen ? 'Aberta' : 'Fechada'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            <button
              type="button"
              className={`btn-compact ${!isRightFrontDoorOpen ? 'active' : ''}`}
              onClick={() => { if (isRightFrontDoorOpen) toggleRightFrontDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🔒 Fechada
            </button>
            <button
              type="button"
              className={`btn-compact ${isRightFrontDoorOpen ? 'active accent-amber' : ''}`}
              onClick={() => { if (!isRightFrontDoorOpen) toggleRightFrontDoor(); }}
              style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
            >
              🚪 Aberta
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
          <button
            type="button"
            className={`btn-compact ${!isLeftFrontDoorOpen && !isRightFrontDoorOpen ? 'active' : ''}`}
            onClick={() => {
              if (isLeftFrontDoorOpen) toggleLeftFrontDoor();
              if (isRightFrontDoorOpen) toggleRightFrontDoor();
            }}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            🔒 Fechar Ambas
          </button>
          <button
            type="button"
            className={`btn-compact ${isLeftFrontDoorOpen && isRightFrontDoorOpen ? 'active accent-amber' : 'primary'}`}
            onClick={() => {
              if (!isLeftFrontDoorOpen) toggleLeftFrontDoor();
              if (!isRightFrontDoorOpen) toggleRightFrontDoor();
            }}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            🔓 Abrir Ambas
          </button>
        </div>
      </div>

      {/* 💺 BANCO DO PASSAGEIRO GIRATÓRIO */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: `1px solid ${passengerSeatAngleDeg > 0 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.3)'}`,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#38bdf8', fontSize: '11px', fontWeight: 800 }}>
            💺 BANCO DO PASSAGEIRO
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 800,
              fontSize: '10.5px',
              color: passengerSeatAngleDeg > 0 ? 'var(--accent-solar)' : 'var(--text-muted)',
            }}
          >
            {Math.round(passengerSeatAngleDeg)}°
            {passengerSeatAngleDeg === 0
              ? ' (Para Frente)'
              : passengerSeatAngleDeg >= 180
                ? ' (Para Trás)'
                : passengerSeatAngleDeg === 90
                  ? ' (De Lado)'
                  : ''}
          </span>
        </div>

        <input
          type="range"
          className="custom-slider"
          min="0"
          max="180"
          step="5"
          value={Math.min(180, passengerSeatAngleDeg)}
          onChange={(e) => setPassengerSeatAngleDeg(parseInt(e.target.value, 10))}
          title="Girar o banco do passageiro (0° = para frente, 180° = para trás)"
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
          <button
            type="button"
            className={`btn-compact ${passengerSeatAngleDeg === 0 ? 'active' : ''}`}
            onClick={() => setPassengerSeatAngleDeg(0)}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            ⬆️ Frente
          </button>
          <button
            type="button"
            className={`btn-compact ${passengerSeatAngleDeg === 90 ? 'active accent-amber' : ''}`}
            onClick={() => setPassengerSeatAngleDeg(90)}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            ↔️ De Lado
          </button>
          <button
            type="button"
            className={`btn-compact ${passengerSeatAngleDeg >= 180 ? 'active accent-amber' : ''}`}
            onClick={() => setPassengerSeatAngleDeg(180)}
            style={{ fontSize: '9.8px', padding: '5px 4px', fontWeight: 700 }}
          >
            ⬇️ Para Trás
          </button>
        </div>
      </div>

      <div className="expansion-widget-divider"></div>
    </>
  );
};
