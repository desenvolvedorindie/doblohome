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
  Link2,
  ExternalLink,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { useSolar } from '../../context/SolarContext';
import {
  HumanFigureGender,
  ProjectReferenceLink,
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

const LINK_CATEGORY_OPTIONS = [
  'Veículo',
  'Elétrica',
  'Hidráulica',
  'Marcenaria',
  'Toldo',
  'Inspiração',
  'Manual / PDF',
  'Outro',
];

const normalizeReferenceUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const extractDomainLabel = (rawUrl: string): string => {
  try {
    const parsed = new URL(normalizeReferenceUrl(rawUrl));
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl;
  }
};

export const ProjectConfigView: React.FC = () => {
  const { currentProject, updateCurrentProjectMetadata } = useProject();
  const {
    humanFigures,
    addHumanFigure,
    removeHumanFigure,
    updateHumanFigure,
    internalGrid,
    setInternalGrid,
  } = useSolar();

  const updateVanSpace = (updates: Partial<{ widthMm: number; lengthMm: number; heightMm: number; interiorHeightMm: number; floorThicknessMm: number }>) => {
    setInternalGrid((prev) => {
      const nextW = updates.widthMm !== undefined
        ? Math.max(500, Math.min(3000, Math.round(updates.widthMm) || 1200))
        : prev.widthMm;
      const nextL = updates.lengthMm !== undefined
        ? Math.max(500, Math.min(4000, Math.round(updates.lengthMm) || 1700))
        : prev.lengthMm;
      const nextH = updates.heightMm !== undefined
        ? Math.max(200, Math.min(1200, Math.round(updates.heightMm) || 400))
        : prev.heightMm;
      const prevInteriorH = prev.interiorHeightMm ?? (1240 + (prev.ceiling?.heightOffsetMm ?? 0));
      const nextInteriorH = updates.interiorHeightMm !== undefined
        ? Math.max(800, Math.min(2500, Math.round(updates.interiorHeightMm) || 1240))
        : prevInteriorH;
      const nextFloorT = updates.floorThicknessMm !== undefined
        ? Math.max(6, Math.min(30, Math.round(updates.floorThicknessMm) || 15))
        : prev.floorThicknessMm;
      return {
        ...prev,
        widthMm: nextW,
        lengthMm: nextL,
        heightMm: nextH,
        interiorHeightMm: nextInteriorH,
        floorThicknessMm: nextFloorT,
        ceiling: prev.ceiling
          ? {
              ...prev.ceiling,
              widthMm: nextW,
              lengthMm: nextL,
              heightOffsetMm: nextInteriorH - 1240
            }
          : undefined,
      };
    });
  };

  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleValueInput, setVehicleValueInput] = useState('');
  const [vehicleYearInput, setVehicleYearInput] = useState('');

  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkCategory, setNewLinkCategory] = useState('Inspiração');
  const [newLinkNotes, setNewLinkNotes] = useState('');
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editLinkTitle, setEditLinkTitle] = useState('');
  const [editLinkUrl, setEditLinkUrl] = useState('');
  const [editLinkCategory, setEditLinkCategory] = useState('Inspiração');
  const [editLinkNotes, setEditLinkNotes] = useState('');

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

  const referenceLinks = currentProject?.referenceLinks || [];

  const handleAddReferenceLink = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUrl = normalizeReferenceUrl(newLinkUrl);
    if (!normalizedUrl) return;
    const title = newLinkTitle.trim() || extractDomainLabel(normalizedUrl);
    const nextLinks: ProjectReferenceLink[] = [
      ...referenceLinks,
      {
        id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        url: normalizedUrl,
        category: newLinkCategory || 'Outro',
        notes: newLinkNotes.trim() || undefined,
      },
    ];
    updateCurrentProjectMetadata({ referenceLinks: nextLinks }).catch(() => {});
    setNewLinkTitle('');
    setNewLinkUrl('');
    setNewLinkNotes('');
  };

  const handleStartEditLink = (link: ProjectReferenceLink) => {
    setEditingLinkId(link.id);
    setEditLinkTitle(link.title);
    setEditLinkUrl(link.url);
    setEditLinkCategory(link.category || 'Outro');
    setEditLinkNotes(link.notes || '');
  };

  const handleSaveEditLink = () => {
    if (!editingLinkId) return;
    const normalizedUrl = normalizeReferenceUrl(editLinkUrl);
    if (!normalizedUrl) return;
    const nextLinks = referenceLinks.map((link) =>
      link.id === editingLinkId
        ? {
            ...link,
            title: editLinkTitle.trim() || extractDomainLabel(normalizedUrl),
            url: normalizedUrl,
            category: editLinkCategory || 'Outro',
            notes: editLinkNotes.trim() || undefined,
          }
        : link
    );
    updateCurrentProjectMetadata({ referenceLinks: nextLinks }).catch(() => {});
    setEditingLinkId(null);
  };

  const handleRemoveReferenceLink = (id: string) => {
    const nextLinks = referenceLinks.filter((link) => link.id !== id);
    updateCurrentProjectMetadata({ referenceLinks: nextLinks }).catch(() => {});
    if (editingLinkId === id) setEditingLinkId(null);
  };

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

        {/* Espaço Total da Van (Dimensões da Área de Carga & Assoalho) */}
        <section style={{ ...panelStyle, padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 6 }}>
            <div style={panelHeaderStyle}>
              <span style={{ fontSize: 16 }}>📐</span>
              <h2 style={{ ...panelTitleStyle, fontSize: 14 }}>
                Espaço Total da Van (Área de Carga &amp; Assoalho)
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, padding: '3px 9px', borderRadius: 6, background: 'rgba(56, 189, 248, 0.14)', border: '1px solid rgba(56, 189, 248, 0.35)', color: '#7dd3fc', fontWeight: 700 }}>
                Área: {((internalGrid.widthMm * internalGrid.lengthMm) / 1_000_000).toFixed(2)} m²
              </span>
              <span style={{ fontSize: 11.5, padding: '3px 9px', borderRadius: 6, background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#34d399', fontWeight: 700 }}>
                Volume Interno: {Math.round((internalGrid.widthMm * internalGrid.lengthMm * (internalGrid.interiorHeightMm ?? (1240 + (internalGrid.ceiling?.heightOffsetMm ?? 0)))) / 1_000_000)} L
              </span>
            </div>
          </div>
          <p style={{ ...panelHintStyle, margin: '0 0 12px', fontSize: 11.5 }}>
            Ajuste a largura, comprimento e altura interna disponível na van (sincronizado com a Planta 2D do Assoalho e Teto).
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={fieldLabelStyle}>Largura Total (mm)</label>
              <input
                type="number"
                min={500}
                max={3000}
                step={10}
                value={internalGrid.widthMm}
                onChange={(e) => updateVanSpace({ widthMm: Number(e.target.value) })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={fieldLabelStyle}>Comprimento Total (mm)</label>
              <input
                type="number"
                min={500}
                max={4000}
                step={10}
                value={internalGrid.lengthMm}
                onChange={(e) => updateVanSpace({ lengthMm: Number(e.target.value) })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={fieldLabelStyle}>Altura Interna da Doblò / Van (mm)</label>
              <input
                type="number"
                min={800}
                max={2500}
                step={10}
                value={internalGrid.interiorHeightMm ?? (1240 + (internalGrid.ceiling?.heightOffsetMm ?? 0))}
                onChange={(e) => updateVanSpace({ interiorHeightMm: Number(e.target.value) })}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Presets rápidos:</span>
            {[
              { label: 'Fiat Doblò (1200×1700×1240)', w: 1200, l: 1700, ih: 1240 },
              { label: 'Fiorino / Partner (1100×1500×1200)', w: 1100, l: 1500, ih: 1200 },
              { label: 'Kombi / Van Média (1500×2400×1400)', w: 1500, l: 2400, ih: 1400 },
              { label: 'Sprinter / Ducato (1750×3200×1900)', w: 1750, l: 3200, ih: 1900 },
            ].map((p) => {
              const active = internalGrid.widthMm === p.w && internalGrid.lengthMm === p.l;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => updateVanSpace({ widthMm: p.w, lengthMm: p.l, interiorHeightMm: p.ih })}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: active ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                    background: active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(15, 23, 42, 0.55)',
                    color: active ? '#7dd3fc' : '#cbd5e1',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Links de Referência do Projeto */}
        <section style={{ ...panelStyle, padding: '14px 16px' }}>
          <div style={panelHeaderStyle}>
            <Link2 size={16} color="#38bdf8" />
            <h2 style={{ ...panelTitleStyle, fontSize: 14 }}>
              Links de Referência ({referenceLinks.length})
            </h2>
          </div>
          <p style={{ ...panelHintStyle, margin: '0 0 10px', fontSize: 11.5 }}>
            Manuais, vídeos, anúncios, esquemas ou inspirações do projeto.
          </p>

          <form
            onSubmit={handleAddReferenceLink}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(140px, 1.1fr) minmax(180px, 1.7fr) minmax(115px, 0.7fr) minmax(130px, 1fr) auto',
              gap: 8,
              alignItems: 'end',
              marginBottom: 10,
            }}
          >
            <div>
              <label style={miniLabelStyle}>Título</label>
              <input
                type="text"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
                placeholder="Ex: Vídeo do toldo"
                style={{ ...inputStyle, padding: '6px 9px', fontSize: 12.5 }}
              />
            </div>
            <div>
              <label style={miniLabelStyle}>URL / Link *</label>
              <input
                type="text"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://..."
                style={{ ...inputStyle, padding: '6px 9px', fontSize: 12.5 }}
              />
            </div>
            <div>
              <label style={miniLabelStyle}>Categoria</label>
              <select
                value={newLinkCategory}
                onChange={(e) => setNewLinkCategory(e.target.value)}
                style={{ ...inputStyle, padding: '6px 9px', fontSize: 12.5 }}
              >
                {LINK_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={miniLabelStyle}>Observação</label>
              <input
                type="text"
                value={newLinkNotes}
                onChange={(e) => setNewLinkNotes(e.target.value)}
                placeholder="Opcional"
                style={{ ...inputStyle, padding: '6px 9px', fontSize: 12.5 }}
              />
            </div>
            <button
              type="submit"
              disabled={!newLinkUrl.trim()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 7,
                border: '1px solid rgba(56, 189, 248, 0.45)',
                background: newLinkUrl.trim() ? 'rgba(56, 189, 248, 0.16)' : 'rgba(15, 23, 42, 0.45)',
                color: newLinkUrl.trim() ? '#38bdf8' : 'var(--text-muted)',
                fontSize: 12,
                fontWeight: 600,
                cursor: newLinkUrl.trim() ? 'pointer' : 'not-allowed',
                whiteSpace: 'nowrap',
              }}
            >
              <Plus size={14} />
              Adicionar
            </button>
          </form>

          {referenceLinks.length === 0 ? (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px dashed rgba(148, 163, 184, 0.22)',
                background: 'rgba(15, 23, 42, 0.35)',
                color: 'var(--text-muted)',
                fontSize: 12,
                textAlign: 'center',
              }}
            >
              Nenhum link salvo ainda.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {referenceLinks.map((link) => {
                const isEditing = editingLinkId === link.id;
                const safeHref = normalizeReferenceUrl(link.url);
                return (
                  <div
                    key={link.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid rgba(148, 163, 184, 0.16)',
                      background: 'rgba(15, 23, 42, 0.5)',
                    }}
                  >
                    {isEditing ? (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1.4fr 130px 1fr auto',
                          gap: 8,
                          width: '100%',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="text"
                          value={editLinkTitle}
                          onChange={(e) => setEditLinkTitle(e.target.value)}
                          placeholder="Título"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          value={editLinkUrl}
                          onChange={(e) => setEditLinkUrl(e.target.value)}
                          placeholder="https://..."
                          style={inputStyle}
                        />
                        <select
                          value={editLinkCategory}
                          onChange={(e) => setEditLinkCategory(e.target.value)}
                          style={inputStyle}
                        >
                          {LINK_CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editLinkNotes}
                          onChange={(e) => setEditLinkNotes(e.target.value)}
                          placeholder="Observação"
                          style={inputStyle}
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={handleSaveEditLink}
                            title="Salvar link"
                            style={{
                              padding: '7px 10px',
                              borderRadius: 6,
                              border: '1px solid rgba(34, 197, 94, 0.45)',
                              background: 'rgba(34, 197, 94, 0.16)',
                              color: '#4ade80',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLinkId(null)}
                            title="Cancelar edição"
                            style={{
                              padding: '7px 10px',
                              borderRadius: 6,
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              background: 'rgba(15, 23, 42, 0.7)',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#38bdf8',
                                fontWeight: 600,
                                fontSize: 13.5,
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                              }}
                            >
                              <span>{link.title}</span>
                              <ExternalLink size={13} />
                            </a>
                            {link.category && (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                  background: 'rgba(56, 189, 248, 0.12)',
                                  border: '1px solid rgba(56, 189, 248, 0.28)',
                                  color: '#7dd3fc',
                                }}
                              >
                                {link.category}
                              </span>
                            )}
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {extractDomainLabel(link.url)}
                            </span>
                          </div>
                          {link.notes && (
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {link.notes}
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir link em nova aba"
                            style={{
                              padding: '6px 10px',
                              borderRadius: 6,
                              border: '1px solid rgba(56, 189, 248, 0.3)',
                              background: 'rgba(56, 189, 248, 0.1)',
                              color: '#38bdf8',
                              fontSize: 12,
                              fontWeight: 600,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <ExternalLink size={13} />
                            Abrir
                          </a>
                          <button
                            type="button"
                            onClick={() => handleStartEditLink(link)}
                            title="Editar link"
                            style={{
                              padding: '6px 8px',
                              borderRadius: 6,
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              background: 'rgba(15, 23, 42, 0.7)',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveReferenceLink(link.id)}
                            title="Remover link"
                            style={{
                              padding: '6px 8px',
                              borderRadius: 6,
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              background: 'rgba(239, 68, 68, 0.1)',
                              color: '#f87171',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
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
