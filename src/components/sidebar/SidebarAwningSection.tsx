import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';

export const SidebarAwningSection: React.FC = () => {
  const {
    awning,
    setAwning,
    toggleAwningOpen,
    showerTent,
    setShowerTent,
    toggleShowerTentOpen,
  } = useSolar();
  const { rackWidthStats, rackLengthStats } = useRackWeightAndHeight();
  const longarinaLengthMm = rackLengthStats.subchassisLengthMm || 1800;
  const maxShowerOffsetZMm = Math.max(0, Math.floor((longarinaLengthMm - (showerTent.widthMm + 50)) / 2));
  const clampedShowerOffsetZMm = Math.max(-maxShowerOffsetZMm, Math.min(maxShowerOffsetZMm, showerTent.offsetZMm || 0));

  const isRear = awning.type === 'rear' && awning.side === 'rear';
  const autoSpanMm = isRear
    ? (rackWidthStats.rackWidthMm || 1400)
    : 1800;

  return (
    <>
      {/* 10. Toldo Retrátil Overland (Traseiro ou Asa de Morcego 270°) */}
      <CollapsiblePanel
        id="sidebar-awning"
        title={<span>⛺ TOLDO RETRÁTIL OVERLAND</span>}
        actions={
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: awning.enabled ? '#38bdf8' : 'var(--text-muted)'
            }}
          >
            {awning.enabled ? (awning.type === 'batwing_270' ? 'Asa 270°' : 'Dobrável (2 Pivôs)') : 'Desativado'}
          </span>
        }
      >

        {/* Toggle Ativar / Desativar Toldo */}
        <label
          className="checkbox-custom"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            padding: '7px 9px',
            borderRadius: '6px',
            background: awning.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
            border: `1px solid ${awning.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
            marginBottom: awning.enabled ? '10px' : '0',
            transition: 'all 0.2s ease'
          }}
        >
          <input
            type="checkbox"
            checked={awning.enabled}
            onChange={(e) => setAwning({ enabled: e.target.checked })}
            style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: awning.enabled ? '#f8fafc' : '#94a3b8' }}>
              ⛺ Ativar Toldo Retrátil no Rack
            </span>
            <small style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              Case em alumínio fixado na longarina com lona impermeável ripstop
            </small>
          </div>
        </label>

        {awning.enabled && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', marginTop: '4px' }}>
            {/* Seletor de Modelo */}
            <div>
              <div style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 600, marginBottom: '4px' }}>
                Modelo do Toldo Overland:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                <button
                  type="button"
                  className={`btn-compact ${awning.type === 'rear' ? 'active' : ''}`}
                  onClick={() => setAwning({ type: 'rear', side: awning.side || 'rear', lengthMm: awning.side === 'rear' ? 1400 : 1800, extensionMm: awning.extensionMm || (awning.side === 'rear' ? 1400 : 1800) })}
                  style={{
                    fontSize: '11px',
                    padding: '7px 4px',
                    fontWeight: 700
                  }}
                  title="Toldo Dobrável (2 Pivôs): 2 pivôs (1 em cada lado) desdobrando os braços em arco de 90° e esticando a lona"
                >
                  📖 Toldo 2 Pivôs
                </button>
                <button
                  type="button"
                  className={`btn-compact ${awning.type === 'batwing_270' ? 'active accent-amber' : ''}`}
                  onClick={() => setAwning({ type: 'batwing_270', side: awning.side === 'driver' ? 'driver' : 'passenger', lengthMm: 1750, extensionMm: 1700, fabricPattern: 'batwing_sectors' })}
                  style={{
                    fontSize: '11px',
                    padding: '7px 4px',
                    fontWeight: 700
                  }}
                >
                  🦇 Asa Morcego 270°
                </button>
              </div>
            </div>

            {/* Posição de Montagem no Rack */}
            <div style={{ background: 'rgba(15, 23, 42, 0.4)', borderRadius: '6px', padding: '6px 8px', border: '1px solid rgba(148, 163, 184, 0.15)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', marginBottom: '4px' }}>
                <span>Posição / Lado de Fixação:</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>
                  {awning.side === 'rear'
                    ? 'Traseira (Atrás)'
                    : awning.side === 'driver'
                      ? 'Motorista (Esquerda)'
                      : 'Passageiro (Direita)'}
                </span>
              </div>
              {awning.type === 'rear' ? (
                /* 3 Posições para o Toldo Reto: Passageiro, Motorista ou Atrás */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${awning.side === 'passenger' ? 'active' : ''}`}
                    onClick={() => setAwning({ side: 'passenger', lengthMm: 1800, extensionMm: awning.extensionMm || 1800 })}
                    style={{ fontSize: '10px', padding: '6px 2px', fontWeight: 700 }}
                    title="Montagem na longarina direita (Lado Passageiro)"
                  >
                    Passageiro
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${awning.side === 'driver' ? 'active' : ''}`}
                    onClick={() => setAwning({ side: 'driver', lengthMm: 1800, extensionMm: awning.extensionMm || 1800 })}
                    style={{ fontSize: '10px', padding: '6px 2px', fontWeight: 700 }}
                    title="Montagem na longarina esquerda (Lado Motorista)"
                  >
                    Motorista
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${awning.side === 'rear' ? 'active' : ''}`}
                    onClick={() => setAwning({ side: 'rear', lengthMm: Math.min(1600, rackWidthStats.rackWidthMm || 1400), extensionMm: awning.extensionMm || 1400 })}
                    style={{ fontSize: '10px', padding: '6px 2px', fontWeight: 700 }}
                    title="Montagem na travessa traseira (Atrás da Doblò)"
                  >
                    Atrás
                  </button>
                </div>
              ) : (
                /* 2 Lados para Asa de Morcego: Passageiro (Direita) ou Motorista (Esquerda) */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button
                    type="button"
                    className={`btn-compact ${awning.side !== 'driver' ? 'active accent-sky' : ''}`}
                    onClick={() => setAwning({ side: 'passenger' })}
                    style={{
                      fontSize: '10.5px',
                      padding: '7px 4px',
                      fontWeight: 700,
                      boxShadow: awning.side !== 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                    }}
                    title="Montagem na longarina direita (Lado Passageiro / Calçada). Abre cobrindo a lateral direita e a traseira."
                  >
                    👉 Direita (Passageiro)
                  </button>
                  <button
                    type="button"
                    className={`btn-compact ${awning.side === 'driver' ? 'active accent-sky' : ''}`}
                    onClick={() => setAwning({ side: 'driver' })}
                    style={{
                      fontSize: '10.5px',
                      padding: '7px 4px',
                      fontWeight: 700,
                      boxShadow: awning.side === 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                    }}
                    title="Montagem na longarina esquerda (Lado Motorista / Rua). Abre cobrindo a lateral esquerda e a traseira."
                  >
                    👈 Esquerda (Motorista)
                  </button>
                </div>
              )}
            </div>

            {/* Dimensões da Bolsa e Profundidade de Abertura */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              {/* 1. Largura da Bolsa no Rack (Comprimento do Estojo - Fixo no Rack) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '2px' }}>
                  <span style={{ fontWeight: 700, color: '#e2e8f0' }}>📏 Largura da Bolsa no Rack:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                      {autoSpanMm} mm
                    </span>
                    <span style={{ fontSize: '9.5px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                      ✓ Fixa no Rack
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '2px' }}>
                  {isRear
                    ? 'Largura idêntica à largura total do rack traseiro'
                    : 'Comprimento idêntico à longarina lateral do rack'}
                </div>
              </div>

              {/* 2. Profundidade Aberta (Extensão dos Braços Articulados) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '2px' }}>
                  <span style={{ fontWeight: 700, color: '#e2e8f0' }}>⛺ Profundidade (Extensão da Lona):</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 800, color: '#f59e0b', fontFamily: 'var(--font-mono)' }}>
                      {autoSpanMm} mm
                    </span>
                    <span style={{ fontSize: '9.5px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>
                      ✓ Igual à Largura
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '2px' }}>
                  Os 2 braços pivotantes possuem o comprimento exato da bolsa ({autoSpanMm}mm)
                </div>
              </div>
            </div>

            {/* Botão de Ação: Abrir / Recolher */}
            <button
              type="button"
              className={`btn-compact primary ${awning.isOpen ? 'active' : ''}`}
              onClick={toggleAwningOpen}
              style={{
                width: '100%',
                padding: '8px 10px',
                fontWeight: 800,
                fontSize: '11.5px',
                background: awning.isOpen
                  ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(5, 150, 105, 0.4))'
                  : 'linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(37, 99, 235, 0.3))',
                borderColor: awning.isOpen ? '#10b981' : '#38bdf8',
                color: awning.isOpen ? '#34d399' : '#38bdf8',
                boxShadow: awning.isOpen ? '0 0 10px rgba(16, 185, 129, 0.3)' : undefined
              }}
            >
              {awning.isOpen ? '⛺ Recolher Toldo no Estojo' : '⛺ Desdobrar Lona (Abrir Toldo)'}
            </button>

            {/* Slider de Abertura Progressiva do Toldo */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                <span style={{ fontWeight: 700, color: '#e2e8f0' }}>⛺ Abertura do Toldo:</span>
                <span
                  style={{
                    fontWeight: 800,
                    color: (awning.openProgress ?? (awning.isOpen ? 1 : 0)) >= 0.95 ? '#34d399' : '#38bdf8'
                  }}
                >
                  {Math.round((awning.openProgress ?? (awning.isOpen ? 1 : 0)) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={Math.round((awning.openProgress ?? (awning.isOpen ? 1 : 0)) * 100)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAwning({ openProgress: val / 100, isOpen: val > 0 });
                }}
                style={{
                  width: '100%',
                  accentColor: '#38bdf8',
                  cursor: 'pointer',
                  margin: '4px 0'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#94a3b8' }}>
                <span>0% (Recolhido)</span>
                <span style={{ color: (awning.openProgress ?? (awning.isOpen ? 1 : 0)) >= 0.95 ? '#34d399' : '#f59e0b', fontWeight: 600 }}>
                  {(awning.openProgress ?? (awning.isOpen ? 1 : 0)) >= 0.95
                    ? '📍 Ferro de trás & pés encaixados'
                    : (awning.openProgress ?? (awning.isOpen ? 1 : 0)) > 0.5
                      ? '🌪️ Desdobrando 2º braço...'
                      : (awning.openProgress ?? (awning.isOpen ? 1 : 0)) > 0
                        ? '🌪️ Desdobrando 1º braço...'
                        : '🔒 No estojo'}
                </span>
                <span>100% (Aberto)</span>
              </div>
            </div>

            {/* Botão para Ocultar / Mostrar a Capa (Estojo) do Toldo */}
            <button
              type="button"
              className={`btn-compact ${awning.hideCover ? 'active accent-amber' : ''}`}
              onClick={() => setAwning({ hideCover: !awning.hideCover })}
              style={{
                width: '100%',
                fontSize: '10.5px',
                padding: '6px 10px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
              title="Oculta ou exibe a capa/estojo do toldo no 3D para visualizar pivô, rolimãs, arruelas e suportes"
            >
              <span>{awning.hideCover ? '👁️ Mostrar Capa do Toldo' : '👁️ Ocultar Capa do Toldo'}</span>
            </button>

            {/* Cor da Lona Ripstop */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px', fontSize: '10px', color: '#94a3b8' }}>
              <span>🎨 Cor da Lona Impermeável:</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[
                  { label: 'Safari', color: '#c2b280' },
                  { label: 'Grafite', color: '#374151' },
                  { label: 'Oliva', color: '#4b5320' },
                  { label: 'Preto', color: '#18181b' }
                ].map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => setAwning({ fabricColor: c.color })}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: c.color,
                      border: awning.fabricColor === c.color ? '2px solid #38bdf8' : '1px solid rgba(255,255,255,0.3)',
                      boxShadow: awning.fabricColor === c.color ? '0 0 6px rgba(56, 189, 248, 0.7)' : undefined,
                      cursor: 'pointer'
                    }}
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            {/* Card com Especificações do Toldo */}
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                padding: '8px 10px',
                fontSize: '10px',
                color: '#cbd5e1',
                lineHeight: 1.45
              }}
            >
              <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: '2px' }}>
                {awning.type === 'batwing_270'
                  ? '🦇 Asa de Morcego 270° Overland'
                  : awning.side === 'rear'
                    ? '🚗 Toldo Reto Traseiro'
                    : awning.side === 'driver'
                      ? '🚗 Toldo Reto Lateral (Motorista)'
                      : '🚗 Toldo Reto Lateral (Passageiro)'}
              </div>
              <div>
                {awning.type === 'batwing_270'
                  ? 'Cobertura total de 270° contornando lateral e traseira da Doblò. Estojo de 1,75m e barras de 1,70m com folga de segurança para caber confortavelmente na bag do toldo.'
                  : awning.side === 'rear'
                    ? `Montagem na travessa traseira (largura da bolsa: ${(awning.lengthMm / 1000).toFixed(2)}m). Abertura reta para trás cobrindo o porta-malas aberto (profundidade útil: ${(awning.extensionMm / 1000).toFixed(2)}m).`
                    : `Montagem na longarina lateral ${awning.side === 'driver' ? 'esquerda (motorista)' : 'direita (passageiro)'} (largura da bolsa: ${(awning.lengthMm / 1000).toFixed(2)}m). Abertura reta lateral com ${(awning.extensionMm / 1000).toFixed(2)}m de profundidade útil.`}
              </div>
            </div>
          </div>
        )}
      </CollapsiblePanel>

      {/* 11. Banheiro Dobrável Overland (Lado Oposto ao Toldo — Dobra Ambos os Lados) */}
      <CollapsiblePanel
        id="sidebar-shower-tent"
        title={<span>🚿 BANHEIRO DOBRÁVEL</span>}
        actions={
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: showerTent.enabled ? '#38bdf8' : 'var(--text-muted)'
            }}
          >
            {showerTent.enabled
              ? ((showerTent.side === 'driver' || (!showerTent.side || showerTent.side === 'auto') && awning.side !== 'driver') ? 'Motorista' : 'Passageiro')
              : 'Desativado'}
          </span>
        }
      >
        <label
          className="checkbox-custom"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            padding: '7px 9px',
            borderRadius: '6px',
            background: showerTent.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
            border: `1px solid ${showerTent.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
            marginBottom: showerTent.enabled ? '10px' : '0',
            transition: 'all 0.2s ease'
          }}
        >
          <input
            type="checkbox"
            checked={showerTent.enabled}
            onChange={(e) => setShowerTent({ enabled: e.target.checked })}
            style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: showerTent.enabled ? '#f8fafc' : '#cbd5e1' }}>
              Ativar Banheiro Dobrável Overland
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              Lado {(showerTent.side === 'driver' || ((!showerTent.side || showerTent.side === 'auto') && awning.side !== 'driver')) ? 'Motorista' : 'Passageiro'} • Dobra os 2 lados na bolsa
            </span>
          </div>
        </label>

        {showerTent.enabled && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              onClick={toggleShowerTentOpen}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '6px',
                border: `1px solid ${showerTent.isOpen ? '#f59e0b' : '#10b981'}`,
                background: showerTent.isOpen
                  ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.2))'
                  : 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(5, 150, 105, 0.2))',
                color: '#f8fafc',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              {showerTent.isOpen ? '📦 Fechar e Guardar na Bolsa' : '🚿 Abrir Banheiro (90° Ambos os Lados)'}
            </button>

            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#cbd5e1' }}>Abertura em 2 Etapas</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                  {Math.round((showerTent.openProgress ?? (showerTent.isOpen ? 1 : 0)) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={Math.round((showerTent.openProgress ?? (showerTent.isOpen ? 1 : 0)) * 100)}
                onChange={(e) => setShowerTent({ openProgress: Number(e.target.value) / 100 })}
                style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b' }}>
                <span>0% Fechado</span>
                <span>50% 1º Lado</span>
                <span>100% Ambos</span>
              </div>
            </div>

            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                <span style={{ fontSize: '10.5px', color: '#94a3b8' }}>Tamanho da Cabine Quadrada</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                  {showerTent.widthMm} × {showerTent.widthMm} mm
                </span>
              </div>
              <input
                type="range"
                min={800}
                max={1300}
                step={50}
                value={showerTent.widthMm}
                onChange={(e) => {
                  const nextSize = Number(e.target.value);
                  const nextMaxOff = Math.max(0, Math.floor((longarinaLengthMm - (nextSize + 50)) / 2));
                  const curOff = showerTent.offsetZMm || 0;
                  const clampedOff = Math.max(-nextMaxOff, Math.min(nextMaxOff, curOff));
                  setShowerTent({ widthMm: nextSize, extensionMm: nextSize, offsetZMm: clampedOff });
                }}
                style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
              />
            </div>

            {/* Posicionamento no Rack (Lado, Frente/Trás e Altura) */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '6px',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8' }}>
                  📍 Posicionamento no Rack
                </span>
                {((showerTent.offsetZMm || 0) !== 0 || (showerTent.side && showerTent.side !== 'auto')) && (
                  <button
                    type="button"
                    onClick={() => setShowerTent({ side: 'auto', offsetZMm: 0 })}
                    style={{
                      fontSize: '9.5px',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      border: '1px solid rgba(148, 163, 184, 0.35)',
                      background: 'rgba(30, 41, 59, 0.8)',
                      color: '#cbd5e1',
                      cursor: 'pointer'
                    }}
                  >
                    ↺ Padrão
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                <button
                  type="button"
                  className={`btn-compact ${(!showerTent.side || showerTent.side === 'auto') ? 'active accent-sky' : ''}`}
                  onClick={() => setShowerTent({ side: 'auto' })}
                  style={{ fontSize: '9.5px', padding: '5px 4px', fontWeight: 700 }}
                  title="Lado oposto ao toldo automaticamente"
                >
                  🔄 Auto
                </button>
                <button
                  type="button"
                  className={`btn-compact ${showerTent.side === 'passenger' ? 'active accent-sky' : ''}`}
                  onClick={() => setShowerTent({ side: 'passenger' })}
                  style={{ fontSize: '9.5px', padding: '5px 4px', fontWeight: 700 }}
                  title="Montar no lado direito (Passageiro)"
                >
                  ➡️ Passageiro
                </button>
                <button
                  type="button"
                  className={`btn-compact ${showerTent.side === 'driver' ? 'active accent-sky' : ''}`}
                  onClick={() => setShowerTent({ side: 'driver' })}
                  style={{ fontSize: '9.5px', padding: '5px 4px', fontWeight: 700 }}
                  title="Montar no lado esquerdo (Motorista)"
                >
                  ⬅️ Motorista
                </button>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', marginBottom: '2px' }}>
                  <span>Posição Frente / Trás (máx ±{maxShowerOffsetZMm} mm)</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#fbbf24', fontWeight: 700 }}>
                    {clampedShowerOffsetZMm > 0 ? `+${clampedShowerOffsetZMm}` : clampedShowerOffsetZMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={-maxShowerOffsetZMm}
                  max={maxShowerOffsetZMm}
                  step={5}
                  disabled={maxShowerOffsetZMm <= 0}
                  value={clampedShowerOffsetZMm}
                  onChange={(e) => setShowerTent({ offsetZMm: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#fbbf24', cursor: maxShowerOffsetZMm > 0 ? 'pointer' : 'not-allowed' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b' }}>
                  <span>← Traseira (-{maxShowerOffsetZMm})</span>
                  <span>Centro (0)</span>
                  <span>Dianteira (+{maxShowerOffsetZMm}) →</span>
                </div>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                color: '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={!!showerTent.hideCover}
                onChange={(e) => setShowerTent({ hideCover: e.target.checked })}
                style={{ accentColor: '#38bdf8' }}
              />
              Ocultar bolsa (inspecionar pivôs e braços dobrados)
            </label>
          </div>
        )}
      </CollapsiblePanel>
    </>
  );
};
