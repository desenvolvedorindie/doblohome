import React, { useState, useMemo, useEffect } from 'react';
import { useSolar } from '../../context/SolarContext';
import { useProject } from '../../context/ProjectContext';
import { calculateWeightBalance, WeightCategory } from '../../utils/weightCalculator';
import { estimateHumanFigureWeightKg } from '../../types/solar';
import { SearchIcon, ScaleIcon } from '../layout/IdeIcons';
import { CenterOfGravityAxesChart } from './CenterOfGravityAxesChart';
import { SsfRiskDetailModal } from './SsfRiskDetailModal';
import { dbGet } from '../../data/db';
import { STORAGE_KEY_DIAGRAM } from '../electrical/planar/planarNodeNormalizers';
import { ElectricalBomSummary, calculateElectricalBom } from '../../utils/electrical/bomAndFuseSync';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export const WeightsView: React.FC = () => {
  const isLight = useIsLightTheme();
  const wt = isLight
    ? {
        cardBg: '#ffffff',
        stripBg: '#ffffff',
        border: '#cbd5e1',
        borderSubtle: '#e2e8f0',
        text: '#0f172a',
        textSecondary: '#334155',
        textMuted: '#475569',
        accent: '#0284c7',
        green: '#059669',
        red: '#dc2626',
        amber: '#b45309',
        orange: '#c2410c',
        chipBg: '#f1f5f9',
        chipBorder: '#cbd5e1',
        trackBg: '#e2e8f0',
        rowStripe: 'rgba(15, 23, 42, 0.025)',
        alertText: '#334155',
        alertStrong: '#991b1b',
        shadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
      }
    : {
        cardBg: 'rgba(15, 23, 42, 0.75)',
        stripBg: '#090e17',
        border: '#1e293b',
        borderSubtle: 'rgba(255, 255, 255, 0.05)',
        text: '#f8fafc',
        textSecondary: '#cbd5e1',
        textMuted: '#94a3b8',
        accent: '#38bdf8',
        green: '#34d399',
        red: '#f87171',
        amber: '#f59e0b',
        orange: '#fb923c',
        chipBg: '#1e293b',
        chipBorder: '#334155',
        trackBg: '#1e293b',
        rowStripe: 'rgba(255, 255, 255, 0.015)',
        alertText: '#cbd5e1',
        alertStrong: '#fca5a5',
        shadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
      };
  const {
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    stackLevels,
    level1,
    level2,
    energyStats,
    activePanelPreset,
    cargoBox,
    cabinCargoItems,
    updateCabinCargoItem,
    activeCargoBoxPreset,
    waterTank,
    underbodyWaterTank,
    awning,
    showerTent,
    airConditioner,
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    humanFigures,
    updateHumanFigure,
    slideRailType,
    rackJointType,
    openModal,
    isWaterWeightFull: isWaterFull,
    setIsWaterWeightFull: setIsWaterFull,
    isUnderbodyWaterWeightFull: isUnderbodyWaterFull,
    setIsUnderbodyWaterWeightFull: setIsUnderbodyWaterFull,
    isCargoBoxWeightFull: isCargoBoxFull,
    setIsCargoBoxWeightFull: setIsCargoBoxFull,
    isPortaPottiWeightFull: isPortaPottiFull,
    setIsPortaPottiWeightFull: setIsPortaPottiFull,
    includeOccupantsInWeight: includeOccupants,
    setIncludeOccupantsInWeight: setIncludeOccupants,
  } = useSolar();

  const { currentProject } = useProject();
  const [activeMainTab, setActiveMainTab] = useState<'list' | 'axes' | 'kpis'>('list');
  const [showSsfModal, setShowSsfModal] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<WeightCategory | 'all'>('all');
  const [search, setSearch] = useState<string>('');
  const [electricalBom, setElectricalBom] = useState<ElectricalBomSummary | null>(null);

  useEffect(() => {
    let active = true;
    dbGet<{ nodes?: any[]; edges?: any[] }>(STORAGE_KEY_DIAGRAM)
      .then((diagram) => {
        if (!active) return;
        if (diagram && Array.isArray(diagram.nodes) && Array.isArray(diagram.edges)) {
          setElectricalBom(calculateElectricalBom(diagram.nodes, diagram.edges));
        } else {
          setElectricalBom(null);
        }
      })
      .catch(() => {
        if (active) setElectricalBom(null);
      });
    return () => {
      active = false;
    };
  }, [currentProject?.id]);

  const summary = useMemo(() => {
    return calculateWeightBalance({
      structureMaterial,
      steelProfileUnit,
      metalonThickness40,
      metalonThickness30,
      stackLevels,
      panelCount: energyStats.panelCount || 4,
      level1,
      level2,
      activePanelPreset,
      cargoBox,
      activeCargoBoxPreset,
      waterTank,
      underbodyWaterTank,
      awning,
      showerTent,
      airConditioner,
      internalGrid,
      internalBoxes,
      activeBatteryPreset,
      activeMpptPreset,
      activeB2bPreset,
      activeFridgePreset,
      activePortaPottiPreset,
      activeStovePreset,
      activeSinkPreset,
      batteryPresets,
      mpptPresets,
      b2bPresets,
      fridgePresets,
      portaPottiPresets,
      stovePresets,
      sinkPresets,
      b2bCharger,
      usinaCharger,
      humanFigures,
      includeOccupants,
      cabinCargoItems,
      slideRailType,
      rackJointType,
      isWaterFull,
      isUnderbodyWaterFull,
      isPortaPottiFull,
      isCargoBoxFull,
      electricalBom,
    });
  }, [
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    stackLevels,
    level1,
    level2,
    energyStats.panelCount,
    activePanelPreset,
    cargoBox,
    activeCargoBoxPreset,
    waterTank,
    underbodyWaterTank,
    awning,
    showerTent,
    airConditioner,
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    humanFigures,
    includeOccupants,
    cabinCargoItems,
    slideRailType,
    rackJointType,
    isWaterFull,
    isUnderbodyWaterFull,
    isPortaPottiFull,
    isCargoBoxFull,
    electricalBom,
  ]);

  const filteredItems = useMemo(() => {
    return summary.items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.specification.toLowerCase().includes(search.toLowerCase()) ||
        item.location.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [summary.items, selectedCategory, search]);

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {
      all: summary.activeTotalKg,
      roof: summary.roofTotalKg,
      furniture: summary.furnitureTotalKg,
      electrical: summary.electricalTotalKg,
      appliances: summary.appliancesTotalKg,
      water: summary.waterTotalKg,
      occupants: summary.occupantsTotalKg,
      cabin_cargo: summary.cabinCargoTotalKg,
      hitch: summary.hitchTotalKg,
    };
    return map;
  }, [summary]);

  const getStatusColor = (pct: number) => {
    if (pct > 100) return '#ef4444';
    if (pct > 80) return '#f59e0b';
    return '#10b981';
  };

  return (
    <div
      className="weights-view-container"
      style={{
        position: 'absolute',
        inset: 0,
        overflowY: 'auto',
        padding: '20px 24px 60px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        boxSizing: 'border-box'
      }}
    >
      {/* ── Toolbar Superior ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          paddingBottom: '16px',
          borderBottom: `1px solid ${wt.border}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: wt.accent,
            }}
          >
            <ScaleIcon size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: wt.text }}>
              Balanço de Peso & Distribuição de Cargas
            </h1>
            <p style={{ fontSize: '12.5px', color: wt.textMuted, margin: '2px 0 0' }}>
              Estimativa do peso de todos os elementos e sistemas instalados na Fiat Doblò.
            </p>
          </div>
        </div>

        {/* Toggles operacionais */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {waterTank.enabled && (
            <button
              type="button"
              className="welcome-btn welcome-btn-secondary"
              style={{
                height: '34px',
                padding: '0 12px',
                fontSize: '12.5px',
                background: isWaterFull ? 'rgba(56, 189, 248, 0.15)' : (isLight ? '#ffffff' : '#1e293b'),
                borderColor: isWaterFull ? (isLight ? '#0284c7' : '#38bdf8') : (isLight ? '#cbd5e1' : '#334155'),
                color: isWaterFull ? (isLight ? '#0369a1' : '#38bdf8') : (isLight ? '#334155' : '#cbd5e1'),
              }}
              onClick={() => setIsWaterFull(!isWaterFull)}
              title="Alternar entre peso seco e peso com tanque de água do teto cheio"
            >
              <span>💧</span>
              <span>Água Teto: {isWaterFull ? 'Cheio' : 'Vazio'}</span>
            </button>
          )}

          {underbodyWaterTank?.enabled && (
            <button
              type="button"
              className="welcome-btn welcome-btn-secondary"
              style={{
                height: '34px',
                padding: '0 12px',
                fontSize: '12.5px',
                background: isUnderbodyWaterFull ? 'rgba(56, 189, 248, 0.15)' : (isLight ? '#ffffff' : '#1e293b'),
                borderColor: isUnderbodyWaterFull ? (isLight ? '#0284c7' : '#38bdf8') : (isLight ? '#cbd5e1' : '#334155'),
                color: isUnderbodyWaterFull ? (isLight ? '#0369a1' : '#38bdf8') : (isLight ? '#334155' : '#cbd5e1'),
              }}
              onClick={() => setIsUnderbodyWaterFull(!isUnderbodyWaterFull)}
              title="Alternar entre peso seco e peso com caixa d'água sob o assoalho cheia"
            >
              <span>💧</span>
              <span>Água Assoalho: {isUnderbodyWaterFull ? 'Cheio' : 'Vazio'}</span>
            </button>
          )}

          <button
            type="button"
            className="welcome-btn welcome-btn-secondary"
            style={{
              height: '34px',
              padding: '0 12px',
              fontSize: '12.5px',
              background: includeOccupants ? (isLight ? 'rgba(99, 102, 241, 0.14)' : 'rgba(99, 102, 241, 0.18)') : (isLight ? '#ffffff' : '#1e293b'),
              borderColor: includeOccupants ? (isLight ? '#4f46e5' : '#818cf8') : (isLight ? '#cbd5e1' : '#334155'),
              color: includeOccupants ? (isLight ? '#3730a3' : '#a5b4fc') : (isLight ? '#334155' : '#cbd5e1'),
            }}
            onClick={() => setIncludeOccupants(!includeOccupants)}
            title="Incluir ou excluir todos os ocupantes/bonecos no balanço de carga e CG"
          >
            <span>👥</span>
            <span>
              Ocupantes ({humanFigures.filter((f) => f.includeInWeight !== false).length}/{humanFigures.length}):{' '}
              {includeOccupants ? `${summary.occupantsTotalKg} kg` : 'Fora'}
            </span>
          </button>

          {includeOccupants && humanFigures.slice(0, 3).map((fig, idx) => {
            const isIncluded = fig.includeInWeight !== false;
            const kg = estimateHumanFigureWeightKg(fig);
            const icon = fig.type === 'woman' ? '👩' : fig.type === 'child' ? '🧒' : '👨';
            const seatName = idx === 0 ? 'Motorista' : idx === 1 ? 'Passageiro' : 'Ocupante 3';
            const label = fig.label || seatName;
            return (
              <button
                key={fig.id}
                type="button"
                className="welcome-btn welcome-btn-secondary"
                style={{
                  height: '34px',
                  padding: '0 10px',
                  fontSize: '12px',
                  background: isIncluded ? (isLight ? 'rgba(99, 102, 241, 0.12)' : 'rgba(99, 102, 241, 0.14)') : (isLight ? '#ffffff' : '#1e293b'),
                  borderColor: isIncluded ? (isLight ? '#4f46e5' : '#6366f1') : (isLight ? '#cbd5e1' : '#334155'),
                  color: isIncluded ? (isLight ? '#3730a3' : '#c7d2fe') : (isLight ? '#64748b' : '#64748b'),
                  opacity: isIncluded ? 1 : 0.72,
                }}
                onClick={() => updateHumanFigure(fig.id, { includeInWeight: !isIncluded })}
                title={`${isIncluded ? 'Remover' : 'Incluir'} ${label} (${kg} kg) no cálculo de peso`}
              >
                <span>{icon}</span>
                <span>#{idx + 1} {label}: {isIncluded ? `${kg} kg` : 'Fora'}</span>
              </button>
            );
          })}

          <button
            type="button"
            className="welcome-btn welcome-btn-secondary"
            style={{
              height: '34px',
              padding: '0 12px',
              fontSize: '12.5px',
              background: isPortaPottiFull ? 'rgba(245, 158, 11, 0.15)' : (isLight ? '#ffffff' : '#1e293b'),
              borderColor: isPortaPottiFull ? (isLight ? '#d97706' : '#f59e0b') : (isLight ? '#cbd5e1' : '#334155'),
              color: isPortaPottiFull ? (isLight ? '#b45309' : '#fbbf24') : (isLight ? '#334155' : '#cbd5e1'),
            }}
            onClick={() => setIsPortaPottiFull(!isPortaPottiFull)}
            title="Alternar estado de carga do reservatório do sanitário"
          >
            <span>🚽</span>
            <span>Porta Potti: {isPortaPottiFull ? 'Cheio' : 'Vazio'}</span>
          </button>

          {cargoBox.enabled && (
            <button
              type="button"
              className="welcome-btn welcome-btn-secondary"
              style={{
                height: '34px',
                padding: '0 12px',
                fontSize: '12.5px',
                background: isCargoBoxFull ? 'rgba(245, 158, 11, 0.15)' : (isLight ? '#ffffff' : '#1e293b'),
                borderColor: isCargoBoxFull ? (isLight ? '#d97706' : '#f59e0b') : (isLight ? '#cbd5e1' : '#334155'),
                color: isCargoBoxFull ? (isLight ? '#b45309' : '#fbbf24') : (isLight ? '#334155' : '#cbd5e1'),
              }}
              onClick={() => setIsCargoBoxFull(!isCargoBoxFull)}
              title="Alternar entre baú de teto vazio (apenas tara) e cheio (tara + itens cadastrados)"
            >
              <span>{isCargoBoxFull ? '🧰' : '📭'}</span>
              <span>Baú: {isCargoBoxFull ? 'Cheio' : 'Vazio'}</span>
            </button>
          )}

          {/* Botão de Atalho Rápido para Itens no Interior da Doblò */}
          <button
            type="button"
            className="welcome-btn welcome-btn-secondary"
            style={{
              height: '34px',
              padding: '0 12px',
              fontSize: '12.5px',
              background: isLight ? 'rgba(234, 88, 12, 0.1)' : 'rgba(249, 115, 22, 0.14)',
              borderColor: isLight ? 'rgba(234, 88, 12, 0.45)' : 'rgba(249, 115, 22, 0.45)',
              color: isLight ? '#c2410c' : '#fb923c',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onClick={() => openModal('cabin-items')}
            title="Cadastrar moto (ex: Pop 100), bike, malas e cargas transportadas dentro da Doblò"
          >
            <span>🚐</span>
            <span>Interior Doblò: {summary.cabinCargoTotalKg} kg</span>
            <span
              style={{
                fontSize: '10px',
                padding: '1px 6px',
                borderRadius: '999px',
                background: isLight ? 'rgba(234, 88, 12, 0.18)' : 'rgba(249, 115, 22, 0.28)',
                color: isLight ? '#9a3412' : '#ffedd5',
                fontWeight: 800,
              }}
            >
              {cabinCargoItems.filter((it) => it.enabled !== false).length}
            </span>
          </button>

          {/* Botão de Atalho Rápido para Itens do Baú */}
          <button
            type="button"
            className="welcome-btn welcome-btn-secondary"
            style={{
              height: '34px',
              padding: '0 12px',
              fontSize: '12.5px',
              background: summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.15)' : (isLight ? 'rgba(14, 165, 233, 0.1)' : 'rgba(56, 189, 248, 0.12)'),
              borderColor: summary.isCargoBoxOverloaded ? '#ef4444' : (isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.35)'),
              color: summary.isCargoBoxOverloaded ? (isLight ? '#dc2626' : '#f87171') : (isLight ? '#0369a1' : '#38bdf8'),
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
            onClick={() => openModal('cargo-items')}
            title="Gerenciar itens e bagagens cadastradas no baú de teto"
          >
            <span>🎒</span>
            <span>Baú: {summary.cargoBoxItemsWeightKg} kg / {summary.cargoBoxMaxLoadKg} kg</span>
            <span
              style={{
                fontSize: '10px',
                padding: '1px 6px',
                borderRadius: '999px',
                background: summary.isCargoBoxOverloaded ? '#ef4444' : (isLight ? 'rgba(2, 132, 199, 0.18)' : 'rgba(56, 189, 248, 0.25)'),
                color: summary.isCargoBoxOverloaded ? '#fff' : (isLight ? '#0369a1' : '#bae6fd'),
                fontWeight: 800,
              }}
            >
              {(cargoBox.items || []).filter((it) => it.enabled !== false).length}
            </span>
          </button>

          <button
            type="button"
            className="welcome-btn welcome-btn-primary"
            style={{ height: '34px', padding: '0 14px', fontSize: '12.5px', minWidth: 'auto' }}
            onClick={() => window.print()}
          >
            <span>📄</span>
            <span>Imprimir Relatório</span>
          </button>
        </div>
      </div>

      {/* ── Mini Barra de Indicadores Resumidos (Sempre Visível) ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          background: wt.stripBg,
          padding: '12px 16px',
          borderRadius: '10px',
          border: `1px solid ${wt.border}`,
          boxShadow: wt.shadow,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>⚖️</span>
          <div>
            <div style={{ fontSize: '11px', color: wt.textMuted }}>Carga Total Ativa</div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: summary.isVehicleOverloaded ? wt.red : wt.text }}>
              {summary.activeTotalKg} kg{' '}
              <span style={{ fontSize: '11px', color: wt.textMuted, fontWeight: 500 }}>
                / {summary.dobloPayloadLimitKg} kg ({summary.payloadUsagePct}%)
              </span>
            </div>
          </div>
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
          title={`Peso Bruto Total (PBT): Tara Fiat Doblò (${summary.dobloBaseMassKg} kg) + Carga Ativa (${summary.activeTotalKg} kg)`}
        >
          <span style={{ fontSize: '20px' }}>🚙</span>
          <div>
            <div style={{ fontSize: '11px', color: wt.textMuted }}>Peso Total c/ Doblò (PBT)</div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: summary.isVehicleOverloaded ? wt.red : wt.text }}>
              {summary.totalVehicleWeightKg} kg{' '}
              <span style={{ fontSize: '11px', color: wt.textMuted, fontWeight: 500 }}>
                / {summary.dobloPbtLimitKg} kg ({summary.pbtUsagePct}%)
              </span>
            </div>
            <div style={{ fontSize: '10px', color: wt.textMuted }}>
              Tara {summary.dobloBaseMassKg} kg + Carga {summary.activeTotalKg} kg
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>🚐</span>
          <div>
            <div style={{ fontSize: '11px', color: wt.textMuted }}>Carga no Teto</div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: summary.isRoofOverloaded ? wt.red : wt.accent }}>
              {summary.roofTotalKg} kg{' '}
              <span style={{ fontSize: '11px', color: wt.textMuted, fontWeight: 500 }}>
                / 100 kg ({summary.roofDynamicUsagePct}%)
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>🎯</span>
          <div>
            <div style={{ fontSize: '11px', color: wt.textMuted }}>Centro de Gravidade (Y)</div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: wt.green }}>
              {summary.cg.combinedCg.yMm} mm{' '}
              <span style={{ fontSize: '11px', color: wt.textMuted, fontWeight: 500 }}>
                (Piso: {summary.floorSharePct}% | Teto: {summary.roofSharePct}%)
              </span>
            </div>
          </div>
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => setActiveMainTab('kpis')}
          title={`${summary.speedLimits.limitingReason} (Clique para ver detalhes na aba Balanço Geral)`}
        >
          <span style={{ fontSize: '20px' }}>🏎️</span>
          <div>
            <div style={{ fontSize: '11px', color: wt.textMuted }}>Vel. Máx. Recomendada</div>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 800,
                color:
                  summary.speedLimits.recommendedCruiseMaxKmh < 90
                    ? wt.red
                    : summary.speedLimits.recommendedCruiseMaxKmh < 105
                    ? wt.amber
                    : wt.accent,
              }}
            >
              {summary.speedLimits.recommendedCruiseMaxKmh} km/h{' '}
              <span style={{ fontSize: '11px', color: wt.textMuted, fontWeight: 500 }}>
                (Top ~{summary.speedLimits.theoreticalTopSpeedKmh})
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            background: summary.cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.12)' : 'transparent',
            padding: '4px 8px',
            borderRadius: '6px',
            border: summary.cg.stabilityRating === 'critical' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid transparent',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '20px' }}>🛡️</span>
            <div>
              <div style={{ fontSize: '11px', color: wt.textMuted }}>Estabilidade Dinâmica</div>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color:
                    summary.cg.stabilityRating === 'excellent'
                      ? wt.green
                      : summary.cg.stabilityRating === 'good'
                      ? wt.accent
                      : summary.cg.stabilityRating === 'warning'
                      ? wt.amber
                      : wt.red,
                }}
              >
                {summary.cg.stabilityRating === 'excellent'
                  ? '● Excelente'
                  : summary.cg.stabilityRating === 'good'
                  ? '● Boa'
                  : summary.cg.stabilityRating === 'warning'
                  ? '▲ Atenção Vento'
                  : '⚠️ Risco'}
                {' '}(SSF {summary.cg.effectiveLateralSsf ?? summary.cg.staticStabilityFactor})
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-compact"
            onClick={() => setShowSsfModal(true)}
            style={{
              fontSize: '10.5px',
              padding: '3px 8px',
              fontWeight: 800,
              background: summary.cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.15)',
              borderColor: summary.cg.stabilityRating === 'critical' ? '#ef4444' : wt.accent,
              color: summary.cg.stabilityRating === 'critical' ? wt.red : wt.accent,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
            title="Abrir detalhamento completo do Fator de Estabilidade Estática (SSF)"
          >
            <span>🔍</span>
            <span>Detalhes</span>
          </button>
        </div>
      </div>

      {/* ── Banner de Alerta e Recomendações de Estabilidade (Sempre que em Atenção ou Risco) ── */}
      {(summary.cg.stabilityRating === 'warning' || summary.cg.stabilityRating === 'critical') && (
        <div
          style={{
            background: summary.cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
            border: `1px solid ${summary.cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.45)' : 'rgba(245, 158, 11, 0.45)'}`,
            borderRadius: '10px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
            <span style={{ fontSize: '24px' }}>
              {summary.cg.stabilityRating === 'critical' ? '⚠️' : '▲'}
            </span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 800, color: summary.cg.stabilityRating === 'critical' ? '#f87171' : '#fbbf24' }}>
                {summary.cg.stabilityRating === 'critical'
                  ? 'Alerta Crítico de Rollover: Centro de Gravidade Alto (SSF ' + summary.cg.staticStabilityFactor + ')'
                  : 'Atenção à Estabilidade: Massa Elevada no Teto (SSF ' + summary.cg.staticStabilityFactor + ')'}
              </div>
              <div style={{ fontSize: '11.5px', color: wt.alertText, marginTop: '2px', lineHeight: 1.45 }}>
                {summary.cg.stabilityMessage}{' '}
                {summary.roofSharePct > 25 && (
                  <strong style={{ color: wt.alertStrong }}>
                    O teto concentra {summary.roofSharePct}% da carga total (recomendado &lt; 25%).
                  </strong>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="welcome-btn"
            onClick={() => setShowSsfModal(true)}
            style={{
              padding: '6px 14px',
              fontSize: '11px',
              fontWeight: 800,
              background: summary.cg.stabilityRating === 'critical' ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #d97706, #b45309)',
              borderColor: summary.cg.stabilityRating === 'critical' ? '#f87171' : '#f59e0b',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              minWidth: 'auto',
              height: '32px'
            }}
          >
            <span>🔍</span>
            <span>Ver Detalhamento do Risco (SSF)</span>
          </button>
        </div>
      )}

      {/* ── Navegação por Abas Principais da Tela ── */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          background: wt.cardBg,
          padding: '4px',
          borderRadius: '10px',
          border: `1px solid ${wt.border}`,
          boxShadow: wt.shadow,
          width: 'fit-content',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveMainTab('list')}
          style={{
            border: 'none',
            background: activeMainTab === 'list' ? '#0284c7' : 'transparent',
            color: activeMainTab === 'list' ? '#ffffff' : wt.textMuted,
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: activeMainTab === 'list' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <span>📋</span>
          <span>Listagem de Elementos & Equipamentos</span>
          <span
            style={{
              background: activeMainTab === 'list' ? 'rgba(255,255,255,0.25)' : wt.chipBg,
              color: activeMainTab === 'list' ? '#ffffff' : wt.textSecondary,
              padding: '2px 7px',
              borderRadius: '999px',
              fontSize: '11px',
            }}
          >
            {summary.items.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('axes')}
          style={{
            border: 'none',
            background: activeMainTab === 'axes' ? '#0284c7' : 'transparent',
            color: activeMainTab === 'axes' ? '#ffffff' : wt.textMuted,
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: activeMainTab === 'axes' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <span>📐</span>
          <span>Visualização dos Eixos & Centro de Gravidade</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('kpis')}
          style={{
            border: 'none',
            background: activeMainTab === 'kpis' ? '#0284c7' : 'transparent',
            color: activeMainTab === 'kpis' ? '#ffffff' : wt.textMuted,
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: activeMainTab === 'kpis' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <span>📊</span>
          <span>Balanço Geral & Capacidades</span>
        </button>
      </div>

      {/* ── ABA 1: VISUALIZAÇÃO DOS EIXOS & CENTRO DE GRAVIDADE ── */}
      {activeMainTab === 'axes' && (
        <CenterOfGravityAxesChart
          summary={summary}
          onOpenSsfDetail={() => setShowSsfModal(true)}
          cabinCargoItems={cabinCargoItems}
          onUpdateCabinCargoItem={updateCabinCargoItem}
          onOpenCabinItemsModal={() => openModal('cabin-items')}
          internalGrid={internalGrid}
          internalBoxes={internalBoxes}
        />
      )}

      {/* ── ABA 2: LISTAGEM DE ELEMENTOS & EQUIPAMENTOS ── */}
      {activeMainTab === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Cards de Carga Cadastrada: Baú de Teto + Interior da Doblò */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
          {/* Card de Carga Cadastrada no Baú (Conforme solicitação visual) */}
          <div
            style={{
              padding: '12px 16px',
              background: summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.12)' : wt.cardBg,
              border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.45)' : wt.border}`,
              borderRadius: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              boxShadow: wt.shadow,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: summary.isCargoBoxOverloaded ? wt.red : wt.accent,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  letterSpacing: '0.3px',
                }}
              >
                <span>🎒</span>
                <span>Carga Cadastrada no Baú:</span>
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: summary.isCargoBoxOverloaded ? wt.red : wt.text,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {summary.cargoBoxItemsWeightKg} kg{' '}
                <small style={{ color: wt.textMuted, fontSize: '10px', fontWeight: 600 }}>
                  / {summary.cargoBoxMaxLoadKg} kg
                </small>
              </span>
            </div>

            {/* Barra de Progresso do Baú */}
            <div
              style={{
                width: '100%',
                height: '7px',
                background: wt.trackBg,
                borderRadius: '4px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, summary.cargoBoxPayloadUsagePct)}%`,
                  background: summary.isCargoBoxOverloaded
                    ? '#ef4444'
                    : summary.cargoBoxPayloadUsagePct > 80
                    ? '#f59e0b'
                    : '#10b981',
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: wt.textMuted }}>
                {cargoBox.items?.length || 0} {(cargoBox.items?.length || 0) === 1 ? 'item cadastrado' : 'itens cadastrados'}
                {summary.cargoBoxPayloadUsagePct > 0 && ` (${summary.cargoBoxPayloadUsagePct}% ocupado)`}
                {!cargoBox.enabled && ' • (Baú atualmente desativado no rack)'}
              </span>
              <button
                type="button"
                className="btn-compact primary"
                onClick={() => openModal('cargo-items')}
                style={{
                  fontSize: '11px',
                  padding: '4px 12px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <span>🎒</span>
                <span>Gerenciar Itens &rarr;</span>
              </button>
            </div>
          </div>

          {/* Card de Carga Cadastrada no Interior da Doblò (Corredor / Assoalho) */}
          <div
            style={{
              padding: '12px 16px',
              background: wt.cardBg,
              border: `1px solid ${isLight ? 'rgba(234, 88, 12, 0.35)' : 'rgba(249, 115, 22, 0.35)'}`,
              borderRadius: '10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '8px',
              boxShadow: wt.shadow,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: wt.orange,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  letterSpacing: '0.3px',
                }}
              >
                <span>🚐</span>
                <span>Carga no Interior da Doblò (Corredor / Piso):</span>
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: wt.text,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {summary.cabinCargoTotalKg} kg
              </span>
            </div>

            <div style={{ fontSize: '11px', color: wt.textMuted, lineHeight: 1.4 }}>
              {(() => {
                const activeCabin = cabinCargoItems.filter((it) => it.enabled !== false);
                if (cabinCargoItems.length === 0) {
                  return 'Ideal para cadastrar Moto (ex: Pop 100 entre os armários), bicicleta, malas e cargas no assoalho.';
                }
                if (activeCabin.length === 0) {
                  return `Todos os ${cabinCargoItems.length} itens cadastrados estão desativados no cálculo.`;
                }
                return (
                  activeCabin
                    .slice(0, 3)
                    .map((it) => `${it.name} (${+(it.weightKg * Math.max(1, it.quantity || 1)).toFixed(1)}kg)`)
                    .join(' • ') + (activeCabin.length > 3 ? ` +${activeCabin.length - 3}` : '')
                );
              })()}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: wt.textMuted }}>
                {cabinCargoItems.filter((it) => it.enabled !== false).length}/{cabinCargoItems.length}{' '}
                {cabinCargoItems.length === 1 ? 'item ativo' : 'itens ativos'} no interior
              </span>
              <button
                type="button"
                className="btn-compact primary"
                onClick={() => openModal('cabin-items')}
                style={{
                  fontSize: '11px',
                  padding: '4px 12px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  background: isLight ? 'rgba(234, 88, 12, 0.12)' : 'rgba(249, 115, 22, 0.22)',
                  borderColor: isLight ? 'rgba(234, 88, 12, 0.45)' : 'rgba(249, 115, 22, 0.55)',
                  color: isLight ? '#c2410c' : '#fed7aa',
                }}
              >
                <span>🛵</span>
                <span>Gerenciar Interior &rarr;</span>
              </button>
            </div>
          </div>
          </div>
          {/* Filtros por Categoria & Busca */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'Todos os Itens', count: summary.items.length },
                { id: 'roof', label: 'Teto & Estrutura', count: summary.items.filter((i) => i.category === 'roof').length },
                { id: 'furniture', label: 'Móveis & Módulos', count: summary.items.filter((i) => i.category === 'furniture').length },
                { id: 'electrical', label: 'Sistema Elétrico', count: summary.items.filter((i) => i.category === 'electrical').length },
                { id: 'appliances', label: 'Eletrodomésticos', count: summary.items.filter((i) => i.category === 'appliances').length },
                { id: 'water', label: 'Água & Hidráulica', count: summary.items.filter((i) => i.category === 'water').length },
                { id: 'occupants', label: 'Pessoas & Ocupantes', count: summary.items.filter((i) => i.category === 'occupants').length },
                { id: 'cabin_cargo', label: 'Carga no Interior', count: summary.items.filter((i) => i.category === 'cabin_cargo').length },
                { id: 'hitch', label: 'Engate & Reboque', count: summary.items.filter((i) => i.category === 'hitch').length },
              ].map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`welcome-btn ${isActive ? 'welcome-btn-primary' : 'welcome-btn-secondary'}`}
                    style={{
                      height: '32px',
                      padding: '0 12px',
                      fontSize: '12px',
                      minWidth: 'auto',
                      borderRadius: '6px',
                    }}
                    onClick={() => setSelectedCategory(cat.id as any)}
                  >
                    <span>{cat.label}</span>
                    <span
                      style={{
                        padding: '1px 5px',
                        borderRadius: '10px',
                        background: isActive ? 'rgba(255,255,255,0.25)' : '#334155',
                        fontSize: '10.5px',
                      }}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Busca */}
            <div style={{ position: 'relative', minWidth: '240px' }}>
              <input
                type="text"
                className="welcome-search-input"
                style={{ width: '100%', paddingLeft: '28px', height: '32px' }}
                placeholder="Filtrar por nome ou local..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div style={{ position: 'absolute', left: '8px', top: '8px', color: '#64748b' }}>
                <SearchIcon size={14} />
              </div>
            </div>
          </div>

          {/* Tabela Detalhada de Elementos */}
          <div className="weights-table-card">
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left',
                  fontSize: '13px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid #1f2937',
                      color: '#94a3b8',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.6px',
                    }}
                  >
                    <th style={{ padding: '12px 16px' }}>Elemento / Equipamento</th>
                    <th style={{ padding: '12px 16px' }}>Categoria</th>
                    <th style={{ padding: '12px 16px' }}>Localização</th>
                    <th style={{ padding: '12px 16px', textAlign: 'center' }}>Qtd</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Peso Unit.</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Peso Total</th>
                    <th style={{ padding: '12px 16px', width: '120px' }}>% Impacto</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                        Nenhum elemento encontrado com os filtros atuais.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item, idx) => {
                      const sharePct = summary.activeTotalKg > 0 ? (item.totalWeightKg / summary.activeTotalKg) * 100 : 0;
                      return (
                        <tr
                          key={item.id}
                          className="weights-table-row"
                          style={{
                            borderBottom: `1px solid ${wt.borderSubtle}`,
                            backgroundColor: idx % 2 === 0 ? 'transparent' : wt.rowStripe,
                            transition: 'background-color 0.15s ease',
                          }}
                        >
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '16px' }}>{item.icon || '📦'}</span>
                              <div>
                                <div style={{ fontWeight: 600, color: wt.text }}>{item.name}</div>
                                <div style={{ fontSize: '11px', color: wt.textMuted }}>{item.specification}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '2px 8px',
                                borderRadius: '4px',
                                background: wt.chipBg,
                                color: wt.textSecondary,
                                border: `1px solid ${wt.chipBorder}`,
                              }}
                            >
                              {item.categoryLabel}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', color: wt.textSecondary }}>{item.location}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'center', color: wt.textMuted }}>
                            {item.quantity}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', color: wt.textMuted }}>
                            {item.unitWeightKg} kg
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: wt.accent }}>
                            {item.totalWeightKg} kg
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <div style={{ flex: 1, height: '6px', background: wt.trackBg, borderRadius: '3px', overflow: 'hidden' }}>
                                <div
                                  style={{
                                    height: '100%',
                                    width: `${Math.min(100, sharePct * 2)}%`,
                                    background: sharePct > 15 ? '#f59e0b' : wt.accent,
                                  }}
                                />
                              </div>
                              <span style={{ fontSize: '10.5px', color: wt.textMuted, width: '32px', textAlign: 'right' }}>
                                {sharePct.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr
                    style={{
                      borderTop: `2px solid ${wt.border}`,
                      fontWeight: 700,
                    }}
                  >
                    <td colSpan={5} style={{ padding: '14px 16px', textAlign: 'right', color: wt.textSecondary }}>
                      Subtotal dos Itens Listados ({filteredItems.length} itens):
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '15px', color: wt.accent }}>
                      {filteredItems.reduce((acc, curr) => acc + curr.totalWeightKg, 0).toFixed(1)} kg
                    </td>
                    <td style={{ padding: '14px 16px' }} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── ABA 3: BALANÇO GERAL & CAPACIDADES ── */}
      {activeMainTab === 'kpis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
            }}
          >
            {/* Card 1: Capacidade da Fiat Doblò */}
            <div
              style={{
                background: '#111827',
                border: `1px solid ${summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.5)' : '#1f2937'}`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Carga Útil da Doblò
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                    color: summary.isVehicleOverloaded ? '#f87171' : '#34d399',
                    border: `1px solid ${summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                  }}
                >
                  {summary.isVehicleOverloaded ? 'Sobrecarga' : 'Dentro do Limite'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ fontSize: '28px', fontWeight: 800, color: '#f8fafc' }}>
                  {summary.activeTotalKg} kg
                </span>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  / {summary.dobloPayloadLimitKg} kg máx útil
                </span>
              </div>

              {/* Barra de progresso */}
              <div style={{ width: '100%', height: '8px', background: '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, summary.payloadUsagePct)}%`,
                    background: getStatusColor(summary.payloadUsagePct),
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#94a3b8' }}>
                <span>{summary.payloadUsagePct}% utilizado</span>
                <span>Sobra: <strong style={{ color: summary.remainingPayloadKg > 0 ? '#38bdf8' : '#f87171' }}>{summary.remainingPayloadKg} kg</strong></span>
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1', paddingTop: '6px', borderTop: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between' }}>
                <span>🚙 PBT c/ Doblò ({summary.dobloBaseMassKg} kg tara):</span>
                <strong style={{ color: summary.isVehicleOverloaded ? '#f87171' : '#38bdf8' }}>
                  {summary.totalVehicleWeightKg} kg / {summary.dobloPbtLimitKg} kg
                </strong>
              </div>
            </div>

            {/* Card 2: Carga no Teto (Rack & Overland) */}
            <div
              style={{
                background: '#111827',
                border: `1px solid ${summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.5)' : '#1f2937'}`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Carga no Teto da Van
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                    color: summary.isRoofOverloaded ? '#f87171' : '#38bdf8',
                    border: `1px solid ${summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(56, 189, 248, 0.4)'}`,
                  }}
                >
                  {summary.isRoofOverloaded ? 'Acima de 100 kg' : 'Gabarito Ok'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ fontSize: '28px', fontWeight: 800, color: summary.isRoofOverloaded ? '#f87171' : '#f8fafc' }}>
                  {summary.roofTotalKg} kg
                </span>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  (Limite Dinâmico: 100 kg)
                </span>
              </div>

              {/* Barra de progresso */}
              <div style={{ width: '100%', height: '8px', background: '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, summary.roofDynamicUsagePct)}%`,
                    background: getStatusColor(summary.roofDynamicUsagePct),
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#94a3b8' }}>
                <span>{summary.roofDynamicUsagePct}% do teto</span>
                <span>Estático no camping: <strong>{summary.roofStaticLimitKg} kg</strong></span>
              </div>
            </div>

            {/* Card 3: Carga Seca vs Operacional */}
            <div
              style={{
                background: '#111827',
                border: '1px solid #1f2937',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Comparativo Seco vs Cheio
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Peso Seco (Sem Fluidos)</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#94a3b8' }}>
                    {summary.totalDryKg} kg
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Carga Cheia (Água + Potti)</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#38bdf8' }}>
                    {summary.totalFullKg} kg
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Diferença operacional: <strong>+{(summary.totalFullKg - summary.totalDryKg).toFixed(1)} kg</strong> em água e dejetos.
              </div>
            </div>

            {/* Card 4: Carga do Baú de Teto / Bagageiro */}
            <div
              style={{
                background: '#111827',
                border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.5)' : '#1f2937'}`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Carga Útil do Baú de Teto
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                    color: summary.isCargoBoxOverloaded ? '#f87171' : '#34d399',
                    border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                  }}
                >
                  {summary.isCargoBoxOverloaded ? 'Sobrecarga' : 'Capacidade Ok'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ fontSize: '28px', fontWeight: 800, color: summary.isCargoBoxOverloaded ? '#f87171' : '#f8fafc' }}>
                  {summary.cargoBoxItemsWeightKg} kg
                </span>
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  / {summary.cargoBoxMaxLoadKg} kg máx útil
                </span>
              </div>

              {/* Barra de progresso */}
              <div style={{ width: '100%', height: '8px', background: '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, summary.cargoBoxPayloadUsagePct)}%`,
                    background: summary.isCargoBoxOverloaded ? '#ef4444' : summary.cargoBoxPayloadUsagePct > 80 ? '#f59e0b' : '#10b981',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#94a3b8' }}>
                <span>{summary.cargoBoxPayloadUsagePct}% ocupado</span>
                <button
                  type="button"
                  className="btn-compact primary"
                  onClick={() => openModal('cargo-items')}
                  style={{ fontSize: '10.5px', padding: '3px 8px', fontWeight: 700 }}
                >
                  🎒 Gerenciar Itens &rarr;
                </button>
              </div>
            </div>

            {/* Card 5: Velocidade Máxima & Desempenho Dinâmico */}
            <div
              style={{
                background: '#111827',
                border: `1px solid ${summary.speedLimits.recommendedCruiseMaxKmh < 95 ? 'rgba(245, 158, 11, 0.5)' : '#1f2937'}`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Velocidade Máxima Estimada
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background:
                      summary.speedLimits.recommendedCruiseMaxKmh < 90
                        ? 'rgba(239, 68, 68, 0.2)'
                        : summary.speedLimits.recommendedCruiseMaxKmh < 105
                        ? 'rgba(245, 158, 11, 0.2)'
                        : 'rgba(16, 185, 129, 0.2)',
                    color:
                      summary.speedLimits.recommendedCruiseMaxKmh < 90
                        ? '#f87171'
                        : summary.speedLimits.recommendedCruiseMaxKmh < 105
                        ? '#fbbf24'
                        : '#34d399',
                    border: `1px solid ${
                      summary.speedLimits.recommendedCruiseMaxKmh < 90
                        ? 'rgba(239, 68, 68, 0.4)'
                        : summary.speedLimits.recommendedCruiseMaxKmh < 105
                        ? 'rgba(245, 158, 11, 0.4)'
                        : 'rgba(16, 185, 129, 0.4)'
                    }`,
                  }}
                >
                  {summary.speedLimits.limitingFactor === 'legal_cruise'
                    ? 'Cruzeiro Livre'
                    : summary.speedLimits.limitingFactor === 'roof_load'
                    ? 'Limite Teto/Vento'
                    : summary.speedLimits.limitingFactor === 'payload_braking'
                    ? 'Limite Frenagem/PBT'
                    : 'Limite Estabilidade SSF'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div>
                  <div style={{ fontSize: '10.5px', color: '#64748b' }}>Cruzeiro Seguro (Rodovia)</div>
                  <span style={{ fontSize: '26px', fontWeight: 800, color: '#38bdf8' }}>
                    {summary.speedLimits.recommendedCruiseMaxKmh} km/h
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10.5px', color: '#64748b' }}>Máx. Teórica (Doblò 1.8)</div>
                  <span style={{ fontSize: '18px', fontWeight: 800, color: '#f8fafc' }}>
                    {summary.speedLimits.theoreticalTopSpeedKmh} km/h
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '6px',
                  fontSize: '10.5px',
                  background: '#090d16',
                  padding: '8px',
                  borderRadius: '8px',
                  border: '1px solid #1e293b',
                }}
              >
                <div>
                  <div style={{ color: '#64748b', fontSize: '9.5px' }}>Subida 6% (Serra)</div>
                  <strong style={{ color: '#cbd5e1' }}>{summary.speedLimits.hillClimbSpeedKmh} km/h</strong>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '9.5px' }}>Curva R=100m (SSF)</div>
                  <strong style={{ color: '#fbbf24' }}>{summary.speedLimits.curveSafetySpeedR100Kmh} km/h</strong>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '9.5px' }}>Arrasto / Freio</div>
                  <strong style={{ color: '#f97316' }}>
                    +{summary.speedLimits.aeroDragPenaltyPct}% / +{summary.speedLimits.brakingDistanceIncreasePct}%
                  </strong>
                </div>
              </div>

              <div style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.4 }}>
                {summary.speedLimits.limitingReason}
              </div>
            </div>
          </div>

          {/* Detalhamento por Categoria */}
          <div
            style={{
              background: '#111827',
              border: '1px solid #1f2937',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Distribuição de Massa por Setor
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Teto & Estrutura', kg: summary.roofTotalKg, color: '#f59e0b', icon: '🏗️' },
                { label: 'Marcenaria & Móveis', kg: summary.furnitureTotalKg, color: '#38bdf8', icon: '🗄️' },
                { label: 'Sistema Elétrico', kg: summary.electricalTotalKg, color: '#10b981', icon: '⚡' },
                { label: 'Eletrodomésticos', kg: summary.appliancesTotalKg, color: '#a78bfa', icon: '❄️' },
                { label: 'Água & Hidráulica', kg: summary.waterTotalKg, color: '#06b6d4', icon: '💧' },
                { label: 'Pessoas & Ocupantes', kg: summary.occupantsTotalKg, color: '#ec4899', icon: '👥' },
                { label: 'Carga no Interior', kg: summary.cabinCargoTotalKg, color: '#f97316', icon: '🚐' },
                { label: 'Engate & Reboque', kg: summary.hitchTotalKg, color: '#f59e0b', icon: '🪝' },
              ].map((sector) => {
                const pct = summary.activeTotalKg > 0 ? (sector.kg / summary.activeTotalKg) * 100 : 0;
                return (
                  <div key={sector.label} style={{ background: '#090d16', padding: '12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>
                      <span>{sector.icon} {sector.label}</span>
                      <strong>{sector.kg} kg</strong>
                    </div>
                    <div style={{ height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: sector.color }} />
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '4px', textAlign: 'right' }}>
                      {pct.toFixed(1)}% do total
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal de Detalhamento Técnico do SSF e Risco de Tombamento ── */}
      <SsfRiskDetailModal
        isOpen={showSsfModal}
        onClose={() => setShowSsfModal(false)}
        summary={summary}
      />
    </div>
  );
};
