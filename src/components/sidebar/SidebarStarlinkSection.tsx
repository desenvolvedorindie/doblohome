import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

export const SidebarStarlinkSection: React.FC = () => {
  const {
    starlinkMini,
    setStarlinkMini,
    appliances,
    addAppliance,
    updateAppliance,
    removeAppliance,
  } = useSolar();

  const existingStarlinkLoad = appliances.find((a) =>
    a.name.toLowerCase().includes('starlink')
  );

  const syncAppliance = (enabled: boolean, watts: number, hours: number) => {
    if (enabled) {
      if (existingStarlinkLoad) {
        updateAppliance(existingStarlinkLoad.id, {
          name: 'Starlink Mini',
          watts,
          hours,
          qty: 1,
          enabled: true,
        });
      } else {
        addAppliance('Starlink Mini', watts, hours, 1);
      }
    } else if (existingStarlinkLoad) {
      removeAppliance(existingStarlinkLoad.id);
    }
  };

  const handleToggle = (enabled: boolean) => {
    setStarlinkMini({ enabled });
    syncAppliance(enabled, starlinkMini.powerWatts || 25, starlinkMini.dailyHours ?? 6);
  };

  const dailyWh = Math.round((starlinkMini.powerWatts || 25) * (starlinkMini.dailyHours ?? 6));
  const nominalAmps = +((starlinkMini.powerWatts || 25) / (starlinkMini.voltage || 12.8)).toFixed(1);

  return (
    <CollapsiblePanel
      id="sidebar-starlink-mini"
      title={<span>📡 STARLINK MINI (PARA-BRISA)</span>}
      actions={
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: starlinkMini.enabled ? '#38bdf8' : 'var(--text-muted)',
          }}
        >
          {starlinkMini.enabled ? `${starlinkMini.powerWatts}W (${nominalAmps}A)` : 'Desativada'}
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
          background: starlinkMini.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
          border: `1px solid ${starlinkMini.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
          marginBottom: starlinkMini.enabled ? '10px' : '0',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          type="checkbox"
          checked={starlinkMini.enabled}
          onChange={(e) => handleToggle(e.target.checked)}
          style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: 'var(--primary)' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: starlinkMini.enabled ? '#f8fafc' : '#cbd5e1' }}>
            Ativar Starlink Mini (Com Suporte)
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            298,5 × 259 × 38,5 mm · {starlinkMini.weightKg} kg · Entra em Elétrica e Consumo
          </span>
        </div>
      </label>

      {starlinkMini.enabled && (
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
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '9.5px' }}>Consumo Médio</span>
              <strong style={{ color: '#fbbf24' }}>{starlinkMini.powerWatts}W ({nominalAmps}A @ 12.8V)</strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8', display: 'block', fontSize: '9.5px' }}>Gasto Diário</span>
              <strong style={{ color: '#38bdf8' }}>{dailyWh} Wh/dia ({starlinkMini.dailyHours}h)</strong>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                Potência (W): {starlinkMini.powerWatts}W
              </span>
              <input
                type="range"
                min={15}
                max={45}
                step={1}
                value={starlinkMini.powerWatts}
                onChange={(e) => {
                  const nextW = Number(e.target.value);
                  setStarlinkMini({ powerWatts: nextW });
                  syncAppliance(true, nextW, starlinkMini.dailyHours);
                }}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>
            <div>
              <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '2px' }}>
                Uso Diário: {starlinkMini.dailyHours}h/dia
              </span>
              <input
                type="range"
                min={0}
                max={24}
                step={0.5}
                value={starlinkMini.dailyHours}
                onChange={(e) => {
                  const nextH = Number(e.target.value);
                  setStarlinkMini({ dailyHours: nextH });
                  syncAppliance(true, starlinkMini.powerWatts, nextH);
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
