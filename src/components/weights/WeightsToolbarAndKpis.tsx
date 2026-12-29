import React, { useEffect, useState } from 'react';
import { dbGet } from '../../data/db';
import { estimateHumanFigureWeightKg, HumanFigureItem } from '../../types/solar';
import { CabinCargoItem, CargoBoxConfig, UnderbodyWaterTankConfig, WaterTankConfig } from '../../types';
import { calculateTirePressureByWeight, TIRE_TYPE_SPECS, TireTypeId } from '../../utils/tirePressureCalculator';
import { WeightBalanceSummary } from '../../utils/weightCalculator';
import { ScaleIcon } from '../layout/IdeIcons';
import { WeightsTheme } from './weightsTheme';

interface WeightsToolbarAndKpisProps {
  isLight: boolean;
  wt: WeightsTheme;
  summary: WeightBalanceSummary;
  waterTank: WaterTankConfig;
  underbodyWaterTank?: UnderbodyWaterTankConfig;
  cargoBox: CargoBoxConfig;
  cabinCargoItems: CabinCargoItem[];
  humanFigures: HumanFigureItem[];
  updateHumanFigure: (id: string, patch: Partial<HumanFigureItem>) => void;
  isWaterFull: boolean;
  setIsWaterFull: (v: boolean) => void;
  isUnderbodyWaterFull: boolean;
  setIsUnderbodyWaterFull: (v: boolean) => void;
  isPortaPottiFull: boolean;
  setIsPortaPottiFull: (v: boolean) => void;
  isCargoBoxFull: boolean;
  setIsCargoBoxFull: (v: boolean) => void;
  includeOccupants: boolean;
  setIncludeOccupants: (v: boolean) => void;
  openModal: (modal: 'cabin-items' | 'cargo-items') => void;
  setActiveMainTab: (tab: 'list' | 'axes' | 'kpis') => void;
  setShowSsfModal: (v: boolean) => void;
}

