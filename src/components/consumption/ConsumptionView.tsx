import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet } from '../../data/db';
import { useApplianceLocks } from '../../hooks/useApplianceLocks';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import {
  getDefaultHoursForCatalogId,
  isSchematicConsumerNode,
  matchesApplianceForSchematicNode,
} from '../../utils/electricalCatalog';

type LoadsSortKey = 'enabled' | 'name' | 'watts' | 'hours' | 'qty' | 'wh';

export const ConsumptionView: React.FC = () => {
  const isLight = useIsLightTheme();
  const {
    openModal,
    setViewMode,
    activeFridgePreset,
    activeBatteryPreset,
    appliances,
    loadsSummary,
    energyStats,
    batteryPerformance,
    b2bCharger,
    toggleB2BEngine,
    setB2BEngineHours,
    usinaCharger,
    toggleUsinaAC,
    addAppliance,
    updateAppliance,
    removeAppliance,
    resetAppliances,
    flashToast
  } = useSolar();

  const [name, setName] = useState('');
  const [watts, setWatts] = useState('');
  const [hours, setHours] = useState('');
  const [qty, setQty] = useState('1');
  const [sortKey, setSortKey] = useState<LoadsSortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const hasCleanedDuplicatesRef = useRef(false);
  const { getLockReason } = useApplianceLocks();
  const [missingSchematicLoads, setMissingSchematicLoads] = useState<
    Array<{ catalogId: string; label: string; watts: number; hours: number; qty: number }>
  >([]);

  // Remove eventuais duplicatas exatas já salvas na lista de consumo
  useEffect(() => {
    if (hasCleanedDuplicatesRef.current || appliances.length === 0) return;
    hasCleanedDuplicatesRef.current = true;
    const seen = new Set<string>();
    const dupIds: string[] = [];
    for (const app of appliances) {
      const key = `${app.name.trim().toLowerCase()}|${app.watts}|${app.hours}|${app.qty}`;
      if (seen.has(key)) {
        dupIds.push(app.id);
      } else {
        seen.add(key);
      }
    }
    if (dupIds.length > 0) {
      dupIds.forEach((id) => removeAppliance(id));
    }
  }, [appliances, removeAppliance]);

  // Apenas detecta itens do esquema elétrico ausentes no cálculo (sem auto-inserir em loop)
  useEffect(() => {
    let cancelled = false;
    dbGet<{
      nodes?: Array<{
        data?: { catalogId?: string; category?: string; label?: string; watts?: number; isSource?: boolean; isEnabled?: boolean };
      }>;
    }>('doblo_electrical_planar_v1').then((saved) => {
      if (cancelled || !saved?.nodes) return;
      const grouped = new Map<string, { catalogId: string; label: string; watts: number; hours: number; qty: number }>();

      for (const node of saved.nodes) {
        const d = node.data;
        if (!d?.label || !isSchematicConsumerNode(d)) continue;
        const cid = d.catalogId || '';
        const key = (cid && !cid.startsWith('custom_')) ? cid : d.label.toLowerCase();
        const existing = grouped.get(key);
        if (existing) {
          existing.qty += 1;
        } else {
          grouped.set(key, {
            catalogId: cid,
            label: d.label,
            watts: d.watts || 0,
            hours: getDefaultHoursForCatalogId(cid, activeFridgePreset?.dailyHours || 10),
            qty: 1,
          });
        }
      }

      const missing: Array<{ catalogId: string; label: string; watts: number; hours: number; qty: number }> = [];
      for (const item of grouped.values()) {
        const exists = appliances.some((a) =>
          matchesApplianceForSchematicNode(a.name, item.catalogId, item.label)
        );
        if (!exists) {
          missing.push(item);
        }
      }
      setMissingSchematicLoads(missing);
    });
    return () => {
      cancelled = true;
    };
  }, [appliances, activeFridgePreset]);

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
        return (
          (a.enabled === b.enabled ? 0 : a.enabled ? 1 : -1) * dir ||
          a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
        );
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

  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: '20px 24px 36px',
        background: isLight ? '#f1f5f9' : 'var(--bg-canvas, #0b1120)',
        color: isLight ? '#0f172a' : 'var(--text-primary, #f8fafc)',
      }}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Cabeçalho da Tela */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '12px',
            borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.18)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: isLight ? '#0f172a' : '#f8fafc' }}>
              🔌 Calculadora &amp; Consumo de Cargas (Motorhome Doblò)
            </h2>
            <div style={{ fontSize: '12px', color: isLight ? '#475569' : 'var(--text-muted)', marginTop: '3px' }}>
              Insira o consumo (Watts), horas por dia e quantidade de cada equipamento · Bateria {activeBatteryPreset?.name || 'Kingbo LiFePO4 560Ah'}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                className="icon-btn"
                onClick={toggleB2BEngine}
                style={{
                  borderColor: b2bCharger.isEngineRunning ? (isLight ? '#0284c7' : 'rgba(56, 189, 248, 0.6)') : undefined,
                  background: b2bCharger.isEngineRunning ? (isLight ? 'rgba(14, 165, 233, 0.14)' : 'rgba(14, 165, 233, 0.2)') : undefined,
                  color: b2bCharger.isEngineRunning ? (isLight ? '#0369a1' : '#7dd3fc') : undefined,
                }}
                title="Ligar/desligar Alternador B2B"
              >
                {b2bCharger.isEngineRunning ? '🚗⚡ Alternador Ligado' : '🚗 Alternador Desligado'}
              </button>
              {b2bCharger.isEngineRunning && (
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    color: isLight ? '#334155' : '#cbd5e1',
                    background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.75)',
                    border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(56, 189, 248, 0.45)',
                    borderRadius: '6px',
                    padding: '4px 7px',
                  }}
                  title="Horas por dia com o carro ligado recarregando via B2B"
                >
                  <input
                    type="number"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={b2bCharger.engineHoursPerDay || 1}
                    onChange={(e) => setB2BEngineHours(Math.max(0.5, Math.min(12, parseFloat(e.target.value) || 0.5)))}
                    style={{
                      width: '44px',
                      background: 'transparent',
                      border: 'none',
                      color: isLight ? '#0284c7' : '#38bdf8',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      textAlign: 'center',
                      outline: 'none',
                    }}
                  />
                  <span>h/dia</span>
                </label>
              )}
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleUsinaAC}
              style={{
                borderColor: usinaCharger.isConnectedAC ? (isLight ? '#059669' : 'rgba(52, 211, 153, 0.6)') : undefined,
                background: usinaCharger.isConnectedAC ? (isLight ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.2)') : undefined,
                color: usinaCharger.isConnectedAC ? (isLight ? '#047857' : '#6ee7b7') : undefined,
              }}
              title="Ligar/desligar Fonte Usina AC (Shore Power 110/220V)"
            >
              {usinaCharger.isConnectedAC ? `🔌⚡ Usina (${usinaCharger.chargingAmps}A)` : '🔌 Usina Desligada'}
            </button>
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
            <button
              type="button"
              className="icon-btn accent"
              onClick={() => setViewMode('electrical_planar')}
              title="Ir para o Esquemático Elétrico Planar"
            >
              ⚡ Ir para Elétrica &rarr;
            </button>
          </div>
        </div>

        {/* Resumo do Balanço Energético Diário em 4 Cartões */}
        <div className="loads-kpi-grid">
          <div className="loads-kpi-card">
            <div className="kpi-label">⚡ GERAÇÃO TOTAL (SOLAR + B2B + USINA)</div>
            <div className="kpi-value text-cyan" id="loads-kpi-solar">
              {batteryPerformance.dailyWhGenerated} Wh/dia
            </div>
            <div className="kpi-sub" id="loads-kpi-solar-sub" style={{ lineHeight: 1.35 }}>
              <div>
                {batteryPerformance.dailyAhInjected} Ah/dia · ☀️ {batteryPerformance.solarDailyWh ?? batteryPerformance.dailyWhGenerated} Wh (
                {batteryPerformance.solarWattsLimited ?? energyStats.effectiveWatts}W ×{' '}
                {(batteryPerformance.solarWattsLimited ?? energyStats.effectiveWatts) > 0
                  ? +(((batteryPerformance.solarDailyWh ?? batteryPerformance.dailyWhGenerated) / (batteryPerformance.solarWattsLimited ?? energyStats.effectiveWatts))).toFixed(1)
                  : 5.2}h)
              </div>
              {batteryPerformance.isSolarMpptLimited && (
                <div style={{ color: '#fbbf24', fontSize: '10px', marginTop: '2px' }}>
                  ⚠️ Limitado pelo MPPT ({batteryPerformance.mpptMaxWatts}W máx de {energyStats.effectiveWatts}W das placas)
                </div>
              )}
              {((batteryPerformance.b2bDailyWh || 0) > 0 || (batteryPerformance.usinaDailyWh || 0) > 0) && (
                <div style={{ color: '#6ee7b7', fontSize: '10px', marginTop: '2px' }}>
                  {(batteryPerformance.b2bDailyWh || 0) > 0 && `🚗 +${batteryPerformance.b2bDailyWh} Wh (${batteryPerformance.b2bDailyAh} Ah)`}
                  {(batteryPerformance.b2bDailyWh || 0) > 0 && (batteryPerformance.usinaDailyWh || 0) > 0 && ' · '}
                  {(batteryPerformance.usinaDailyWh || 0) > 0 && `🔌 +${batteryPerformance.usinaDailyWh} Wh (${batteryPerformance.usinaDailyAh} Ah)`}
                </div>
              )}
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
              {(batteryPerformance.daysRainAutonomyWithEngine ?? batteryPerformance.daysRainAutonomy) >= 999
                ? 'Infinita ♾️'
                : `${Math.round((batteryPerformance.daysRainAutonomyWithEngine ?? batteryPerformance.daysRainAutonomy) * 24)} horas`}
            </div>
            <div className="kpi-sub">
              {(batteryPerformance.daysRainAutonomyWithEngine ?? batteryPerformance.daysRainAutonomy) >= 999
                ? `Suprida por Alternador/Usina (${Math.round(batteryPerformance.daysRainAutonomy * 24)}h só bateria)`
                : `${batteryPerformance.daysRainAutonomyWithEngine ?? batteryPerformance.daysRainAutonomy} dias · ${activeBatteryPreset?.capacityAh || 560}Ah (${batteryPerformance.batUsableWh} Wh)`}
            </div>
          </div>
        </div>

        {/* Alerta de sincronização com o Esquema Elétrico */}
        {missingSchematicLoads.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.4)'
            }}
          >
            <span style={{ fontSize: '12px', color: '#e0f2fe' }}>
              ⚡ Há <strong>{missingSchematicLoads.length}</strong> equipamento(s) no <strong>Esquema Elétrico</strong> que ainda não estão no cálculo ({missingSchematicLoads.map((m) => m.label).join(', ')}).
            </span>
            <button
              type="button"
              className="preset-chip"
              style={{ background: '#0284c7', borderColor: '#38bdf8', color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}
              onClick={() => {
                missingSchematicLoads.forEach((m) => {
                  addAppliance(m.label, m.watts, m.hours, m.qty);
                });
                setMissingSchematicLoads([]);
              }}
            >
              + Importar para o Cálculo
            </button>
          </div>
        )}

        {/* Formulário de Inserção de Novo Equipamento */}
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
              <label htmlFor="input-load-hours">Horas/Dia:</label>
              <input
                type="number"
                id="input-load-hours"
                min="0"
                max="24"
                step="any"
                placeholder="Ex: 8"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                required
              />
            </div>
            <div className="loads-form-group">
              <label htmlFor="input-load-qty">Qtd:</label>
              <input
                type="number"
                id="input-load-qty"
                min="1"
                max="50"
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
                `${activeFridgePreset?.name || 'Geladeira Resfriar 45Lt Quadrivolt'} (12V Compressor)`,
                activeFridgePreset?.ratedWatts || activeFridgePreset?.powerEcoWatts || 50,
                activeFridgePreset?.dailyHours || 10,
                1
              )}
              title="Adicionar carga da geladeira ativa configurada nos presets"
            >
              + ❄️ {activeFridgePreset?.model || 'Resfriar 45L'} ({activeFridgePreset?.powerEcoWatts || 50}W · {activeFridgePreset?.dailyHours || 10}h)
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
          </div>
        </div>

        {/* Tabela do Editor de Cargas */}
        <div className="loads-table-container" style={{ maxHeight: 'none' }}>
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
                  style={{ width: '150px', textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}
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
                        app.name.toLowerCase().includes('ar condicionado') ||
                        app.name.toLowerCase().includes('starlink') ||
                        app.name.toLowerCase().includes('24ms500') ||
                        app.name.toLowerCase().includes('24g411b') ||
                        app.name.toLowerCase().includes('27ms500') ||
                        app.name.toLowerCase().includes('27g411b') ||
                        app.name.toLowerCase().includes('ultragear') ||
                        app.name.toLowerCase().includes('ventilador') ||
                        app.name.toLowerCase().includes('monitor lg')) && (
                        <span
                          title="Equipamento do sistema elétrico da van"
                          style={{
                            fontSize: '9px',
                            fontWeight: 800,
                            color: isLight ? '#0369a1' : '#38bdf8',
                            background: isLight ? 'rgba(14, 165, 233, 0.12)' : 'rgba(56, 189, 248, 0.14)',
                            border: isLight ? '1px solid rgba(2, 132, 199, 0.35)' : '1px solid rgba(56, 189, 248, 0.35)',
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
                          color: isLight ? '#0f172a' : '#f8fafc',
                          width: '100%',
                          fontWeight: 600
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
                        background: isLight ? '#f8fafc' : 'rgba(0,0,0,0.25)',
                        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)',
                        color: isLight ? '#0f172a' : '#f8fafc',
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
                      min={0}
                      max={24}
                      step="0.5"
                      onChange={(e) => updateAppliance(app.id, { hours: parseFloat(e.target.value) || 0 })}
                      style={{
                        background: isLight ? '#f8fafc' : 'rgba(0,0,0,0.25)',
                        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)',
                        color: isLight ? '#0f172a' : '#f8fafc',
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
                        background: isLight ? '#f8fafc' : 'rgba(0,0,0,0.25)',
                        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)',
                        color: isLight ? '#0f172a' : '#f8fafc',
                        width: '50px',
                        textAlign: 'center',
                        borderRadius: '4px',
                        padding: '2px 4px'
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: isLight ? '#0f172a' : '#f8fafc' }}>
                    {(() => {
                      const rowWh = app.whPerDay ?? Math.round(app.watts * app.hours * app.qty);
                      const rowAh = (rowWh / 12.8).toFixed(1);
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.25 }}>
                          <span style={{ fontWeight: 600 }}>{rowWh} Wh/dia</span>
                          <span style={{ fontSize: '10px', color: isLight ? '#0284c7' : '#38bdf8' }}>{rowAh} Ah/dia</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {(() => {
                      const lockReason = getLockReason(app);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (lockReason) {
                              flashToast(`🔒 ${app.name}: ${lockReason}`);
                              return;
                            }
                            removeAppliance(app.id);
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: lockReason ? '#f59e0b' : '#ef4444',
                            cursor: lockReason ? 'not-allowed' : 'pointer',
                            opacity: lockReason ? 0.75 : 1,
                            fontSize: '15px'
                          }}
                          title={lockReason ?? 'Excluir equipamento'}
                        >
                          {lockReason ? '🔒' : '🗑️'}
                        </button>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="loads-total-row">
                <td colSpan={2} style={{ textAlign: 'right', fontWeight: 700, color: isLight ? '#0f172a' : '#f1f5f9' }}>
                  TOTAL GERAL ATIVO:
                </td>
                <td
                  style={{
                    textAlign: 'center',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    color: isLight ? '#b45309' : '#fbbf24'
                  }}
                  title="Soma das potências e corrente máxima simultânea @ 12.8V"
                >
                  <div>{loadsSummary.totalWatts} W</div>
                  <div style={{ fontSize: '10.5px', color: isLight ? '#d97706' : '#f59e0b' }}>
                    {(loadsSummary.totalWatts / 12.8).toFixed(1)} A @ 12.8V
                  </div>
                </td>
                <td colSpan={2} style={{ textAlign: 'center', fontSize: '10.5px', color: isLight ? '#475569' : '#94a3b8' }}>
                  {loadsSummary.activeCount} / {loadsSummary.count} ativos
                </td>
                <td
                  style={{
                    textAlign: 'right',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    color: isLight ? '#0f172a' : '#f8fafc'
                  }}
                  id="loads-table-total-val"
                >
                  <div>{loadsSummary.totalWh} Wh/dia</div>
                  <div style={{ fontSize: '11.5px', color: isLight ? '#0284c7' : '#38bdf8' }}>
                    {loadsSummary.totalAh} Ah/dia @ 12.8V
                  </div>
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
