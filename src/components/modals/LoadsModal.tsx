import React, { useEffect, useMemo, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet } from '../../data/db';
import { useApplianceLocks } from '../../hooks/useApplianceLocks';

type LoadsSortKey = 'enabled' | 'name' | 'watts' | 'hours' | 'qty' | 'wh';

export const LoadsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    openModal,
    activeFridgePreset,
    appliances,
    loadsSummary,
    batteryPerformance,
    addAppliance,
    updateAppliance,
    removeAppliance,
    resetAppliances,
    flashToast
  } = useSolar();
  const { getLockReason } = useApplianceLocks(activeModal === 'loads');

  const [name, setName] = useState('');
  const [watts, setWatts] = useState('');
  const [hours, setHours] = useState('');
  const [qty, setQty] = useState('1');
  const [sortKey, setSortKey] = useState<LoadsSortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [missingSchematicLoads, setMissingSchematicLoads] = useState<
    Array<{ catalogId: string; label: string; watts: number; hours: number }>
  >([]);

  useEffect(() => {
    if (activeModal !== 'loads') return;
    let cancelled = false;
    dbGet<{ nodes?: Array<{ data?: { catalogId?: string; category?: string; label?: string; watts?: number } }> }>(
      'doblo_electrical_planar_v1'
    ).then((saved) => {
      if (cancelled || !saved?.nodes) return;
      const seen = new Set<string>();
      const missing: Array<{ catalogId: string; label: string; watts: number; hours: number }> = [];
      for (const node of saved.nodes) {
        const d = node.data;
        if (!d || !d.label || !(d.watts && d.watts > 0)) continue;
        const cid = d.catalogId || '';
        const isConsumerFixed =
          cid === 'sys_fridge' || cid === 'sys_seaflo_pump' || cid === 'sys_air_conditioner';
        if (!isConsumerFixed && d.category !== 'custom') continue;
        const key = cid || d.label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const exists = appliances.some((a) => {
          const an = a.name.toLowerCase();
          if (cid === 'sys_fridge') return an.includes('geladeira') || an.includes('resfri');
          if (cid === 'sys_seaflo_pump') return an.includes('bomba') || an.includes('seaflo');
          if (cid === 'sys_air_conditioner') return an.includes('ar condicionado') || an.includes('btu');
          return an === d.label!.toLowerCase();
        });
        if (!exists) {
          const hours =
            cid === 'sys_fridge'
              ? (activeFridgePreset?.dailyHours || 10)
              : cid === 'sys_seaflo_pump'
                ? 0.75
                : cid === 'sys_air_conditioner'
                  ? 4
                  : 2;
          missing.push({ catalogId: cid, label: d.label, watts: d.watts, hours });
        }
      }
      setMissingSchematicLoads(missing);
    });
    return () => {
      cancelled = true;
    };
  }, [activeModal, appliances, activeFridgePreset]);

  const handleSort = (key: LoadsSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: LoadsSortKey) => {
    if (sortKey !== key) return <span style={{ opacity: 0.35, marginLeft: '4px', fontSize: '9px' }}>↕</span>;
    return <span style={{ color: '#38bdf8', marginLeft: '4px', fontSize: '9px' }}>{sortDir === 'asc' ? '▲' : '▼'}</span>;
  };

  const sortedAppliances = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...appliances].sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) * dir;
      }
      if (sortKey === 'enabled') {
        return ((a.enabled === b.enabled ? 0 : a.enabled ? 1 : -1) * dir) || a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
      }
      const getVal = (item: typeof a) => {
        if (sortKey === 'watts') return item.watts;
        if (sortKey === 'hours') return item.hours;
        if (sortKey === 'qty') return item.qty;
        return item.whPerDay || Math.round(item.watts * item.hours * item.qty);
      };
      const diff = getVal(a) - getVal(b);
      return diff !== 0 ? diff * dir : a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
    });
  }, [appliances, sortKey, sortDir]);

  if (activeModal !== 'loads') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !watts || !hours) return;
    addAppliance(name.trim(), parseFloat(watts), parseFloat(hours), parseInt(qty) || 1);
    setName('');
    setWatts('');
    setHours('');
    setQty('1');
  };

  const applyPreset = (pName: string, pWatts: number, pHours: number, pQty: number = 1) => {
    addAppliance(pName, pWatts, pHours, pQty);
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window glass-panel"
        style={{ maxWidth: '960px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-title">🔌 Calculadora & Editor de Consumo de Cargas (Motorhome Doblò)</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Insira o consumo (Watts), horas por dia e quantidade de cada equipamento · Bateria Kingbo LiFePO4 560Ah (7.168 Wh)
            </div>
          </div>
          <button className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        {/* Resumo do Balanço Energético Diário em 4 Cartões */}
        <div className="loads-kpi-grid">
          <div className="loads-kpi-card">
            <div className="kpi-label">☀️ GERAÇÃO SOLAR ATUAL</div>
            <div className="kpi-value text-cyan" id="loads-kpi-solar">
              {batteryPerformance.dailyWhGenerated} Wh/dia
            </div>
            <div className="kpi-sub" id="loads-kpi-solar-sub">
              {batteryPerformance.dailyAhInjected} Ah/dia @ 12.8V
            </div>
          </div>
          <div className="loads-kpi-card">
            <div className="kpi-label">⚡ CONSUMO TOTAL DIÁRIO</div>
            <div className="kpi-value text-orange" id="loads-kpi-consumed">
              {loadsSummary.totalWh} Wh/dia
            </div>
            <div className="kpi-sub" id="loads-kpi-consumed-sub">
              {loadsSummary.totalAh} Ah/dia @ 12.8V · Pico {loadsSummary.totalWatts} W ({(loadsSummary.totalWatts / 12.8).toFixed(1)} A)
            </div>
          </div>
          <div className="loads-kpi-card">
            <div className="kpi-label">⚖️ BALANÇO ENERGÉTICO</div>
            <div
              className="kpi-value"
              id="loads-kpi-balance"
              style={{ color: batteryPerformance.isAutonomous ? '#10b981' : '#f59e0b' }}
            >
              {batteryPerformance.surplusWh >= 0 ? `+${batteryPerformance.surplusWh}` : batteryPerformance.surplusWh} Wh/dia
            </div>
            <div className="kpi-sub" id="loads-kpi-balance-sub">
              {batteryPerformance.isAutonomous ? '✅ 100% Autossustentável' : '⚠️ Déficit (Depende da Bateria)'}
            </div>
          </div>
          <div className="loads-kpi-card">
            <div className="kpi-label">🔋 AUTONOMIA NA CHUVA (SEM SOL)</div>
            <div className="kpi-value text-green" id="loads-kpi-autonomy">
              {Math.round(batteryPerformance.daysRainAutonomy * 24)} horas
            </div>
            <div className="kpi-sub">
              {batteryPerformance.daysRainAutonomy} dias · Kingbo 560Ah (80% DoD = 5.734 Wh)
            </div>
          </div>
        </div>

        {/* Formulário de Inserção de Novo Equipamento */}
        {missingSchematicLoads.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '8px 12px',
              marginBottom: '10px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.4)'
            }}
          >
            <span style={{ fontSize: '11.5px', color: '#e0f2fe' }}>
              ⚡ Há <strong>{missingSchematicLoads.length}</strong> equipamento(s) no <strong>Esquema Elétrico</strong> que ainda não estão no cálculo ({missingSchematicLoads.map((m) => m.label).join(', ')}).
            </span>
            <button
              type="button"
              className="preset-chip"
              style={{ background: '#0284c7', borderColor: '#38bdf8', color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}
              onClick={() => {
                missingSchematicLoads.forEach((m) => addAppliance(m.label, m.watts, m.hours, 1));
                setMissingSchematicLoads([]);
              }}
            >
              + Importar para o Cálculo
            </button>
          </div>
        )}
        <div className="loads-form-box">
          <div className="loads-form-title">➕ Adicionar Novo Equipamento / Carga Elétrica</div>
          <form onSubmit={handleSubmit} className="loads-form-grid">
            <div className="loads-form-group flex-2">
              <label htmlFor="input-load-name">Nome do Equipamento:</label>
              <input
                type="text"
                id="input-load-name"
                placeholder="Ex: Geladeira 12V, Starlink, TV..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="loads-form-group">
              <label htmlFor="input-load-watts">Consumo (Watts):</label>
              <input
                type="number"
                id="input-load-watts"
                min="0.1"
                max="5000"
                step="any"
                placeholder="Ex: 45"
                value={watts}
                onChange={(e) => setWatts(e.target.value)}
                required
              />
            </div>
            <div className="loads-form-group">
              <label htmlFor="input-load-hours">Horas / Dia (h):</label>
              <input
                type="number"
                id="input-load-hours"
                min="0.05"
                max="24"
                step="any"
                placeholder="Ex: 8.0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                required
              />
            </div>
            <div className="loads-form-group" style={{ maxWidth: '90px' }}>
              <label htmlFor="input-load-qty">Qtd (un):</label>
              <input
                type="number"
                id="input-load-qty"
                min="1"
                max="99"
                step="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
              />
            </div>
            <div className="loads-form-group" style={{ alignSelf: 'flex-end' }}>
              <button type="submit" className="btn-add-load" id="btn-add-load">
                ➕ Inserir Item
              </button>
            </div>
          </form>

          {/* Presets Rápidos com 1 clique */}
          <div className="loads-presets-bar">
            <span className="presets-label">⚡ Presets rápidos:</span>
            <button
              type="button"
              className="preset-chip"
              style={{ background: 'rgba(2, 132, 199, 0.22)', borderColor: '#0284c7', color: '#38bdf8', fontWeight: 700 }}
              onClick={() => applyPreset(
                `${activeFridgePreset?.name || 'Geladeira Resfri Ar 35L'} (12V Compressor)`,
                activeFridgePreset?.ratedWatts || activeFridgePreset?.powerEcoWatts || 48,
                activeFridgePreset?.dailyHours || 9.6,
                1
              )}
              title="Adicionar carga da geladeira ativa configurada nos presets"
            >
              + ❄️ {activeFridgePreset?.model || 'Resfri Ar 35L'} ({activeFridgePreset?.powerEcoWatts || 48}W · {activeFridgePreset?.dailyHours || 9.6}h)
            </button>
            <button
              type="button"
              className="preset-chip"
              style={{ background: 'rgba(56, 189, 248, 0.1)', borderColor: 'rgba(56, 189, 248, 0.35)', color: '#7dd3fc' }}
              onClick={() => openModal('fridge-presets')}
              title="Ver catálogo de presets de geladeiras"
            >
              ⚙️ Geladeiras...
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyPreset('Starlink Mini', 25, 6, 1)}
            >
              + Starlink (25W · 6h)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyPreset('Notebook 65W', 60, 5, 1)}
            >
              + Notebook (60W · 5h)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyPreset('Climatizador 12V', 22, 8, 1)}
            >
              + Climatizador (22W · 8h)
            </button>
            <button
              type="button"
              className="preset-chip"
              style={{ background: 'rgba(14, 165, 233, 0.22)', borderColor: '#38bdf8', color: '#7dd3fc', fontWeight: 700 }}
              onClick={() => applyPreset('Ar Condicionado Aspligo 12000 BTU 12V', 800, 4, 1)}
              title="Ar Condicionado Split 12V 12000 BTU (800W · 60-80A · Cabo 12mm²)"
            >
              + ❄️ Ar Cond. 12000 BTU 12V (800W · 60–80A · 4h)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyPreset('TV LED 24 pol', 30, 3, 1)}
            >
              + TV 12V (30W · 3h)
            </button>
            <button
              type="button"
              className="preset-chip"
              onClick={() => applyPreset('Cafeteira (Inversor)', 600, 0.25, 1)}
            >
              + Cafeteira (600W · 15min)
            </button>
          </div>
        </div>

        {/* Tabela do Editor de Cargas */}
        <div className="loads-table-container">
          <table className="loads-table" id="loads-table">
            <thead>
              <tr>
                <th
                  style={{ width: '58px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('enabled')}
                  title="Ordenar por ativo"
                >
                  Ativo{renderSortIcon('enabled')}
                </th>
                <th
                  style={{ textAlign: 'left', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('name')}
                  title="Ordenar por nome"
                >
                  Nome do Equipamento{renderSortIcon('name')}
                </th>
                <th
                  style={{ width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('watts')}
                  title="Ordenar por potência"
                >
                  Potência (W){renderSortIcon('watts')}
                </th>
                <th
                  style={{ width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('hours')}
                  title="Ordenar por horas/dia"
                >
                  Horas/dia (h){renderSortIcon('hours')}
                </th>
                <th
                  style={{ width: '80px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('qty')}
                  title="Ordenar por quantidade"
                >
                  Qtd{renderSortIcon('qty')}
                </th>
                <th
                  style={{ width: '140px', textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSort('wh')}
                  title="Ordenar por consumo diário"
                >
                  Consumo Diário{renderSortIcon('wh')}
                </th>
                <th style={{ width: '50px', textAlign: 'center' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {sortedAppliances.map((app) => (
                <tr
                  key={app.id}
                  style={{
                    opacity: app.enabled ? 1 : 0.45
                  }}
                >
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={app.enabled}
                      onChange={(e) => updateAppliance(app.id, { enabled: e.target.checked })}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {(app.name.toLowerCase().includes('geladeira') ||
                        app.name.toLowerCase().includes('resfri') ||
                        app.name.toLowerCase().includes('bomba') ||
                        app.name.toLowerCase().includes('ar condicionado')) && (
                        <span
                          title="Equipamento do sistema elétrico da van"
                          style={{
                            fontSize: '9px',
                            fontWeight: 800,
                            color: '#38bdf8',
                            background: 'rgba(56, 189, 248, 0.14)',
                            border: '1px solid rgba(56, 189, 248, 0.35)',
                            borderRadius: '4px',
                            padding: '1px 4px',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          ⚡ Elétrica
                        </span>
                      )}
                      <input
                        type="text"
                        value={app.name}
                        onChange={(e) => updateAppliance(app.id, { name: e.target.value })}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'inherit',
                          width: '100%',
                          fontWeight: 500
                        }}
                      />
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="number"
                      value={app.watts}
                      onChange={(e) => updateAppliance(app.id, { watts: parseFloat(e.target.value) || 0 })}
                      style={{
                        background: 'rgba(0,0,0,0.25)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'inherit',
                        width: '80px',
                        textAlign: 'center',
                        borderRadius: '4px',
                        padding: '2px 4px'
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="number"
                      value={app.hours}
                      step="0.5"
                      onChange={(e) => updateAppliance(app.id, { hours: parseFloat(e.target.value) || 0 })}
                      style={{
                        background: 'rgba(0,0,0,0.25)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'inherit',
                        width: '70px',
                        textAlign: 'center',
                        borderRadius: '4px',
                        padding: '2px 4px'
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="number"
                      value={app.qty}
                      min="1"
                      onChange={(e) => updateAppliance(app.id, { qty: parseInt(e.target.value) || 1 })}
                      style={{
                        background: 'rgba(0,0,0,0.25)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'inherit',
                        width: '50px',
                        textAlign: 'center',
                        borderRadius: '4px',
                        padding: '2px 4px'
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {(() => {
                      const rowWh = app.whPerDay || Math.round(app.watts * app.hours * app.qty);
                      const rowAh = (rowWh / 12.8).toFixed(1);
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.25 }}>
                          <span>{rowWh} Wh/dia</span>
                          <span style={{ fontSize: '10px', color: '#38bdf8' }}>{rowAh} Ah/dia</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const lockReason = getLockReason(app);
                        if (lockReason) {
                          flashToast(`🔒 ${app.name}: ${lockReason}`);
                          return;
                        }
                        removeAppliance(app.id);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: getLockReason(app) ? '#f59e0b' : '#ef4444',
                        cursor: getLockReason(app) ? 'not-allowed' : 'pointer',
                        opacity: getLockReason(app) ? 0.75 : 1,
                        fontSize: '15px'
                      }}
                      title={getLockReason(app) ?? 'Excluir equipamento'}
                    >
                      {getLockReason(app) ? '🔒' : '🗑️'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="loads-total-row">
                <td colSpan={2} style={{ textAlign: 'right', fontWeight: 700, color: '#f1f5f9' }}>
                  TOTAL GERAL ATIVO:
                </td>
                <td
                  style={{
                    textAlign: 'center',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    color: '#fbbf24'
                  }}
                  title="Soma das potências e corrente máxima simultânea @ 12.8V"
                >
                  <div>{loadsSummary.totalWatts} W</div>
                  <div style={{ fontSize: '10.5px', color: '#f59e0b' }}>
                    {(loadsSummary.totalWatts / 12.8).toFixed(1)} A @ 12.8V
                  </div>
                </td>
                <td colSpan={2} style={{ textAlign: 'center', fontSize: '10.5px', color: '#94a3b8' }}>
                  {loadsSummary.activeCount} / {loadsSummary.count} ativos
                </td>
                <td
                  style={{
                    textAlign: 'right',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px'
                  }}
                  id="loads-table-total-val"
                >
                  <div>{loadsSummary.totalWh} Wh/dia</div>
                  <div style={{ fontSize: '11.5px', color: '#38bdf8' }}>
                    {loadsSummary.totalAh} Ah/dia @ 12.8V
                  </div>
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Rodapé de Ações do Modal */}
        <div
          className="modal-footer-actions"
          style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                if (window.confirm('Deseja restaurar os padrões de fábrica do consumo? Isso irá apagar/substituir todas as cargas cadastradas atualmente.')) {
                  resetAppliances();
                }
              }}
              title="Restaura a lista recomendada de fábrica"
            >
              🔄 Restaurar Padrões de Fábrica
            </button>
          </div>
          <button type="button" className="icon-btn accent" onClick={closeModal}>
            ✅ Concluir e Atualizar Balanço
          </button>
        </div>
      </div>
    </div>
  );
};

