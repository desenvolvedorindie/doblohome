import React from 'react';
import {
  calculateMaxVerticalLift,
  calculateVerticalLiftForce,
  InternalBoxItem,
  LiftActuatorType,
} from '../../types';

interface PlannerBoxVerticalLiftSectionProps {
  selectedBox: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
  updateInternalBox: (id: string, patch: Partial<InternalBoxItem>) => void;
}

export const PlannerBoxVerticalLiftSection: React.FC<PlannerBoxVerticalLiftSectionProps> = ({
  selectedBox,
  boxWMm,
  boxLMm,
  updateInternalBox,
}) => {
  const maxLiftMm = calculateMaxVerticalLift(selectedBox.heightMm);
  const currentLiftMm = Math.min(maxLiftMm, selectedBox.liftHeightMm ?? Math.min(250, maxLiftMm));
  const presetHeights = Array.from(
    new Set([
      Math.round(maxLiftMm * 0.25),
      Math.round(maxLiftMm * 0.5),
      Math.round(maxLiftMm * 0.75),
      maxLiftMm,
    ])
  )
    .filter((v) => v >= 30)
    .sort((a, b) => a - b);

  const currentActuator: LiftActuatorType =
    selectedBox.liftActuatorType === 'linear_actuator' ? 'linear_actuator' : 'gas_strut';
  const payloadKg = selectedBox.liftPayloadKg ?? 5;
  const forceSpec = calculateVerticalLiftForce(selectedBox, boxWMm, boxLMm);
  const isDiagonalMode = selectedBox.liftMechanism === 'telescopic';
  const qtyLabel = isDiagonalMode ? '2×' : '1×';
  const eachSuffix = isDiagonalMode ? ' cada' : '';

  return (
    <div
      style={{
        gridColumn: '1 / -1',
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.75), rgba(30, 41, 59, 0.6))',
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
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
            gap: '5px',
          }}
          title="Elevar ou recolher o tampo no modelo 3D"
        >
          <span>{selectedBox.isOpen ? '⬇️' : '⬆️'}</span>
          <span>{selectedBox.isOpen ? 'Elevado (Baixar)' : 'Elevar Módulo'}</span>
        </button>
      </div>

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
              textAlign: 'center',
            }}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${presetHeights.length}, 1fr)`, gap: '4px', marginTop: '6px' }}>
          {presetHeights.map((hVal) => (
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
                color: currentLiftMm === hVal ? '#38bdf8' : '#94a3b8',
              }}
            >
              {hVal === maxLiftMm ? `Máx (${hVal})` : `+${hVal}mm`}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '9px', color: '#64748b', marginTop: '4px' }}>
          💡 Pela regra técnica do pistão (DIN 71805), o curso de elevação é limitado a {maxLiftMm}mm para que a haste nunca ultrapasse o curso alojado dentro do cilindro.
        </div>
      </div>

      <div>
        <label style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
          🔩 Sistema de Sustentação &amp; Elevação:
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          {[
            { id: 'pantograph' as const, label: 'Tesoura X', desc: 'Braços em X + 1 Central', icon: '✂️' },
            { id: 'telescopic' as const, label: '2 Pistões + 2 Guias', desc: 'Diagonais Cruzadas', icon: '🚀' },
          ].map((mech) => {
            const currentMech = selectedBox.liftMechanism === 'telescopic' ? 'telescopic' : 'pantograph';
            const isCurrent = currentMech === mech.id;
            return (
              <button
                key={mech.id}
                type="button"
                className={`btn-compact ${isCurrent ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { liftMechanism: mech.id })}
                style={{ padding: '7px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', fontSize: '11px', fontWeight: 700 }}
              >
                <span>{mech.icon} {mech.label}</span>
                <span style={{ fontSize: '9px', opacity: 0.8, fontWeight: 500 }}>{mech.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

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
                desc: `${forceSpec.gasStrut.recommendedN}N${eachSuffix} (~${forceSpec.gasStrut.recommendedKgf} kgf)`,
              },
              {
                id: 'linear_actuator' as const,
                icon: '⚡',
                label: `${qtyLabel} Atuador Linear`,
                desc: `12V · ${forceSpec.linearActuator.recommendedN}N${eachSuffix} (~${forceSpec.linearActuator.recommendedKgf} kgf)`,
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn-compact ${currentActuator === opt.id ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { liftActuatorType: opt.id })}
                style={{ padding: '7px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', fontSize: '11px', fontWeight: 700 }}
              >
                <span>{opt.icon} {opt.label}</span>
                <span style={{ fontSize: '9.5px', opacity: 0.85, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
            <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>
              ⚖️ Carga Útil sobre a Bancada (panelas, notebook, utensílios):
            </span>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>{payloadKg} kg</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="range"
              min={0}
              max={60}
              step={1}
              value={payloadKg}
              onChange={(e) => updateInternalBox(selectedBox.id, { liftPayloadKg: Math.max(0, Number(e.target.value) || 0) })}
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
                if (!isNaN(v) && v >= 0) updateInternalBox(selectedBox.id, { liftPayloadKg: Math.min(120, v) });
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
                textAlign: 'center',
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
                  color: payloadKg === kg ? '#fde68a' : '#94a3b8',
                }}
              >
                {kg === 0 ? 'Sem carga' : `+${kg} kg`}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(2, 6, 23, 0.58)',
            border: '1px solid rgba(56, 189, 248, 0.28)',
            borderRadius: '7px',
            padding: '8px 9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>📐 Cálculo de Força Necessária (Newtons)</span>
            <span style={{ fontSize: '9.5px', fontFamily: 'var(--font-mono)', color: 'var(--text-main)', fontWeight: 700 }}>
              {forceSpec.totalMovingMassKg} kg · {forceSpec.gravityForceN} N
            </span>
          </div>
          <div style={{ fontSize: '9px', color: '#94a3b8', lineHeight: 1.35 }}>
            Tampo: <strong style={{ color: 'var(--text-main)' }}>{forceSpec.lidWoodKg} kg</strong> • Ferragem móvel:{' '}
            <strong style={{ color: 'var(--text-main)' }}>{forceSpec.movingHardwareKg} kg</strong>
            {forceSpec.topAppliancesKg > 0 && (
              <>
                {' '}• Equip. tampo: <strong style={{ color: 'var(--text-main)' }}>{forceSpec.topAppliancesKg} kg</strong>
              </>
            )}{' '}
            • Carga útil: <strong style={{ color: '#fbbf24' }}>{forceSpec.payloadKg} kg</strong>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div
              style={{
                padding: '6px 7px',
                borderRadius: '6px',
                background: currentActuator === 'gas_strut' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(15, 23, 42, 0.7)',
                border: currentActuator === 'gas_strut' ? '1.5px solid rgba(52, 211, 153, 0.65)' : '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <div style={{ fontSize: '9.5px', fontWeight: 800, color: currentActuator === 'gas_strut' ? '#10b981' : 'var(--text-main)' }}>
                🚀 {qtyLabel} Pistão a Gás{isDiagonalMode ? ' (Diagonal)' : ''}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--text-main)', marginTop: '2px' }}>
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
                background: currentActuator === 'linear_actuator' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(15, 23, 42, 0.7)',
                border: currentActuator === 'linear_actuator' ? '1.5px solid rgba(56, 189, 248, 0.65)' : '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <div style={{ fontSize: '9.5px', fontWeight: 800, color: currentActuator === 'linear_actuator' ? '#0284c7' : 'var(--text-main)' }}>
                ⚡ {qtyLabel} Atuador Linear 12V{isDiagonalMode ? ' (Diagonal)' : ''}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--text-main)', marginTop: '2px' }}>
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

      <div style={{ fontSize: '9px', color: '#64748b', lineHeight: 1.3 }}>
        {selectedBox.liftMechanism === 'telescopic'
          ? `💡 2 ${selectedBox.liftActuatorType === 'linear_actuator' ? 'atuadores lineares 12V' : 'pistões a gás'} em diagonal elevam o tampo, enquanto 2 barras telescópicas de ferro (tubo 25×25mm encaixado sobre barra 18×18mm) na diagonal oposta garantem sustentação rígida sem jogo lateral, mantendo o centro livre.`
          : `💡 Braços pantográficos em X guiam o tampo móvel sem folga lateral, enquanto 1 único ${
              selectedBox.liftActuatorType === 'linear_actuator'
                ? 'atuador linear elétrico 12V central eleva e trava automaticamente na altura desejada'
                : 'pistão a gás central auxilia a elevação suave para servir de bancada alta, mesa de trabalho ou refeição'
            }.`}
      </div>
    </div>
  );
};
