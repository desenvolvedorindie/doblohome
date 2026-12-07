import React, { useEffect, useMemo, useState } from 'react';
import {
  Settings,
  Users,
  Car,
  DollarSign,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  FolderKanban,
  Crown,
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { useSolar } from '../../context/SolarContext';
import {
  HumanFigureGender,
  estimateHumanFigureWeightKg,
} from '../../types';

const formatBRL = (value?: number): string => {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return 'Não informado';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const GENDER_OPTIONS: { type: HumanFigureGender; label: string; icon: string }[] = [
  { type: 'man', label: 'Homem', icon: '👨' },
  { type: 'woman', label: 'Mulher', icon: '👩' },
  { type: 'child', label: 'Criança', icon: '🧒' },
];

export const ProjectConfigView: React.FC = () => {
  const { currentProject, updateCurrentProjectMetadata } = useProject();
  const {
    humanFigures,
    addHumanFigure,
    removeHumanFigure,
    updateHumanFigure,
  } = useSolar();

  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleValueInput, setVehicleValueInput] = useState('');
  const [vehicleYearInput, setVehicleYearInput] = useState('');

  useEffect(() => {
    if (!currentProject) return;
    setProjectName(currentProject.name || '');
    setDescription(currentProject.description || '');
    setVehicleModel(currentProject.vehicleModel || '');
    setVehicleValueInput(
      currentProject.vehicleValue !== undefined && currentProject.vehicleValue !== null
        ? String(currentProject.vehicleValue)
        : ''
    );
    setVehicleYearInput(
      currentProject.vehicleYear !== undefined && currentProject.vehicleYear !== null
        ? String(currentProject.vehicleYear)
        : ''
    );
  }, [currentProject?.id]);

  const parsedVehicleValue = useMemo(() => {
    const cleaned = vehicleValueInput.replace(',', '.').trim();
    if (!cleaned) return undefined;
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : undefined;
  }, [vehicleValueInput]);

  const parsedVehicleYear = useMemo(() => {
    const cleaned = vehicleYearInput.trim();
    if (!cleaned) return undefined;
    const num = parseInt(cleaned, 10);
    return Number.isFinite(num) ? num : undefined;
  }, [vehicleYearInput]);

  const ownerFigures = useMemo(
    () => humanFigures.filter((f) => f.isOwner),
    [humanFigures]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!currentProject) return false;
    return (
      projectName.trim() !== (currentProject.name || '').trim() ||
      description.trim() !== (currentProject.description || '').trim() ||
      vehicleModel.trim() !== (currentProject.vehicleModel || '').trim() ||
      parsedVehicleValue !== currentProject.vehicleValue ||
      parsedVehicleYear !== currentProject.vehicleYear
    );
  }, [
    currentProject,
    projectName,
    description,
    vehicleModel,
    parsedVehicleValue,
    parsedVehicleYear,
  ]);

  // Auto-salva alterações válidas do veículo/projeto após 400ms
  useEffect(() => {
    if (!currentProject || !hasUnsavedChanges) return;
    const trimmedName = projectName.trim();
    if (!trimmedName) return;
    if (
      parsedVehicleYear !== undefined &&
      (parsedVehicleYear < 1990 || parsedVehicleYear > 2035)
    ) {
      return;
    }

    const timer = setTimeout(() => {
      updateCurrentProjectMetadata({
        name: trimmedName,
        description: description.trim(),
        vehicleModel: vehicleModel.trim() || undefined,
        vehicleValue: parsedVehicleValue,
        vehicleYear: parsedVehicleYear,
      }).catch(() => {});
    }, 400);

    return () => clearTimeout(timer);
  }, [
    currentProject,
    hasUnsavedChanges,
    projectName,
    description,
    vehicleModel,
    parsedVehicleValue,
    parsedVehicleYear,
    updateCurrentProjectMetadata,
  ]);

  if (!currentProject) return null;

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg-primary)',
        color: 'var(--text-main)',
        padding: '24px 28px 40px',
      }}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Cabeçalho */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 16,
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f59e0b',
              }}
            >
              <Settings size={22} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em' }}>
                Configuração do Projeto
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                Gerencie as pessoas (proprietários e ocupantes em escala humana), valor e ano do veículo.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {hasUnsavedChanges ? (
              <span
                style={{
                  fontSize: 12,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#fbbf24',
                  fontWeight: 600,
                }}
              >
                Salvando...
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.32)',
                  color: '#34d399',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={13} />
                Salvo automaticamente
              </span>
            )}
          </div>
        </div>

        {/* Cards de Resumo */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
          }}
        >
          <div style={summaryCardStyle}>
            <div style={summaryIconStyle('#38bdf8', 'rgba(56, 189, 248, 0.12)')}>
              <Users size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={summaryLabelStyle}>Pessoas & Proprietários</div>
              <div style={summaryValueStyle}>
                {humanFigures.length} {humanFigures.length === 1 ? 'pessoa' : 'pessoas'}
                {ownerFigures.length > 0
                  ? ` • ${ownerFigures.length} ${ownerFigures.length === 1 ? 'proprietário' : 'proprietários'}`
                  : ''}
              </div>
              <div style={summarySubStyle}>
                {ownerFigures.length > 0
                  ? `Prop.: ${ownerFigures.map((o) => o.label || 'Sem nome').join(', ')}`
                  : humanFigures.map((f) => f.label || 'Pessoa').join(', ')}
              </div>
            </div>
          </div>

          <div style={summaryCardStyle}>
            <div style={summaryIconStyle('#10b981', 'rgba(16, 185, 129, 0.12)')}>
              <DollarSign size={18} />
            </div>
            <div>
              <div style={summaryLabelStyle}>Valor do Veículo</div>
              <div style={summaryValueStyle}>{formatBRL(parsedVehicleValue)}</div>
              <div style={summarySubStyle}>
                {vehicleModel.trim() || 'Fiat Doblò'}
              </div>
            </div>
          </div>

          <div style={summaryCardStyle}>
            <div style={summaryIconStyle('#f59e0b', 'rgba(245, 158, 11, 0.12)')}>
              <Calendar size={18} />
            </div>
            <div>
              <div style={summaryLabelStyle}>Ano do Veículo</div>
              <div style={summaryValueStyle}>
                {parsedVehicleYear ? String(parsedVehicleYear) : 'Não informado'}
              </div>
              <div style={summarySubStyle}>Ano de fabricação / modelo</div>
            </div>
          </div>

          <div style={summaryCardStyle}>
            <div style={summaryIconStyle('#a78bfa', 'rgba(167, 139, 250, 0.12)')}>
              <FolderKanban size={18} />
            </div>
            <div>
              <div style={summaryLabelStyle}>Escopo Atual</div>
              <div style={summaryValueStyle}>
                {currentProject.modulesCount} módulos • {currentProject.panelsCount} painéis
              </div>
              <div style={summarySubStyle}>
                Atualizado em {new Date(currentProject.updatedAt).toLocaleDateString('pt-BR')}
              </div>
            </div>
          </div>
        </div>

        {/* Grade Principal */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(430px, 1fr))',
            gap: 18,
          }}
        >
          {/* Seção: Pessoas (Escala Humana & Proprietários) */}
          <section style={panelStyle}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 4,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={17} color="#38bdf8" />
                <h2 style={panelTitleStyle}>Pessoas (Escala Humana)</h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {humanFigures.length < 3 && (
                  <button
                    type="button"
                    onClick={() => addHumanFigure()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '5px 10px',
                      borderRadius: 6,
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      background: 'rgba(56, 189, 248, 0.14)',
                      color: '#7dd3fc',
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={13} />
                    <span>Adicionar ({humanFigures.length}/3)</span>
                  </button>
                )}
              </div>
            </div>

            <p style={panelHintStyle}>
              As pessoas cadastradas aqui aparecem na cena 3D em escala real, no cálculo de peso e podem ser marcadas como proprietárias do projeto.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {humanFigures.map((fig, idx) => {
                const effectiveWeight = estimateHumanFigureWeightKg(fig);
                return (
                  <div
                    key={fig.id}
                    style={{
                      padding: 12,
                      borderRadius: 9,
                      background: fig.isOwner
                        ? 'rgba(245, 158, 11, 0.06)'
                        : 'rgba(15, 23, 42, 0.55)',
                      border: fig.isOwner
                        ? '1px solid rgba(245, 158, 11, 0.35)'
                        : '1px solid rgba(148, 163, 184, 0.16)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    {/* Linha 1: Número, Nome, Toggle Proprietário, Excluir */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: fig.isOwner
                            ? 'rgba(245, 158, 11, 0.2)'
                            : 'rgba(56, 189, 248, 0.16)',
                          color: fig.isOwner ? '#fbbf24' : '#38bdf8',
                          fontSize: 12,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>

                      <input
                        type="text"
                        value={fig.label || ''}
                        onChange={(e) =>
                          updateHumanFigure(fig.id, { label: e.target.value })
                        }
                        placeholder="Nome da pessoa..."
                        style={{ ...inputStyle, flex: 1, padding: '6px 9px', fontSize: 13 }}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          updateHumanFigure(fig.id, { isOwner: !fig.isOwner })
                        }
                        title={
                          fig.isOwner
                            ? 'Clique para desmarcar como proprietário'
                            : 'Marcar como proprietário do projeto'
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: fig.isOwner
                            ? '1px solid rgba(245, 158, 11, 0.5)'
                            : '1px solid rgba(148, 163, 184, 0.25)',
                          background: fig.isOwner
                            ? 'rgba(245, 158, 11, 0.18)'
                            : 'rgba(15, 23, 42, 0.6)',
                          color: fig.isOwner ? '#fbbf24' : 'var(--text-muted)',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        <Crown size={13} />
                        <span>{fig.isOwner ? 'Proprietário' : 'Acompanhante'}</span>
                      </button>

                      {humanFigures.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeHumanFigure(fig.id)}
                          title="Remover pessoa"
                          style={{
                            background: 'rgba(239, 68, 68, 0.12)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            color: '#f87171',
                            borderRadius: 6,
                            padding: 6,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    {/* Linha 2: Perfil, Altura, Peso, Pose */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.2fr 0.8fr 0.8fr 1fr',
                        gap: 8,
                        alignItems: 'end',
                      }}
                    >
                      <div>
                        <label style={miniLabelStyle}>Perfil</label>
                        <select
                          value={fig.type}
                          onChange={(e) =>
                            updateHumanFigure(fig.id, {
                              type: e.target.value as HumanFigureGender,
                            })
                          }
                          style={{ ...inputStyle, padding: '6px 8px', fontSize: 12.5 }}
                        >
                          {GENDER_OPTIONS.map((g) => (
                            <option key={g.type} value={g.type}>
                              {g.icon} {g.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label style={miniLabelStyle}>Altura (m)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.7"
                          max="2.15"
                          value={Number(fig.heightM.toFixed(2))}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (Number.isFinite(v) && v >= 0.6 && v <= 2.3) {
                              updateHumanFigure(fig.id, { heightM: v });
                            }
                          }}
                          style={{ ...inputStyle, padding: '6px 8px', fontSize: 12.5 }}
                        />
                      </div>

                      <div>
                        <label style={miniLabelStyle}>Peso (kg)</label>
                        <input
                          type="number"
                          step="1"
                          min="10"
                          max="200"
                          value={Math.round(effectiveWeight)}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (Number.isFinite(v) && v >= 10 && v <= 220) {
                              updateHumanFigure(fig.id, { weightKg: v });
                            }
                          }}
                          style={{ ...inputStyle, padding: '6px 8px', fontSize: 12.5 }}
                        />
                      </div>

                      <div>
                        <label style={miniLabelStyle}>Pose no 3D</label>
                        <select
                          value={fig.pose || 'standing'}
                          onChange={(e) =>
                            updateHumanFigure(fig.id, {
                              pose: e.target.value as 'standing' | 'seated',
                            })
                          }
                          style={{ ...inputStyle, padding: '6px 8px', fontSize: 12.5 }}
                        >
                          <option value="standing">Em pé (fora)</option>
                          <option value="seated">Sentado (dentro)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Seção: Dados do Veículo e do Projeto */}
          <section style={panelStyle}>
            <div style={panelHeaderStyle}>
              <Car size={17} color="#f59e0b" />
              <h2 style={panelTitleStyle}>Veículo & Identificação</h2>
            </div>
            <p style={panelHintStyle}>
              Informe o valor pago ou estimado do veículo, o ano e a identificação do projeto.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={fieldLabelStyle}>Valor do Veículo (R$)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={vehicleValueInput}
                    onChange={(e) => setVehicleValueInput(e.target.value)}
                    placeholder="Ex: 48000"
                    style={inputStyle}
                  />
                  <div style={{ marginTop: 4, fontSize: 11, color: '#34d399' }}>
                    {parsedVehicleValue !== undefined ? formatBRL(parsedVehicleValue) : 'Opcional'}
                  </div>
                </div>

                <div>
                  <label style={fieldLabelStyle}>Ano do Veículo</label>
                  <input
                    type="number"
                    min="1990"
                    max="2035"
                    step="1"
                    value={vehicleYearInput}
                    onChange={(e) => setVehicleYearInput(e.target.value)}
                    placeholder="Ex: 2018"
                    style={inputStyle}
                  />
                  <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                    Ano fabricação/modelo
                  </div>
                </div>
              </div>

              <div>
                <label style={fieldLabelStyle}>Modelo / Versão do Veículo</label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="Ex: Fiat Doblò Cargo 1.8"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={fieldLabelStyle}>Nome do Projeto</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Nome do projeto"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={fieldLabelStyle}>Descrição / Observações</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notas gerais sobre o projeto..."
                  style={{ ...inputStyle, resize: 'vertical', minHeight: 74 }}
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const summaryCardStyle: React.CSSProperties = {
  background: 'var(--bg-surface)',
  border: '1px solid rgba(148, 163, 184, 0.16)',
  borderRadius: 10,
  padding: '14px 16px',
  display: 'flex',
  alignItems: 'center',
  gap: 12,
};

const summaryIconStyle = (color: string, bg: string): React.CSSProperties => ({
  width: 38,
  height: 38,
  borderRadius: 9,
  background: bg,
  color,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
});

const summaryLabelStyle: React.CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-muted)',
  fontWeight: 600,
};

const summaryValueStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 700,
  color: 'var(--text-main)',
  marginTop: 2,
};

const summarySubStyle: React.CSSProperties = {
  fontSize: 11,
  color: 'var(--text-muted)',
  marginTop: 2,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const panelStyle: React.CSSProperties = {
  background: 'var(--bg-surface)',
  border: '1px solid rgba(148, 163, 184, 0.16)',
  borderRadius: 12,
  padding: 20,
  display: 'flex',
  flexDirection: 'column',
};

const panelHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  marginBottom: 4,
};

const panelTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 15,
  fontWeight: 700,
};

const panelHintStyle: React.CSSProperties = {
  margin: '0 0 16px',
  fontSize: 12.5,
  color: 'var(--text-muted)',
};

const fieldLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: 5,
};

const miniLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: 3,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 11px',
  borderRadius: 7,
  border: '1px solid rgba(148, 163, 184, 0.25)',
  background: 'rgba(15, 23, 42, 0.72)',
  color: 'var(--text-main)',
  fontSize: 13.5,
  outline: 'none',
};