export const WeightsToolbarAndKpis: React.FC<WeightsToolbarAndKpisProps> = ({
  isLight,
  wt,
  summary,
  waterTank,
  underbodyWaterTank,
  cargoBox,
  cabinCargoItems,
  humanFigures,
  updateHumanFigure,
  isWaterFull,
  setIsWaterFull,
  isUnderbodyWaterFull,
  setIsUnderbodyWaterFull,
  isPortaPottiFull,
  setIsPortaPottiFull,
  isCargoBoxFull,
  setIsCargoBoxFull,
  includeOccupants,
  setIncludeOccupants,
  openModal,
  setActiveMainTab,
  setShowSsfModal,
}) => {
  const [tireType, setTireType] = useState<TireTypeId>('xl');

  useEffect(() => {
    dbGet<TireTypeId>('doblo_tire_type').then((saved) => {
      if (saved && TIRE_TYPE_SPECS[saved]) setTireType(saved);
    });
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<TireTypeId>).detail;
      if (next && TIRE_TYPE_SPECS[next]) setTireType(next);
    };
    window.addEventListener('doblo-tire-type-change', onChange);
    return () => window.removeEventListener('doblo-tire-type-change', onChange);
  }, []);

  const tirePressure = calculateTirePressureByWeight({
    frontAxleKg: summary.cg.frontAxleKg,
    rearAxleKg: summary.cg.rearAxleKg,
    tireType,
  });

  return (
  <>
    {/* Toolbar Superior */}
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
            Balanço de Peso &amp; Distribuição de Cargas
          </h1>
          <p style={{ fontSize: '12.5px', color: wt.textMuted, margin: '2px 0 0' }}>
            Estimativa do peso de todos os elementos e sistemas instalados na Fiat Doblò.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {waterTank.enabled && (
          <button
            type="button"
            className="welcome-btn welcome-btn-secondary"
            style={{
              height: '34px',
              padding: '0 12px',
              fontSize: '12.5px',
              background: isWaterFull ? 'rgba(56, 189, 248, 0.15)' : isLight ? '#ffffff' : '#1e293b',
              borderColor: isWaterFull ? (isLight ? '#0284c7' : '#38bdf8') : isLight ? '#cbd5e1' : '#334155',
              color: isWaterFull ? (isLight ? '#0369a1' : '#38bdf8') : isLight ? '#334155' : '#cbd5e1',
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
              background: isUnderbodyWaterFull ? 'rgba(56, 189, 248, 0.15)' : isLight ? '#ffffff' : '#1e293b',
              borderColor: isUnderbodyWaterFull ? (isLight ? '#0284c7' : '#38bdf8') : isLight ? '#cbd5e1' : '#334155',
              color: isUnderbodyWaterFull ? (isLight ? '#0369a1' : '#38bdf8') : isLight ? '#334155' : '#cbd5e1',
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
            background: includeOccupants
              ? isLight
                ? 'rgba(99, 102, 241, 0.14)'
                : 'rgba(99, 102, 241, 0.18)'
              : isLight
                ? '#ffffff'
                : '#1e293b',
            borderColor: includeOccupants ? (isLight ? '#4f46e5' : '#818cf8') : isLight ? '#cbd5e1' : '#334155',
            color: includeOccupants ? (isLight ? '#3730a3' : '#a5b4fc') : isLight ? '#334155' : '#cbd5e1',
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

        {includeOccupants &&
          humanFigures.slice(0, 3).map((fig, idx) => {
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
                  background: isIncluded
                    ? isLight
                      ? 'rgba(99, 102, 241, 0.12)'
                      : 'rgba(99, 102, 241, 0.14)'
                    : isLight
                      ? '#ffffff'
                      : '#1e293b',
                  borderColor: isIncluded ? (isLight ? '#4f46e5' : '#6366f1') : isLight ? '#cbd5e1' : '#334155',
                  color: isIncluded ? (isLight ? '#3730a3' : '#c7d2fe') : '#64748b',
                  opacity: isIncluded ? 1 : 0.72,
                }}
                onClick={() => updateHumanFigure(fig.id, { includeInWeight: !isIncluded })}
                title={`${isIncluded ? 'Remover' : 'Incluir'} ${label} (${kg} kg) no cálculo de peso`}
              >
                <span>{icon}</span>
                <span>
                  #{idx + 1} {label}: {isIncluded ? `${kg} kg` : 'Fora'}
                </span>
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
            background: isPortaPottiFull ? 'rgba(245, 158, 11, 0.15)' : isLight ? '#ffffff' : '#1e293b',
            borderColor: isPortaPottiFull ? (isLight ? '#d97706' : '#f59e0b') : isLight ? '#cbd5e1' : '#334155',
            color: isPortaPottiFull ? (isLight ? '#b45309' : '#fbbf24') : isLight ? '#334155' : '#cbd5e1',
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
              background: isCargoBoxFull ? 'rgba(245, 158, 11, 0.15)' : isLight ? '#ffffff' : '#1e293b',
              borderColor: isCargoBoxFull ? (isLight ? '#d97706' : '#f59e0b') : isLight ? '#cbd5e1' : '#334155',
              color: isCargoBoxFull ? (isLight ? '#b45309' : '#fbbf24') : isLight ? '#334155' : '#cbd5e1',
            }}
            onClick={() => setIsCargoBoxFull(!isCargoBoxFull)}
            title="Alternar entre baú de teto vazio (apenas tara) e cheio (tara + itens cadastrados)"
          >
            <span>{isCargoBoxFull ? '🧰' : '📭'}</span>
            <span>Baú: {isCargoBoxFull ? 'Cheio' : 'Vazio'}</span>
          </button>
        )}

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

        <button
          type="button"
          className="welcome-btn welcome-btn-secondary"
          style={{
            height: '34px',
            padding: '0 12px',
            fontSize: '12.5px',
            background: summary.isCargoBoxOverloaded
              ? 'rgba(239, 68, 68, 0.15)'
              : isLight
                ? 'rgba(14, 165, 233, 0.1)'
                : 'rgba(56, 189, 248, 0.12)',
            borderColor: summary.isCargoBoxOverloaded ? '#ef4444' : isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.35)',
            color: summary.isCargoBoxOverloaded ? (isLight ? '#dc2626' : '#f87171') : isLight ? '#0369a1' : '#38bdf8',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
          onClick={() => openModal('cargo-items')}
          title="Gerenciar itens e bagagens cadastradas no baú de teto"
        >
          <span>🎒</span>
          <span>
            Baú: {summary.cargoBoxItemsWeightKg} kg / {summary.cargoBoxMaxLoadKg} kg
          </span>
          <span
            style={{
              fontSize: '10px',
              padding: '1px 6px',
              borderRadius: '999px',
              background: summary.isCargoBoxOverloaded ? '#ef4444' : isLight ? 'rgba(2, 132, 199, 0.18)' : 'rgba(56, 189, 248, 0.25)',
              color: summary.isCargoBoxOverloaded ? '#fff' : isLight ? '#0369a1' : '#bae6fd',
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

    {/* Mini Barra de Indicadores Resumidos */}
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
                    : '⚠️ Risco'}{' '}
              (SSF {summary.cg.effectiveLateralSsf ?? summary.cg.staticStabilityFactor})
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
            cursor: 'pointer',
          }}
          title="Abrir detalhamento completo do Fator de Estabilidade Estática (SSF)"
        >
          <span>🔍</span>
          <span>Detalhes</span>
        </button>
      </div>

      {/* KPI: Calibragem dos Pneus (PSI a frio) */}
      <div
        onClick={() => setActiveMainTab('kpis')}
        title={`Clique para ajustar tipo de pneu (${tirePressure.tireSpec.label}) • Diant: ${tirePressure.front.axleKg} kg | Tras: ${tirePressure.rear.axleKg} kg`}
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
      >
        <span style={{ fontSize: '20px' }}>🛞</span>
        <div>
          <div style={{ fontSize: '11px', color: wt.textMuted }}>
            Calibragem Pneus ({tireType === 'cargo_c' ? 'C' : tireType === 'xl' ? 'XL' : 'Padrão'})
          </div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: tirePressure.warning ? wt.amber : wt.green }}>
            D {tirePressure.front.recommendedPsi} / T {tirePressure.rear.recommendedPsi}{' '}
            <span style={{ fontSize: '11.5px', fontWeight: 600 }}>PSI</span>
          </div>
        </div>
      </div>
    </div>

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
          <span style={{ fontSize: '24px' }}>{summary.cg.stabilityRating === 'critical' ? '⚠️' : '▲'}</span>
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
            height: '32px',
          }}
        >
          <span>🔍</span>
          <span>Ver Detalhamento do Risco (SSF)</span>
        </button>
      </div>
    )}
  </>
  );
};
