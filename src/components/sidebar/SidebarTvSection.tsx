import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { TV_MONITOR_PRESETS, TvMonitorModelId, TvMonitorMountPreset } from '../../types/tvMonitor';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

export const SidebarTvSection: React.FC = () => {
  const {
    tvMonitor,
    setTvMonitor,
    appliances,
    addAppliance,
    updateAppliance,
    removeAppliance,
  } = useSolar();

  const preset = TV_MONITOR_PRESETS.find((p) => p.id === tvMonitor.modelId) || TV_MONITOR_PRESETS[0];

  const existingTvLoad = appliances.find((a) => {
    const n = a.name.toLowerCase();
    return n.includes('24ms500') || n.includes('24g411b') || n.includes('27ms500') || n.includes('27g411b') || n.includes('ultragear') || n.includes('tv ') || n.includes('monitor lg');
  });

  const syncAppliance = (enabled: boolean, name: string, watts: number, hours: number) => {
    if (enabled) {
      if (existingTvLoad) {
        updateAppliance(existingTvLoad.id, {
          name,
          watts,
          hours,
          qty: 1,
          enabled: true,
        });
      } else {
        addAppliance(name, watts, hours, 1);
      }
    } else if (existingTvLoad) {
      removeAppliance(existingTvLoad.id);
    }
  };

  const handleToggle = (enabled: boolean) => {
    setTvMonitor({ enabled });
    syncAppliance(enabled, preset.name, tvMonitor.powerWatts || preset.powerWatts, tvMonitor.dailyHours ?? 3);
  };

  const handleSelectModel = (modelId: TvMonitorModelId) => {
    const nextPreset = TV_MONITOR_PRESETS.find((p) => p.id === modelId) || TV_MONITOR_PRESETS[0];
    setTvMonitor({ modelId, powerWatts: nextPreset.powerWatts, voltage: nextPreset.voltage });
    if (tvMonitor.enabled) {
      syncAppliance(true, nextPreset.name, nextPreset.powerWatts, tvMonitor.dailyHours ?? 3);
    }
  };

  const dailyWh = Math.round((tvMonitor.powerWatts || preset.powerWatts) * (tvMonitor.dailyHours ?? 3));
  const nominalAmps = +((tvMonitor.powerWatts || preset.powerWatts) / (preset.voltage || tvMonitor.voltage || 19)).toFixed(1);

  return (
    <CollapsiblePanel
      id="sidebar-tv-monitor"
      title={<span>🖥️ TV / MONITOR ({preset.model})</span>}
      actions={
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: tvMonitor.enabled ? '#38bdf8' : 'var(--text-muted)',
          }}
        >
          {tvMonitor.enabled ? `${tvMonitor.powerWatts}W (${nominalAmps}A)` : 'Desativada'}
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
          background: tvMonitor.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
          border: `1px solid ${tvMonitor.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
          marginBottom: tvMonitor.enabled ? '10px' : '0',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          type="checkbox"
          checked={tvMonitor.enabled}
          onChange={(e) => handleToggle(e.target.checked)}
          style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
            Ativar TV / Monitor 3D ({preset.model})
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {Math.round(preset.widthMm)} × {Math.round(preset.heightMm)} × {Math.round(preset.depthMm)} mm · {preset.weightKg} kg · VESA {preset.vesaMm}
          </span>
        </div>
      </label>

      {tvMonitor.enabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {/* Seleção de Modelo (incluindo LG 24MS500-B) */}
          <div>
            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
              Modelo da TV / Monitor
            </span>
            <select
              value={tvMonitor.modelId}
              onChange={(e) => handleSelectModel(e.target.value as TvMonitorModelId)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '6px',
                background: 'var(--bg-surface)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: 'var(--text-main)',
                fontSize: '11px',
                fontWeight: 600,
              }}
            >
              {TV_MONITOR_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} {p.model} ({p.inches}&quot; · {p.powerWatts}W · {p.weightKg}kg)
                </option>
              ))}
            </select>
          </div>

          {/* Resumo Elétrico */}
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
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '9.5px' }}>Consumo Típico</span>
              <strong style={{ color: 'var(--accent-solar)' }}>{tvMonitor.powerWatts}W ({nominalAmps}A @ {preset.voltage}V)</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '9.5px' }}>Gasto Diário</span>
              <strong style={{ color: '#0284c7' }}>{dailyWh} Wh/dia ({tvMonitor.dailyHours}h)</strong>
            </div>
          </div>

          {/* Posição de Montagem */}
          <div>
            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
              Posição do Suporte VESA na Doblò
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
              {(
                [
                  { id: 'left_wall', label: '⬅️ Motorista', defaultZ: -450 },
                  { id: 'cabin_overhead', label: '⬆️ Cabine', defaultZ: 220 },
                  { id: 'right_wall', label: '➡️ Passageiro', defaultZ: -450 },
                ] as Array<{ id: TvMonitorMountPreset; label: string; defaultZ: number }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`btn-compact ${tvMonitor.mountPreset === opt.id ? 'active accent-sky' : ''}`}
                  onClick={() => setTvMonitor({ mountPreset: opt.id, offsetXMm: 0, offsetZMm: opt.defaultZ, swivelDeg: 0 })}
                  style={{ fontSize: '9.5px', padding: '5px 4px', fontWeight: 700 }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                Altura: {tvMonitor.offsetYMm} mm
              </span>
              <input
                type="range"
                min={850}
                max={1620}
                step={20}
                value={tvMonitor.offsetYMm}
                onChange={(e) => setTvMonitor({ offsetYMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>
            <div>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                Frente/Trás: {tvMonitor.offsetZMm} mm
              </span>
              <input
                type="range"
                min={-1500}
                max={400}
                step={25}
                value={tvMonitor.offsetZMm}
                onChange={(e) => setTvMonitor({ offsetZMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#fbbf24' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                Giro Braço: {tvMonitor.swivelDeg}°
              </span>
              <input
                type="range"
                min={-90}
                max={90}
                step={5}
                value={tvMonitor.swivelDeg}
                onChange={(e) => setTvMonitor({ swivelDeg: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#4ade80' }}
              />
            </div>
            <div>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                Uso Diário: {tvMonitor.dailyHours}h/dia
              </span>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={tvMonitor.dailyHours}
                onChange={(e) => {
                  const nextH = Number(e.target.value);
                  setTvMonitor({ dailyHours: nextH });
                  syncAppliance(true, preset.name, tvMonitor.powerWatts || preset.powerWatts, nextH);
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
