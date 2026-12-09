import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CabinFansMountPreset } from '../../types/cabinFans';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

export const SidebarFansSection: React.FC = () => {
  const {
    cabinFans,
    setCabinFans,
    appliances,
    addAppliance,
    updateAppliance,
    removeAppliance,
  } = useSolar();

  const existingFansLoad = appliances.find((a) => {
    const n = a.name.toLowerCase();
    return n.includes('ventilador') || n.includes('garra');
  });

  const syncAppliance = (enabled: boolean, wattsEach: number, hours: number, qty: number) => {
    if (enabled) {
      if (existingFansLoad) {
        updateAppliance(existingFansLoad.id, {
          name: 'Ventilador Automotivo 12V (Garra)',
          watts: wattsEach,
          hours,
          qty,
          enabled: true,
        });
      } else {
        addAppliance('Ventilador Automotivo 12V (Garra)', wattsEach, hours, qty);
      }
    } else if (existingFansLoad) {
      removeAppliance(existingFansLoad.id);
    }
  };

  const handleToggle = (enabled: boolean) => {
    setCabinFans({ enabled });
    syncAppliance(
      enabled,
      cabinFans.powerWattsEach || 12,
      cabinFans.dailyHours ?? 6,
      cabinFans.quantity || 2
    );
  };

  const totalWatts = (cabinFans.powerWattsEach || 12) * (cabinFans.quantity || 2);
  const dailyWh = Math.round(totalWatts * (cabinFans.dailyHours ?? 6));
  const nominalAmps = +(totalWatts / (cabinFans.voltage || 12.8)).toFixed(1);

  return (
    <CollapsiblePanel
      id="sidebar-cabin-fans"
      title={<span>🌀 VENTILADORES 12V (2× GARRA)</span>}
      actions={
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: cabinFans.enabled ? '#38bdf8' : 'var(--text-muted)',
          }}
        >
          {cabinFans.enabled ? `${totalWatts}W (${nominalAmps}A)` : 'Desativados'}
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
          background: cabinFans.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
          border: `1px solid ${cabinFans.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
          marginBottom: cabinFans.enabled ? '10px' : '0',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          type="checkbox"
          checked={cabinFans.enabled}
          onChange={(e) => handleToggle(e.target.checked)}
          style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: cabinFans.enabled ? '#f8fafc' : '#cbd5e1' }}>
            Ativar 2 Ventiladores 12V com Garra
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Ø17 cm × 20 cm · 3 pás azuis · Entra em Elétrica e Consumo
          </span>
        </div>
      </label>

      {cabinFans.enabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              background: 'rgba(15, 23, 42, 0.55)',
              padding: '7px 9px',
              borderRadius: '6px',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              fontSize: '10.5px',
            }}
          >
            <div>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '9.5px' }}>Consumo do Par (2×)</span>
              <strong style={{ color: '#fbbf24' }}>{totalWatts}W ({nominalAmps}A @ 12.8V)</strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '9.5px' }}>Gasto Diário</span>
              <strong style={{ color: '#38bdf8' }}>{dailyWh} Wh/dia ({cabinFans.dailyHours}h)</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCabinFans({ isRunning: !cabinFans.isRunning })}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '6px',
              border: `1px solid ${cabinFans.isRunning ? '#10b981' : '#64748b'}`,
              background: cabinFans.isRunning ? 'rgba(16, 185, 129, 0.2)' : 'rgba(30, 41, 59, 0.7)',
              color: '#f8fafc',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {cabinFans.isRunning ? '🌀 Hélices Ligadas (Girando em 3D)' : '⏸️ Hélices Desligadas'}
          </button>

          <div>
            <span style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              Fixação das Garras na Doblò
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
              {(
                [
                  { id: 'camper_sides', label: '🚐 Laterais' },
                  { id: 'dashboard', label: '🚘 Painel' },
                  { id: 'rear_bed', label: '🛏️ Traseira' },
                ] as Array<{ id: CabinFansMountPreset; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn-compact ${cabinFans.mountPreset === opt.id ? 'active accent-sky' : ''}`}
                  onClick={() => setCabinFans({ mountPreset: opt.id })}
                  style={{ fontSize: '9.5px', padding: '5px 4px', fontWeight: 700 }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                Potência (cada): {cabinFans.powerWattsEach}W
              </span>
              <input
                type="range"
                min={8}
                max={25}
                step={1}
                value={cabinFans.powerWattsEach}
                onChange={(e) => {
                  const nextW = Number(e.target.value);
                  setCabinFans({ powerWattsEach: nextW });
                  syncAppliance(true, nextW, cabinFans.dailyHours, cabinFans.quantity || 2);
                }}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>
            <div>
              <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                Uso Diário: {cabinFans.dailyHours}h/dia
              </span>
              <input
                type="range"
                min={0}
                max={24}
                step={0.5}
                value={cabinFans.dailyHours}
                onChange={(e) => {
                  const nextH = Number(e.target.value);
                  setCabinFans({ dailyHours: nextH });
                  syncAppliance(true, cabinFans.powerWattsEach, nextH, cabinFans.quantity || 2);
                }}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>
          </div>
        </div>
      )}
    </CollapsiblePanel>
  );
};
