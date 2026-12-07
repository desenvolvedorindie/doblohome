import React, { useState, useEffect, useRef } from 'react';
import { useSolar } from '../../context/SolarContext';
import { useRackWeightAndHeight } from './useRackWeightAndHeight';
import {
  PersonStandingIcon,
  PlusIcon,
  Trash2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
} from '../layout/IdeIcons';
import { HumanFigureGender, HumanFigureItem, estimateHumanFigureWeightKg } from '../../types';

interface GenderOption {
  type: HumanFigureGender;
  label: string;
  icon: string;
  color: string;
  bgActive: string;
}

const GENDER_OPTIONS: GenderOption[] = [
  { type: 'man', label: 'Homem', icon: '👨', color: '#818cf8', bgActive: 'rgba(99, 102, 241, 0.25)' },
  { type: 'woman', label: 'Mulher', icon: '👩', color: '#f472b6', bgActive: 'rgba(236, 72, 153, 0.25)' },
  { type: 'child', label: 'Criança', icon: '🧒', color: '#34d399', bgActive: 'rgba(16, 185, 129, 0.25)' },
];

const PRESETS_BY_TYPE: Record<HumanFigureGender, { label: string; value: number }[]> = {
  man: [
    { label: '1.65 m', value: 1.65 },
    { label: '1.70 m', value: 1.70 },
    { label: '1.75 m (Média)', value: 1.75 },
    { label: '1.80 m', value: 1.80 },
    { label: '1.90 m', value: 1.90 },
  ],
  woman: [
    { label: '1.55 m', value: 1.55 },
    { label: '1.60 m', value: 1.60 },
    { label: '1.65 m (Média)', value: 1.65 },
    { label: '1.70 m', value: 1.70 },
    { label: '1.75 m', value: 1.75 },
  ],
  child: [
    { label: '0.90 m', value: 0.90 },
    { label: '1.05 m', value: 1.05 },
    { label: '1.15 m (Média)', value: 1.15 },
    { label: '1.25 m', value: 1.25 },
    { label: '1.35 m', value: 1.35 },
  ],
};

const LIMITS_BY_TYPE: Record<HumanFigureGender, { min: number; max: number }> = {
  man: { min: 1.40, max: 2.15 },
  woman: { min: 1.30, max: 2.05 },
  child: { min: 0.70, max: 1.45 },
};

export const RightPanelHumanSection: React.FC = () => {
  const {
    humanFigureVisible,
    humanFigures,
    toggleHumanFigure,
    addHumanFigure,
    removeHumanFigure,
    updateHumanFigure,
  } = useSolar();

  const { rackHeightStats } = useRackWeightAndHeight();

  const dobloRoofH = rackHeightStats?.vehicleBaseHeightM ?? 1.84;
  const totalRackH = rackHeightStats?.totalVehicleHeightM ?? 2.20;

  // Estado dos acordeões por ID de boneco (recolhidos por padrão para economizar espaço vertical)
  const [expandedFigureIds, setExpandedFigureIds] = useState<Record<string, boolean>>({});
  const prevCountRef = useRef(humanFigures.length);

  // Auto-expandir novo boneco quando for adicionado
  useEffect(() => {
    if (humanFigures.length > prevCountRef.current) {
      const lastFig = humanFigures[humanFigures.length - 1];
      if (lastFig) {
        setExpandedFigureIds((prev) => ({ ...prev, [lastFig.id]: true }));
      }
    }
    prevCountRef.current = humanFigures.length;
  }, [humanFigures]);

  const toggleExpand = (id: string) => {
    setExpandedFigureIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    humanFigures.forEach((f) => {
      all[f.id] = true;
    });
    setExpandedFigureIds(all);
  };

  const collapseAll = () => {
    setExpandedFigureIds({});
  };

  return (
    <div className="expansion-widget-section" style={{ marginBottom: '8px' }}>
      {/* Cabeçalho da Seção */}
      <div className="expansion-widget-header" style={{ marginBottom: '6px' }}>
        <span
          className="expansion-widget-subheader"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}
        >
          <PersonStandingIcon size={14} />
          <span>PESSOAS (ESCALA HUMANA)</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: '10px',
              background: humanFigureVisible ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              color: humanFigureVisible ? '#38bdf8' : 'var(--text-muted)',
              border: `1px solid ${humanFigureVisible ? 'rgba(56, 189, 248, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
            }}
          >
            {humanFigureVisible ? `${humanFigures.length} de 3` : 'Oculto'}
          </span>
        </div>
      </div>

      {/* Botão de Toggle Liga/Desliga */}
      <div style={{ marginBottom: '8px' }}>
        <button
          type="button"
          className={`toggle-btn ${humanFigureVisible ? 'active' : ''}`}
          onClick={toggleHumanFigure}
          style={{ width: '100%', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <PersonStandingIcon size={14} />
            <span>
              {humanFigureVisible
                ? `Pessoas Visíveis no 3D (${humanFigures.length})`
                : 'Exibir Pessoas na Cena 3D'}
            </span>
          </span>
          <div className="toggle-indicator" />
        </button>
      </div>

      {/* Botão para Adicionar Boneco (Máx 3) */}
      {humanFigures.length < 3 && (
        <div style={{ marginBottom: '8px' }}>
          <button
            type="button"
            className="cam-btn"
            onClick={() => addHumanFigure()}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              background: 'rgba(56, 189, 248, 0.12)',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
            }}
            title="Adicionar mais uma pessoa de referência (máximo de 3 pessoas simultâneas)"
          >
            <PlusIcon size={13} />
            <span>Adicionar Pessoa ({humanFigures.length}/3)</span>
          </button>
        </div>
      )}

      {/* Ações em lote: Expandir / Recolher todos (quando houver bonecos) */}
      {humanFigures.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '6px',
            padding: '0 2px',
          }}
        >
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Propriedades das pessoas:
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={expandAll}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#38bdf8',
                cursor: 'pointer',
                fontSize: '10px',
                padding: '1px 4px',
                textDecoration: 'underline',
              }}
            >
              Expandir todos
            </button>
            <span style={{ color: 'rgba(255, 255, 255, 0.2)', fontSize: '10px' }}>•</span>
            <button
              type="button"
              onClick={collapseAll}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '10px',
                padding: '1px 4px',
                textDecoration: 'underline',
              }}
            >
              Recolher todos
            </button>
          </div>
        </div>
      )}

      {/* Lista de Bonecos Ativos */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {humanFigures.map((fig: HumanFigureItem, idx: number) => {
          const type = fig.type || 'man';
          const genderOpt = GENDER_OPTIONS.find((g) => g.type === type) || GENDER_OPTIONS[0];
          const limits = LIMITS_BY_TYPE[type];
          const presets = PRESETS_BY_TYPE[type];
          const effectiveWeightKg = estimateHumanFigureWeightKg(fig);
          const weightLimits = type === 'child' ? { min: 10, max: 65 } : { min: 35, max: 150 };
          const diffRoof = +(fig.heightM - dobloRoofH).toFixed(2);
          const isExpanded = Boolean(expandedFigureIds[fig.id]);

          return (
            <div
              key={fig.id}
              style={{
                background: 'rgba(15, 23, 42, 0.70)',
                border: `1px solid ${isExpanded ? genderOpt.color + '60' : genderOpt.color + '30'}`,
                borderRadius: '8px',
                padding: isExpanded ? '10px 12px' : '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: isExpanded ? '8px' : '0px',
                position: 'relative',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Header do Card do Boneco (clicável para expandir/recolher) */}
              <div
                onClick={() => toggleExpand(fig.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  padding: '2px 0',
                }}
                title={isExpanded ? 'Clique para recolher propriedades' : 'Clique para expandir propriedades'}
              >
                {/* Linha 1: Identificação + Ações */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <span style={{ color: genderOpt.color, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                      {isExpanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                    </span>
                    <span style={{ fontSize: '15px', flexShrink: 0 }}>{genderOpt.icon}</span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: genderOpt.color,
                        letterSpacing: '0.2px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      #{idx + 1} {fig.label || genderOpt.label}
                    </span>
                    {fig.isOwner && (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          background: 'rgba(245, 158, 11, 0.18)',
                          border: '1px solid rgba(245, 158, 11, 0.45)',
                          color: '#fbbf24',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        Proprietário
                      </span>
                    )}
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      ({idx === 0 ? 'Frente' : idx === 1 ? 'Meio' : 'Atrás'})
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                    {/* Botão de Expandir / Recolher */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(fig.id);
                      }}
                      style={{
                        background: isExpanded ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${isExpanded ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.1)'}`,
                        borderRadius: '4px',
                        color: isExpanded ? '#38bdf8' : 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '3px 7px',
                        fontSize: '10px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isExpanded ? 'Recolher' : 'Editar'}
                    </button>

                    {/* Botão de Exclusão (ativo apenas se tiver mais de 1) */}
                    {humanFigures.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHumanFigure(fig.id);
                        }}
                        title={`Remover boneco #${idx + 1}`}
                        style={{
                          background: 'rgba(239, 68, 68, 0.15)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          borderRadius: '4px',
                          color: '#f87171',
                          cursor: 'pointer',
                          padding: '3px 6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Trash2Icon size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Linha 2: Pílulas limpas de Altura e Peso (sem quebrar linha) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '20px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: '#f8fafc',
                      background: 'rgba(30, 41, 59, 0.85)',
                      border: `1px solid ${genderOpt.color}40`,
                      borderRadius: '4px',
                      padding: '2px 7px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    📏 {fig.heightM.toFixed(2)} m
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: '#e2e8f0',
                      background: 'rgba(30, 41, 59, 0.85)',
                      border: '1px solid rgba(148, 163, 184, 0.28)',
                      borderRadius: '4px',
                      padding: '2px 7px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ⚖️ {effectiveWeightKg} kg
                  </span>
                </div>
              </div>

              {/* Corpo Expansível das Propriedades */}
              {isExpanded && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    paddingTop: '8px',
                    marginTop: '2px',
                  }}
                >
                  {/* Seletor de Tipo (Homem / Mulher / Criança) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                    {GENDER_OPTIONS.map((g) => {
                      const isSelected = type === g.type;
                      return (
                        <button
                          key={g.type}
                          type="button"
                          onClick={() => updateHumanFigure(fig.id, { type: g.type })}
                          style={{
                            padding: '4px 6px',
                            fontSize: '10.5px',
                            fontWeight: isSelected ? 700 : 500,
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            background: isSelected ? g.bgActive : 'rgba(30, 41, 59, 0.6)',
                            border: `1px solid ${isSelected ? g.color : 'rgba(255, 255, 255, 0.08)'}`,
                            color: isSelected ? g.color : 'var(--text-muted)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span>{g.icon}</span>
                          <span>{g.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Pose: Em p\u00e9 (fora) ou Sentado (dentro do carro) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                    {([
                      { pose: 'standing', icon: '\ud83e\uddcd', label: 'Em p\u00e9', hint: 'Boneco em p\u00e9 ao lado da Dobl\u00f2 (refer\u00eancia de escala)' },
                      {
                        pose: 'seated',
                        icon: '\ud83d\udcba',
                        label: 'Sentado',
                        hint: idx === 0 ? 'Sentado no banco do motorista' : idx === 1 ? 'Sentado no banco do passageiro (acompanha o giro do banco)' : 'Sentado no corredor da cabine',
                      },
                    ] as const).map((opt) => {
                      const isPoseSelected = (fig.pose || 'standing') === opt.pose;
                      return (
                        <button
                          key={opt.pose}
                          type="button"
                          title={opt.hint}
                          onClick={() => updateHumanFigure(fig.id, { pose: opt.pose })}
                          style={{
                            padding: '4px 6px',
                            fontSize: '10.5px',
                            fontWeight: isPoseSelected ? 700 : 500,
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            background: isPoseSelected ? 'rgba(56, 189, 248, 0.18)' : 'rgba(30, 41, 59, 0.6)',
                            border: `1px solid ${isPoseSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)'}`,
                            color: isPoseSelected ? '#38bdf8' : 'var(--text-muted)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span>{opt.icon}</span>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Ajuste de Altura */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '2px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Altura configurada:</span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                      <span
                        style={{
                          fontSize: '15px',
                          fontWeight: 800,
                          color: '#f8fafc',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {fig.heightM.toFixed(2)}
                      </span>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>m</span>
                      <span style={{ fontSize: '10px', color: '#64748b' }}>
                        ({Math.round(fig.heightM * 100)} cm)
                      </span>
                    </div>
                  </div>

                  {/* Slider de Altura */}
                  <input
                    type="range"
                    className="custom-slider"
                    min={limits.min}
                    max={limits.max}
                    step="0.01"
                    value={fig.heightM}
                    onChange={(e) => updateHumanFigure(fig.id, { heightM: parseFloat(e.target.value) })}
                    title={`Ajuste de altura (${limits.min}m a ${limits.max}m)`}
                  />

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '9.5px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>{limits.min.toFixed(2)} m</span>
                    <span style={{ color: genderOpt.color }}>
                      {type === 'child' ? '1.15m' : type === 'woman' ? '1.65m' : '1.75m'} (Média)
                    </span>
                    <span>{limits.max.toFixed(2)} m</span>
                  </div>

                  {/* Presets Rápidos Específicos por Tipo */}
                  <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', marginTop: '2px' }}>
                    {presets.map((p) => {
                      const isSelected = Math.abs(fig.heightM - p.value) < 0.005;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          className={`cam-btn ${isSelected ? 'active' : ''}`}
                          style={{
                            flex: '1 1 auto',
                            minWidth: '48px',
                            padding: '3px 4px',
                            fontSize: '9.5px',
                            borderRadius: '4px',
                            background: isSelected ? genderOpt.bgActive : 'rgba(30, 41, 59, 0.7)',
                            borderColor: isSelected ? genderOpt.color : '#334155',
                            color: isSelected ? genderOpt.color : '#cbd5e1',
                          }}
                          onClick={() => updateHumanFigure(fig.id, { heightM: p.value })}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Ajuste de Peso Corporal (entra no cálculo de Pesos & Cargas) */}
                  <div
                    style={{
                      borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                      paddingTop: '6px',
                      marginTop: '2px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        ⚖️ Peso (Pesos &amp; Cargas):
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input
                          type="number"
                          min={10}
                          max={200}
                          step={1}
                          value={effectiveWeightKg}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (Number.isFinite(val) && val > 0) {
                              updateHumanFigure(fig.id, { weightKg: Math.min(200, Math.max(10, Math.round(val))) });
                            }
                          }}
                          style={{
                            width: '54px',
                            padding: '2px 5px',
                            fontSize: '12px',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            color: '#f8fafc',
                            background: 'rgba(15, 23, 42, 0.9)',
                            border: `1px solid ${genderOpt.color}50`,
                            borderRadius: '4px',
                            textAlign: 'right',
                          }}
                          title="Peso do ocupante em quilogramas (kg)"
                        />
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>kg</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      className="custom-slider"
                      min={weightLimits.min}
                      max={weightLimits.max}
                      step={1}
                      value={Math.min(weightLimits.max, Math.max(weightLimits.min, effectiveWeightKg))}
                      onChange={(e) => updateHumanFigure(fig.id, { weightKg: parseInt(e.target.value, 10) })}
                      title={`Ajuste de peso (${weightLimits.min}kg a ${weightLimits.max}kg)`}
                    />
                  </div>

                  {/* Comparativo de Referência com a Doblò */}
                  <div
                    style={{
                      borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                      paddingTop: '5px',
                      marginTop: '2px',
                      fontSize: '10px',
                      color: '#94a3b8',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>🚗 Diferença vs Teto Doblò ({dobloRoofH.toFixed(2)}m):</span>
                      <strong style={{ color: diffRoof >= 0 ? '#34d399' : '#38bdf8' }}>
                        {diffRoof >= 0 ? `+${diffRoof} m` : `${diffRoof} m`}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Referência Geral de Altura do Veículo */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.50)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '6px',
          padding: '6px 10px',
          marginTop: '8px',
          fontSize: '10px',
          color: '#94a3b8',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>🚗 Altura Teto Doblò:</span>
          <strong style={{ color: '#f1f5f9' }}>{dobloRoofH.toFixed(2)} m</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>🏗️ Altura Total com Rack:</span>
          <strong style={{ color: '#fbbf24' }}>{totalRackH.toFixed(2)} m</strong>
        </div>
      </div>

      <div className="expansion-widget-divider" style={{ margin: '10px 0 6px 0' }} />
    </div>
  );
};
